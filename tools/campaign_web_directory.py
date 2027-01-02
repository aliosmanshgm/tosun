"""Aggregate public EPDK station coverage without retaining individual records."""
from datetime import date
import json
from pathlib import Path
import re
import subprocess
import unicodedata

ROOT = Path(__file__).resolve().parent.parent
EPDK_URL = 'https://apigateway.epdk.gov.tr/sarjIstasyonlari'
MAX_BYTES = 65_000_000


def load_catalog():
    data = json.loads((ROOT / 'campaign-web-sources.json').read_text(encoding='utf-8'))
    return {entry['operator']: entry for entry in data['sources']}


def brand_key(value):
    letters = unicodedata.normalize('NFKD', value.casefold().replace('ı', 'i'))
    return re.sub(r'[^a-z0-9]', '', letters)


def refresh_registry(previous, stamp, source_file=None):
    checked = previous.get('checkedAt')
    attempted = previous.get('attemptedAt', checked)
    if source_file is None:
        if attempted and attempted[:10] == stamp[:10]:
            return previous
        if checked:
            age = (date.fromisoformat(stamp[:10]) - date.fromisoformat(checked[:10])).days
            if 0 <= age < 7:
                return previous
    try:
        if source_file is None:
            raw = subprocess.run(
                ['curl', '--fail', '--silent', '--show-error', '--max-time', '100',
                 '--max-filesize', str(MAX_BYTES), '--proto', '=https', '-X', 'GET', EPDK_URL,
                 '-H', 'Content-Type: application/json', '-H', 'Accept: application/json', '--data-binary', '{}'],
                stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True, timeout=110,
            ).stdout
        else:
            with source_file.open('rb') as handle:
                raw = handle.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError('EPDK boyut sınırı')
        result = subprocess.run(
            ['node', str(ROOT / 'tools' / 'campaign_epdk.cjs')], input=raw,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True, timeout=35,
        )
        return {'status': 'ok', 'checkedAt': stamp, 'attemptedAt': stamp, 'brands': json.loads(result.stdout)}
    except (OSError, ValueError, subprocess.SubprocessError):
        return {**previous, 'status': 'error', 'attemptedAt': stamp, 'brands': previous.get('brands', [])}


def prioritize(catalog, registry):
    aliases = {
        brand_key(name): operator
        for operator, source in catalog.items() if source['kind'] == 'network'
        for name in (operator, *source.get('aliases', []))
    }
    coverage = {}
    for entry in registry.get('brands', []):
        key = brand_key(entry['brand'])
        name = aliases.get(key, entry['brand'])
        row = coverage.setdefault(brand_key(name), {
            'brand': name, 'national': 0, 'ankara': 0, 'source': aliases.get(key, ''),
        })
        row['national'] += entry['national']
        row['ankara'] += entry['ankara']
    def rank(name):
        return (not catalog[name].get('priority', False),
                -coverage.get(brand_key(name), {}).get('ankara', 0), name.casefold())
    rows = sorted(coverage.values(), key=lambda r: (-r['ankara'], -r['national'], r['brand'].casefold()))
    directory = {key: registry[key] for key in ('status', 'checkedAt', 'attemptedAt') if key in registry}
    return sorted(catalog, key=rank), {**directory, 'operators': rows}
