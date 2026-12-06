"""Vehicle identity and nearby station integration, real app modules, mocked auth/storage/geolocation/EPDK."""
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
 page.evaluate("""()=>{const d=T10XApp.getData();d.settings.ownershipStartDate='2025-01-01';d.settings.ownershipStartOdo=31000;d.settings.currentOdo=36540;d.sohTests=[{id:'current-soh',method:'bms',date:'2025-02-02',odo:35000,measuredSoh:98}];T10XApp.replaceData(d);window._before=T10XApp.getData();}""")
 page.locator('#d26Files [data-d26-file="registration"]').click();page.locator('#d26FileGo').click();assert page.locator('#vehicleFile').is_visible();page.locator('#viEditProfile').click();assert page.locator('#viDialog').is_visible()
 for k,v in {'brand':'Togg','model':'T10X','modelYear':'2023','plate':'PRIVATE-PLATE','vin':'WVWZZZ1JZXW000001','motorNo':'PRIVATE-MOTOR','registrationNo':'PRIVATE-DOC','firstRegistration':'2024-05-12','registrationDate':'2025-01-01','registrationOdo':'31000','equipment':'Full package'}.items():page.locator('#viInputs [name="'+k+'"]').fill(v)
 page.locator('#viForm button[type=submit]').click();assert not page.locator('#viDialog').is_visible();assert '2023' in page.locator('#viProfile').inner_text();assert 'PRIVATE-PLATE' not in page.locator('#viProfile').inner_text();assert 'PRIVATE-PLATE' not in page.locator('#d26Files').inner_text();assert 'WVWZZZ' not in page.locator('#viProfile').inner_text();assert page.locator('#viInputs input').count()==0
 page.locator('#viReveal').click();assert 'PRIVATE-PLATE' in page.locator('#viProfile').inner_text();page.locator('#viReveal').click();assert 'PRIVATE-PLATE' not in page.locator('#viProfile').inner_text()
 page.locator('#viAddReport').click();page.locator('#viInputs [name=date]').fill('2025-01-01');page.locator('#viInputs [name=odo]').fill('31000');page.locator('#viInputs [name=soh]').fill('96.5');page.locator('#viInputs [name=sohMethod]').fill('Report BMS');page.locator('#viInputs [name=reportNo]').fill('PRIVATE-REPORT');page.locator('#viInputs [name=company]').fill('Test company');page.locator('#viForm button[type=submit]').click();assert not page.locator('#viDialog').is_visible();assert '31.000 km' in page.locator('#d26VehicleFiles [data-d26-file=expert]').inner_text();assert '96,5' in page.locator('#d26VehicleFiles [data-d26-file=expert]').inner_text();assert '98,0' in page.locator('#d26CockpitMetrics').inner_text();assert 'PRIVATE-REPORT' not in page.locator('#viReports').inner_text()
 # New references are added by existing document module and remain canonical.
 page.locator('#viProfile button').filter(has_text='Belge ar').click();assert page.locator('#documents').is_visible();assert page.locator('#p5DocLink').input_value()=='registration::vehicle';assert page.locator('#p5DocKind').input_value()=='registration';page.locator('#p5DocName').fill('PRIVATE-DOC-NAME');page.locator('#p5DocUrl').fill('https://example.com/private-registration');page.locator('#p5DocSave').click();assert page.evaluate("T10XApp.getData().phase5.documents[0].linkType==='registration'")
 page.evaluate("TOSUNDashboard26UI.open('vehicleFile','viExpertise')");page.locator('#viReports details summary').click();page.locator('#viReports button').filter(has_text='Belge ar').click();assert page.locator('#p5DocLink').input_value().startswith('expertise::');page.locator('#p5DocName').fill('PRIVATE-EXPERT-DOC');page.locator('#p5DocUrl').fill('https://example.com/private-expert');page.locator('#p5DocSave').click()
 assert page.evaluate("(()=>{const a=T10XApp.getData(),b=_before;for(const k of Object.keys(b))if(!['meta','phase5','vehicleIdentity'].includes(k)&&JSON.stringify(a[k])!==JSON.stringify(b[k]))return false;return a.vehicleIdentity.reports.length===1&&a.phase5.documents.length===2})()")
 # Firebase/JSON round-trip representation (no live Firebase).
 page.evaluate("window._saved=JSON.stringify(T10XApp.getData());T10XApp.replaceData(JSON.parse(_saved));TOSUNDashboard26UI.open('vehicleFile','viIdentity')");assert '31.000 km' in page.locator('#viProfile').inner_text();assert page.locator('#viProfile a').get_attribute('href')=='https://example.com/private-registration';assert 'PRIVATE-PLATE' not in page.locator('#viProfile').inner_text()
 page.locator('#viEditProfile').click();page.locator('#viInputs [name=vin]').fill('BADVIN');page.locator('#viForm button[type=submit]').click();assert page.locator('#viDialog').is_visible();assert 'VIN' in page.locator('#viFeedback').inner_text();page.locator('#viCancel').click();assert page.evaluate('JSON.stringify(T10XApp.getData())===_saved')
 # Verify masking on lock and navigation away.
 page.locator('#viReveal').click();page.evaluate("document.getElementById('appShell').hidden=true");page.wait_for_timeout(60);assert page.locator('#viProfile').inner_text()=='';page.evaluate("document.getElementById('appShell').hidden=false");page.wait_for_timeout(60);assert 'PRIVATE-PLATE' not in page.locator('#viProfile').inner_text()
 # Mock geolocation and a current EPDK snapshot, not real location or station data.
 page.evaluate("""()=>{const row=(i,lon,extra={})=>({id:'srj/'+i,name:'Station '+i,brand:'Test',province:'ANKARA',service:'HALKA_ACIK',registrySource:'epdk-rest',location:{source:'epdk-rest',quality:'EPDK',coordinate:[lon,39.92]},sockets:[{id:'skt/'+i,type:'DC',connector:'DC_CCS',powerKw:180}],...extra});window._rows=[row(1,32.86),row(2,32.95),row(3,34),row(4,32.85,{service:'OZEL'}),row(5,32.85,{missing:true}),row(6,32.85,{location:{source:'epdk-rest',quality:'EPDK_REVIEW',coordinate:[32.85,39.92]}})];TOSUNEpdkRegistryUI.snapshot=()=>({rows:_rows,history:[]});window._geoCalls=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(yes,no)=>{_geoCalls++;window._geoYes=yes;window._geoNo=no;}}});window.dispatchEvent(new Event('tosun-epvys-changed'));TOSUNDashboard26UI.open('stationCenter','scNearSection');}""")
 page.wait_for_timeout(70);assert page.locator('#scList .sc-list-row').count()==4;assert page.evaluate('_geoCalls')==0
 page.locator('#scNearLocate').click();assert page.evaluate('_geoCalls')==1;page.evaluate('_geoYes({coords:{latitude:39.92,longitude:32.85,accuracy:15}})');assert page.locator('#scSort').input_value()=='distance';assert page.locator('#scList .sc-list-row').count()==2;assert 'Station 1' in page.locator('#scList .sc-list-row').first.inner_text();assert '0,85 km' in page.locator('#scList').inner_text();assert 'Station 6' not in page.locator('#scList').inner_text();page.locator('#scNearSection').screenshot(path='/tmp/tosun26b-near.png')
 page.locator('#scNearRadius').select_option('5');assert page.locator('#scList .sc-list-row').count()==1;page.locator('#scNearRadius').select_option('25');page.locator('#scMin').select_option('250');assert page.locator('#scList .sc-list-row').count()==0;page.locator('#scMin').select_option('120');assert page.locator('#scList .sc-list-row').count()==2
 page.locator('#scReset').click();assert page.locator('#scSort').input_value()=='distance';assert page.locator('#scList .sc-list-row').count()==2;page.locator('#scNearClear').click();assert page.locator('#scSort').input_value()=='name';page.locator('#scNearLocate').click();page.evaluate('_geoNo({code:1})');assert 'izni' in page.locator('#scNearStatus').inner_text();page.locator('#scNearSection details summary').click();page.locator('#scNearLat').fill('39.92');page.locator('#scNearLon').fill('32.85');page.locator('#scNearManual').click();assert page.locator('#scList .sc-list-row').count()==2
 page.locator('#scNearLocate').click();page.evaluate("TOSUNDashboard26UI.open('dashboard')");page.wait_for_timeout(50);page.evaluate('_geoYes({coords:{latitude:39.92,longitude:32.85,accuracy:10}})');page.evaluate("TOSUNDashboard26UI.open('stationCenter')");page.wait_for_timeout(60);assert page.locator('#scNearLat').input_value()=='';assert page.locator('#scSort').input_value()=='name';assert page.locator('#scNearClear').is_disabled();assert page.evaluate('JSON.stringify(T10XApp.getData())===_saved');assert page.evaluate('_network.length')==0
 # Mobile widths for both new screens.
 for width in [320,390,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(60);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
  page.evaluate("TOSUNDashboard26UI.open('vehicleFile','viIdentity')");page.wait_for_timeout(60);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
  if width==390:page.locator('#viIdentity').screenshot(path='/tmp/tosun26b-identity.png')
  page.evaluate("TOSUNDashboard26UI.open('stationCenter','scNearSection')");page.wait_for_timeout(60)
 assert not errors,errors
 print('PASS: identity, privacy, report, document archive, existing data, nearby permissions and local filtering, mobile layout.')
 b.close()
