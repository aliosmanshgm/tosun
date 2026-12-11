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
 for f in ['app.css','theme.css','ev-guided-planner.css','ev-route-workspace.css','ev-map-editor.css','ev-charge-opt.css','ev-travel-assistant.css','ev-navigation-export.css','ev-journey-flow.css']:
  page.add_style_tag(path=str(root/f))
 # MapLibre transport stub; exercise actual map events and source rendering, not tile/WebGL networking.
 page.evaluate("""()=>{window.confirm=()=>true;window._map=null;class MockMap{constructor(){this.sources={};this.events={};this.zoom=5;window._map=this;setTimeout(()=>this.emit('load',{}),10);} on(name,layer,cb){if(typeof layer==='function'){cb=layer;layer='';} (this.events[name]??=[]).push({layer,cb});return this;}emit(name,event){for(const x of this.events[name]||[])if(!x.layer)x.cb(event);}addSource(id,data){this.sources[id]={...data,setData(d){this.data=d;}};}getSource(id){return this.sources[id];}addLayer(){}addControl(){}resize(){}fitBounds(){}easeTo(){}getZoom(){return this.zoom;}remove(){this.removed=true;}queryRenderedFeatures(){return window._hits||[];}}class Bounds{extend(){return this;}}window.maplibregl={Map:MockMap,LngLatBounds:Bounds,NavigationControl:class{}};window._tap=(lon,lat,hits=[])=>{_hits=hits;_map.emit('click',{point:{x:10,y:10},lngLat:{lng:lon,lat}});_hits=[];};}""")
 # The sandbox blocks localhost. Run the actual worker and its importScripts modules as a blob.
 worker_files=['ev-routing-provider-model.js','ev-route-model.js','ev-energy-model.js','charge-tariff-model.js','ev-charge-opt-model.js']
 worker_source='\n'.join((root/f).read_text() for f in worker_files)+'\n'+re.sub(r"importScripts\([^;]+\);",'',(root/'ev-charge-opt-worker.js').read_text())
 page.evaluate("""source=>{const NativeWorker=window.Worker;window.Worker=class extends NativeWorker{constructor(path){if(path!=='ev-charge-opt-worker.js')throw Error('unexpected worker '+path);super(URL.createObjectURL(new Blob([source],{type:'application/javascript'})));}};}""",worker_source)
 page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true});document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;
 window.T10XApp={getData:()=>({settings:{currentSoc:80,batteryUsableCapacity:88.5,preferredMinSoc:20,preferredMaxSoc:80,referenceConsumption:18},trips:[],charges:[]})};
 window._station={id:'SRJ/1',name:'Mock CCS',brand:'Test Enerji',source:'epvys',sources:['epvys'],registrySource:'epdk-rest',locationSource:'epdk-rest',locationQuality:'EPDK',planningEligible:true,coordinate:[32.95,39.92],connections:[{type:'DC_CCS',currentType:'DC',powerKw:150}],powerKw:150};window.TOSUNEpdkRegistryUI={routeRows:()=>[_station]};
 window._storage=m;window._uid='alice';window.TOSUNEpvysRemote={uid:()=>_uid};window._orsStatus=200;window._orsDelay=0;window._calls=[];window._bad=false;window._delay=0;window._elevationStatus=200;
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
 # Documented Orbis v3 response format, synthetic road/service, actual UI and worker.
 page.evaluate("""()=>{const prev=window.fetch;window._station.coordinate=[32.8135,39.003];window._ttCalls=[];window._ttStatus=200;window.fetch=async(url,opt)=>{const u=new URL(url);if(u.host!=='api.tomtom.com')return prev(url,opt);const payload=JSON.parse(opt.body),l=payload.routePlanningLocations,c=[l.origin.coordinates,...(l.waypoints?.coordinates||[]),l.destination.coordinates];_ttCalls.push({points:c,body:payload,headers:opt.headers});_calls.push({kind:'tomtom'});if(_ttStatus!==200)return {ok:false,status:_ttStatus,headers:{get:()=>null},json:async()=>({})};const paths=c.slice(1).map((p,i)=>{const a=c[i],path=[a];if(a[1]===39.003)path.push([a[0],39]);if(p[1]===39.003)path.push([p[0],39]);path.push(p);return path;});let clock=payload.departureDateTime==='now'?Date.now():Date.parse(payload.departureDateTime);const first=clock;const legs=paths.map((p,i)=>{const departureDateTime=new Date(clock).toISOString();const d=p.slice(1).reduce((n,x,j)=>n+TOSUNEVRoute.distance(p[j],x)*1000,0);const duration=d/24.15;clock+=duration*1000;const arrivalDateTime=new Date(clock).toISOString();clock+=(payload.legs?.[i]?.routeStop?.pauseDurationInSeconds||0)*1000;return {summary:{lengthInMeters:d,travelDurationInSeconds:duration,departureDateTime,arrivalDateTime,...(i<paths.length-1?{originalWaypointIndexAtEndOfLeg:i}:{})},path:{type:'LineString',coordinates:p}}});const route={summary:{lengthInMeters:legs.reduce((n,l)=>n+l.summary.lengthInMeters,0),travelDurationInSeconds:(clock-first)/1000,departureDateTime:new Date(first).toISOString(),arrivalDateTime:new Date(clock).toISOString(),trafficDelayDurationInSeconds:payload.traffic==='live'?120:0,trafficLengthInMeters:payload.traffic==='live'?2000:0},legs,sections:{traffic:payload.traffic==='live'?[{startPathIndex:0,endPathIndex:1,iconCategory:window._ttClosed?'roadClosed':'jam'}]:[]}};return {ok:true,status:200,text:async()=>JSON.stringify({routes:[route]})};};const $=id=>document.getElementById(id);$('apiTomTomKey').value='pilot-test-key';$('apiTomTomEnable').click();}""")
 assert page.evaluate("TOSUNApiServices.getTomTomKey()==='' && _ttCalls.length===0")
 page.evaluate("document.getElementById('apiTomTomConsent').checked=true;document.getElementById('apiTomTomEnable').click();document.getElementById('apiTest_tomtom').click()")
 page.wait_for_function("document.getElementById('apiResult_tomtom').textContent.startsWith('Başarılı')",timeout=15000)
 assert page.evaluate("_ttCalls.length===1 && _ttCalls[0].points.length===3 && _ttCalls[0].headers['TomTom-Api-Key']==='pilot-test-key' && _ttCalls[0].body.traffic==='historical' && TOSUNApiServices.getKey()==='' && !JSON.stringify([..._storage]).includes('pilot-test-key')")
 print('Explicit pilot consent, session-only key, three-point API connection test passed.',flush=True)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evRoutingProvider').value='tomtom';$('evRoutingProvider').dispatchEvent(new Event('change'));$('evOsrmElevation').value='open-meteo';$('evOsrmElevation').dispatchEvent(new Event('change'));TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'Test baslangic',coordinate:[32,39]},{kind:'end',label:'Test varis',coordinate:[33.627,39]}]);$('evDiscoveryMode').value='native';$('evDiscoveryMode').dispatchEvent(new Event('change'));$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='65';$('optDestination').value='50';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('evTomTomTraffic').value='live';$('evTomTomTraffic').dispatchEvent(new Event('change'));$('guidedDepartureMode').value='later';$('evDepart').value=new Date(Date.now()+5*3600000).toISOString().slice(0,16);$('guidedDepartureMode').dispatchEvent(new Event('change'));$('evDepart').dispatchEvent(new Event('change'));$('evCompareTerrain').checked=false;$('evCompareRun').click();}""")
 page.wait_for_function("!document.getElementById('evCompareRun').disabled && document.getElementById('evCompareResult').querySelectorAll('thead th').length===4",timeout=35000)
 assert page.evaluate("document.getElementById('evCompareResult').textContent.includes('canlı + tarihsel trafik') && !TOSUNRoutePlannerUI.getContext()")
 print('Live traffic and fixed departure: comparison labels traffic basis, no active plan.',flush=True)
 page.wait_for_timeout(1300)
 page.evaluate("document.getElementById('evAlternativeRun').click()")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length>=1",timeout=35000)
 print('Alternative rows:',page.locator('#evAlternativeResults').inner_text(),flush=True)
 assert page.evaluate("_ttCalls.some(r=>r.body.maxPathAlternativeRoutes===2)")
 # TomTom is faster than the OSRM fixture; identical paths consolidate to the TT candidate.
 page.evaluate("document.getElementById('evAlternativeResults').children[0].querySelectorAll('button')[1].click()")
 assert page.evaluate("document.getElementById('evRoutingProvider').value==='tomtom'")
 page.evaluate("document.getElementById('guidedCalculate').click()")
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=45000);page.wait_for_timeout(250)
 before=page.evaluate("""()=>({km:TOSUNRoutePlannerUI.getContext()?.route.distanceKm,provider:TOSUNRoutePlannerUI.getContext()?.route.routing.providerId,snapshot:TOSUNChargeOptUI.getJourneySnapshot(),status:document.getElementById('guidedStatus').textContent})""")
 assert before['km']>139 and before['km']<142 and before['provider']=='tomtom' and before['snapshot']['metrics']['chargeCount']==1,before
 page.evaluate("window._verifyRoadStart=_ttCalls.length;document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=45000);page.wait_for_timeout(300)
 after=page.evaluate("""()=>({snapshot:TOSUNChargeOptUI.getJourneySnapshot(),lock:TOSUNChargeOptUI.getResultContext()?.plan.route.routeLock,requests:_ttCalls.slice(_verifyRoadStart),status:document.getElementById('optRoadStatus').textContent,canExport:TOSUNGuidedNavigation.canExport(),canOpen:TOSUNNavigationExportUI.canOpen(),save:document.getElementById('optSaveJourney').disabled,traffic:TOSUNChargeOptUI.getResultContext()?.plan.route.traffic,schedule:TOSUNChargeOptUI.getResultContext()?.plan.trafficSchedule})""")
 assert after['snapshot'] and after['snapshot']['verified'] and after['snapshot']['metrics']['arrivalSoc']>=49.99 and after['snapshot']['metrics']['chargeCount']==1 and after['lock']['attempt']==0 and after['lock']['technical']==[] and len(after['requests'])==1 and len(after['requests'][0]['points'])==3 and not after['canExport'] and not after['canOpen'] and after['save'],after
 assert after['requests'][0]['body']['traffic']=='live' and after['requests'][0]['body']['departureDateTime']!='now',after
 pause=after['requests'][0]['body']['legs'][0]['routeStop']['pauseDurationInSeconds'];assert pause>0 and after['requests'][0]['body']['legs'][1]=={},after
 t=after['traffic'];m=after['snapshot']['metrics'];assert t['delaySeconds']==120 and t['incidentCounts']['jam']==1 and t['scheduleStatus']=='matched' and t['requestedPauseSeconds']==pause,after
 assert abs(m['driveMin']-(t['serviceDurationSeconds']-pause)/60)<.01,after
 assert abs(m['totalMin']-(m['driveMin']+m['chargeMin']+(after['snapshot']['pauseMin'] or 0)+(after['snapshot']['overheadMin'] or 0)))<.02,after
 print('Live traffic verified: pause seconds',pause,'drive minutes',m['driveMin'],'charge minutes',m['chargeMin'],'total minutes',m['totalMin'],'schedule',after['schedule'],flush=True)
 page.evaluate("window._ttClosed=true;document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=45000);page.wait_for_timeout(300)
 assert page.evaluate("TOSUNChargeOptUI.getAssistantState().failed && document.getElementById('optRoadStatus').textContent.includes('yol kapanması') && !TOSUNNavigationExportUI.canOpen()")
 page.evaluate("""()=>{window._ttClosed=false;window._beforeChange=_ttCalls.length;const f=document.getElementById('evDepart');f.value=new Date(Date.now()+6*3600000).toISOString().slice(0,16);f.dispatchEvent(new Event('change'));}""")
 page.wait_for_timeout(250);assert page.evaluate("!TOSUNRoutePlannerUI.getContext() && _ttCalls.length===_beforeChange")
 page.evaluate("document.getElementById('evTomTomTraffic').value='historical';document.getElementById('evTomTomTraffic').dispatchEvent(new Event('change'))")
 assert page.evaluate("_ttCalls.length===_beforeChange")
 print('Reported road closure stops verification; date and mode changes invalidate the plan without any automatic requests.',flush=True)
 page.evaluate("document.getElementById('apiTomTomDisable').click()")
 page.wait_for_timeout(250)
 assert page.evaluate("TOSUNApiServices.getTomTomKey()==='' && !TOSUNRoutePlannerUI.getContext() && !TOSUNNavigationExportUI.canOpen()")
 page.evaluate("document.getElementById('apiTomTomKey').value='pilot-test-key';document.getElementById('apiTomTomConsent').checked=true;document.getElementById('apiTomTomEnable').click();document.getElementById('apiTomTomDay').value='1';document.getElementById('apiTomTomLimits').click();window._preQuota=_ttCalls.length;document.getElementById('apiTest_tomtom').click()")
 page.wait_for_function("document.getElementById('apiResult_tomtom').textContent.includes('kota')",timeout=10000)
 assert page.evaluate("_ttCalls.length===_preQuota")
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(200);assert page.evaluate("TOSUNApiServices.getTomTomKey()===''")
 assert not errors,errors
 print('Pilot revoke and logout clear key/route; local quota stops request; no browser JS errors.',flush=True)
 b.close()
