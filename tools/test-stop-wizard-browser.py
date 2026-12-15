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
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','journey-review-model.js','ev-guided-planner-model.js','ev-guided-planner-ui.js','ev-map-editor-model.js','ev-map-editor-ui.js','ev-stop-wizard-ui.js','ev-route-workspace-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 # Build a complete itinerary from an empty form, using actual map event delegation.
 page.wait_for_function("!document.getElementById('stopWizardStart').disabled")
 page.evaluate("document.getElementById('stopWizardStart').click()")
 page.wait_for_function("window._map && _map.sources['draft-stops']")
 assert page.evaluate("TOSUNMapEditorUI.wizardActive() && document.getElementById('routeWorkspaceForm').inert")
 assert page.evaluate("_calls.length===0 && TOSUNRoutePlannerUI.getContext()===null")
 page.evaluate('''()=>{const $=id=>document.getElementById(id);_tap(32.85,39.92);if($('stopWizardKind').value!=='start')throw Error('start default');$('stopWizardName').value='Ankara';$('stopWizardAdd').click();_tap(33.05,39.92);if($('stopWizardKind').value!=='end')throw Error('end default');$('stopWizardName').value='Varis';$('stopWizardAdd').click();_tap(32.9,39.95);$('stopWizardName').value='Yemek';$('stopWizardPause').value='45';$('stopWizardAdd').click();_tap(32.948,39.92);$('stopWizardKind').value='visit';$('stopWizardKind').dispatchEvent(new Event('change'));$('stopWizardName').value='Yemek ve DC';$('stopWizardPause').value='30';$('stopWizardAlsoCharge').checked=true;$('stopWizardAlsoCharge').dispatchEvent(new Event('change'));$('stopWizardChargeMode').value='time';$('stopWizardChargeMode').dispatchEvent(new Event('change'));$('stopWizardTime').value='15';$('stopWizardAdd').click();if(!/istasyonu seçin/i.test($('stopWizardStatus').textContent))throw Error($('stopWizardStatus').textContent);$('stopWizardStation').value='SRJ/1';$('stopWizardStation').dispatchEvent(new Event('change'));$('stopWizardAdd').click();}''')
 page.wait_for_function("_map.sources['draft-stops'].data.features.length===4")
 before=page.evaluate('''()=>{const $=id=>document.getElementById(id);return {calls:_calls.length,pins:TOSUNMapEditorUI.pins(),ready:!$('stopWizardApply').disabled,summary:$('stopWizardList').textContent,old:TOSUNRoutePlannerUI.getWizardSnapshot(),width:[$('stopWizard').scrollWidth,$('stopWizard').clientWidth]};}''')
 assert before['calls']==0 and before['ready'] and before['old']['start'] is None and before['old']['end'] is None and before['width'][0]<=before['width'][1]+2,before
 assert [p['kind'] for p in before['pins']]==['start','visit','charge','end'] and before['pins'][2]['coordinate']==[32.95,39.92],before
 print('Empty-map draft and off-corridor visit, selected real DC position, zero API calls:',before['pins'])
 # An unanswered selection blocks commit; update an existing point via rendered pin.
 page.evaluate('''()=>{const $=id=>document.getElementById(id);_tap(32.88,39.94);if(!$('stopWizardApply').disabled)throw Error('pending selection must block commit');$('stopWizardDiscardPoint').click();const pin=TOSUNMapEditorUI.pins().find(p=>p.kind==='visit');_tap(...pin.coordinate,[{layer:{id:'draft-stops'},properties:{draftId:pin.id}}]);$('stopWizardPause').value='60';$('stopWizardAdd').click();}''')
 page.locator('#stopWizard').screenshot(path='/tmp/c1_wizard_mobile.png')
 page.evaluate("document.getElementById('stopWizardApply').click()")
 applied=page.evaluate('''()=>({points:TOSUNRoutePlannerUI.getDraftPoints(),calls:_calls.length,closed:!TOSUNMapEditorUI.active(),route:TOSUNRoutePlannerUI.getContext(),inert:document.getElementById('routeWorkspaceForm').inert})''')
 assert applied['calls']==0 and applied['closed'] and applied['route'] is None and not applied['inert'],applied
 assert applied['points'][1]['pauseMin']==60 and applied['points'][2]['stopPolicy']['mode']=='time' and applied['points'][2]['stopPolicy']['minutes']==15 and applied['points'][2]['stopPolicy']['mealMin']==30,applied
 print('Apply-only retains ordered points, meal and fixed charge policy without network:',applied['points'])
 # Reopen, cancel one change, then use explicit calculation with the real optimization Worker.
 page.evaluate('''()=>{const $=id=>document.getElementById(id);$('evRoutingProvider').value='osrm';$('evRoutingProvider').dispatchEvent(new Event('change'));$('guidedAutoPersonal').checked=false;$('evBase').value='18';$('evCapacity').value='88.5';$('evStartSoc').value='80';$('guidedSocConfirmed').checked=true;$('guidedSocConfirmed').dispatchEvent(new Event('change'));}''')
 page.wait_for_function("!document.getElementById('stopWizardStart').disabled")
 page.evaluate('''()=>{const $=id=>document.getElementById(id);$('stopWizardStart').click();_tap(32.88,39.96);$('stopWizardName').value='Vazgec';$('stopWizardAdd').click();$('stopWizardCancel').click();}''')
 assert page.evaluate("TOSUNRoutePlannerUI.getDraftPoints().length===4 && _calls.length===0")
 page.evaluate('''()=>{const $=id=>document.getElementById(id);$('stopWizardStart').click();_tap(32.89,39.92);$('stopWizardKind').value='via';$('stopWizardKind').dispatchEvent(new Event('change'));$('stopWizardName').value='Gecis';$('stopWizardOrder').value='0';$('stopWizardAdd').click();$('stopWizardCalculate').click();}''')
 page.wait_for_function("!document.getElementById('guidedCalculate').disabled",timeout=30000)
 page.wait_for_timeout(250)
 calc=page.evaluate('''()=>{const r=TOSUNRoutePlannerUI.getContext()?.route,a=TOSUNChargeOptUI.getAssistantState(),p=TOSUNRouteEnergyUI.getEstimate();return {points:TOSUNRoutePlannerUI.getDraftPoints(),legs:r?.legs.length,pause:r?.pauseMin,energy:p?.result.normal.kwh,feasible:a.choices.some(c=>c.feasible),calls:_calls.map(x=>x.kind),status:document.getElementById('guidedStatus').textContent};}''')
 assert calc['legs']==4 and calc['pause']==60 and calc['energy']>0 and calc['feasible'] and calc['calls']==['osrm','elevation','weather'],calc
 assert [p['kind'] for p in calc['points']]==['start','via','visit','charge','end'],calc
 print('Explicit apply+calculate invokes real guided pipeline once:',calc)
 page.wait_for_timeout(1200);page.evaluate("document.getElementById('guidedVerify').click()")
 page.wait_for_function("!TOSUNChargeOptUI.getAssistantState().roadBusy",timeout=30000);page.wait_for_timeout(250)
 verified=page.evaluate("TOSUNChargeOptUI.getJourneySnapshot()?.verified")
 assert verified, page.locator('#optRoadStatus').inner_text()
 # Existing verified route preserved on cancel, then stale data invalidates open draft.
 page.wait_for_function("!document.getElementById('stopWizardStart').disabled")
 result=page.evaluate('''()=>{const $=id=>document.getElementById(id),route=TOSUNRoutePlannerUI.getContext().route,n=_calls.length;$('stopWizardStart').click();_tap(32.87,39.97);$('stopWizardName').value='Uzak';$('stopWizardAdd').click();$('stopWizardCancel').click();return {same:TOSUNRoutePlannerUI.getContext().route===route,verified:TOSUNChargeOptUI.getJourneySnapshot()?.verified,extra:_calls.length-n};}''')
 assert result==dict(same=True,verified=True,extra=0),result
 page.evaluate("document.getElementById('stopWizardStart').click();window.dispatchEvent(new Event('tosun-epvys-changed'))")
 page.wait_for_function("!TOSUNMapEditorUI.wizardActive()")
 page.evaluate("document.getElementById('stopWizardStart').click();document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_function("!TOSUNMapEditorUI.wizardActive() && document.getElementById('stopWizardList').children.length===0")
 print('Cancel retains verified plan; data change and logout close draft; JS errors:',errors)
 assert not errors,errors
 b.close()
