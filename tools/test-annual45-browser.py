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
 page.set_viewport_size({'width':390,'height':1010})
 page.evaluate("""()=>{
 const d=T10XApp.getData();d.settings={...d.settings,ownershipStartDate:'2024-05-01',ownershipStartOdo:2000,currentOdo:35500};
 d.charges=Array.from({length:33},(_,i)=>({id:'c'+i,date:'2026-'+String(Math.floor(i/3)+1).padStart(2,'0')+'-'+['01','10','20'][i%3]+'T12:00',type:i%3?'AC':'DC',energy:40,cost:i%3?140:400,odo:21000+i*420,scope:'owner_current',startSoc:20,endSoc:80}));
 d.trips=d.charges.map((c,i)=>({id:'t'+i,date:c.date.slice(0,10),distance:130+i,consumption:[24,22,20,18,17,16,17,19,20,22,25][Math.floor(i/3)]}));
 d.sohTests=[{id:'a',method:'bms',measuredSoh:98.2,date:'2026-01-10',odo:21000},{id:'b',method:'bms',measuredSoh:97.1,date:'2026-11-10',odo:34000}];
 T10XApp.replaceData(d);window.before45=JSON.stringify(T10XApp.getData());document.querySelector('.appnav [data-tab=reports]').click()}""")
 page.wait_for_timeout(300)
 print(errors,page.text_content('#notice45'),page.inner_text('#body45')[:260])
 page.select_option('#year45','2026')
 page.evaluate("annual45.scrollIntoView({behavior:'instant',block:'start'});scrollBy({top:-75,behavior:'instant'})")
 page.screenshot(path='/tmp/annual45.png')
 for id,ext in [('xls45','xlsx'),('pdf45','pdf')]:
  with page.expect_download(timeout=6000) as dl:page.click('#'+id)
  dl.value.save_as('/tmp/a45.'+ext)
 page.select_option('#year45','2025')
 assert '13.440' not in page.inner_text('#body45')
 assert page.evaluate('before45===JSON.stringify(T10XApp.getData())')
 page.evaluate('appShell.hidden=true')
 page.wait_for_timeout(150)
 assert not page.text_content('#body45') and not errors,errors
 print('PASS')
