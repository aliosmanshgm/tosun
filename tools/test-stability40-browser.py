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
 page.set_default_timeout(3500)
 page.set_viewport_size({'width':390,'height':990})
 page.evaluate("""()=>{
 const d=T10XApp.getData(),day=n=>TOSUNJourneyReview.localDay(Date.now()-n*86400000);
 d.settings.currentOdo=34000;d.settings.ownershipStartDate='2024-05-01';
 d.sohTests=[300,2,2].map((n,i)=>({id:'b'+i,date:day(n),method:'bms',measuredSoh:98-i,odo:32000+i*1000}));
 d.charges=Array.from({length:13},(_,i)=>({id:'c'+i,date:day(i*10)+'T10:00',type:i%3?'AC':'DC',startSoc:20,endSoc:80,energy:45,odo:i?34000-i*200:99000,scope:i?'owner_current':'previous_owner',cost:i===2?null:300,stationId:i%2?'ST1':''}));
 T10XApp.replaceData(d);window.before40=JSON.stringify(T10XApp.getData());
 document.querySelector('.appnav [data-tab=settings]').click()}""")
 page.wait_for_timeout(300)
 assert '2 kartı inceleyin' in page.inner_text('#integrityBadge')
 assert '34.000' in page.inner_text('#cross40')
 assert '11 / 12' in page.inner_text('#cross40')
 assert '1 çelişkili' in page.inner_text('#cross40')
 assert '%98' in page.text_content('#d26HealthBody')
 page.evaluate("document.querySelector('#dataIntegrityCard').scrollIntoView({behavior:'instant'});scrollBy({top:-72,behavior:'instant'})")
 page.screenshot(path='/tmp/m40.png')
 page.locator('#cross40 button').nth(2).click()
 assert page.is_visible('#soh') and '%98' in page.inner_text('#bat37')
 assert page.evaluate("before40===JSON.stringify(T10XApp.getData())")
 assert not errors,errors
 print('PASS')
