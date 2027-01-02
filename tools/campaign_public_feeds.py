"""Read the public data used by the Zes and Shell campaign pages."""

from html import escape
from html.parser import HTMLParser
import re

ZES_CAMPAIGNS = 'https://zes.net/Campaign/GetCampaigns'
ZES_PAGE_LIMIT = 2
SHELL_CAMPAIGNS = 'https://www.shell.com.tr/suruculer/shellden-avantajli-kampanyalar.model.json'


class ZesPageCount(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.pages = 1
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        value = attrs.get('value', '')
        if tag == 'input' and (attrs.get('id', '').lower() == 'total-pages' or
                               attrs.get('name', '').lower() == 'totalpages') and value.isdigit():
            self.pages = max(1, int(value))


def zes_active_pages(fetch):
    def load(page):
        return fetch(ZES_CAMPAIGNS, 'zes.net', payload={
            'Page': page, 'DataCount': 8, 'GetAll': False, 'IsEnabled': True, 'Type': 1,
        })
    first = load(1)
    count = ZesPageCount(first).pages
    pages = [first]
    for page in range(2, min(count, ZES_PAGE_LIMIT) + 1):
        pages.append(load(page))
    return '\n'.join(pages), count > ZES_PAGE_LIMIT


def shell_models(payload):
    if not isinstance(payload, dict) or not isinstance(payload.get('children'), list):
        raise ValueError('Shell model yapısı tanınmadı.')
    pending = [payload]
    while pending:
        node = pending.pop()
        if not isinstance(node, dict):
            continue
        model = node.get('model')
        if isinstance(model, dict):
            yield model
        children = node.get('children')
        if isinstance(children, list):
            pending.extend(reversed(children))


def shell_listing(payload):
    anchors = {}
    for model in shell_models(payload):
        title = model.get('title')
        source = model.get('links')
        if not isinstance(title, str) or not isinstance(source, list):
            continue
        if not re.search(r'shell recharge|elektrikli.*şarj', title, re.I):
            continue
        for link in source:
            value = link.get('value') if isinstance(link, dict) else None
            if isinstance(value, str) and value.startswith(('https://www.shell.com.tr/', '/suruculer/')):
                anchors.setdefault(value, title)
    if not anchors:
        raise ValueError('Shell şarj duyurusu ayrıştırılamadı.')
    return '\n'.join(f'<a href="{escape(url, quote=True)}">{escape(title)}</a>' for url,title in anchors.items())


def shell_detail(payload):
    title = payload.get('model', {}).get('title') if isinstance(payload, dict) else None
    fragments = []
    for model in shell_models(payload):
        value = model.get('text')
        # The plain-text SEO teaser can retain a superseded amount.
        if isinstance(value, str) and re.match(r'\s*<(?:p|h[1-6]|ul|ol)\b', value, re.I):
            fragments.append(value)
    if not isinstance(title, str) or not fragments:
        raise ValueError('Shell kampanya koşulu ayrıştırılamadı.')
    return f'<h1>{escape(title)}</h1>' + '\n'.join(dict.fromkeys(fragments))
