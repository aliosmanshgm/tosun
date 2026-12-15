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
 assert page.locator('#d26Grid > article').count()==7
 assert page.locator('#d26Grid').is_visible()
 assert page.locator('.d26-hero img').evaluate('(img)=>img.complete && img.naturalWidth>0')
 assert page.locator('#d26Files > button').count()==12
 assert page.locator('.appnav .tab').count()==28
 page.evaluate("""()=>{const d=T10XApp.getData();d.settings={...d.settings,ownershipStartDate:'',vehicleName:'T10X RWD V2',currentSoc:80,currentSocUpdatedAt:new Date().toISOString(),batteryUsableCapacity:84,plannerReserveSoc:15};d.trips=Array.from({length:20},(_,i)=>({id:'t'+i,date:new Date(Date.now()-(i+1)*86400000).toISOString().slice(0,10),distance:i%2?35:100,consumption:i%2?23:20,temp:i%2?0:20}));T10XApp.replaceData(d);window.before32=JSON.stringify(T10XApp.getData())}""")
 page.click('#prSummary')
 page.wait_for_timeout(250)
 print(page.locator('#prResult').inner_text())
 page.select_option('#prMode','long')
 assert '273 km' in page.locator('#prResult').inner_text()
 page.fill('#prTemp','0')
 assert 'En az 5' in page.locator('#prResult').inner_text()
 page.select_option('#prMode','short')
 assert '237 km' in page.locator('#prResult').inner_text()
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(100)
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
  if width==390:
   page.evaluate("document.querySelector('#prPanel').scrollIntoView({block:'start'});scrollBy(0,-85)")
   page.screenshot(path='/tmp/range32.png')
 page.click('#prReset')
 assert page.evaluate('JSON.stringify(T10XApp.getData())===before32')
 page.evaluate("document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(150)
 assert not page.locator('#prResult').text_content()
 assert not errors,errors
 print('PASS')
