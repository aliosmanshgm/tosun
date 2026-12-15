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
 page=b.new_page(viewport={'width':1440,'height':1160},timezone_id='Europe/Istanbul');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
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
 page.set_viewport_size({'width':390,'height':1060})
 page.evaluate("""()=>{
 const d=T10XApp.getData(),day=n=>TOSUNJourneyReview.localDay(Date.now()-n*86400000);
 d.settings.ownershipStartOdo=0;d.settings.ownershipStartDate='2024-05-01';
 d.charges=Array.from({length:12},(_,i)=>({id:'c'+i,date:day(i*10)+'T10:00',type:i%3?'AC':'DC',startSoc:20,endSoc:80,energy:45,durationMin:i%3?250:30,stationName:i%3?'Ev':'Merkez',odo:33000-i*210,scope:'owner_current',provider:i%3?'Ev':'Örnek Enerji',cost:i%3?135:450}));
 d.tariffs={records:[TOSUNChargeTariffs.create({provider:'Örnek Tarife',type:'DC',price:9,from:day(2),checkedOn:day(2),source:'Örnek veri',confirmed:true},[],day(0))]};
 T10XApp.replaceData(d);document.querySelector('.appnav [data-tab=costs]').click();window.before38=JSON.stringify(T10XApp.getData())}""")
 page.wait_for_timeout(250)
 print(errors,page.inner_text('#savings46')[:550])
 assert not errors
 page.evaluate("savings46.scrollIntoView({behavior:'instant'});scrollBy({top:-74,behavior:'instant'})")
 page.screenshot(path='/tmp/m46.png')
 page.locator('#savings46 input').fill('50')
 for s in ['630 TL tasarruf','90 kW','1.620 TL','Örnek Tarife']:assert s in page.inner_text('#savings46'),s
 assert page.evaluate('before38===JSON.stringify(T10XApp.getData())')
 page.evaluate('appShell.hidden=true')
 page.wait_for_timeout(100)
 assert not page.text_content('#savings46')
 print('PASS')
