from pathlib import Path
from playwright.sync_api import sync_playwright
import re, json, os, tempfile, subprocess, base64, hashlib
import numpy as np
import rasterio
from rasterio.transform import Affine
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','', (root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
def fixture(folder,y,x):
 from prepare_offline_dem import tile_name, N
 path=folder/(tile_name(y,x)+'.tif')
 # Synthetic native COG-grid fixture, not real Ankara elevation.
 z=np.broadcast_to((850+100*np.sin((x+np.arange(N)/N-32.85)*20)).astype('float32'),(N,N))
 with rasterio.open(path,'w',driver='GTiff',width=N,height=N,count=1,dtype='float32',crs='EPSG:4326',transform=Affine(1/N,0,x-.5/N,0,-1/N,y+1+.5/N)) as dst:dst.write(z,1)
 return path
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as w:
 folder=Path(tmp)
 for x in (32,33):
  fixture(folder,39,x)
  subprocess.run([os.sys.executable,str(root/'tools/prepare_offline_dem.py'),'--tiles',f'39,{x}','--tiff-dir',str(folder),'--output',str(folder/f'{x}.tdempack')],check=True,capture_output=True,text=True)
 # Same file corrupted by one byte: must reject before any raster update.
 damaged=bytearray((folder/'33.tdempack').read_bytes());damaged[-1]^=1;(folder/'bad.tdempack').write_bytes(damaged)

 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844});page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # The execution sandbox blocks all URL navigations. Exercise real store logic
 # with a minimal asynchronous IndexedDB double, and real SHA-256 via Python.
 page.set_content(html)
 page.expose_function('_sha256',lambda s:hashlib.sha256(base64.b64decode(s)).hexdigest())
 page.evaluate(r"""()=>{const disk={tiles:new Map(),meta:new Map()};let opened=false;
 const db={createObjectStore(){},close(){},transaction(names,mode){let pending=0,ended=false,timer;const tx={error:null,abort(){ended=true;clearTimeout(timer);setTimeout(()=>tx.onabort?.(),0)},objectStore(name){const m=disk[name];const request=fn=>{pending++;clearTimeout(timer);const r={};setTimeout(()=>{if(ended)return;try{r.result=fn();r.onsuccess?.();}catch(e){tx.error=e;ended=true;tx.onerror?.();return;}pending--;complete();},0);return r;};return {get:key=>request(()=>structuredClone(m.get(key))),getAllKeys:()=>request(()=>[...m.keys()]),put:(value,key)=>request(()=>m.set(key??value.id,structuredClone(value))),delete:key=>request(()=>m.delete(key)),clear:()=>request(()=>m.clear())};}};function complete(){clearTimeout(timer);if(!ended&&!pending)timer=setTimeout(()=>{if(!ended&&!pending){ended=true;tx.oncomplete?.();}},0);}complete();return tx;}};
 Object.defineProperty(window,'indexedDB',{configurable:true,value:{open(){const r={result:db};setTimeout(()=>{if(!opened){opened=true;r.onupgradeneeded?.();}r.onsuccess?.();},0);return r;}}});
 Object.defineProperty(crypto,'subtle',{configurable:true,value:{async digest(alg,data){const v=new Uint8Array(data);let s='';for(let i=0;i<v.length;i+=32768)s+=String.fromCharCode(...v.subarray(i,i+32768));const hex=await _sha256(btoa(s));return Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)).buffer;}}});
 }""")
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
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-offline-dem-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-offline-dem-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 # Actual store logic, simulated IndexedDB transactions, file input and real SHA-256.
 page.evaluate("document.getElementById('offlineDemManager').open=true")
 page.wait_for_function("!document.getElementById('demImport').disabled")
 page.locator('#demPackFile').set_input_files(str(folder/'32.tdempack'));page.evaluate("document.getElementById('demImport').click()")
 page.wait_for_function("document.getElementById('demStatus').textContent.includes('1 parça kaydedildi')")
 assert page.evaluate('TOSUNOfflineDEM.store.list().then(x=>x.tiles)')==1
 page.wait_for_function("!document.getElementById('demImport').disabled")
 page.locator('#demPackFile').set_input_files(str(folder/'bad.tdempack'));page.evaluate("document.getElementById('demImport').click()")
 page.wait_for_function("document.getElementById('demStatus').textContent.includes('SHA-256')")
 assert page.evaluate('TOSUNOfflineDEM.store.list().then(x=>x.tiles)')==1
 page.wait_for_function("!document.getElementById('demTest').disabled")
 page.evaluate("document.getElementById('demTest').click()")
 page.wait_for_function("document.getElementById('demStatus').textContent.startsWith('Yerel rakım:')")
 assert page.evaluate('_calls.length')==0
 print('IndexedDB double: pack import, checksum rejection, local coordinate read: OK')
 # Strict missing: no elevation API and no EV result. Route remains for coverage audit.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);window._points=[{kind:'start',label:'Ankara',coordinate:[32.85,39.92],pauseMin:0},{kind:'visit',label:'Mola',coordinate:[32.9,39.92],pauseMin:30},{kind:'charge',label:'Mock CCS',coordinate:_station.coordinate,stationId:_station.id,pauseMin:0},{kind:'end',label:'Varış',coordinate:[33.05,39.92],pauseMin:0}];TOSUNRoutePlannerUI.loadDraftPoints(_points);$('evRoutingProvider').value='osrm';$('evRoutingProvider').dispatchEvent(new Event('change'));$('evOsrmElevation').value='offline-dem';$('evOsrmElevation').dispatchEvent(new Event('change'));$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='80';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));}""")
 page.evaluate('TOSUNRoutePlannerUI.ensureRoute()')
 assert page.evaluate("document.getElementById('evStatus').textContent.includes('Yerel DEM kapsamı eksik')")
 assert page.evaluate("_calls.map(x=>x.kind)")==['osrm']
 assert page.evaluate('!TOSUNRoutePlannerUI.routeCurrent() && !TOSUNRoutingProvider.hasElevation(TOSUNRoutePlannerUI.getContext().route)')
 page.wait_for_function("!document.getElementById('demRouteCoverage').disabled")
 page.evaluate("document.getElementById('demRouteCoverage').click()")
 page.wait_for_function("document.getElementById('demMissing').value.includes('39,33')")
 print('Strict missing leaves only 2D route; coverage identifies missing tile: OK')
 # Hybrid only sends samples outside local coverage.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evOsrmElevation').value='hybrid-dem';$('evOsrmElevation').dispatchEvent(new Event('change'));$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('guidedCalculate').click();}""")
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=30000);page.wait_for_timeout(300)
 mixed=page.evaluate("""()=>{const r=TOSUNRoutePlannerUI.getContext()?.route;return {d:r?.elevationDetails,calls:_calls.map(x=>x.kind),lon:_calls.filter(x=>x.kind==='elevation').flatMap(x=>new URL(x.url).searchParams.get('longitude').split(',').map(Number)),energy:TOSUNRouteEnergyUI.getEstimate()?.result?.normal?.kwh}}""")
 assert mixed['d']['providerId']=='hybrid-dem' and mixed['d']['offlinePoints']>0 and mixed['d']['onlineSourcePoints']>0 and mixed['energy']>0,mixed
 assert all(x>=33-1/1200-1e-6 for x in mixed['lon']),mixed
 print('Hybrid only sends genuinely uncovered samples:',mixed['d']['offlinePoints'],mixed['d']['onlineSourcePoints'],mixed['d']['requests'])
 # Import remainder invalidates old model; replan same road with zero elevation requests.
 page.wait_for_function("!document.getElementById('demImport').disabled")
 page.locator('#demPackFile').set_input_files(str(folder/'33.tdempack'));page.evaluate("document.getElementById('demImport').click()")
 page.wait_for_function("document.getElementById('demStatus').textContent.includes('1 parça kaydedildi')")
 assert page.evaluate('TOSUNRoutePlannerUI.getContext()===null && TOSUNRouteEnergyUI.getEstimate()===null')
 page.evaluate("""()=>{const $=id=>document.getElementById(id);window._startCalls=_calls.length;$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));$('guidedCalculate').click();}""")
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=30000);page.wait_for_timeout(300)
 full=page.evaluate("""()=>{const r=TOSUNRoutePlannerUI.getContext()?.route;return {d:r?.elevationDetails,calls:_calls.slice(_startCalls).map(x=>x.kind),energy:TOSUNRouteEnergyUI.getEstimate()?.result?.normal?.kwh,verify:!document.getElementById('guidedVerify').disabled}}""")
 assert full['d']['offlinePoints']==full['d']['uniquePoints'] and full['d']['requests']==0 and full['energy']>0 and full['verify'],full
 assert 'osrm' not in full['calls'] and 'elevation' not in full['calls'],full
 page.wait_for_timeout(1200);page.evaluate("document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(300)
 final=page.evaluate("""()=>{const r=TOSUNChargeOptUI.getResultContext()?.plan?.route,p=TOSUNChargeOptUI.getJourneySnapshot();return {d:r?.elevationDetails,verified:p?.verified,weather:p?.dynamicWeather?.status,calls:_calls.slice(_startCalls).map(x=>x.kind)}}""")
 assert final.get('verified') and final['weather']=='stable' and final['d']['offlinePoints']==final['d']['uniquePoints'] and final['d']['maxGapMeters']<=501 and 'elevation' not in final['calls'],final
 print('Full local DEM coverage, no extra road on import, fine final dynamic weather:',final['d']['uniquePoints'],final['calls'])
 # A separate store instance reads the same simulated backing database.
 value=page.evaluate("""async()=>{const other=TOSUNOfflineDEM.createStore({notify:()=>dispatchEvent(new Event('tosun-dem-change'))});const n=(await other.list()).tiles,v=(await other.lookup([[32.85,39.92]])).values[0];await other.remove('39,33');return {n,v};}""")
 assert value['n']==2 and 849<=value['v']<=851,value
 page.wait_for_function('TOSUNRoutePlannerUI.getContext()===null',timeout=10000)
 assert page.evaluate('TOSUNRouteEnergyUI.getEstimate()===null')
 assert page.evaluate('TOSUNOfflineDEM.store.list().then(x=>x.tiles)')==1
 print('Second store instance / shared simulated database and invalidation: OK')
 assert not errors,errors
 b.close()
