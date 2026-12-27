"""Extract only identifiable energy rates from official tariff pages."""
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPException
import re
from urllib.parse import urlsplit

NUMBER = r'\d{1,4}[.,]\d{2,4}'
AMOUNTS = rf'({NUMBER})(?:\s*(?:TRY|TL|₺)?\s*[-–—]\s*({NUMBER}))?'
UNIT = r'(?:TRY|TL|₺)?\s*/?\s*kWh\b'
TARIFF = r'(?:şarj|ünite|tarife|chargers?|normal|hızlı|standart|güncel birim fiyat|cost per kWh|\.\s*)'
GENERAL = r'(?:genel|standart|normal)'
SECTION_MARK = re.compile(r'\b(?:kampanyalı|indirimli|özel fiyatlar|işgaliye bedeli|rezervasyon ücreti)\b',re.I)

def matches(text, pattern):
    return re.search(pattern,text,re.I)

def price_pair(m):
    if not m:
        return None
    lo = float(m[1].replace(',','.'))
    hi = float((m[2] or m[1]).replace(',','.'))
    return [lo,hi] if 0 < lo <= hi <= 1000 else None

def type_rate(text, kind):
    # Headings can contain adjacent label fragments from semantic HTML blocks.
    pattern = rf'\b{kind}\b\s*(?:{TARIFF}\s*[:·-]?\s*){{0,8}}(?:₺\s*)?{AMOUNTS}\s*{UNIT}'
    return price_pair(matches(text,pattern))

def rates_for(operator,text):
    if operator=='En Yakıt':
        rate=price_pair(matches(text,rf'tamamı\s+DC\s+hızlı\s+şarj\s+cihazlarından\s+oluşan\s+ağımızda,?\s+{AMOUNTS}\s*{UNIT}'))
        return {'DC':rate} if rate else {}
    if operator=='GIOEV':
        rates={}
        for kind in ('AC','DC'):
            # A campaign card can contain a different value before the standard line.
            part=matches(text,rf'\b{kind}\b[^\d]{{0,65}}(?:{NUMBER}[^\w]{{0,8}})?[^\n]{{0,140}}?standart tarife\s+{AMOUNTS}\s*{UNIT}')
            if result:=price_pair(part): rates[kind]=result
        return rates
    if operator in ('POWERŞARJ','Eşarj','Otopriz'):
        # Listing seasonal prices as base would distort route estimates.
        return {kind:rate for kind in ('AC','DC')
                if (rate:=price_pair(matches(text,rf'\b{kind}\b\s+{GENERAL}\s+(?:tarife\s+)?{AMOUNTS}\s*{UNIT}')))}
    rates={}
    text=SECTION_MARK.split(text,maxsplit=1)[0]
    for kind in ('AC','DC'):
        rate=type_rate(text,kind)
        if not rate and operator=='Trugo':
            rate=price_pair(matches(text,rf'(?:for\s+)?\b{kind}\b\s+chargers\s+cost per kWh\s+{AMOUNTS}\s*TRY'))
        if rate:
            rates[kind]=rate
    return rates

def collect_rates(catalog, previous, stamp, fetch, parse):
    def one(config):
        operator,url=config['operator'],config['url']
        try:
            host=urlsplit(url).hostname.removeprefix('www.')
            page=parse(fetch(url,host))
            # Skip repeated wrapper fragments when the parser also captured individual tags.
            blocks=[value for tag,value in page.blocks if tag not in ('a','div','span')]
            rates=rates_for(operator,' '.join(dict.fromkeys(blocks or [v for _,v in page.blocks])))
            if not rates:
                rates=rates_for(operator,' '.join(dict.fromkeys(v for _,v in page.blocks)))
            status='ok' if rates else 'unknown'
        except (OSError,ValueError,HTTPException):
            status,rates='error',{}
        old=next((entry for entry in previous if entry['operator']==operator),{})
        merged={**(old.get('rates') or {
            kind:{'value':value,'checkedOn':catalog['checkedOn'],'previous':None,'from':config.get('from','')}
            for kind,value in config['rates'].items()
        })}
        for kind,value in rates.items():
            prior=merged.get(kind,{})
            changed=bool(prior and value!=prior['value'])
            merged[kind]={'value':value,'checkedOn':stamp[:10],
                          'previous':prior['value'] if changed else prior.get('previous'),
                          'from':prior.get('from','') if prior.get('value')==value else ''}
        return {'operator':operator,'status':status,'observed':list(rates),'rates':merged}
    with ThreadPoolExecutor(max_workers=6) as executor:
        return list(executor.map(one,catalog['operators']))
