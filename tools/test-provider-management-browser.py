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
 window._uid='alice';window.TOSUNEpvysRemote={uid:()=>_uid};window._orsStatus=200;window._orsDelay=0;window._calls=[];window._bad=false;window._delay=0;window._elevationStatus=200;
 window.fetch=async(url,opt)=>{const u=new URL(url),kind=u.pathname.includes('/elevation')?'elevation':u.pathname.includes('/forecast')?'weather':u.host.includes('project-osrm')?'osrm':u.host==='api.heigit.org'?'heigit':'other';_calls.push({kind,url:String(url),headers:opt?.headers||null});
 if(kind==='elevation'){const delay=_delay,status=_elevationStatus,bad=_bad;if(delay)await new Promise(r=>setTimeout(r,delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(status!==200)return {ok:false,status};const x=u.searchParams.get('longitude').split(',').map(Number);const data={elevation:x.map((lon,i)=>bad&&i===0?null:850+100*Math.sin((lon-32.85)*20))};return {ok:true,status:200,json:async()=>data};}
 if(kind==='weather'){const n=u.searchParams.get('latitude').split(',').length,hour=Math.floor(Date.now()/3600000)*3600,ts=Array.from({length:48},(_,i)=>hour-3600+i*3600),data=Array.from({length:n},()=>({hourly:{time:ts,temperature_2m:ts.map(()=>20),wind_speed_10m:ts.map(()=>0),wind_direction_10m:ts.map(()=>0),precipitation:ts.map(()=>0)}}));return {ok:true,status:200,json:async()=>n===1?data[0]:data};}
 if(kind==='heigit'){if(_orsDelay)await new Promise(r=>setTimeout(r,_orsDelay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(_orsStatus!==200)return {ok:false,status:_orsStatus};const c=JSON.parse(opt.body).coordinates,segments=c.slice(1).map((p,i)=>({distance:TOSUNEVRoute.distance(c[i],p)*1050,duration:TOSUNEVRoute.distance(c[i],p)*45}));const data={features:[{geometry:{type:'LineString',coordinates:c.map((p,i)=>[...p,800+i*40])},properties:{summary:{distance:segments.reduce((n,x)=>n+x.distance,0),duration:segments.reduce((n,x)=>n+x.duration,0)},way_points:c.map((_,i)=>i),segments}}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};}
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
 stages=page.evaluate('TOSUNApiBudget.efficiency.snapshot().stages');assert stages['plan']['success']==1 and stages['final']['success']==1 and stages['final']['unique']>0,stages

 # Explicit two-provider comparison must not replace the verified plan or request current OSRM again.
 compared=page.evaluate('''async()=>{const $=id=>document.getElementById(id);$('apiOrsKey').value='comparison-key';$('apiServiceForm').dispatchEvent(new Event('submit',{cancelable:true}));const stable=()=>{const a=TOSUNChargeOptUI.getJourneySnapshot();return JSON.stringify({verified:a?.verified,routing:a?.routing,metrics:a?.metrics,dynamic:a?.dynamicWeather,stops:a?.stops});};const snap=stable(),base=TOSUNRoutePlannerUI.getContext().route,n=_calls.length;await $('evCompareRun').onclick();const cells=[...$('evCompareResult').querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.textContent));return {same:snap===stable(),sameRoute:base===TOSUNRoutePlannerUI.getContext().route,rows:cells,calls:_calls.slice(n).map(x=>x.kind),key:_calls.at(-1).headers?.Authorization,status:$('evCompareStatus').textContent,select:!$('evCompareUseHeigit').disabled};}''')
 assert compared['same'] and compared['sameRoute'] and compared['calls']==['heigit'] and compared['key']=='comparison-key' and compared['select'],compared
 energy_row=next(row for row in compared['rows'] if row[0]=='Enerji (hava/şarj hariç)')
 assert all(v.endswith('kWh') for v in energy_row[1:]),compared
 assert 'Aktif plan değiştirilmedi' in compared['status'],compared
 print('Read-only comparison with same verified plan and baseline energies:',compared)
 stages=page.evaluate('TOSUNApiBudget.efficiency.snapshot().stages');assert stages['compare']['reusedProfiles']==1 and stages['compare']['success']==0,stages
 # Cancellation while alternate query is pending. Route, charge plan and points must remain intact.
 canceled=page.evaluate('''async()=>{const $=id=>document.getElementById(id),base=TOSUNRoutePlannerUI.getContext().route;_orsDelay=150;const task=$('evCompareRun').onclick();await new Promise(r=>setTimeout(r,30));$('evCompareCancel').click();await task;_orsDelay=0;return {empty:$('evCompareResult').children.length===0,same:base===TOSUNRoutePlannerUI.getContext().route,verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified};}''')
 assert canceled==dict(empty=True,same=True,verified=True),canceled
 # Compare again, user declines then explicitly confirms switch.
 switched=page.evaluate('''async()=>{const $=id=>document.getElementById(id);await $('evCompareRun').onclick();window.confirm=()=>false;$('evCompareUseHeigit').click();const declined=$('evRoutingProvider').value==='osrm'&&TOSUNChargeOptUI.getJourneySnapshot()?.verified;window.confirm=()=>true;const n=_calls.length;$('evCompareUseHeigit').click();return {declined,selected:$('evRoutingProvider').value,empty:TOSUNRoutePlannerUI.getContext()===null,verified:!!TOSUNChargeOptUI.getJourneySnapshot()?.verified,points:TOSUNRoutePlannerUI.getDraftPoints().length,extra:_calls.length-n,pref:JSON.parse(localStorage.getItem('tosun_route_provider_b_v1_alice')).providerId};}''')
 assert switched==dict(declined=True,selected='heigit',empty=True,verified=False,points=4,extra=0,pref='heigit'),switched
 print('Explicit confirmed switch invalidates old plan without sending a new request:',switched)
 # A failed road query recommends the alternative without automatically requesting it.
 failed=page.evaluate('''async()=>{const $=id=>document.getElementById(id);_orsStatus=429;const n=_calls.length;await TOSUNRoutePlannerUI.ensureRoute({force:true});$('evProviderAdviceRefresh').click();return {calls:_calls.slice(n).map(x=>x.kind),current:$('evRoutingProvider').value,advice:$('evProviderAdvice').textContent,enabled:!$('evProviderAdviceApply').disabled};}''')
 assert failed['calls']==['heigit'] and failed['current']=='heigit' and 'OSRM' in failed['advice'] and failed['enabled'],failed
 print('429 local recommendation without fallback:',failed)
 # Confirm advice; store survives sign-out and same-account sign-in, not a different account.
 page.evaluate("document.getElementById('evProviderAdviceApply').click()")
 assert page.locator('#evRoutingProvider').input_value()=='osrm'
 def gate(locked,uid=None):
  page.evaluate('''([locked,uid])=>{if(uid!==null)_uid=uid;document.body.classList.toggle('auth-locked',locked);document.getElementById('appShell').hidden=locked;}''',[locked,uid]);page.wait_for_timeout(120)
 gate(True);gate(False,'bob');assert page.locator('#evRoutingProvider').input_value()=='heigit';gate(True);gate(False,'alice');assert page.locator('#evRoutingProvider').input_value()=='osrm'
 # Missing HeiGIT key permits the OSRM road result, but must not invent energy or call HeiGIT.
 page.wait_for_timeout(1150)
 partial=page.evaluate('''async()=>{const $=id=>document.getElementById(id);TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'A',coordinate:[32.85,39.92]},{kind:'end',label:'B',coordinate:[32.9,39.92]}]);$('evCompareTerrain').checked=false;const n=_calls.length;await $('evCompareRun').onclick();const rows=[...$('evCompareResult').querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.textContent));return {rows,added:_calls.slice(n).map(x=>x.kind),empty:TOSUNRoutePlannerUI.getContext()===null,mode:$('evOsrmElevation').value,status:$('evCompareStatus').textContent};}''')
 assert partial['added']==['osrm'] and partial['empty'] and partial['mode']=='open-meteo' and 'kısmi' in partial['status'],partial
 assert next(x for x in partial['rows'] if x[0]=='Enerji (hava/şarj hariç)')[1:]==['—','—'],partial
 assert 'anahtarı gerekli' in partial['rows'][0][1],partial
 assert not errors,errors
 print('Provider preference account isolation, partial road-only comparison, no invented energy; JS errors:',errors)
 b.close()
