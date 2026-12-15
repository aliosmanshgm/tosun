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
 const d=T10XApp.getData();d.charges=[{id:'c1',date:'2026-11-01T13:45',stationId:s.id,stationName:s.name,provider:s.brand,type:'DC',energy:45,cost:450,durationMin:30},{id:'c2',date:'2026-11-05T14:00',stationId:s.id,stationName:s.name,type:'DC',provider:s.brand,energy:36,cost:342,durationMin:20}];
 d.stationMemory={favorites:[],visits:[{id:'v',stationId:s.id,name:s.name,at:'2026-11-09T11:30',reason:'busy',wait:8}]};d.charges.push({...d.charges[0],id:'c3',stationId:'ŞRJ/456',stationName:'Başka İstasyon',type:'AC',durationMin:150,cost:315}); T10XApp.replaceData(d);window.chargesBefore=JSON.stringify(T10XApp.getData().charges);
 window.dispatchEvent(new Event('tosun-epvys-changed'))}""")
 page.evaluate("document.querySelector('.appnav [data-tab=stationCenter]').click()")
 page.wait_for_timeout(200)
 page.set_viewport_size({'width':390,'height':990})
 print(errors,page.inner_text('#station39')[:230])
 page.locator('.st39Head button').first.click()
 page.wait_for_timeout(200)
 assert '39.92%2C32.85' in page.locator('.st39Actions a').first.get_attribute('href')
 assert '9,78' in page.inner_text('#station39')
 page.evaluate("document.querySelector('#station39').scrollIntoView({behavior:'instant'});scrollBy({top:-70,behavior:'instant'})")
 page.screenshot(path='/tmp/m39.png')
 for mode in ['favorite','failed']:
  page.select_option('#station39 select',mode)
  assert page.locator('.st39Card').count()==1
 page.click('#station39 .st39Actions button')
 assert '792' in page.inner_text('#smStats')
 assert page.evaluate("JSON.stringify(T10XApp.getData().charges)===chargesBefore")
 page.evaluate("document.querySelector('#appShell').hidden=true")
 page.wait_for_timeout(150)
 assert not page.text_content('#station39')
 assert not errors,errors
 print('OK')
