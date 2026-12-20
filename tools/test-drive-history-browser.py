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
 const d=T10XApp.getData();
 const dates=['2026-12-14T10:00:10+03:00','2026-12-14T11:15:11+03:00','2026-12-15T10:05:12+03:00'];
 d.settings.currentOdo=37167;d.settings.currentSoc=66;d.settings.currentSocUpdatedAt=dates[2];
 d.socSnapshots=[
  {id:'start',sessionId:'s1',date:dates[0],odo:37050,soc:75,kind:'drive_start'},
  {id:'end',sessionId:'s1',date:dates[1],odo:37100,soc:64,kind:'drive_end'},
  {id:'quick',date:dates[2],odo:37167,soc:66,temp:4.2,kind:'observation'}
 ];
 d.driveSessions=[{id:'s1',startAt:dates[0],endAt:dates[1],startOdo:37050,endOdo:37100,startSoc:75,endSoc:64,distance:50,complete:true,consumption:19.2}];
 d.trips=[{id:'link',linkedDriveId:'s1',date:'2026-12-14',startSoc:75,endSoc:64,distance:50,consumption:19.2},
 {id:'manual',date:'2026-12-13',distance:32,consumption:18.1,route:'Ankara',endSoc:0}];
 d.consumptionSnapshots=[{id:'counter',date:dates[2],odo:37167,sinceCharge:21,source:'dashboard-quick'}];
 T10XApp.replaceData(d);
 }""")
 page.locator('#d26QuickEntry').evaluate("(element)=>{if(element.tagName==='DETAILS')element.open=true;}")
 page.locator('[data-drive-history]').first.click()
 assert page.locator('#historyRows532 article').count()==3
 assert 'Bitiş 0%' in page.locator('#historyRows532 article').last.inner_text()
 page.locator('#historySearch532').fill('37167')
 assert page.locator('#historyRows532 article').count()==1
 page.locator('#historyRows532 article button').first.click()
 page.fill('#historyFields532 [name="soc"]','67.5')
 page.fill('#historyFields532 [name="odo"]','37168')
 page.click('#historyEditForm532 button[type=submit]')
 d=page.evaluate('T10XApp.getData()')
 assert d['settings']['currentSoc']==67.5 and d['settings']['currentOdo']==37168
 assert d['consumptionSnapshots'][0]['odo']==37168 and d['consumptionSnapshots'][0]['sinceCharge']==21
 assert d['socSnapshots'][2]['date'].endswith('05:12+03:00')
 page.locator('#historySearch532').fill('')
 page.select_option('#historyKind532','session')
 page.locator('#historyRows532 article button').first.click()
 page.fill('#historyFields532 [name="endSoc"]','63')
 page.fill('#historyFields532 [name="endOdo"]','37110')
 page.click('#historyEditForm532 button[type=submit]')
 d=page.evaluate('T10XApp.getData()')
 assert d['driveSessions'][0]['endSoc']==63 and d['driveSessions'][0]['distance']==60
 assert d['trips'][0]['endSoc']==63 and d['trips'][0]['distance']==60
 assert d['socSnapshots'][1]['soc']==63 and d['socSnapshots'][1]['odo']==37110
 assert d['settings']['currentSoc']==67.5
 page.select_option('#historyKind532','trip')
 page.locator('#historyRows532 article button').first.click()
 page.fill('#tripStartSoc','17')
 page.click('#tripForm button[type=submit]')
 assert page.evaluate("T10XApp.getData().trips.find(x=>x.id==='manual').startSoc")==17
 page.select_option('#historyKind532','')
 page.locator('#driveHistory532').evaluate("element=>element.scrollIntoView()")
 page.evaluate("window.scrollBy(0,-85)")
 page.screenshot(path='/tmp/drive532.png')
 assert not errors,errors
 print('OK')
