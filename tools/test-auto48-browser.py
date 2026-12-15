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
 page.set_default_timeout(3500)
 page.set_viewport_size({'width':390,'height':1320})
 page.evaluate("""()=>{
 document.querySelector('.appnav [data-tab=evRoute]').click();
 const d=T10XApp.getData();d.charges=[];d.stationMemory={visits:[]};
 for(let i=1;i<=3;i++){d.charges.push({id:String(i),stationId:'A',type:'DC',date:'2026-11-0'+i+'T10:00',durationMin:40,energy:40});d.stationMemory.visits.push({id:'v'+i,stationId:'A',chargeId:String(i),wait:10});}
 d.stationMemory.visits.push({id:'f',stationId:'A',reason:'busy',at:'2026-11-04T10:00',wait:10});
 d.trips=Array.from({length:10},(_,i)=>({id:'t'+i,date:new Date(Date.now()-(i+1)*86400000).toISOString().slice(0,10),distance:100,consumption:19,temp:20,roadClass:"intercity",averageSpeedKmh:95}));
 T10XApp.replaceData(d);
 window.saved34=JSON.stringify(T10XApp.getData());
 const w={status:'stable',coverage:1};
 function row(i,id,t){return {index:i,label:i?'Dengeli':'En hızlı',reason:'',plan:{totalMin:t,totalKm:i?407:402,detourKm:i?7:2,cost:i?500:600,feasible:true,roadChecked:true,dynamicWeather:w,arrivalSoc:25,stops:[{station:{id,name:'Örnek istasyon '+id},arrivalSoc:30,departureSoc:75,gridKwh:40,chargeMin:24}],legs:[{distanceKm:200,kwh:40,arrivalSoc:30},{distanceKm:200,kwh:40,arrivalSoc:25}]},snapshot:{metrics:{startSoc:80,arrivalSoc:25,chargeCount:1},capacity:80,reserve:15,destinationTarget:20,arrivalTolerance:5,verified:true,weatherCoverage:1,dynamicWeather:w}};}
 window.fixture={rows:[row(0,'A',270),row(1,'B',280)],timeValue:150,selected:0,token:{}};
 TOSUNChargeOptUI.getVerifiedChoices=()=>fixture;TOSUNChargeOptUI.verifiedToken=()=>fixture.token;TOSUNChargeOptUI.getAssistantState=()=>({selected:fixture.selected,choices:[]});
 TOSUNChargeOptUI.selectAssistantPlan=i=>fixture.selected=i;
 TOSUNGuidedPlannerUI.getWorkflowState=()=>({socConfirmed:true});
 TOSUNRoutePlannerUI.routeCurrent=()=>true;
 TOSUNRouteEnergyUI.estimateCurrent=()=>true;
 TOSUNPersonalUI.driveSource=()=>({km:1100});
 evReserve.value=15;
 Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:cb=>cb({coords:{latitude:39.92,longitude:32.85}})}});
 TOSUNGuidedPlannerUI.compareStations=async(ok)=>{if(!ok())throw Error('invalid');window.didRun=true};
 }""")
 page.wait_for_timeout(300)
 print(errors,page.evaluate("evRoute.dataset.plannerMode"),page.is_visible('#auto48'))
 page.set_default_timeout(2300)
 page.check('#gps48')
 page.click('#run48')
 page.wait_for_timeout(250)
 print(errors,page.inner_text('#auto48')[:510],page.input_value('#evstart'))
 page.evaluate("auto48.scrollIntoView({behavior:'instant',block:'start'})")
 page.screenshot(path='/tmp/m48.png')
 assert page.evaluate('didRun && evstart.value.includes("39.920000")')
 assert page.locator('.route48').count()==2
 page.locator('.route48 button').last.click()
 assert page.evaluate('fixture.selected===1')
 page.evaluate('fixture.rows[0].plan.stops[0].arrivalSoc=14;read48.click()')
 assert page.locator('.route48').count()==1
 page.evaluate('fixture.token={};document.querySelector(".route48 button").click()')
 assert page.locator('.route48').count()==0
 page.evaluate('read48.click();appShell.hidden=true')
 page.wait_for_timeout(100)
 assert not errors and not page.text_content('#cards48'),errors
 print('PASS')
