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
 page.set_default_timeout(3000)
 page.set_viewport_size({'width':390,'height':1250})
 page.evaluate("""()=>{
 Object.defineProperty(window,'sessionStorage',{value:localStorage,configurable:true});
 document.querySelector('.appnav [data-tab=evRoute]').click();
 const coordinates=[[32,39],[34,39]],start={kind:'start',coordinate:coordinates[0],label:'Ankara'},end={kind:'end',coordinate:coordinates[1],label:'Varış'};
 const row={index:0,plan:{feasible:true,totalKm:200,totalMin:150,arrivalSoc:30,roadChecked:true,route:{coordinates},stops:[{actualKm:120,station:{id:'A',name:'Örnek DC'},arrivalSoc:25,departureSoc:65}]},snapshot:{label:'Örnek yolculuk',verified:true,reserve:15,metrics:{startSoc:85},points:[start,end]}};
 TOSUNRoutePlannerUI.getContext=()=>({route:{coordinates}});
 TOSUNRoutePlannerUI.routeCurrent=TOSUNRouteEnergyUI.estimateCurrent=()=>true;
 TOSUNRoutePlannerUI.getDraftPoints=()=>[start,end];
 TOSUNChargeOptUI.getVerifiedChoices=()=>({rows:[row],selected:0});
 TOSUNGuidedPlannerUI.getWorkflowState=()=>({socConfirmed:true});
 Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:cb=>cb({coords:{latitude:39,longitude:32.8,accuracy:12}})}});
 Object.assign(row.snapshot,{label:"Ankara → Eskişehir",departure:new Date().toISOString(),createdAt:new Date().toISOString(),capacity:88,mode:"En hızlı",stops:[{id:"A",name:"Örnek DC",arrivalSoc:25,departureSoc:65,coordinate:[33,39]}],metrics:{startSoc:85,arrivalSoc:30,totalMin:150,distanceKm:200,driveKwh:40,gridKwh:45,chargeCount:1,cost:500,chargeMin:30}});
 const d=T10XApp.getData();d.journeys={records:[1,2,3].map(i=>({id:"j"+i,plan:{...row.snapshot,departure:new Date(Date.now()-86400000*i).toISOString()},actual:{from:"2026-11-01",to:"2026-11-01",metrics:{distanceKm:200,driveKwh:42,arrivalSoc:28,totalMin:155}},tracking50:{temp:14,log:[]}}))};T10XApp.replaceData(d);
 window.before49=JSON.stringify(T10XApp.getData());
 }""")
 page.wait_for_timeout(200)
 def click(label):page.locator('#live49').get_by_role('button',name=label,exact=True).click()
 click('Takibi başlat')
 click('Konumla km bul')
 page.evaluate('window.confirm=()=>true')
 page.locator('#live49 .fields47 input').last.fill('46')
 click('Ölçümü kaydet')
 page.evaluate('appShell.hidden=true')
 page.wait_for_timeout(100)
 assert page.evaluate("_disk.has('tosun-active50-alice')")
 page.evaluate("_uid='bob';appShell.hidden=false")
 page.wait_for_timeout(100)
 assert 'Ölçümler' not in page.inner_text('#live49')
 page.evaluate("appShell.hidden=true")
 page.wait_for_timeout(100)
 page.evaluate("_uid='alice';appShell.hidden=false")
 page.wait_for_timeout(150)
 click('Devam et')
 click('İstasyondayım')
 def values(soc,extra):
  page.locator('#live49 .fields47 input').last.fill(str(soc))
  page.locator('#live49 details').first.locator('summary').click()
  for i,v in enumerate(extra):page.locator('#live49 details input').nth(i).fill(str(v))
 values(66,[44,32,460])
 page.evaluate('''()=>{const a=JSON.parse(localStorage.getItem('tosun-active50-alice'));window.testStart=a.started}''')
 click('Şarj tamamlandı')
 values(28,[202,42,16])
 page.evaluate('''()=>{const real=Date.now();Date.now=()=>real+155*60000}''')
 page.evaluate("""()=>{window.alert=()=>{};window.write51=localStorage.setItem;localStorage.setItem=(k,v)=>{if(k===T10XApp.storageKey)throw Error('quota');write51(k,v)}}""")
 click('Yolculuğu tamamla')
 assert page.evaluate('T10XApp.getData().journeys.records.length===3')
 assert 'Arşiv kaydı tamamlanamadı' in page.inner_text('#live49')
 page.evaluate("localStorage.setItem=write51;appShell.hidden=true")
 page.wait_for_timeout(150)
 page.evaluate("appShell.hidden=false")
 page.wait_for_timeout(150)
 click('Arşivlemeyi yeniden dene')
 assert page.evaluate("T10XApp.getData().journeys.records.length===4&&!_disk.has('tosun-active50-alice')")
 assert not errors,errors
 print('PASS retry')
