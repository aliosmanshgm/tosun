from pathlib import Path
from playwright.sync_api import sync_playwright
import re, json, os
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','', (root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true});document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;
 window.T10XApp={getData:()=>({settings:{currentSoc:80,batteryUsableCapacity:88.5,preferredMinSoc:20,preferredMaxSoc:80},trips:[],charges:[]})};window.TOSUNEpdkRegistryUI={routeRows:()=>[]};window._calls=[];window._status=200;window._delay=0;
 window.fetch=async(url,opt)=>{const osrm=String(url).includes('router.project-osrm.org');if(!osrm&&!String(url).includes('/directions/driving-car/geojson'))throw Error('unexpected fetch '+url);const c=osrm?new URL(url).pathname.split('/').at(-1).split(';').map(x=>x.split(',').map(Number)):JSON.parse(opt.body).coordinates;_calls.push({osrm,url,method:opt.method,headers:opt.headers||null});const status=_status,delay=_delay;if(delay)await new Promise(r=>setTimeout(r,delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(status!==200)return {ok:false,status};const legs=c.slice(1).map((p,i)=>{const d=TOSUNEVRoute.distance(p,c[i])*1000;return {distance:d,duration:d/22,steps:[{geometry:{type:'LineString',coordinates:[c[i],p]}},{geometry:{type:'LineString',coordinates:[p,p]}}]};});const distance=legs.reduce((a,l)=>a+l.distance,0),duration=legs.reduce((a,l)=>a+l.duration,0);const data=osrm?{code:'Ok',waypoints:c.map(location=>({location})),routes:[{distance,duration,geometry:{type:'LineString',coordinates:c},legs}]}:{features:[{geometry:{type:'LineString',coordinates:c.map(p=>[...p,850])},properties:{summary:{distance,duration},way_points:c.map((_,i)=>i),segments:legs}}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};};}''')
 for f in ['charge-tariff-model.js','ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-charge-opt-model.js','ev-dynamic-weather-model.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','station-price-view.js','ev-route-ui.js','ev-charge-opt-ui.js','ev-guided-planner-model.js','ev-guided-planner-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(250)
 page.evaluate('''()=>{const $=id=>document.getElementById(id);window._points=[{kind:'start',label:'Ankara',coordinate:[32.85,39.92],pauseMin:0},{kind:'visit',label:'Mola',coordinate:[31.41,39.27],pauseMin:30},{kind:'end',label:'Afyon',coordinate:[30.55,38.78],pauseMin:0}];TOSUNRoutePlannerUI.loadDraftPoints(_points);$('evOsrmElevation').value='none';$('evRoutingProvider').value='osrm';$('evRoutingProvider').dispatchEvent(new Event('change'));$('guidedSocConfirmed').checked=false;}''')
 page.wait_for_function("document.getElementById('guidedCalculate').textContent.includes('OSRM')")
 # A real standard mode action must work even without an API key or confirmed SOC.
 page.evaluate("document.getElementById('guidedCalculate').click()")
 page.wait_for_function("TOSUNRoutePlannerUI.routeCurrent() && !document.getElementById('guidedCalculate').disabled")
 first=page.evaluate('''()=>{const $=id=>document.getElementById(id),ctx=TOSUNRoutePlannerUI.getContext();return {calls:_calls.length,provider:ctx.route.routing.providerId,legs:ctx.route.legs.length,summary:$('evRouteSummary').textContent,note:$('guidedStatus').textContent,energy:$('evEnergyCalc').disabled,opt:$('optCalculate').disabled,save:$('guidedSave').disabled,verify:$('guidedVerify').disabled,attr:!$('evOsrmAttribution').hidden,kpis:$('evTopoKpis').children.length,key:TOSUNApiServices.getKey(),method:_calls[0].method,headers:_calls[0].headers};}''')
 assert first['calls']==1 and first['provider']=='osrm' and first['legs']==2 and first['energy'] and first['opt'] and first['save'] and first['verify'] and first['attr'] and first['kpis']==0 and first['key']=='' and first['method']=='GET' and first['headers'] is None, first
 print('Standard road-only result without SOC/key:',json.dumps(first,ensure_ascii=False))
 reuse=page.evaluate('''async()=>{const before=_calls.length,a=await TOSUNRoutePlannerUI.ensureRoute();TOSUNRoutePlannerUI.loadDraftPoints(_points.map(p=>p.kind==='visit'?{...p,pauseMin:60}:p));const b=await TOSUNRoutePlannerUI.ensureRoute();const r=TOSUNRoutePlannerUI.getContext().route;const denied=await TOSUNRoutePlannerUI.verifyWaypoints(_points.map(p=>p.coordinate)).then(()=>false,e=>e.message.includes('rakımı eksik'));return {a,b,before,after:_calls.length,pause:r.pauseMin,denied};}''')
 assert reuse==dict(a='unchanged',b='cache',before=1,after=1,pause=60,denied=True),reuse
 print('OSRM geometry cache, changed visit, blocked final verification:',reuse)
 # Shared per-page rate limiter, including settings test.
 immediate=page.evaluate('''async()=>{const n=_calls.length;try{await TOSUNRoutingProvider.createRouter().route({providerId:'osrm',coordinates:_points.map(p=>p.coordinate)});return false;}catch(e){return e.message.includes('hız sınırı')&&_calls.length===n;}}''')
 assert immediate, 'rate limit failed'
 page.wait_for_timeout(1150)
 page.evaluate("document.getElementById('apiTest_osrm').click()")
 page.wait_for_function("document.getElementById('apiResult_osrm').textContent.startsWith('Başarılı:')")
 assert '2 etap' in page.locator('#apiResult_osrm').text_content()
 print('Independent API test:',page.locator('#apiResult_osrm').text_content())
 # Saving the ORS key must not send it to OSRM or invalidate its independent cache.
 save=page.evaluate('''async()=>{const $=id=>document.getElementById(id);$('apiOrsKey').value='private-ors';$('apiServiceForm').dispatchEvent(new Event('submit',{cancelable:true}));return {current:TOSUNRoutePlannerUI.routeCurrent(),reuse:await TOSUNRoutePlannerUI.ensureRoute(),calls:_calls.length};}''')
 assert save==dict(current=True,reuse='unchanged',calls=2),save
 page.wait_for_timeout(1150)
 # Switch during delayed OSRM request: no stale result or automatic fallback.
 switched=page.evaluate('''async()=>{const $=id=>document.getElementById(id);_delay=120;const n=_calls.length,pending=TOSUNRoutePlannerUI.ensureRoute({force:true});for(let i=0;i<50&&_calls.length===n;i++)await new Promise(r=>setTimeout(r,5));$('evRoutingProvider').value='heigit';$('evRoutingProvider').dispatchEvent(new Event('change'));await pending;_delay=0;const cleared=TOSUNRoutePlannerUI.getContext()===null,points=TOSUNRoutePlannerUI.getDraftPoints().length,before=_calls.length,got=await TOSUNRoutePlannerUI.ensureRoute();return {cleared,points,before,after:_calls.length,got,provider:TOSUNRoutePlannerUI.getContext().route.routing.providerId,enabled:!$('evEnergyCalc').disabled,orsKey:_calls.at(-1).headers.Authorization,osrmNoKey:_calls.filter(x=>x.osrm).every(x=>!x.headers&&!x.url.includes('private-ors'))};}''')
 assert switched==dict(cleared=True,points=3,before=3,after=4,got='network',provider='heigit',enabled=True,orsKey='private-ors',osrmNoKey=True),switched
 print('Provider switch aborts, retains points, restores ORS:',switched)
 page.wait_for_timeout(1150)
 failed=page.evaluate('''async()=>{const $=id=>document.getElementById(id);$('evRoutingProvider').value='osrm';$('evRoutingProvider').dispatchEvent(new Event('change'));_status=429;const n=_calls.length;await TOSUNRoutePlannerUI.ensureRoute({force:true});return {empty:TOSUNRoutePlannerUI.getContext()===null,count:_calls.length-n,osrm:_calls.at(-1).osrm,msg:$('evStatus').textContent};}''')
 assert failed['empty'] and failed['count']==1 and failed['osrm'] and '429' in failed['msg'],failed
 print('OSRM HTTP 429, no fallback:',failed)
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(150)
 assert page.evaluate("TOSUNRoutePlannerUI.getContext()===null && TOSUNApiServices.getKey()==='' && document.getElementById('evRoutingProvider').value==='heigit'"), 'logout not cleared'
 assert not errors,errors
 print('Logout resets session provider; JS errors:',errors)
 b.close()
