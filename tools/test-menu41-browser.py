"""V4 dashboard regression, real app modules, mocked auth/local storage and network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os, json, base64
root=Path(__file__).resolve().parent.parent
source=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',source,flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
# Local page URL navigation is blocked; embed the exact repository image for visual QA.
html=html.replace('src="assets/t10x-vehicle.jpg"','src="data:image/jpeg;base64,'+base64.b64encode((root/'assets/t10x-vehicle.jpg').read_bytes()).decode()+'"')
css=re.findall(r'<link rel="stylesheet" href="([^"]+)"',source)
scripts=re.findall(r'<script(?: type="module")? src="([^"]+)"></script>',source)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000},timezone_id='Europe/Istanbul');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 for f in css: page.add_style_tag(path=str(root/f))
 page.evaluate('''()=>{window._uid='alice';window._disk=new Map();window._network=[];Object.defineProperty(window,'localStorage',{value:{getItem:k=>_disk.get(k)??null,setItem:(k,v)=>_disk.set(k,String(v)),removeItem:k=>_disk.delete(k)},configurable:true});window.TOSUNEpvysRemote={uid:()=>_uid};window.fetch=async u=>{_network.push(String(u));throw Error('Network disabled in acceptance test');};}''')
 for f in scripts:
  if f=='firebase-sync.js':continue
  try:page.add_script_tag(path=str(root/f))
  except Exception as e:raise RuntimeError(f) from e
 page.evaluate("document.getElementById('authGate').hidden=true;document.getElementById('appShell').hidden=false;document.body.classList.remove('auth-locked')")
 page.wait_for_timeout(150)
 assert not errors,errors
 page.set_default_timeout(3000)
 page.evaluate('window.orig41=JSON.stringify(T10XApp.getData())')
 for width in [320,360,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  assert page.locator('#find41').bounding_box()['width']>=43
  assert page.evaluate("document.querySelector('.brand-text strong').getBoundingClientRect().right<=find41.getBoundingClientRect().left"),width
  page.click('#find41')
  assert page.locator('#results41 .list41 button').count()==27
  assert page.evaluate('menu41.scrollWidth<=menu41.clientWidth'),width
  page.keyboard.press('Escape')
 page.set_viewport_size({'width':390,'height':890})
 page.keyboard.press('Control+k')
 page.fill('#query41','SARJ KAYDET')
 page.keyboard.press('Enter')
 page.wait_for_timeout(150)
 assert page.is_visible('#charges') and page.locator('#chargeForm').bounding_box()['y']<160
 page.click('#find41')
 page.click('[data-jump="station39"]')
 page.wait_for_timeout(150)
 assert page.input_value('#station39 select')=='favorite'
 page.click('#find41')
 page.click('[data-jump="maintenanceHub"]')
 page.click('#find41')
 page.screenshot(path='/tmp/menu41.png')
 assert 'Son açılan' in page.text_content('#results41')
 page.click('#scope41 [data-scope=energy]')
 assert not page.locator('#results41 [data-jump=service]').count()
 page.fill('#query41','xyzabc')
 assert 'bulunamadı' in page.text_content('#results41')
 page.click('#scope41 [data-scope=""]')
 page.fill('#query41','KM VE SOC')
 page.keyboard.press('ArrowDown')
 page.keyboard.press('Enter')
 assert page.evaluate('d26QuickEntry.open')
 assert page.evaluate('orig41===JSON.stringify(T10XApp.getData())')
 page.click('#find41')
 for target in ['chargeForm','d26QuickEntry','evRoute','scNearSection','station39','maintenanceHub','serviceIssueForm','tripForm','consumptionForm','economy38','sohForm','jpCard','taskRulesCard','dataIntegrityCard']:
  page.fill('#query41','')
  page.evaluate('''id=>{for (const b of document.querySelectorAll('#scope41 button')){b.click();const t=document.querySelector('[data-jump="'+id+'"]');if(t){t.click();return}}throw Error(id)}''',target)
  page.wait_for_timeout(100)
  assert page.is_visible('#'+target),target
  page.click('#find41')
 page.evaluate('document.getElementById("appShell").hidden=true')
 page.wait_for_timeout(120)
 assert not page.is_visible('#menu41') and not page.text_content('#results41')
 assert not errors,errors
 print('PASS')
