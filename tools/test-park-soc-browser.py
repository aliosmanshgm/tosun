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
 page.set_viewport_size({'width':390,'height':960})
 page.evaluate("""()=>{
 const db=T10XApp.getData();
 Object.assign(db.settings,{ownershipStartOdo:100,ownershipStartDate:'2026-12-01',currentOdo:37160,currentSoc:41,currentSocUpdatedAt:'2026-12-12T12:00:00+03:00',consumptionCounterConfirmed:true,referenceCapacity:88});
 db.activeDrive=null;db.driveSessions=[];db.trips=[];
 db.charges=[{id:'c',date:'2026-12-12T07:00',odo:36900,durationMin:30,startSoc:20,endSoc:80,type:'AC'}];
 db.socSnapshots=[
  {id:'a',date:'2026-12-12T08:00',odo:37000,soc:66,kind:'observation'},
  {id:'b',date:'2026-12-12T08:40',odo:37000,soc:63,kind:'observation'},
  {id:'c',date:'2026-12-12T12:00',odo:37160,soc:41,kind:'observation'}];
 db.consumptionSnapshots=[{date:'2026-12-12T08:00',odo:37000,sinceCharge:13},{date:'2026-12-12T12:00',odo:37160,sinceCharge:12}];
 T10XApp.replaceData(db);
 document.querySelector('#d26QuickEntry').open=true;
 }""")
 page.locator('[data-drive-history="park"]').click()
 box=page.locator('.history-park552')
 assert box.count()==1 and '40 dk' in box.inner_text() and '−3 puan' in box.inner_text()
 box.locator('select').select_option('climate')
 assert page.evaluate("T10XApp.getData().socSnapshots.find(x=>x.id==='b').parkSocAnnotation.cause")=='climate'
 assert page.evaluate("T10XApp.getData().socSnapshots.find(x=>x.id==='b').soc")==63
 page.evaluate("document.querySelector('#driveHistory532').scrollIntoView();scrollBy(0,-78)")
 page.screenshot(path='/tmp/tosun552-park.png')
 page.evaluate("document.querySelector('.appnav [data-tab=soh]').click()")
 detail=page.locator('#cap53 > details').filter(has=page.get_by_text('Şarj çevrimleri ve ara okumalar',exact=True))
 detail.locator(':scope > summary').click()
 detail.locator('details summary').first.click()
 assert 'Kabin iklimlendirmesi' in detail.inner_text()
 assert 'Rota önerisi beklemede' in page.inner_text('#cap53')
 page.evaluate("document.querySelector('.appnav [data-tab=evRoute]').click()")
 page.wait_for_function("document.getElementById('parkLatestSoc552').textContent.includes('%41')")
 page.fill('#evStartSoc','66')
 page.check('#guidedSocConfirmed')
 page.locator('#parkUseLatest552').click()
 assert page.input_value('#evStartSoc')=='41'
 assert not page.is_checked('#guidedSocConfirmed')
 page.fill('#evStartSoc','50')
 page.evaluate("T10XApp.updateData(d=>{d.settings.currentSoc=39;d.settings.currentSocUpdatedAt='2026-12-13T11:00:00+03:00'})")
 page.wait_for_function("document.getElementById('parkLatestSoc552').textContent.includes('%39')")
 assert page.input_value('#evStartSoc')=='50'
 assert not errors,errors
 print('OK')
