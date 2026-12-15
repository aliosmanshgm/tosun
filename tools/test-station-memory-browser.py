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
 page.set_default_timeout(4000)
 page.evaluate("""()=>{
 const s={id:'ŞRJ/123',name:'Örnek Dinlenme Tesisi',brand:'Örnek',province:'ANKARA',service:'HALKA_ACIK',registrySource:'epdk-rest',address:'Ankara',location:{source:'epdk-rest',quality:'EPDK',coordinate:[32.85,39.92]},apiQuality:{coordinateIssues:[],socketIssues:[]},sockets:[{id:'SKT/1',type:'DC',connector:'DC_CCS',powerKw:180}]};
 window.TOSUNEpdkRegistryUI.snapshot=()=>({rows:[s,{...s,id:'ŞRJ/456',name:'Başka İstasyon'}]});
 const d=T10XApp.getData();d.charges=[{id:'c1',date:'2026-11-01T13:45',stationId:s.id,stationName:s.name,provider:s.brand,type:'DC',energy:45,durationMin:30},{id:'c2',date:'2026-11-05T14:00',stationId:s.id,stationName:s.name,type:'DC',provider:s.brand,energy:36,durationMin:20}];
 T10XApp.replaceData(d);window.chargesBefore=JSON.stringify(T10XApp.getData().charges);
 window.dispatchEvent(new Event('tosun-epvys-changed'))}""")
 page.evaluate("document.querySelector('.appnav [data-tab=stationCenter]').click()")
 page.wait_for_timeout(200)
 print('summary',page.locator('#smTotals').inner_text(),page.locator('#scPage').inner_text(),errors,flush=True)
 page.locator('#scList button').last.click()
 page.locator('#scDetailBody button').last.click()
 page.click('#smFavorite')
 print(page.locator('#smStats').inner_text(),errors,flush=True)
 page.select_option('#smCharge','c1')
 page.fill('#smWait','0');page.select_option('#smAccess','easy');page.check('#smFeatures input[value=wc]')
 page.fill('#smNote','Giriş sağda.');page.click('#smSave')
 page.select_option('#smOutcome','failure');page.fill('#smDate','2026-11-11T11:30')
 page.select_option('#smReason','busy');page.fill('#smWait','12');page.click('#smSave')
 print(page.locator('#smStats').inner_text(),errors,flush=True)
 assert '97,2 kW' in page.locator('#smStats').inner_text()
 assert '6 dk' in page.locator('#smStats').inner_text()
 assert '2 / 3' in page.locator('#smStats').inner_text()
 for w in [320,390,430,768,1440]:
  page.set_viewport_size({'width':w,'height':900});page.wait_for_timeout(80)
  assert page.evaluate("document.querySelector('#smDialog').scrollWidth<=document.querySelector('#smDialog').clientWidth+1")
  if w==390:page.screenshot(path='/tmp/station33.png')
 page.locator('#smHistory button').first.click();page.fill('#smWait','16');page.click('#smSave')
 assert '8 dk' in page.locator('#smStats').inner_text()
 page.once('dialog',lambda d:d.accept());page.locator('#smHistory button').nth(1).click()
 assert '2 / 2' in page.locator('#smStats').inner_text()
 page.click('#smClose');page.select_option('#smFilter','favorite')
 assert page.locator('#scList button').count()==1
 page.evaluate('''()=>{const saved=JSON.parse(JSON.stringify(T10XApp.getData()));T10XApp.replaceData(saved)}''')
 page.click('#smOpen')
 assert 'Giriş sağda.' in page.locator('#smHistory').inner_text()
 assert page.evaluate("JSON.stringify(T10XApp.getData().charges)===chargesBefore")
 page.evaluate("document.querySelector('#appShell').hidden=true")
 page.wait_for_timeout(100)
 assert not page.locator('#smDialog').is_visible() and not page.locator('#smHistory').text_content()
 assert not errors,errors
 print('PASS')
