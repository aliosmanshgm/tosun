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
 const d=T10XApp.getData(),day=n=>TOSUNJourneyReview.localDay(Date.now()+n*86400000);
 d.settings.currentOdo=37400;
 d.maintenance={config:{startDate:day(-700),startOdo:0,intervalMonths:24,intervalKm:40000,warnDays:90,warnKm:3000},records:[]};
 d.coverage={warranties:{vehicle:{startDate:day(-1020),durationMonths:36,maxOdo:100000}}};
 d.service={visits:[{id:'v',entryDate:day(-15),exitDate:day(-14),center:'Ankara',odo:36800,status:'completed'}],issues:[{id:'a',title:'Kapı sesi',reportDate:day(-15),status:'resolved'}],followUps:[{id:'f',issueId:'a',status:'open',dueDate:day(4),description:'İş emri kopyası'}]};
 T10XApp.replaceData(d);document.querySelector('.appnav [data-tab=maintenance]').click();window.before36=JSON.stringify(T10XApp.getData())}""")
 page.wait_for_timeout(350)
 print(errors,page.inner_text('#careRows'))
 page.evaluate("document.querySelector('#care36').scrollIntoView({behavior:'instant'});scrollBy({top:-72,behavior:'instant'})")
 page.screenshot(path='/tmp/m36.png')
 assert 'Arıza çözüldü' in page.inner_text('#careRows')
 assert 'Ankara' in page.text_content('#careHistory')
 page.select_option('#carePeriod','30',timeout=3000)
 assert 'genel garantisi' not in page.inner_text('#careRows')
 with page.expect_download(timeout=4000) as dl:page.click('#care36 button',timeout=3000)
 assert 'BEGIN:VEVENT' in dl.value.path().read_text()
 assert page.evaluate("before36===JSON.stringify(T10XApp.getData())")
 assert not errors,errors
 print('OK')
