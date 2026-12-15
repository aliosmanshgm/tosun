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
 today=page.evaluate('TOSUNTaskCenter.localToday()')
 page.evaluate("""()=>{const d=T10XApp.getData(),today=TOSUNTaskCenter.localToday();const shift=n=>{const x=new Date(today+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};d.settings={...d.settings,currentOdo:35500,trackingStartOdo:33000,currentSoc:75};d.maintenance.config={...d.maintenance.config,startDate:shift(-330),startOdo:0,intervalMonths:24,intervalKm:40000};d.maintenance.records=[];d.inspection={config:{firstDueDate:shift(25),intervalMonths:24},records:[]};d.coverage.policies=[{id:'p1',type:'traffic',company:'Test',startDate:shift(-300),endDate:shift(14),premium:1000}];d.tasks={manual:[],decisions:[],preferences:{horizonDays:30,warnKm:3000}};T10XApp.replaceData(d);window._initial=JSON.stringify(T10XApp.getData());window._initialMaintenance=JSON.stringify(T10XApp.getData().maintenance);}""")
 page.set_default_timeout(3000)
 page.evaluate("""()=>{const d=T10XApp.getData(),date=TOSUNTaskCenter.localToday();d.charges=[{id:'c42',type:'DC',energy:40,cost:390,date:date+'T00:00',odo:35400,scope:'owner_current',startSoc:25,endSoc:75}];d.settings.vehicleName='T10X RWD V2';d.settings.ownershipStartDate='2024-05-01';d.sohTests=[{id:'b42',method:'bms',measuredSoh:97.6,date,odo:35500}];d.coverage.warranties={vehicle:{startDate:'2024-05-01',durationMonths:36,maxOdo:100000},battery:{startDate:'2024-05-01',durationMonths:96,maxOdo:160000}};d.trips=Array.from({length:12},(_,i)=>({id:'t'+i,date:new Date(Date.parse(date)-i*86400000).toISOString().slice(0,10),distance:75,consumption:19.8,temp:14}));d.settings.currentSocUpdatedAt=date+'T00:10';T10XApp.replaceData(d);window.before42=JSON.stringify(T10XApp.getData())}""")
 page.set_viewport_size({'width':390,'height':1000})
 page.wait_for_timeout(200)
 print(page.text_content('#glance42'),page.text_content('#d26TaskCount'),errors)
 page.screenshot(path='/tmp/home42.png')
 assert '9,75' in page.inner_text('#glance42')
 page.click('#edit42')
 page.locator('#list42 input').nth(1).uncheck()
 page.locator('#list42 button').nth(4).click()
 page.check('#quiet42')
 page.evaluate('document.activeElement.blur()')
 page.screenshot(path='/tmp/editor42.png')
 page.click('#save42')
 assert not page.is_visible('#d26Files')
 assert not page.is_visible('#d26TaskRows')
 assert '19,8' in page.inner_text('#glance42')
 assert page.evaluate("document.querySelector('#list42 label').textContent==='Kısayollarım'")
 assert page.evaluate('before42===JSON.stringify(T10XApp.getData())')
 assert page.evaluate('d26EnergyBody.closest("article").nextElementSibling.contains(d26Files)')
 for uid in ['bob','alice']:
  page.evaluate('id=>{window._uid=id;appShell.hidden=true}',uid)
  page.wait_for_timeout(50)
  page.evaluate('appShell.hidden=false')
  page.wait_for_timeout(100)
  assert page.is_visible('#d26Files')==(uid=='bob')
 page.evaluate("()=>{const d=T10XApp.getData();d.settings.currentOdo=41000;T10XApp.replaceData(d)}")
 assert page.is_visible('#d26TaskRows') and '0 kritik' not in page.text_content('#d26TaskCount')
 for width in [320,360,390,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 page.click('#edit42');page.click('#reset42');page.click('#cancel42')
 assert not page.is_visible('#d26Files')
 page.click('#edit42');page.click('#reset42');page.click('#save42')
 assert page.is_visible('#d26Files')
 assert not errors,errors
 print('PASS')
