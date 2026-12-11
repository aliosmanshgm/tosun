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
 # The sandbox blocks localhost. Run the actual worker and its importScripts modules as a blob.
 worker_files=['ev-routing-provider-model.js','ev-route-model.js','ev-energy-model.js','charge-tariff-model.js','ev-charge-opt-model.js']
 worker_source='\n'.join((root/f).read_text() for f in worker_files)+'\n'+re.sub(r"importScripts\([^;]+\);",'',(root/'ev-charge-opt-worker.js').read_text())
 page.evaluate("""source=>{const NativeWorker=window.Worker;window.Worker=class extends NativeWorker{constructor(path){if(path!=='ev-charge-opt-worker.js')throw Error('unexpected worker '+path);super(URL.createObjectURL(new Blob([source],{type:'application/javascript'})));}};}""",worker_source)
 page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true});document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;
 window.T10XApp={getData:()=>({settings:{currentSoc:80,batteryUsableCapacity:88.5,preferredMinSoc:20,preferredMaxSoc:80,referenceConsumption:18},trips:[],charges:[]})};
 window._station={id:'SRJ/1',name:'Mock CCS',brand:'Test Enerji',source:'epvys',sources:['epvys'],registrySource:'epdk-rest',locationSource:'epdk-rest',locationQuality:'EPDK',planningEligible:true,coordinate:[32.95,39.92],connections:[{type:'DC_CCS',currentType:'DC',powerKw:150}],powerKw:150};window.TOSUNEpdkRegistryUI={routeRows:()=>[_station]};
 window._calls=[];window._bad=false;window._delay=0;window._elevationStatus=200;
 window.fetch=async(url,opt)=>{const u=new URL(url),kind=u.pathname.includes('/elevation')?'elevation':u.pathname.includes('/forecast')?'weather':u.host.includes('project-osrm')?'osrm':'other';_calls.push({kind,url:String(url),headers:opt?.headers||null});
 if(kind==='elevation'){const delay=_delay,status=_elevationStatus,bad=_bad;if(delay)await new Promise(r=>setTimeout(r,delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(status!==200)return {ok:false,status};const x=u.searchParams.get('longitude').split(',').map(Number);const data={elevation:x.map((lon,i)=>bad&&i===0?null:850+100*Math.sin((lon-32.85)*20))};return {ok:true,status:200,json:async()=>data};}
 if(kind==='weather'){const n=u.searchParams.get('latitude').split(',').length,hour=Math.floor(Date.now()/3600000)*3600,ts=Array.from({length:48},(_,i)=>hour-3600+i*3600),data=Array.from({length:n},()=>({hourly:{time:ts,temperature_2m:ts.map(()=>20),wind_speed_10m:ts.map(()=>0),wind_direction_10m:ts.map(()=>0),precipitation:ts.map(()=>0)}}));return {ok:true,status:200,json:async()=>n===1?data[0]:data};}
 if(kind!=='osrm')throw Error('unexpected fetch '+url);const c=u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number));const legs=c.slice(1).map((p,i)=>{const d=TOSUNEVRoute.distance(p,c[i])*1000;return {distance:d,duration:d/22,steps:[{geometry:{type:'LineString',coordinates:[c[i],p]}},{geometry:{type:'LineString',coordinates:[p,p]}}]};});const distance=legs.reduce((a,l)=>a+l.distance,0),duration=legs.reduce((a,l)=>a+l.duration,0),data={code:'Ok',waypoints:c.map(location=>({location})),routes:[{distance,duration,geometry:{type:'LineString',coordinates:c},legs}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};};}''')
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 # Default b3 mode, full standard guided flow and real local Worker.
 page.evaluate('''()=>{const $=id=>document.getElementById(id);window._points=[{kind:'start',label:'Ankara',coordinate:[32.85,39.92],pauseMin:0},{kind:'visit',label:'Mola',coordinate:[32.9,39.92],pauseMin:30},{kind:'charge',label:'Mock CCS',coordinate:_station.coordinate,stationId:_station.id,pauseMin:0},{kind:'end',label:'Varış',coordinate:[33.05,39.92],pauseMin:0}];TOSUNRoutePlannerUI.loadDraftPoints(_points);$('evRoutingProvider').value='osrm';$('evRoutingProvider').dispatchEvent(new Event('change'));$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='80';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('guidedCalculate').click();}''')
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=30000)
 page.wait_for_timeout(250)
 first=page.evaluate('''()=>{const $=id=>document.getElementById(id),r=TOSUNRoutePlannerUI.getContext()?.route,e=TOSUNRouteEnergyUI.getEstimate(),a=TOSUNChargeOptUI.getAssistantState();return {routing:r?.routing,details:r?.elevationDetails,legs:r?.legs.length,energy:e?.result.normal.kwh,climb:e?.result.climb,regen:e?.result.regen,coverage:e?.result.weatherCoverage,choices:a.choices,guide:$('guidedStatus').textContent,opt:$('optStatus').textContent,verify:!$('guidedVerify').disabled,save:!$('guidedSave').disabled,attr:!$('evElevationAttribution').hidden,chart:$('evElevationChart').children.length,apiKey:TOSUNApiServices.getKey(),calls:_calls.map(x=>x.kind)};}''')
 assert first.get('routing',{}).get('providerId')=='osrm' and first['legs']==3 and first['details']['mode']=='balanced' and first['details']['preliminary'] and first['energy']>0 and first['climb']>0 and first['regen']>0 and first['coverage']==1 and any(c['feasible'] for c in first['choices']) and first['verify'] and not first['save'] and first['attr'] and first['chart']>=1 and first['apiKey']=='' and first['calls']==['osrm','elevation','weather'],first
 print('Full guided EV planning with real optimization Worker:',json.dumps(first,ensure_ascii=False))
 # Fresh final route including charge stop, new elevation and dynamic weather.
 page.wait_for_timeout(1200);page.evaluate("document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000)
 page.wait_for_timeout(250)
 verified=page.evaluate('''()=>{const p=TOSUNChargeOptUI.getJourneySnapshot(),$=id=>document.getElementById(id);return {details:TOSUNChargeOptUI.getResultContext()?.plan?.route?.elevationDetails,verified:p?.verified,dynamic:p?.dynamicWeather?.status,source:p?.routing?.elevationSource,arrival:p?.metrics?.arrivalSoc,save:!$('guidedSave').disabled,status:$('optRoadStatus').textContent,dynamicStatus:$('optDynamicStatus').textContent,calls:_calls.map(x=>x.kind)};}''')
 assert verified.get('verified') and verified['dynamic']=='stable' and 'Open-Meteo' in verified['source'] and verified['arrival']>=20 and verified['calls']==['osrm','elevation','weather','osrm','elevation','weather'] and verified['details']['mode']=='fine' and verified['details']['maxGapMeters']<=501 and verified['details']['cachedPoints']>0,verified
 print('Final charge route, cached exact terrain and dynamic weather:',verified)
 # A failed fresh terrain check must not retain the previously verified EV result.
 page.wait_for_timeout(1150);page.evaluate("TOSUNElevationProvider.defaultService.clearCache();_elevationStatus=429;document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(250)
 rejected=page.evaluate("""()=>{const $=id=>document.getElementById(id);return {failed:TOSUNChargeOptUI.getAssistantState().failed,save:$('guidedSave').disabled,nav:$('guidedGoogle').hidden,status:$('optRoadStatus').textContent};}""")
 assert rejected['failed'] and rejected['save'] and rejected['nav'] and '429' in rejected['status'],rejected
 page.evaluate("_elevationStatus=200;window._originalNow=Date.now;Date.now=()=>_originalNow()+66000")
 print('Final elevation HTTP 429 blocks previously verified plan:',rejected)
 # Same geometry with changed visit uses the enriched cache, not a second API call.
 reuse=page.evaluate('''async()=>{const n=_calls.length,a=await TOSUNRoutePlannerUI.ensureRoute();TOSUNRoutePlannerUI.loadDraftPoints(_points.map(p=>p.kind==='visit'?{...p,pauseMin:60}:p));const c=await TOSUNRoutePlannerUI.ensureRoute();return {a,c,pause:TOSUNRoutePlannerUI.getContext().route.pauseMin,delta:_calls.length-n};}''')
 assert reuse==dict(a='unchanged',c='cache',pause=60,delta=0),reuse
 print('Enriched cache reuse:',reuse)
 page.wait_for_timeout(1150)
 # Elevation failure does not erase the road, but removes all stale EV results.
 failure=page.evaluate('''async()=>{const $=id=>document.getElementById(id);_bad=true;const n=_calls.length;await TOSUNRoutePlannerUI.ensureRoute({force:true});return {route:!!TOSUNRoutePlannerUI.getContext(),has:TOSUNRoutingProvider.hasElevation(TOSUNRoutePlannerUI.getContext().route),current:TOSUNRoutePlannerUI.routeCurrent(),energy:$('evEnergyCalc').disabled,opt:$('optCalculate').disabled,estimate:TOSUNRouteEnergyUI.getEstimate(),status:$('evStatus').textContent,calls:_calls.slice(n).map(x=>x.kind)};}''')
 assert failure['route'] and not failure['has'] and not failure['current'] and failure['energy'] and failure['opt'] and failure['estimate'] is None and 'rakım alınamadı' in failure['status'] and failure['calls']==['osrm','elevation'],failure
 print('Incomplete elevation fail-closed, retained 2D route:',failure)
 # Retry uses the road already fetched; no OSRM rate-limited extra query.
 retry=page.evaluate('''async()=>{_bad=false;const n=_calls.length;const c=await TOSUNRoutePlannerUI.ensureRoute();return {c,has:TOSUNRoutingProvider.hasElevation(TOSUNRoutePlannerUI.getContext().route),calls:_calls.slice(n).map(x=>x.kind)};}''')
 assert retry==dict(c='cache',has=True,calls=['elevation']),retry
 print('Retry only elevation:',retry)
 # API test independent from route and no key transmission.
 page.evaluate("document.getElementById('apiTest_elevation').click()")
 page.wait_for_function("document.getElementById('apiResult_elevation').textContent.startsWith('Başarılı:')")
 assert '2 koordinat' in page.locator('#apiResult_elevation').text_content()
 # Switch while a delayed elevation lookup is pending: late response must not restore the route.
 page.wait_for_timeout(1150)
 canceled=page.evaluate('''async()=>{const $=id=>document.getElementById(id);_delay=150;const p=TOSUNRoutePlannerUI.ensureRoute({force:true});await new Promise(r=>setTimeout(r,30));$('evOsrmElevation').value='none';$('evOsrmElevation').dispatchEvent(new Event('change'));await p;_delay=0;return {empty:TOSUNRoutePlannerUI.getContext()===null,points:TOSUNRoutePlannerUI.getDraftPoints().length,energy:$('evEnergyCalc').disabled,keys:_calls.every(x=>!x.headers)};}''')
 assert canceled==dict(empty=True,points=4,energy=True,keys=True),canceled
 print('Elevation mode change cancels pending lookup:',canceled)
 # No-charge journey must not export/save a coarse preliminary plan. Verify even without stops.
 page.wait_for_timeout(1150)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evOsrmElevation').value='open-meteo';$('evOsrmElevation').dispatchEvent(new Event('change'));$('evElevationMode').value='economic';$('evElevationMode').dispatchEvent(new Event('change'));TOSUNRoutePlannerUI.loadDraftPoints([_points[0],_points.at(-1)]);$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('guidedCalculate').click();}""")
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=30000);page.wait_for_timeout(300)
 direct=page.evaluate("""()=>{const $=id=>document.getElementById(id),p=TOSUNChargeOptUI.getJourneySnapshot(),r=TOSUNRoutePlannerUI.getContext()?.route;return {count:p?.metrics.chargeCount,mode:r?.elevationDetails.mode,preliminary:r?.elevationDetails.preliminary,verify:!$('guidedVerify').disabled,save:!$('guidedSave').disabled,nav:!$('optGoogle').hidden};}""")
 assert direct==dict(count=0,mode='economic',preliminary=True,verify=True,save=False,nav=False),direct
 page.wait_for_timeout(1150);page.evaluate("document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(300)
 direct_verified=page.evaluate("""()=>{const $=id=>document.getElementById(id),p=TOSUNChargeOptUI.getJourneySnapshot(),d=TOSUNChargeOptUI.getResultContext()?.plan?.route?.elevationDetails;return {count:p?.metrics.chargeCount,verified:p?.verified,dynamic:p?.dynamicWeather?.status,mode:d?.mode,gap:d?.maxGapMeters,save:!$('guidedSave').disabled};}""")
 assert direct_verified['count']==0 and direct_verified['verified'] and direct_verified['dynamic']=='stable' and direct_verified['mode']=='fine' and direct_verified['gap']<=501 and direct_verified['save'],direct_verified
 print('No-charge economic preliminary plan gated; fine dynamic verification unlocks save:',direct,direct_verified)
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true");page.wait_for_timeout(150)
 assert page.evaluate("TOSUNRoutePlannerUI.getContext()===null && document.getElementById('evRoutingProvider').value==='heigit' && document.getElementById('evOsrmElevation').value==='open-meteo'")
 assert not errors,errors
 print('Logout clears route/elevation, no browser JS errors:',errors)
 b.close()
