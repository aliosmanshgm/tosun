from pathlib import Path
from playwright.sync_api import sync_playwright
import re, json, os
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','', (root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e:(print(e.stack,flush=True),errors.append(str(e))))
 page.set_content(html)
 for f in ['app.css','theme.css','ev-guided-planner.css','ev-route-workspace.css','ev-map-editor.css','ev-charge-opt.css','ev-travel-assistant.css','ev-navigation-export.css','ev-journey-flow.css']:
  page.add_style_tag(path=str(root/f))
 # MapLibre transport stub; exercise actual map events and source rendering, not tile/WebGL networking.
 page.evaluate("""()=>{window.confirm=()=>true;window._map=null;class MockMap{constructor(){this.sources={};this.events={};this.zoom=5;window._map=this;setTimeout(()=>this.emit('load',{}),10);} on(name,layer,cb){if(typeof layer==='function'){cb=layer;layer='';} (this.events[name]??=[]).push({layer,cb});return this;}emit(name,event){for(const x of this.events[name]||[])if(!x.layer)x.cb(event);}addSource(id,data){this.sources[id]={...data,setData(d){this.data=d;}};}getSource(id){return this.sources[id];}addLayer(l){(this.layers??={})[l.id]=l;}getLayer(id){return this.layers?.[id];}removeLayer(id){delete this.layers[id];}removeSource(id){delete this.sources[id];}addControl(){}resize(){}fitBounds(){}easeTo(){}getZoom(){return this.zoom;}remove(){this.removed=true;}queryRenderedFeatures(){return window._hits||[];}}class Bounds{extend(){return this;}}window.maplibregl={Map:MockMap,LngLatBounds:Bounds,NavigationControl:class{}};window._tap=(lon,lat,hits=[])=>{_hits=hits;_map.emit('click',{point:{x:10,y:10},lngLat:{lng:lon,lat}});_hits=[];};}""")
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
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js','ev-map-editor-model.js','ev-map-editor-ui.js','ev-stop-wizard-ui.js','ev-route-workspace-ui.js','ev-navigation-export-engine.js','ev-navigation-export-ui.js','ev-journey-flow-model.js','ev-journey-flow-ui.js','station-memory-model.js','ev-personal-model.js','personal-range-model.js','route-choice-model.js','route-choice-ui.js']:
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
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='preferences' || document.getElementById('journeyFlow').dataset.action==='alternatives'")
 assert page.evaluate("document.getElementById('journeyFlow').dataset.step==='alternatives' && document.getElementById('flowStep-transfer').disabled")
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
 # Repeat from memory; no route request. Highlight second, pick an actual OSRM detour.
 page.evaluate("document.getElementById('evAlternativeRun').click()")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===3")
 assert page.evaluate('_calls.length')==4
 page.evaluate("""()=>{const rows=[...document.getElementById('evAlternativeResults').children];const i=rows.findIndex((x,i)=>i>0&&x.querySelector('strong').textContent.includes('OSRM'));if(i<0)throw Error('OSRM alternative missing');window._selectedAlternative=_map.sources['road-alternatives'].data.features[i].geometry.coordinates;rows[i].querySelectorAll('button')[0].click();rows[i].querySelectorAll('button')[1].click();}""")
 assert page.evaluate("!document.getElementById('evAlternativeClearChoice').hidden && TOSUNRoutePlannerUI.getContext()===null && _calls.length===4")
 page.evaluate("""()=>{const x=document.getElementById('evOsrmElevation');x.value='none';x.dispatchEvent(new Event('change'));if(!TOSUNRoutePlannerUI.hasAlternativeChoice())throw Error('lost road when switching DEM off');x.value='open-meteo';x.dispatchEvent(new Event('change'));if(!TOSUNRoutePlannerUI.hasAlternativeChoice())throw Error('lost road when switching DEM on');}""")
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='80';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));}""")
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='calculate' && !document.getElementById('journeyFlowNext').disabled")
 page.locator('#journeyFlowNext').click();
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=30000);page.wait_for_timeout(250)
 planned=page.evaluate("""()=>{const r=TOSUNRoutePlannerUI.getContext()?.route;return {calls:_calls.slice(4).map(x=>x.kind),coords:r?.coordinates.map(p=>p.slice(0,2)),expected:_selectedAlternative,energy:TOSUNRouteEnergyUI.getEstimate()?.result.normal.kwh,choice:document.getElementById('evAlternativeChoice').textContent,status:document.getElementById('guidedStatus').textContent}}""")
 assert planned['calls']==['elevation','weather'] and all(p in planned['coords'] for p in planned['expected']) and planned['coords'][0]==planned['expected'][0] and planned['coords'][-1]==planned['expected'][-1] and planned['energy']>0,planned
 print('Selected exact detour used in normal guided EV plan, no additional road call:',planned)
 # Full refresh does not silently replace the active candidate or discard the preliminary plan.
 page.evaluate("document.getElementById('guidedRefreshAll').click()")
 assert page.evaluate("_calls.length===6 && TOSUNRoutePlannerUI.getContext()!==null && document.getElementById('guidedStatus').textContent.includes('Seçili alternatif yolu')")
 # In c4, the provider primary would be different without technical controls; actual ordered controls now preserve the alternate.
 page.wait_for_timeout(1200);page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='verify' && !document.getElementById('journeyFlowNext').disabled");page.locator('#journeyFlowNext').click()
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(250)
 checked=page.evaluate("""()=>({status:document.getElementById('optRoadStatus').textContent,verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,calls:_calls.slice(6).map(x=>x.kind),lock:TOSUNChargeOptUI.getResultContext()?.plan.route.routeLock,points:TOSUNChargeOptUI.getJourneySnapshot()?.points})""")
 assert checked.get('verified') and checked['calls']==['osrm','osrm','elevation','weather'] and checked['lock']['technical'] and len(checked['points'])==2,checked
 print('Selected alternative now verified with technical controls and genuine EV events:',checked)
 page.evaluate("document.querySelector('#rcJump').click()")
 page.wait_for_timeout(240)
 print('Personal comparison',page.locator('#rcStatus').inner_text(),flush=True)
 assert page.locator('#rcRows article').count()>=1
 assert not page.locator('#rcExport').is_hidden()
 assert page.evaluate('_calls.length')==10
 # Real verified plan, actual navigation dialog. No network requests when toggling or browsing backups.
 page.wait_for_function("!document.getElementById('guidedNavExport').disabled")
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='export' && !document.getElementById('journeyFlowNext').disabled");page.evaluate("window._navStart=_calls.length");page.locator('#journeyFlowNext').click()
 page.wait_for_function("document.getElementById('navExportDialog').open")
 simple=page.evaluate("""()=>{const $=id=>document.getElementById(id);return {points:$('navExportPoints').children.length,targets:$('navExportTarget').options.length,mode:$('navExportMode').value,coords:$('navExportCoordinates').value,links:[...$('navExportPlatforms').querySelectorAll('a')].map(x=>x.href),google:$('optGoogle').getAttribute('href')}}""")
 assert simple['points']==2 and simple['targets']==1 and simple['mode']=='stops' and 'Sabitleme' not in simple['coords'] and 'waypoints=' not in simple['links'][0] and simple['google'] and 'waypoints=' not in simple['google'],simple
 # GEZ bridge uses actual eligible plan. Browser native share is mocked, never an actual Trumore delivery.
 page.evaluate("""()=>{window._shares=[];window._copies=[];window._shareBehavior='ok';Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{_shares.push(d);if(_shareBehavior==='abort')throw Object.assign(Error('abort'),{name:'AbortError'});if(_shareBehavior==='error')throw Error('error');}});Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>_shareBehavior!=='unsupported'});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{_copies.push(t);}}});}""")
 assert page.locator('#gezTarget option').count()==1
 assert page.locator('#gezTargetList li').count()==1
 assert not page.locator('#gezTargetDetails .gez-experimental').evaluate('(e)=>e.open')
 # Copy the coordinate from the primary card; copying must not imply delivery or completion.
 page.locator('#gezTargetList button').first.click();page.wait_for_function('_copies.length===1')
 assert page.evaluate('_copies[0]')=='39.920000,33.050000' and '0/1 GEZ’e eklendi' in page.locator('#gezProgress').inner_text()
 page.locator('#gezTargetList input[type=checkbox]').check()
 assert '1/1 GEZ’e eklendi' in page.locator('#gezProgress').inner_text() and '0/1 hedef tamamlandı' in page.locator('#gezProgress').inner_text()
 assert page.evaluate("JSON.parse(localStorage.getItem(TOSUNNavigationExport.gezStorageKey('alice'))).records[0].marks[0][1]")=='added'
 # Account switch forces fresh context and reads the persisted record on returning to Alice.
 page.evaluate("_uid='bob';document.getElementById('evRoute').dispatchEvent(new Event('input'))")
 page.wait_for_function("!document.getElementById('navExportDialog').open")
 page.evaluate("document.getElementById('guidedNavExport').click()")
 page.wait_for_function("document.getElementById('navExportDialog').open")
 assert '0/1 GEZ’e eklendi' in page.locator('#gezProgress').inner_text()
 page.evaluate("_uid='alice';document.getElementById('evRoute').dispatchEvent(new Event('input'))")
 page.wait_for_function("!document.getElementById('navExportDialog').open")
 page.evaluate("document.getElementById('guidedNavExport').click()")
 page.wait_for_function("document.getElementById('navExportDialog').open")
 assert '1/1 GEZ’e eklendi' in page.locator('#gezProgress').inner_text() and 'geri yüklendi' in page.locator('#gezStorageNote').inner_text()
 # Experimental actions are still available but collapsed by default.
 page.locator('#gezTargetDetails .gez-experimental summary').click()
 page.locator('#gezTargetDetails').get_by_role('button',name='Konumu GEZ için paylaş',exact=True).click()
 page.wait_for_function("_shares.length===1 && document.getElementById('gezStatus').textContent.includes('doğrulanmadı')")
 gez=page.evaluate("""()=>({shares:_shares,progress:document.getElementById('gezProgress').textContent,coords:document.getElementById('gezTargetDetails').textContent})""")
 assert list(gez['shares'][0])==['url'] and 'query=39.920000%2C33.050000' in gez['shares'][0]['url'] and '0/1 hedef tamamlandı' in gez['progress'],gez
 page.evaluate("window._shareBehavior='abort'")
 page.locator('#gezTargetDetails').get_by_role('button',name='Konumu GEZ için paylaş',exact=True).click();page.wait_for_function("document.getElementById('gezStatus').textContent.includes('iptal')")
 page.evaluate("window._shareBehavior='unsupported'")
 page.locator('#gezTargetDetails').get_by_role('button',name='Konumu GEZ için paylaş',exact=True).click();page.wait_for_function("document.getElementById('gezStatus').textContent.includes('desteklemiyor')")
 assert page.evaluate('_shares.length')==2
 page.locator('#gezTargetDetails').get_by_role('button',name='Koordinatı kopyala',exact=True).click();page.wait_for_function("_copies.length===2")
 assert page.evaluate('_copies[1]')=='39.920000,33.050000'
 page.locator('#gezTargetDetails').get_by_role('button',name='Hedef araçta göründü',exact=True).click()
 assert '1 araçta görüldü' in page.locator('#gezProgress').inner_text()
 page.locator('#gezTargetDetails').get_by_role('button',name='Durağa ulaştım / tamamladım',exact=True).click()
 assert '1/1 hedef tamamlandı' in page.locator('#gezProgress').inner_text()
 page.evaluate("document.getElementById('navExportClose').click();document.getElementById('guidedNavExport').click()")
 page.wait_for_function("document.getElementById('navExportDialog').open")
 assert '1/1 hedef tamamlandı' in page.locator('#gezProgress').inner_text()
 print('GEZ single URL, cancelled/unsupported share, clipboard, manual receipt/arrival, same-plan reopen:',gez)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('navExportMode').value='technical';$('navExportMode').dispatchEvent(new Event('change'));}""")
 technical=page.evaluate("""()=>{const $=id=>document.getElementById(id);return {points:$('navExportPoints').children.length,targets:$('navExportTarget').options.length,coords:$('navExportCoordinates').value,links:[...$('navExportPlatforms').querySelectorAll('a')].map(x=>x.href)}}""")
 assert technical['points']>simple['points'] and technical['targets']==technical['points']-1 and 'Teknik geçiş' in technical['coords'] and 'waypoints=' in technical['links'][0],technical
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('navExportMode').value='stops';$('navExportMode').dispatchEvent(new Event('change'));$('navExportRadius').value='10';$('navExportBackups').open=true;}""")
 page.wait_for_function("document.getElementById('navExportBackupMap').querySelector('svg')")
 backup=page.evaluate("""()=>{const $=id=>document.getElementById(id);return {count:$('navExportBackupCount').textContent,rows:$('navExportBackupList').textContent,points:$('navExportPoints').children.length,targets:$('navExportTarget').options.length,network:_calls.length-_navStart,coords:$('navExportCoordinates').value}}""")
 assert 'Mock CCS' in backup['rows'] and backup['points']==2 and backup['targets']==1 and backup['network']==0 and backup['coords']==simple['coords'],backup
 # Backup handoff is deliberately not in the planned sequence, even after share.
 page.evaluate("window._shareBehavior='ok';window._backupShareStart=_shares.length")
 page.locator('#navExportBackupList').get_by_role('button',name='Koordinatı kopyala',exact=True).first.click()
 page.wait_for_function("_copies.at(-1)==='39.920000,32.950000'")
 page.locator('#navExportBackupList .gez-experimental summary').first.click()
 page.locator('#navExportBackupList').get_by_role('button',name='Yedek konumu GEZ için paylaş',exact=True).first.click()
 page.wait_for_function("_shares.length===_backupShareStart+1 && document.getElementById('gezBackupStatus').textContent.includes('doğrulanmadı')")
 assert page.evaluate("_shares.at(-1).url.includes('query=39.920000%2C32.950000')")
 assert '1/1 hedef tamamlandı' in page.locator('#gezProgress').inner_text() and page.locator('#navExportPoints li').count()==2
 assert page.evaluate('_calls.length-_navStart')==0
 # Preserve a real validated plan and its local-only record for a fresh-document restoration test.
 restart_fixture=page.evaluate("""()=>JSON.parse(JSON.stringify({source:TOSUNChargeOptUI.getResultContext(),snapshot:TOSUNChargeOptUI.getJourneySnapshot(),stored:localStorage.getItem(TOSUNNavigationExport.gezStorageKey('alice')),stations:[_station]}))""")
 page.locator('#gezReset').click()
 assert '0/1 GEZ’e eklendi' in page.locator('#gezProgress').inner_text()
 assert page.evaluate("JSON.parse(localStorage.getItem(TOSUNNavigationExport.gezStorageKey('alice'))).records.length")==0
 # Blocked clipboard: explicit manual selection, no automatic status change.
 page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}})")
 page.locator('#gezTargetList button').first.click()
 page.wait_for_function("document.querySelector('#gezTargetList .gez-copy-fallback')?.value==='39.920000,33.050000'")
 assert '0/1 GEZ’e eklendi' in page.locator('#gezProgress').inner_text()
 page.evaluate("document.getElementById('navExportClose').click()")
 print('Simple/technical export, backup CCS list on verified geometry, zero new service calls:',backup)
 # New manual discovery preview does not replace the existing plan, but cannot export it while browsing.
 page.evaluate("""()=>{const $=id=>document.getElementById(id);window._flowBefore=_calls.length;window._flowPlan=TOSUNChargeOptUI.getResultContext().plan;$('evDiscoveryMode').value='manual';$('evDiscoveryMode').dispatchEvent(new Event('change'));$('evDiscoveryCoordinate').value='39.95,32.95';$('evDiscoveryCoordinate').dispatchEvent(new Event('change'));}""")
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='alternatives' && document.getElementById('guidedNavExport').disabled && document.getElementById('guidedVerify').disabled")
 assert page.evaluate("_calls.length===_flowBefore && TOSUNChargeOptUI.getResultContext().plan===_flowPlan && !TOSUNGuidedNavigation.canExport() && !TOSUNNavigationExportUI.canOpen() && document.getElementById('guidedGoogle').hidden && document.getElementById('journeyFlowMetrics').hidden")
 page.locator('#journeyFlowReturn').click()
 page.wait_for_function("document.getElementById('journeyFlow').dataset.action==='export' && !document.getElementById('guidedNavExport').disabled")
 assert page.evaluate("_calls.length===_flowBefore && TOSUNChargeOptUI.getResultContext().plan===_flowPlan")
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evDiscoveryMode').value='smart';$('evDiscoveryMode').dispatchEvent(new Event('change'));}""")
 print('Preview transfer lock, explicit return to intact verified plan, no additional requests.',flush=True)


 # OSRM stage boundaries may report tiny precision differences from the full geometry.
 # Exercise the actual browser verification pipeline, not just normalization.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const prev=window.fetch;window._boundaryMode='small';window.fetch=async(url,opt)=>{const u=new URL(url);if(!u.host.includes('project-osrm')||!_boundaryMode)return prev(url,opt);const c=u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number));_calls.push({kind:'osrm',points:c});let coords=c,paths=c.slice(1).map((p,i)=>[c[i],p]),w=c.map(location=>({location}));if(_boundaryMode==='small'||_boundaryMode==='large'){w[1]={location:[c[1][0],c[1][1]+(_boundaryMode==='small'?.000007:.0001)]};}else if(_boundaryMode==='collapse'&&c.length>2){w[1]={location:c[0]};coords=[c[0],...c.slice(2)];paths=[[c[0],c[0]],[c[0],c[2]],...c.slice(3).map((p,i)=>[c[i+2],p])];}else if(_boundaryMode==='collapse'&&_calls.slice(_boundaryStart).filter(x=>x.kind==='osrm').length>=3){coords=_selectedAlternative;paths=[coords];}const legs=paths.map(p=>{const d=p.slice(1).reduce((n,x,i)=>n+TOSUNEVRoute.distance(p[i],x)*1000,0);return {distance:d,duration:d/22,steps:d===0?[]:[{geometry:{type:'LineString',coordinates:p}}]}});return {ok:true,status:200,text:async()=>JSON.stringify({code:'Ok',waypoints:w,routes:[{distance:legs.reduce((n,l)=>n+l.distance,0),duration:legs.reduce((n,l)=>n+l.duration,0),geometry:{type:'LineString',coordinates:coords},legs}]})};};window._boundaryStart=_calls.length;document.getElementById('guidedVerify').click();}""")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(250)
 small=page.evaluate("""()=>({verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,status:document.getElementById('optRoadStatus').textContent,calls:_calls.slice(_boundaryStart).map(x=>x.kind)})""")
 assert small.get('verified') and small['calls'][0]=='osrm',small
 print('Boundary precision mismatch under 2 m verified on unchanged overview:',small)
 page.wait_for_timeout(1200);page.evaluate("window._boundaryMode='large';window._boundaryStart=_calls.length;document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(250)
 large=page.evaluate("""()=>({verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,status:document.getElementById('optRoadStatus').textContent,calls:_calls.slice(_boundaryStart).map(x=>x.kind),blocked:document.getElementById('workspaceExport').disabled})""")
 assert not large.get('verified') and large['calls']==['osrm'] and large['blocked'] and 'etap 1/' in large['status'] and 'farkı' in large['status'] and 'gerçek durak 1 → gerçek durak 2' in large['status'],large
 print('Large waypoint mismatch rejected with indexed metre diagnostics and export block:',large)
 page.wait_for_timeout(1200);page.evaluate("window._boundaryMode='collapse';window._boundaryStart=_calls.length;document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(250)
 collapsed=page.evaluate("""()=>({verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,status:document.getElementById('optRoadStatus').textContent,calls:_calls.slice(_boundaryStart).map(x=>x.kind),reqs:_calls.slice(_boundaryStart).filter(x=>x.kind==='osrm').map(x=>x.points),lock:TOSUNChargeOptUI.getResultContext()?.plan.route.routeLock})""")
 assert collapsed.get('verified') and collapsed['calls'][:3]==['osrm','osrm','osrm'] and len(collapsed['reqs'][0])==2 and len(collapsed['reqs'][1])==len(collapsed['reqs'][2])+1 and collapsed['lock']['attempt']==2,collapsed
 print('Collapsed optional pin retried once, verified with mandatory events intact:',collapsed)
 page.evaluate("window._boundaryMode=null")
 # Simulate a provider that visits all pins but detours between them. Two attempts, no DEM/weather, no export.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const prev=window.fetch;window._rejectLock=true;window.fetch=async(url,opt)=>{const u=new URL(url);if(!_rejectLock||!u.host.includes('project-osrm'))return prev(url,opt);const c=u.pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number));_calls.push({kind:'osrm',points:c});const paths=c.slice(1).map((p,i)=>[c[i],[(c[i][0]+p[0])/2,(c[i][1]+p[1])/2+.08],p]);const legs=paths.map(p=>{const d=TOSUNEVRoute.distance(p[0],p[1])*1000+TOSUNEVRoute.distance(p[1],p[2])*1000;return {distance:d,duration:d/22,steps:[{geometry:{type:'LineString',coordinates:p}}]}});const route={distance:legs.reduce((n,l)=>n+l.distance,0),duration:legs.reduce((n,l)=>n+l.duration,0),geometry:{type:'LineString',coordinates:paths.flatMap((p,i)=>i?p.slice(1):p)},legs};return {ok:true,status:200,text:async()=>JSON.stringify({code:'Ok',waypoints:c.map(location=>({location})),routes:[route]})};};window._lockStart=_calls.length;document.getElementById('guidedVerify').click();}""")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(300)
 checked=page.evaluate("""()=>({status:document.getElementById('optRoadStatus').textContent,verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,calls:_calls.slice(_lockStart).map(x=>x.kind),rejected:_map.sources['lock-rejected'].data.features.length,summary:document.getElementById('workspaceSummaryNote').textContent,blocked:document.getElementById('workspaceExport').disabled})""")
 assert not checked.get('verified') and checked['calls']==['osrm','osrm','osrm'] and 'belirgin biçimde farklı' in checked['status'] and checked['rejected']==1 and checked['blocked'] and 'sabitleme' in checked['summary'] and 'Genel geometrik eşleşme' in checked['status'] and page.locator('#evLockRecovery').is_visible(),checked
 print('Persistent divergent route rejected after two attempts, map diagnostics and navigation block:',checked)
 page.evaluate("window._rejectLock=false")
 # Retry the unchanged chosen itinerary after the provider can follow the controls again.
 page.wait_for_timeout(1200);page.evaluate("document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(300)
 recovered=page.evaluate("""()=>({verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,red:_map.sources['lock-rejected'].data.features.length,disabled:document.getElementById('workspaceExport').disabled,canFinish:TOSUNGuidedNavigation.canExport(),status:document.getElementById('optRoadStatus').textContent})""")
 assert recovered.get('verified') and recovered['red']==0 and recovered['canFinish'],recovered
 print('User retry recovered without changing selected route; rejected map line cleared.')
 # Candidate discovery does not mutate current plan; cancellation and input edits remove stale results.
 page.wait_for_timeout(1200);page.evaluate("""()=>{window._before=TOSUNRoutePlannerUI.getContext().route;_delay=400;document.getElementById('evAlternativeRefresh').click();document.getElementById('evAlternativeCancel').click();}""")
 page.wait_for_timeout(650);assert page.evaluate("TOSUNRoutePlannerUI.getContext().route===_before && document.getElementById('evAlternativeResults').children.length===0")
 page.evaluate("""()=>{_delay=0;document.getElementById('evend').value='changed';document.getElementById('evend').dispatchEvent(new Event('input'));}""")
 assert page.evaluate("document.getElementById('evAlternativeClearChoice').hidden && TOSUNRoutePlannerUI.getContext()===null")
 # Multi-stop: keep all ordered coordinates; one main route per provider. One provider unavailable does not lose the other.
 page.wait_for_timeout(1200)
 page.evaluate("""()=>{const $=id=>document.getElementById(id);TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'A',coordinate:[32.85,39.92]},{kind:'visit',label:'B',coordinate:[32.9,39.95],pauseMin:45},{kind:'end',label:'C',coordinate:[33.05,39.92]}]);window._multiStart=_calls.length;_orsStatus=503;$('evAlternativeRefresh').click();}""")
 page.wait_for_function("!document.getElementById('evAlternativeRun').disabled && document.getElementById('evAlternativeResults').children.length===1")
 multi=page.evaluate("""()=>({calls:_calls.slice(_multiStart).map(x=>x.kind),result:document.getElementById('evAlternativeResults').textContent,status:document.getElementById('evAlternativeStatus').textContent,points:TOSUNRoutePlannerUI.getDraftPoints()})""")
 assert multi['calls']==['heigit','osrm'] and '2 etap' in multi['result'] and '503' in multi['status'] and multi['points'][1]['pauseMin']==45,multi
 print('Multi-stop partial results; ordered visit and both legs preserved:',multi)
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(150);assert page.evaluate("document.getElementById('evAlternativeResults').children.length===0 && document.getElementById('evAlternativeClearChoice').hidden")
 assert not page.locator('#journeyFlow').is_visible()
 print('Cancellation, input changes, logout; JS errors:',errors);assert not errors,errors
 # Fresh document and fresh UI memory, with the same validated plan restored by the fixture.
 # Storage is mocked because the sandbox runs HTML from about:blank; no real browser origin is available.
 fresh=b.new_page(viewport={'width':390,'height':844});fresh_errors=[];fresh.on('pageerror',lambda e:fresh_errors.append(str(e)));fresh.set_content(html)
 fresh.evaluate("""f=>{const store=new Map([['tosun:gez-progress:v1:alice',f.stored]]);Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}});window.TOSUNEpvysRemote={uid:()=> 'alice'};window.TOSUNRoutePlannerUI={getStations:()=>f.stations};window.TOSUNChargeOptUI={getAssistantState:()=>({selected:0}),getResultContext:()=>f.source,getJourneySnapshot:()=>f.snapshot};window.TOSUNGuidedNavigation={canExport:()=>true};document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');document.getElementById('evRoute').dataset.plannerMode='standard';}""",restart_fixture)
 for f in ['ev-routing-provider-model.js','ev-route-model.js','ev-navigation-export-engine.js','ev-navigation-export-ui.js']:
  fresh.add_script_tag(path=str(root/f))
 fresh.wait_for_function("!document.getElementById('guidedNavExport').disabled")
 fresh.evaluate("document.getElementById('guidedNavExport').click()")
 fresh.wait_for_function("document.getElementById('navExportDialog').open")
 assert '1/1 hedef tamamlandı' in fresh.locator('#gezProgress').inner_text() and 'geri yüklendi' in fresh.locator('#gezStorageNote').inner_text()
 assert fresh.locator('#gezTargetList input[type=checkbox]').is_checked() and not fresh_errors,fresh_errors
 # Storage write rejection leaves an honest session-only warning and does not falsely confirm a write.
 fresh.evaluate("()=>{localStorage.setItem=()=>{throw Error('quota')};}")
 fresh.locator('#gezTargetDetails').get_by_role('button',name='Bu hedefin teyidini kaldır',exact=True).click()
 assert '0/1 GEZ’e eklendi' in fresh.locator('#gezProgress').inner_text() and 'Kalıcı kayıt kullanılamadı' in fresh.locator('#gezStorageNote').inner_text()
 print('Fresh document restored same-account itinerary marks; storage write failure signalled; JS errors:',fresh_errors)
 b.close()
