"""Final release: legacy missing SOC, hidden rendering, data and navigation preservation."""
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

 # Actual UI with test-only local storage and no external requests.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('apiTomTomKey').value='test-secret-265';$('apiTomTomConsent').checked=true;$('apiTomTomRemember').checked=true;$('apiTomTomEnable').click();}""")
 assert page.evaluate("TOSUNApiServices.getTomTomKey()==='test-secret-265'&&_disk.get('tosun_api_tomtom_key_v1')==='test-secret-265'&& !JSON.stringify(T10XApp.getData()).includes('test-secret-265')")
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(100)
 assert page.evaluate("TOSUNApiServices.getTomTomKey()===''&&_disk.has('tosun_api_tomtom_key_v1')")
 page.evaluate("document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false")
 page.wait_for_timeout(120)
 assert page.evaluate("TOSUNApiServices.getTomTomKey()==='test-secret-265'&&document.getElementById('apiTomTomConsent').checked&&document.getElementById('apiTomTomRemember').checked")
 page.evaluate("document.getElementById('apiTomTomDisable').click()")
 assert page.evaluate("TOSUNApiServices.getTomTomKey()===''&&!_disk.has('tosun_api_tomtom_key_v1')")
 assert page.evaluate("_network.length===0")
 page.evaluate("""()=>{const d=T10XApp.getData();d.service={issues:[{id:'case1',title:'Test issue',status:'open',stage:'reported',reportDate:'2026-01-01'}],visits:[{id:'visit1',center:'Test service',entryDate:'2026-02-01',status:'closed'}],visitIssues:[{id:'link1',issueId:'case1',visitId:'visit1',outcome:'continuing',decidedDate:'2026-02-01'}],partOrders:[{id:'part1',issueId:'case1',status:'waiting',requestDate:'2026-02-01',description:'Part'}]};T10XApp.replaceData(d);TOSUNDashboard26UI.open('service');T10XServiceBoardUI.showView('dosya');T10XServiceWorkflowUI.openCase('case1');}""")
 assert page.locator('#svFlowDetail').is_visible()
 assert 'Test service' in page.locator('#svFlowDetail').inner_text()
 page.on('dialog',lambda d:d.accept())
 page.evaluate("""()=>{document.getElementById('svcLifeStatus').value='resolved';document.getElementById('svcLifeNote').value='Fixed';document.querySelector('[data-svc-lifecycle]').click();}""")
 assert page.evaluate("T10XApp.getData().service.issues[0].status==='resolved'&&T10XApp.getData().service.partOrders[0].status==='waiting'&&T10XApp.getData().service.interactions[0].lifecycleStatus==='resolved'")
 assert 'Fixed' in page.locator('#svFlowDetail').inner_text()
 page.evaluate("""()=>{document.getElementById('svcLifeStatus').value='open';document.getElementById('svcLifeNote').value='Again';document.querySelector('[data-svc-lifecycle]').click();}""")
 assert page.evaluate("T10XApp.getData().service.issues[0].status==='open'&&T10XApp.getData().service.interactions.length===2")
 # v0.26.8+ shared GPS controller: device and map transport mocked, UI real.
 page.evaluate("""()=>{Object.defineProperty(window,'isSecureContext',{value:true});window._cleared=[];window._watchCount=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition:(ok,err)=>{window._watchCount++;window._gpsOk=ok;window._gpsErr=err;return 123;},clearWatch:id=>_cleared.push(id)}});class Marker{constructor(){window._marker=this;}setLngLat(p){this.p=p;return this;}addTo(m){this.map=m;return this;}remove(){this.removed=true;}}class MockMap{constructor(){window._map=this;this.controls=[];}addControl(c){this.controls.push(c);}on(){}resize(){}remove(){this.removed=true;}getZoom(){return 5;}easeTo(o){this.center=o.center;}}window.maplibregl={Map:MockMap,NavigationControl:class{},Marker};TOSUNDashboard26UI.open('evRoute');document.getElementById('evRoute').classList.add('active');document.getElementById('evMapLocate').click();}""")
 page.wait_for_function("()=>typeof window._gpsOk==='function'",timeout=6000)
 page.evaluate("_gpsOk({coords:{accuracy:16,longitude:32,latitude:39}})")
 assert '16 m' in page.locator('#evMapLocationStatus').inner_text()
 assert page.evaluate("_marker.p.join(',')==='32,39'")
 page.evaluate("document.getElementById('evMapLocateStop').click()")
 assert page.evaluate("_marker.removed&&_cleared.includes(123)")
 page.evaluate("document.getElementById('evMapLocate').click()")
 page.wait_for_function("window._watchCount===2")
 page.evaluate("_gpsErr({code:1})")
 assert 'izni' in page.locator('#evMapLocationStatus').inner_text()
 page.evaluate("document.getElementById('evCloseMap').click()")
 assert page.evaluate("_map.removed&&document.getElementById('evMap').hidden")
 assert not errors,errors
 print('PASS v0.26.5 browser: credential consent/remember/lock/restore/delete, service dossier close/reopen and retained dependency, shared GPS watch/status/close (mocked MapLibre/device).')
 b.close()
