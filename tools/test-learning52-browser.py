from pathlib import Path
from playwright.sync_api import sync_playwright
import re, json, os
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','', (root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 for f in ['app.css','theme.css','ev-guided-planner.css','ev-route-workspace.css','ev-map-editor.css','ev-charge-opt.css','ev-travel-assistant.css','ev-navigation-export.css','ev-journey-flow.css','dashboard-v26.css','vehicle-timeline.css','quick-menu.css']:
  page.add_style_tag(path=str(root/f))
 # MapLibre transport stub; exercise actual map events and source rendering, not tile/WebGL networking.
 page.evaluate("""()=>{window.confirm=()=>true;window._map=null;class MockMap{constructor(){this.sources={};this.events={};this.zoom=5;window._map=this;setTimeout(()=>this.emit('load',{}),10);} on(name,layer,cb){if(typeof layer==='function'){cb=layer;layer='';} (this.events[name]??=[]).push({layer,cb});return this;}emit(name,event){for(const x of this.events[name]||[])if(!x.layer)x.cb(event);}addSource(id,data){this.sources[id]={...data,setData(d){this.data=d;}};}getSource(id){return this.sources[id];}addLayer(){}addControl(){}resize(){}fitBounds(){}easeTo(){}getZoom(){return this.zoom;}remove(){this.removed=true;}queryRenderedFeatures(){return window._hits||[];}}class Bounds{extend(){return this;}}window.maplibregl={Map:MockMap,LngLatBounds:Bounds,NavigationControl:class{}};window._tap=(lon,lat,hits=[])=>{_hits=hits;_map.emit('click',{point:{x:10,y:10},lngLat:{lng:lon,lat}});_hits=[];};}""")
 # The sandbox blocks localhost. Run the actual worker and its importScripts modules as a blob.
 worker_files=['ev-routing-provider-model.js','ev-route-model.js','ev-energy-model.js','charge-tariff-model.js','ev-charge-opt-model.js']
 worker_source='\n'.join((root/f).read_text() for f in worker_files)+'\n'+re.sub(r"importScripts\([^;]+\);",'',(root/'ev-charge-opt-worker.js').read_text())
 page.evaluate("""source=>{const NativeWorker=window.Worker;window.Worker=class extends NativeWorker{constructor(path){if(path!=='ev-charge-opt-worker.js')throw Error('unexpected worker '+path);super(URL.createObjectURL(new Blob([source],{type:'application/javascript'})));}};}""",worker_source)
 page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true});document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;
 window.T10XApp={getData:()=>({settings:{currentSoc:80,batteryUsableCapacity:88.5,preferredMinSoc:20,preferredMaxSoc:80,referenceConsumption:18},trips:[],charges:[]})};
 window._station={id:'SRJ/1',name:'Örnek CCS',brand:'Test Enerji',source:'epvys',sources:['epvys'],registrySource:'epdk-rest',locationSource:'epdk-rest',locationQuality:'EPDK',planningEligible:true,coordinate:[32.95,39.92],connections:[{type:'DC_CCS',currentType:'DC',powerKw:150}],powerKw:150};window.TOSUNEpdkRegistryUI={routeRows:()=>[_station]};
 window._uid='alice';window.TOSUNEpvysRemote={uid:()=>_uid};window._orsStatus=200;window._orsDelay=0;window._calls=[];window._bad=false;window._delay=0;window._elevationStatus=200;
 window.fetch=async(url,opt)=>{const u=new URL(url),kind=u.pathname.includes('/elevation')?'elevation':u.pathname.includes('/forecast')?'weather':u.host.includes('project-osrm')?'osrm':u.host==='api.heigit.org'?'heigit':'other';_calls.push({kind,url:String(url),headers:opt?.headers||null});
 if(kind==='elevation'){const delay=_delay,status=_elevationStatus,bad=_bad;if(delay)await new Promise(r=>setTimeout(r,delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(status!==200)return {ok:false,status};const x=u.searchParams.get('longitude').split(',').map(Number);const data={elevation:x.map((lon,i)=>bad&&i===0?null:850+100*Math.sin((lon-32.85)*20))};return {ok:true,status:200,json:async()=>data};}
 if(kind==='weather'){const n=u.searchParams.get('latitude').split(',').length,hour=Math.floor(Date.now()/3600000)*3600,ts=Array.from({length:48},(_,i)=>hour-3600+i*3600),data=Array.from({length:n},()=>({hourly:{time:ts,temperature_2m:ts.map(()=>20),wind_speed_10m:ts.map(()=>0),wind_direction_10m:ts.map(()=>0),precipitation:ts.map(()=>0)}}));return {ok:true,status:200,json:async()=>n===1?data[0]:data};}
 if(kind==='heigit'){if(_orsDelay)await new Promise(r=>setTimeout(r,_orsDelay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(_orsStatus!==200)return {ok:false,status:_orsStatus};const c=JSON.parse(opt.body).coordinates,segments=c.slice(1).map((p,i)=>({distance:TOSUNEVRoute.distance(c[i],p)*1050,duration:TOSUNEVRoute.distance(c[i],p)*45}));const data={features:[{geometry:{type:'LineString',coordinates:c.map((p,i)=>[...p,800+i*40])},properties:{summary:{distance:segments.reduce((n,x)=>n+x.distance,0),duration:segments.reduce((n,x)=>n+x.duration,0)},way_points:c.map((_,i)=>i),segments}}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};}
 if(kind!=='osrm')throw Error('unexpected fetch '+url);const c=u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number));const legs=c.slice(1).map((p,i)=>{const d=TOSUNEVRoute.distance(p,c[i])*1000;return {distance:d,duration:d/22,steps:[{geometry:{type:'LineString',coordinates:[c[i],p]}},{geometry:{type:'LineString',coordinates:[p,p]}}]};});const distance=legs.reduce((a,l)=>a+l.distance,0),duration=legs.reduce((a,l)=>a+l.duration,0),data={code:'Ok',waypoints:c.map(location=>({location})),routes:[{distance,duration,geometry:{type:'LineString',coordinates:c},legs}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};};}''')
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js','ev-map-editor-model.js','ev-map-editor-ui.js','ev-stop-wizard-ui.js','ev-route-workspace-ui.js','ev-navigation-export-engine.js','ev-navigation-export-ui.js','ev-journey-flow-model.js','ev-journey-flow-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='itinerary'")
 assert page.locator('#journeyFlow').is_visible() and page.evaluate("_calls.length===0 && document.getElementById('flowStep-transfer').disabled")
 for width in [320,390,1280]:
  page.set_viewport_size({'width':width,'height':844});page.wait_for_timeout(120)
  assert page.locator('#journeyFlow').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
 page.set_viewport_size({'width':390,'height':844})
 print('Integrated flow: empty itinerary, no API calls, transfer blocked; 320/390/1280px layout fits.',flush=True)
 # Approximate 140.6 km synthetic corridor; not a replay of live Ankara-Sivrihisar.
 page.evaluate("""()=>{const prev=window.fetch;window._station.coordinate=[32.8135,39.003];window._naturalMode='normal';window._singleRequests=[];window._newDirect=null;window.fetch=async(url,opt)=>{const u=new URL(url);if(!u.host.includes('project-osrm'))return prev(url,opt);const c=u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number));_calls.push({kind:'osrm',points:c});_singleRequests.push(c);if(_naturalMode==='quota')return {ok:false,status:429,headers:{get:()=>null}};const paths=c.slice(1).map((p,i)=>{const a=c[i],path=[a];if(a[1]!==39&&a[1]===39.003)path.push([a[0],39]);if(_naturalMode==='different')path.push([(a[0]+p[0])/2,39.08]);if(p[1]!==39&&p[1]===39.003)path.push([p[0],39]);path.push(p);return path;});const legs=paths.map(p=>{const d=p.slice(1).reduce((n,x,i)=>n+TOSUNEVRoute.distance(p[i],x)*1000,0);return {distance:d,duration:d/24.15,steps:[{geometry:{type:'LineString',coordinates:p}}]}});const coordinates=paths.flatMap((p,i)=>i?p.slice(1):p);if(_naturalMode==='different'&&!_newDirect)_newDirect=coordinates;return {ok:true,status:200,text:async()=>JSON.stringify({code:'Ok',waypoints:c.map(location=>({location})),routes:[{distance:legs.reduce((n,l)=>n+l.distance,0),duration:legs.reduce((n,l)=>n+l.duration,0),geometry:{type:'LineString',coordinates},legs}]})};};const $=id=>document.getElementById(id);TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'Test baslangic',coordinate:[32,39]},{kind:'end',label:'Test varis',coordinate:[33.627,39]}]);$('evDiscoveryMode').value='native';$('evDiscoveryMode').dispatchEvent(new Event('change'));$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='65';$('optDestination').value='50';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('evAlternativeRun').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===1",timeout=30000)
 page.evaluate("document.getElementById('evAlternativeResults').children[0].querySelectorAll('button')[1].click()")
 assert page.evaluate("document.getElementById('evAlternativeChoice').textContent.includes('Tek ana yol')")
 for f in ['ownership-cost-model.js','station-decision.js','archive50.js','learning52.js','route-stations.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate("""()=>{
 guidedAutoPersonal.checked=true;guidedAutoPersonal.dispatchEvent(new Event("change")); const get=T10XApp.getData;
 const journeys={records:Array.from({length:8},(_,i)=>({id:'t'+i,plan:{points:[{coordinate:[32,39]},{coordinate:[33.627,39]}],metrics:{distanceKm:141,driveKwh:28.2}},actual:{to:'2026-01-0'+(i+1),metrics:{distanceKm:141,driveKwh:30.456}},tracking50:{temp:20}}))};
 const charges=Array.from({length:3},(_,i)=>({date:'2026-01-0'+(i+1),stationId:_station.id,type:'DC',energy:30,durationMin:36}));
 T10XApp.getData=()=>({...get(),journeys,charges});
 optSearchMode.value='fast';optSearchMode.dispatchEvent(new Event('input'));run48.click()
 }""")
 page.wait_for_function("!run48.disabled",timeout=45000)
 page.wait_for_timeout(350)
 print(errors,page.text_content('#model52'),page.text_content('#status48'),page.text_content('#cards48')[:380],flush=True)
 print(page.evaluate("TOSUNRouteEnergyUI.getEstimate()?.learning52"),flush=True)
 page.set_viewport_size({'width':390,'height':1470})
 page.evaluate("model52.scrollIntoView({behavior:'instant',block:'start'})")
 page.screenshot(path='/tmp/model52.png')
 assert page.evaluate("TOSUNRouteEnergyUI.getEstimate().learning52.factor>1.07")
 assert page.evaluate("TOSUNChargeOptUI.getComparisonPlan().roadChecked")
 assert page.evaluate("TOSUNChargeOptUI.getComparisonPlan().stops[0].station.timing52<65")
 assert page.evaluate("TOSUNChargeOptUI.getJourneySnapshot().reserve===15")
 assert page.evaluate("TOSUNChargeOptUI.getJourneySnapshot().learning52.n===8")
 page.evaluate("use52.click()")
 assert page.evaluate("!TOSUNRouteEnergyUI.getEstimate() && !TOSUNChargeOptUI.getComparisonPlan()")
 page.wait_for_timeout(1250)
 page.evaluate("run48.click()")
 page.wait_for_function("!run48.disabled",timeout=45000)
 assert page.evaluate("TOSUNRouteEnergyUI.getEstimate().learning52===null && TOSUNChargeOptUI.getJourneySnapshot().reserve===15")
 assert page.evaluate("!TOSUNChargeOptUI.getComparisonPlan().stops[0].station.timing52")
 assert not errors,errors
 print('PASS learned route')
