"""Read campaign rows from photos returned by Instagram Business Discovery."""
from hashlib import sha256
from http.client import HTTPException
import json
import os
import re
import shutil
import subprocess
import unicodedata
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

MAX_IMAGE = 8_000_000
MAX_SLIDES = 8
MAX_ROWS = 12
FORMAT_VERSION = 1
NUMBER = r'\d{1,3}(?:[.,]\d{1,4})?'
PERCENT = re.compile(rf'%\s*({NUMBER})(?![\d.,])|(?<![\d.,])({NUMBER})\s*%', re.I)
PRICE = re.compile(rf'(?<![\d.,])(?:₺\s*({NUMBER})|({NUMBER})\s*(?:tl|₺))\s*/\s*kw\s*h\b', re.I)
TYPE = re.compile(r'\b(AC|DC)\b', re.I)
MONEY_OFF = re.compile(r'\bindirim\b', re.I)
NOT_PRICE = re.compile(r'\b(?:iade|puan|kazan|kazanım|nakit|cashback|hediye|bonus|tavan|maksimum|limit)\w*\b', re.I)
BASE_RATE = re.compile(r'\b(?:normal|önceki|liste fiyatı|eski fiyat|yerine|başlayan)\b', re.I)
UPPER_BOUND = re.compile(r'\b(?:varan|en fazla|azami)\b', re.I)
VOLUME = re.compile(r'\w')
CONDITION = re.compile(
    r'özel|geçerli|istasyon|soket|ödeme|uygulama|kupon|kod|üyeli|müşteri|kart|'
    r'saat|katılım|hariç|dahil|ile sınırlı|otomatik|autocharge|en az|en fazla|\bkWh\b',
    re.I,
)
ALIASES = {
    'Trugo': ('trugo',), 'wat mobilite': ('wat mobilite',),
    'Otopriz': ('otopriz',), 'Zes': ('zes',), 'Aksa Şarj': ('aksa sarj',),
    'Lumicle': ('lumicle',), 'Oncharge': ('oncharge', 'on charge'),
    'GIOEV': ('gio ev', 'gioev'), 'POWERŞARJ': ('powersarj', 'power sarj'),
    'Eşarj': ('esarj', 'e sarj'), 'En Yakıt': ('en yakit', 'enyakit'),
    'Voltrun': ('voltrun',),
}
BRAND = re.compile(r'(?<!\w)(?:' + '|'.join(re.escape(name) for names in ALIASES.values()
                                         for name in names) + r')(?!\w)')
BRAND_OPERATORS = {name: operator for operator, names in ALIASES.items() for name in names}


def fold(value):
    normalized = unicodedata.normalize('NFKD', value.casefold().replace('ı', 'i'))
    return ''.join(character for character in normalized if not unicodedata.combining(character))


def media_rows(text, operator, slide, dates):
    lines = [' '.join(line.split())[:320] for line in text.splitlines() if VOLUME.search(line)]
    page_text = ' '.join(lines)[:4000]
    page_dates = dates(page_text)
    rows = []
    active_operator = operator
    for index, line in enumerate(lines):
        brands = set(BRAND_OPERATORS[m[0]] for m in BRAND.finditer(fold(line)))
        if len(brands) == 1:
            active_operator = next(iter(brands))
        elif brands:
            active_operator = ''
        matches = sorted((*PERCENT.finditer(line), *PRICE.finditer(line)), key=lambda m: m.start())
        if not matches:
            continue
        if len(brands) > 1:
            # Keep the text visible, without pairing brand and value across columns.
            rows.append(dict(operator='', kind='', method='', unit='', value=None, slide=slide,
                             start='', end='', evidence=line, conditions=''))
            continue
        row_dates = dates(line)
        start, end = row_dates if any(row_dates) else page_dates
        previous = lines[index - 1] if index else ''
        following = lines[index + 1] if index + 1 < len(lines) else ''
        # Only associate adjacent conditions without a second offer or operator.
        conditions = [neighbor for neighbor in (previous, following)
                      if CONDITION.search(neighbor) and not BRAND.search(fold(neighbor))
                      and not (PERCENT.search(neighbor) or PRICE.search(neighbor))]
        types = list(TYPE.finditer(line))
        for match in matches:
            left = max((m.end() for m in matches if m.end() <= match.start()), default=0)
            local_types = {m[1].upper() for m in types if left <= m.start() < match.start()}
            kind = next(iter(local_types)) if len(local_types) == 1 else ''
            if not kind and len(matches) == 1 and len(types) == 1:
                kind = types[0][1].upper()
            raw_value = next(group for group in match.groups() if group is not None)
            value = float(raw_value.replace(',', '.'))
            unit = '%' if match.re is PERCENT else 'TL/kWh'
            method = 'percent' if match.re is PERCENT else 'amount' if MONEY_OFF.search(line) else 'fixed'
            if not 0 <= value <= (100 if unit == '%' else 1000):
                value, unit, method = None, '', ''
            if (NOT_PRICE.search(line) or UPPER_BOUND.search(line) or unit == '%' and value == 0
                    or unit == 'TL/kWh' and BASE_RATE.search(line)
                    or method == 'amount' and len(matches) > 1 and PERCENT.search(line)
                    or match.re is PRICE and len(matches) > 1 and not kind):
                method = ''
            row = dict(operator=active_operator, kind=kind, method=method, unit=unit, value=value,
                       start=start, end=end, slide=slide, evidence=line,
                       conditions=' · '.join(dict.fromkeys(conditions))[:320])
            if row not in rows:
                rows.append(row)
    return rows[:MAX_ROWS]


class NoMediaRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def download_image(url):
    parts = urlsplit(url)
    host = parts.hostname or ''
    if (parts.scheme != 'https' or parts.username or parts.password or parts.port not in (None, 443)
            or not host.endswith(('.cdninstagram.com', '.fbcdn.net'))):
        raise ValueError('Instagram medya adresi bekleniyor')
    request = Request(url, headers={'Accept': 'image/jpeg,image/png,image/webp'})
    with build_opener(NoMediaRedirect()).open(request, timeout=8) as response:
        if response.headers.get_content_type() not in ('image/jpeg', 'image/png', 'image/webp'):
            raise ValueError('Desteklenmeyen görsel türü')
        data = response.read(MAX_IMAGE + 1)
    if not data or len(data) > MAX_IMAGE:
        raise ValueError('Görsel boyutu sınır dışında')
    return data


def recognize(data):
    result = subprocess.run(
        ['tesseract', 'stdin', 'stdout', '-l', 'tur+eng', '--psm', '6',
         '-c', 'preserve_interword_spaces=1'],
        input=data, capture_output=True, timeout=12, check=True,
        env={**os.environ, 'OMP_THREAD_LIMIT': '1'},
    )
    return result.stdout.decode('utf-8', errors='replace')[:12000]


def image_ocr_available():
    if shutil.which('tesseract') is None:
        return False
    try:
        languages = subprocess.run(['tesseract', '--list-langs'], capture_output=True,
                                   text=True, check=True, timeout=5).stdout.splitlines()
    except (OSError, subprocess.SubprocessError):
        return False
    return {'tur', 'eng'}.issubset(languages)


def analyze_post(post, operator, dates, previous=None, ocr=recognize, download=download_image):
    media_type = post.get('media_type')
    if media_type not in ('IMAGE', 'CAROUSEL_ALBUM'):
        return None
    carousel = post.get('children') if isinstance(post.get('children'), dict) else {}
    assets = carousel.get('data') if isinstance(carousel.get('data'), list) else []
    photos = [(i, item) for i, item in enumerate(assets, 1)
              if isinstance(item, dict) and item.get('media_type') == 'IMAGE'] if media_type == 'CAROUSEL_ALBUM' else [(1, post)]
    key = sha256(json.dumps([FORMAT_VERSION, operator, post.get('id'),
                             [(i, item.get('id'), bool(item.get('media_url'))) for i, item in photos]],
                            ensure_ascii=False).encode()).hexdigest()
    if previous and previous.get('key') == key and previous.get('status') == 'ok':
        return previous
    complete = bool(photos) or bool(assets)
    paging = carousel.get('paging')
    complete = complete and len(photos) <= MAX_SLIDES and not (isinstance(paging, dict) and paging.get('next'))
    checked = 0
    rows = []
    for slide, item in photos[:MAX_SLIDES]:
        try:
            url = item.get('media_url')
            if not isinstance(url, str) or not url:
                raise ValueError('Görsel adresi bulunamadı')
            extracted = ocr(download(url))
        except (OSError, ValueError, HTTPException, subprocess.SubprocessError):
            complete = False
            continue
        checked += 1
        rows.extend(media_rows(extracted, operator, slide, dates))
    status = 'ok' if complete else 'partial' if checked else 'unavailable'
    return dict(key=key, status=status, rows=list(rows[:MAX_ROWS]))
