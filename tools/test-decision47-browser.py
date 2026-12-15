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
 const s={id:'ŞRJ/123',name:'Doğu Park',brand:'Örnek',province:'ANKARA',service:'HALKA_ACIK',registrySource:'epdk-rest',address:'Ankara',location:{source:'epdk-rest',quality:'EPDK',coordinate:[32.85,39.92]},apiQuality:{coordinateIssues:[],socketIssues:[]},sockets:[{id:'SKT/1',type:'DC',connector:'DC_CCS',powerKw:180}]};
 window.TOSUNEpdkRegistryUI.snapshot=()=>({rows:[s,{...s,id:'ŞRJ/456',name:'Batı Park',brand:'Batı'}]});
 const d=T10XApp.getData(),day=TOSUNJourneyReview.localDay(Date.now());
 d.charges=[{id:'a',date:day,stationId:s.id,type:'DC',durationMin:60,energy:60,cost:600}];
 d.tariffs={records:['Örnek','Batı'].map((provider,i)=>TOSUNChargeTariffs.create({provider,type:'DC',price:10+i,from:day,checkedOn:day,source:'Test',confirmed:true},[],day))};
 T10XApp.replaceData(d);window.before47=JSON.stringify(T10XApp.getData());
 document.querySelector('#find41').click()}""")
 page.set_viewport_size({'width':390,'height':1190})
 page.fill('#query41','sapma')
 page.click('[data-jump=decision47]')
 page.wait_for_timeout(200)
 print(errors,page.inner_text('#decision47')[:130])
 for name,km in [('Doğu','10'),('Batı','0')]:
  page.fill('#decision47 input[type=search]',name)
  page.locator('.list47 button').first.click()
  page.locator('.candidate47').last.locator('input').first.fill(km)
 page.evaluate("decision47.scrollIntoView({behavior:'instant'});scrollBy({top:-75,behavior:'instant'})")
 print(errors,page.inner_text('#decision47')[225:680])
 page.screenshot(path='/tmp/m47.png')
 assert '420 TL' in page.inner_text('.wins47') and '440 TL' in page.inner_text('.wins47')
 page.locator('.candidate47').first.locator('input').first.fill('25')
 assert page.inner_text('.wins47').count('Batı Park')==3
 page.locator('.candidate47 button').first.click()
 assert page.locator('.wins47').count()==0
 assert page.evaluate('before47===JSON.stringify(T10XApp.getData())')
 page.evaluate('appShell.hidden=true')
 page.wait_for_timeout(100)
 assert not page.text_content('#decision47') and not errors,errors
 print('PASS')
