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
 for f in ['app.css','theme.css','ev-guided-planner.css','ev-route-workspace.css','ev-map-editor.css','ev-charge-opt.css','ev-travel-assistant.css']:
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
 window._uid='alice';window.TOSUNEpvysRemote={uid:()=>_uid};window._orsStatus=200;window._orsDelay=0;window._calls=[];window._bad=false;window._delay=0;window._elevationStatus=200;
 window.fetch=async(url,opt)=>{const u=new URL(url),kind=u.pathname.includes('/elevation')?'elevation':u.pathname.includes('/forecast')?'weather':u.host.includes('project-osrm')?'osrm':u.host==='api.heigit.org'?'heigit':'other';_calls.push({kind,url:String(url),headers:opt?.headers||null});
 if(kind==='elevation'){const delay=_delay,status=_elevationStatus,bad=_bad;if(delay)await new Promise(r=>setTimeout(r,delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(status!==200)return {ok:false,status};const x=u.searchParams.get('longitude').split(',').map(Number);const data={elevation:x.map((lon,i)=>bad&&i===0?null:850+100*Math.sin((lon-32.85)*20))};return {ok:true,status:200,json:async()=>data};}
 if(kind==='weather'){const n=u.searchParams.get('latitude').split(',').length,hour=Math.floor(Date.now()/3600000)*3600,ts=Array.from({length:48},(_,i)=>hour-3600+i*3600),data=Array.from({length:n},()=>({hourly:{time:ts,temperature_2m:ts.map(()=>20),wind_speed_10m:ts.map(()=>0),wind_direction_10m:ts.map(()=>0),precipitation:ts.map(()=>0)}}));return {ok:true,status:200,json:async()=>n===1?data[0]:data};}
 if(kind==='heigit'){if(_orsDelay)await new Promise(r=>setTimeout(r,_orsDelay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(_orsStatus!==200)return {ok:false,status:_orsStatus};const c=JSON.parse(opt.body).coordinates,segments=c.slice(1).map((p,i)=>({distance:TOSUNEVRoute.distance(c[i],p)*1050,duration:TOSUNEVRoute.distance(c[i],p)*45}));const data={features:[{geometry:{type:'LineString',coordinates:c.map((p,i)=>[...p,800+i*40])},properties:{summary:{distance:segments.reduce((n,x)=>n+x.distance,0),duration:segments.reduce((n,x)=>n+x.duration,0)},way_points:c.map((_,i)=>i),segments}}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};}
 if(kind!=='osrm')throw Error('unexpected fetch '+url);const c=u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number));const legs=c.slice(1).map((p,i)=>{const d=TOSUNEVRoute.distance(p,c[i])*1000;return {distance:d,duration:d/22,steps:[{geometry:{type:'LineString',coordinates:[c[i],p]}},{geometry:{type:'LineString',coordinates:[p,p]}}]};});const distance=legs.reduce((a,l)=>a+l.distance,0),duration=legs.reduce((a,l)=>a+l.duration,0),data={code:'Ok',waypoints:c.map(location=>({location})),routes:[{distance,duration,geometry:{type:'LineString',coordinates:c},legs}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};};}''')
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-alternative-ev-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js','ev-map-editor-model.js','ev-map-editor-ui.js','ev-stop-wizard-ui.js','ev-route-workspace-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 # Both providers return one identical natural road. Extra probe routes are genuine mock service responses.
 page.evaluate("""()=>{const base=window.fetch;window._discoveryMode='normal';window.fetch=async(url,opt)=>{const u=new URL(url),isO=u.host.includes('project-osrm'),isH=u.host==='api.heigit.org';if(!isO&&!isH)return base(url,opt);if(_delay)await new Promise(r=>setTimeout(r,_delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});const body=isH?JSON.parse(opt.body):null,c=isO?u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number)):body.coordinates,probe=isO&&u.searchParams.get('continue_straight')==='true',avoid=body?.options?.avoid_features?.[0]||'';_calls.push({kind:isO?'osrm':'heigit',points:c,probe,avoid});if(probe&&_discoveryMode==='quota')return {ok:false,status:429,headers:{get:()=>null}};const dist=(a,b)=>TOSUNEVRoute.distance(a,b)*1000;const legs=c.slice(1).map((p,i)=>{let d=dist(c[i],p),t=d/22;return {distance:d,duration:t,steps:[{geometry:{type:'LineString',coordinates:[c[i],p]}}]};});const distance=legs.reduce((s,x)=>s+x.distance,0),duration=legs.reduce((s,x)=>s+x.duration,0);const data=isO?{code:'Ok',waypoints:c.map(location=>({location})),routes:[{distance,duration,geometry:{type:'LineString',coordinates:c},legs}]}:{features:[{geometry:{type:'LineString',coordinates:c.map(x=>[...x,800])},properties:{summary:{distance,duration},way_points:c.map((_,i)=>i),segments:legs.map(x=>({distance:x.distance,duration:x.duration}))}}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};};} """)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('apiOrsKey').value='test-key';$('apiServiceForm').dispatchEvent(new Event('submit',{cancelable:true}));TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'A',coordinate:[32.85,39.92]},{kind:'end',label:'B',coordinate:[27.85,37.85]}]);$('evAlternativeRun').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===3",timeout=30000)
 page.wait_for_function("window._map?.sources?.['road-alternatives']?.data?.features?.length===3")
 first=page.evaluate("""()=>({calls:_calls,status:document.getElementById('evAlternativeStatus').textContent,rows:document.getElementById('evAlternativeResults').textContent,points:TOSUNRoutePlannerUI.getDraftPoints(),active:TOSUNRoutePlannerUI.getContext()})""")
 assert len(first['calls'])==5 and sum(bool(x['probe']) for x in first['calls'])==2 and all(x['kind'] in ['osrm','heigit'] for x in first['calls']),first
 assert '2 geçerli farklı yol' in first['status'] and 'Akıllı koridor keşfi' in first['rows'] and len(first['points'])==2 and first['active'] is None,first
 print('Long route, identical natural paths, two distinct real fixture detours, no DEM/weather or added stops:',first['status'])
 page.evaluate("document.getElementById('evAlternativeRun').click()")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===3")
 assert page.evaluate("_calls.length===5 && document.getElementById('evAlternativeStatus').textContent.includes('Akıllı keşif: oturum önbelleği')")
 # New route with a mandatory visit, pick a manual passage on the first leg from the map. No requests on tap.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'A',coordinate:[32,39]},{kind:'visit',label:'Meal',coordinate:[33.2,39],pauseMin:45},{kind:'end',label:'B',coordinate:[33.4,39]}]);$('evDiscoveryMode').value='manual';$('evDiscoveryMode').dispatchEvent(new Event('change'));$('evDiscoveryLeg').value='0';$('evDiscoveryPick').click();}""")
 page.wait_for_function("_map && document.getElementById('evDiscoveryPick').textContent.includes('iptal')")
 page.evaluate('_tap(32.6,39.09)')
 assert page.evaluate("_calls.length===5 && document.getElementById('evDiscoveryCoordinate').value==='39.090000, 32.600000'")
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='Keşif taslağı' && !document.getElementById('workspaceMapSummary').hidden")
 page.wait_for_function("_map.sources['discovery-point'].data.features.length===1")
 assert page.evaluate("document.getElementById('workspaceSummaryNote').textContent.includes('39.090000, 32.600000') && ['Distance','Time','Energy','Soc'].every(k=>document.getElementById('workspaceSummary'+k).textContent==='—')")
 assert page.evaluate("_map.sources['discovery-point'].data.features[0].geometry.coordinates.join(',')==='32.6,39.09'")
 print('Pending probe: marker and draft summary updated, no requests and no previous metrics.',flush=True)
 page.evaluate("document.getElementById('evAlternativeRun').click()")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===2",timeout=30000)
 manual=page.evaluate("""()=>({calls:_calls.slice(5),status:document.getElementById('evAlternativeStatus').textContent,rows:document.getElementById('evAlternativeResults').textContent,points:TOSUNRoutePlannerUI.getDraftPoints()})""")
 assert len(manual['calls'])==3 and manual['calls'][-1]['points']==[[32,39],[32.6,39.09],[33.2,39],[33.4,39]] and manual['points'][1]['pauseMin']==45 and '2 etap' in manual['rows'] and 'Haritadan/koordinattan keşif' in manual['rows'],manual
 print('Manual map probe, original visit and 45-minute pause preserved; returned technical leg collapsed:',manual['status'])
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='Yol adayı' && document.getElementById('workspaceSummaryNote').textContent.includes('Haritadan/koordinattan keşif')")
 assert page.evaluate("['Distance','Time'].every(k=>document.getElementById('workspaceSummary'+k).textContent!=='—') && ['Energy','Soc'].every(k=>document.getElementById('workspaceSummary'+k).textContent==='—')")
 assert page.evaluate("document.getElementById('workspaceVerify').disabled && document.getElementById('workspaceExport').disabled")
 before_distance=page.evaluate("document.getElementById('workspaceSummaryDistance').textContent")
 page.evaluate("document.getElementById('evAlternativeResults').children[0].querySelector('button').click()")
 page.wait_for_function("document.getElementById('workspaceSummaryState').textContent.startsWith('1. yol')")
 assert page.evaluate("document.getElementById('workspaceSummaryDistance').textContent")!=before_distance
 page.evaluate("()=>{const r=[...document.getElementById('evAlternativeResults').children].find(x=>x.textContent.includes('Haritadan/koordinattan keşif'));const i=[...r.parentElement.children].indexOf(r);const cb=_map.events.click.find(x=>x.layer==='road-alternatives').cb;cb({features:[{properties:{index:i}}]});}")
 page.wait_for_function("document.getElementById('workspaceSummaryNote').textContent.includes('Haritadan/koordinattan keşif')")
 assert page.evaluate("document.getElementById('workspaceSummaryDistance').textContent")==before_distance
 print('Manual result highlighted; card and map clicks update road-only summary.',flush=True)
 # Compare EV previews and choose the discovered route, verify normal plan keeps original waypoint count.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='80';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('evAltEVRun').click();}""")
 page.wait_for_function("!document.getElementById('evAltEVRun').disabled && document.getElementById('evAltEVStatus').textContent.includes('uygun EV ön planı')",timeout=45000)
 assert page.evaluate("document.getElementById('evAltEVStatus').textContent.includes('2/2')"),page.evaluate("document.getElementById('evAltEVStatus').textContent")
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='EV ön tahmini'")
 assert page.evaluate("['Energy','Soc'].every(k=>document.getElementById('workspaceSummary'+k).textContent!=='—') && document.getElementById('workspaceSummaryEnergyLabel').textContent==='Batarya kullanımı'")
 page.evaluate("""()=>{const r=[...document.getElementById('evAlternativeResults').children].find(x=>x.textContent.includes('Haritadan/koordinattan keşif'));r.querySelectorAll('button')[1].click();window._afterChoice=_calls.length;}""")
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='Seçilen yol' && _map.sources.route.data.features.length===1")
 assert page.evaluate("['Energy','Soc'].every(k=>document.getElementById('workspaceSummary'+k).textContent==='—') && _map.sources.route.data.features[0].geometry.coordinates.some(p=>p[0]===32.6&&p[1]===39.09)")
 print('EV comparison and selected road preview use distinct labels; no stale energy.',flush=True)
 page.evaluate("document.getElementById('guidedCalculate').click()")
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=45000);page.wait_for_timeout(300)
 selected=page.evaluate("""()=>({calls:_calls.slice(_afterChoice).map(x=>x.kind),road:TOSUNRoutePlannerUI.getContext()?.route?.waypoints,geometry:TOSUNRoutePlannerUI.getContext()?.route?.coordinates,energy:TOSUNRouteEnergyUI.getEstimate()?.result?.normal?.kwh})""")
 assert selected['road'] and len(selected['road'])==3 and selected['road'][1]['pauseMin']==45 and [32.6,39.09] in [x[:2] for x in selected['geometry']] and all(x not in ['heigit','osrm'] for x in selected['calls']) and selected['energy']>0,selected
 print('EV comparison and selected discovered route used without new road call; technical point not a visit.')
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='Yolculuk özeti'")
 page.evaluate("""()=>{const $=id=>document.getElementById(id);window._oldRoute=TOSUNRoutePlannerUI.getContext().route;window._oldCallCount=_calls.length;$('evDiscoveryPick').click();_tap(32.65,39.08);}""")
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='Keşif taslağı'")
 assert page.evaluate("TOSUNRoutePlannerUI.getContext().route===_oldRoute && _calls.length===_oldCallCount && document.getElementById('workspaceSummarySoc').textContent==='—' && document.getElementById('workspaceExport').disabled")
 page.evaluate("""()=>{const n=document.getElementById('evMapMode');n.value='route';n.dispatchEvent(new Event('change'));}""")
 page.wait_for_function("document.getElementById('workspaceSummaryTitle').textContent==='Yolculuk özeti'")
 assert page.evaluate("TOSUNRoutePlannerUI.getContext().route===_oldRoute && _calls.length===_oldCallCount")
 print('New draft preserves active plan; returning to route view restores its summary.',flush=True)
 # Smart mode again: simulated rate limit on first probe stops further OSRM discovery, active plan is not touched.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evDiscoveryMode').value='smart';$('evDiscoveryMode').dispatchEvent(new Event('change'));_discoveryMode='quota';window._before=TOSUNRoutePlannerUI.getContext().route;window._beforeCalls=_calls.length;$('evAlternativeRefresh').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length>=1",timeout=30000)
 quota=page.evaluate("""()=>({calls:_calls.slice(_beforeCalls),status:document.getElementById('evAlternativeStatus').textContent,same:TOSUNRoutePlannerUI.getContext().route===_before})""")
 assert quota['same'] and sum(bool(x.get('probe')) for x in quota['calls'])==1 and '429' in quota['status'],quota
 assert len(quota['calls'])<=6,quota
 print('429: no repeat request to locked OSRM, active plan retained:',quota['status'])
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(200);assert page.evaluate("document.getElementById('evDiscoveryCoordinate').value==='' && document.getElementById('evAlternativeResults').children.length===0")
 print('Smart discovery browser accepted; JS errors:',errors);assert not errors,errors
 b.close()
