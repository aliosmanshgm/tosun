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
 page.set_viewport_size({'width':390,'height':900})
 page.evaluate("""()=>{
 const d=T10XApp.getData(),day=TOSUNJourneyReview.localDay;
 d.journeys={records:[18,20,14,21].map((soc,i)=>{
 const date=day(Date.now()-i*40*86400000);
 return {id:'test'+i,plan:{label:'Ankara → Sivrihisar',verified:i<2,reserve:15,createdAt:date,departure:date,points:[],stops:[],metrics:{arrivalSoc:20,driveKwh:40,distanceKm:200,totalMin:160,chargeMin:20,cost:240}},actual:{from:date,to:date,metrics:{arrivalSoc:soc,driveKwh:40+i*1.2,distanceKm:200,totalMin:155+i*8,chargeMin:18+i,cost:230+i*12}}}
 })};T10XApp.replaceData(d);document.querySelector('.appnav [data-tab=journeys]').click();window.before35=JSON.stringify(T10XApp.getData())}""")
 page.wait_for_timeout(400)
 assert '4 gerçekleşen' in page.inner_text('#jpBody'),(errors,page.text_content('#jpBody'))
 page.evaluate("document.querySelector('#jpCard').scrollIntoView({behavior:'instant'});scrollBy({top:-70,behavior:'instant'})")
 page.screenshot(path='/tmp/j35.png')
 page.select_option('#jpDays','90')
 assert '3 gerçekleşen' in page.inner_text('#jpBody')
 page.select_option('#jpFilter','1')
 assert '2 gerçekleşen' in page.inner_text('#jpBody')
 with page.expect_download(timeout=4000) as dl:page.click('#jpCsv',timeout=3000)
 assert 'Varış SOC' in dl.value.path().read_text()
 assert page.evaluate("before35===JSON.stringify(T10XApp.getData())")
 page.evaluate("document.body.classList.add('auth-locked')")
 page.wait_for_timeout(250)
 assert not page.text_content('#jpBody')
 assert not errors,errors
 print('OK')
