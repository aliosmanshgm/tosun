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
 for f in ['app.css','theme.css','ev-guided-planner.css','ev-route-workspace.css','ev-map-editor.css','ev-charge-opt.css','ev-travel-assistant.css','ev-journey-flow.css']:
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
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-alternative-ev-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js','ev-map-editor-model.js','ev-map-editor-ui.js','ev-stop-wizard-ui.js','ev-route-workspace-ui.js','ev-navigation-export-engine.js','ev-navigation-export-ui.js','ev-journey-flow-model.js','ev-journey-flow-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 # Override only road responses: two valid providers, overlapping main road and one divergent alternate each.
 page.evaluate("""()=>{const base=window.fetch;window.fetch=async(url,opt)=>{const u=new URL(url),isO=u.host.includes('project-osrm'),isH=u.host==='api.heigit.org';if(!isO&&!isH)return base(url,opt);if(_delay)await new Promise(r=>setTimeout(r,_delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});const body=isH?JSON.parse(opt.body):null,c=isO?u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number)):body.coordinates;const alternatives=isO?u.searchParams.get('alternatives')==='2':!!body.alternative_routes;if(c.length>2)return base(url,opt);_calls.push({kind:isO?'osrm':'heigit',url:String(url),alternatives});if(isH&&_orsStatus!==200)return {ok:false,status:_orsStatus};const a=c[0],b=c.at(-1),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2+(isO?.05:-.05)];const paths=alternatives&&c.length===2?[c,[a,mid,b]]:[c];const dist=points=>points.slice(1).reduce((s,p,i)=>s+TOSUNEVRoute.distance(points[i],p)*1000,0);const routes=paths.map(p=>{const d=dist(p),t=d/(isO?22:21);return {distance:d,duration:t,geometry:{type:'LineString',coordinates:p},legs:[{distance:d,duration:t,steps:[{geometry:{type:'LineString',coordinates:p}}]}]};});const raw=isO?{code:'Ok',waypoints:c.map(location=>({location})),routes}:{features:paths.map(p=>{const d=dist(p),t=d/21;return {geometry:{type:'LineString',coordinates:p.map(x=>[...x,800])},properties:{summary:{distance:d,duration:t},way_points:[0,p.length-1],segments:[{distance:d,duration:t}]}};})};return {ok:true,status:200,text:async()=>JSON.stringify(raw)};};}""")
 # Wizard starts with blank points and alternative discovery is an explicit action.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('stopWizardStart').click();}""")
 page.wait_for_function("window._map && _map.sources['draft-stops']")
 page.evaluate("""()=>{const $=id=>document.getElementById(id);_tap(32.85,39.92);$('stopWizardName').value='Ankara';$('stopWizardAdd').click();_tap(33.05,39.92);$('stopWizardName').value='Varis';$('stopWizardAdd').click();$('stopWizardAlternatives').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===2")
 page.wait_for_function("_map.sources['road-alternatives'].data.features.length===2")
 first=page.evaluate("""()=>({calls:_calls.map(x=>x.kind),context:TOSUNRoutePlannerUI.getContext(),result:document.getElementById('evAlternativeStatus').textContent})""")
 assert first['calls']==['osrm'] and first['context'] is None and 'API anahtarı yok' in first['result'],first
 print('Wizard -> 2 keyless OSRM candidates; no elevation/weather, no active plan:',first)
 # Enable HeiGIT. Short route yields primary + alternatives; duplicate main merged.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('apiOrsKey').value='test-key';$('apiServiceForm').dispatchEvent(new Event('submit',{cancelable:true}));$('evAlternativeRun').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===3")
 page.wait_for_function("_map.sources['road-alternatives'].data.features.length===3")
 second=page.evaluate("""()=>({calls:_calls.map(x=>[x.kind,x.alternatives]),results:[...document.getElementById('evAlternativeResults').children].map(x=>x.textContent),status:document.getElementById('evAlternativeStatus').textContent,paths:_map.sources['road-alternatives'].data.features.map(x=>x.geometry.coordinates)})""")
 assert [x[0] for x in second['calls']]==['osrm','heigit','heigit','osrm'] and second['calls'][2][1] and second['calls'][3][1],second
 assert '1 benzer sonuç' in second['status'] and ('HeiGIT / OSRM' in second['results'][0] or 'OSRM / HeiGIT' in second['results'][0]),second
 print('Both providers, three genuine candidates, overlapping main deduplicated:',second)

 # Comparison uses all candidate roads and a real worker; no weather by default.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='80';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));}""")
 # A checked box alone does not confirm a changed value. No network request on a stale SOC.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evStartSoc').value='79';$('evAltEVRun').click();}""")
 assert page.evaluate("_calls.length===4 && document.getElementById('evAltEVStatus').textContent.includes('SOC değerini teyit')")
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evStartSoc').value='80';$('guidedSocConfirmed').dispatchEvent(new Event('change'));}""")
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='compare' && !document.getElementById('journeyFlowNext').disabled")
 page.locator('#journeyFlowNext').click()
 page.wait_for_function("!document.getElementById('evAltEVRun').disabled && document.getElementById('evAltEVStatus').textContent.includes('uygun EV ön planı')",timeout=45000)
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='alternatives'")
 print('Exact SOC gate and integrated compare action accepted.',flush=True)
 preview=page.evaluate("""()=>({calls:_calls.slice(4).map(x=>x.kind),status:document.getElementById('evAltEVStatus').textContent,table:document.getElementById('evAltEVResults').textContent,context:TOSUNRoutePlannerUI.getContext()})""")
 assert preview['context'] is None and '3/3' in preview['status'] and 'En kısa toplam süre' in preview['table'] and 'Varış SOC (şarjlı)' in preview['table'] and all(c=='elevation' for c in preview['calls']),preview
 print('All three real Worker EV previews, no weather, no active plan changes:',preview)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evAltEVWeather').checked=true;$('evAltEVWeather').dispatchEvent(new Event('change'));window._next=_calls.length;$('evAltEVRun').click();}""")
 page.wait_for_function("!document.getElementById('evAltEVRun').disabled && document.getElementById('evAltEVStatus').textContent.includes('uygun EV ön planı')",timeout=45000)
 second=page.evaluate("""()=>({calls:_calls.slice(_next).map(x=>x.kind),status:document.getElementById('evAltEVStatus').textContent})""")
 assert second['calls']==['weather','weather','weather'] and '3/3' in second['status'],second
 print('Weather enabled; reused terrain profiles:',second)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evBase').value='19';$('evBase').dispatchEvent(new Event('input'));}""")
 assert page.evaluate("document.getElementById('evAltEVResults').children.length===0 && document.getElementById('evAlternativeResults').children.length===3")
 page.evaluate("document.getElementById('evAltEVRun').click();document.getElementById('evAltEVCancel').click()")
 page.wait_for_timeout(400)
 assert page.evaluate("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAltEVResults').children.length===0 && document.getElementById('evAlternativeResults').children.length===3")
 print('Changed input invalidation and cancellation passed; errors:',errors);assert not errors,errors
 # Select one preview with the same strategy; normal guided plan uses the road and terrain preview, not a new road request.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evAltEVWeather').checked=false;$('evAltEVWeather').dispatchEvent(new Event('change'));$('evAltEVStrategy').value='fewest';$('evAltEVStrategy').dispatchEvent(new Event('change'));$('evAltEVRun').click();}""")
 page.wait_for_function("!document.getElementById('evAltEVRun').disabled && document.getElementById('evAltEVStatus').textContent.includes('uygun EV ön planı')",timeout=45000)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);window._afterPreview=_calls.length;$('evAlternativeResults').children[1].querySelectorAll('button')[1].click();if($('guidedStrategy').value!=='fewest')throw Error('preview strategy was not transferred');$('guidedCalculate').click();}""")
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=45000)
 page.wait_for_timeout(250)
 actual=page.evaluate("""()=>({route:!!TOSUNRoutePlannerUI.getContext(),calls:_calls.slice(_afterPreview).map(x=>x.kind),energy:!!TOSUNRouteEnergyUI.getEstimate(),strategy:document.getElementById('guidedStrategy').value})""")
 assert actual['route'] and actual['energy'] and actual['strategy']=='fewest' and actual['calls']==['weather'],actual
 print('Selected OSRM road and same-mode terrain reused; chosen strategy transferred:',actual)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);window._before=TOSUNRoutePlannerUI.getContext().route;window._beforeE=TOSUNRouteEnergyUI.getEstimate();$('evAlternativeRun').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===3")
 # A real HTTP 429 in optional weather comparison must not substitute zero weather or change the active plan.
 page.evaluate("""()=>{const $=id=>document.getElementById(id),base=window.fetch;window.fetch=async(url,opt)=>{if(new URL(url).pathname.includes('/forecast')){_calls.push({kind:'weather429'});return {ok:false,status:429,headers:{get:()=>null}};}return base(url,opt);};$('evAltEVWeather').checked=true;$('evAltEVWeather').dispatchEvent(new Event('change'));window._before429=_calls.length;$('evAltEVRun').click();}""")
 page.wait_for_function("!document.getElementById('evAltEVRun').disabled && document.getElementById('evAltEVStatus').textContent.includes('uygun EV ön planı')",timeout=45000)
 blocked=page.evaluate("""()=>({status:document.getElementById('evAltEVStatus').textContent,table:document.getElementById('evAltEVResults').textContent,calls:_calls.slice(_before429).map(x=>x.kind),unchanged:TOSUNRoutePlannerUI.getContext().route===_before&&TOSUNRouteEnergyUI.getEstimate()===_beforeE})""")
 assert '0/3' in blocked['status'] and '429' in blocked['table'] and 'En kısa toplam süre:' not in blocked['table'] and blocked['unchanged'] and blocked['calls'].count('weather429')==1,blocked
 print('Shared weather 429, no fallback or false ranking, existing plan preserved:',blocked)
 assert not errors,errors
 b.close()
