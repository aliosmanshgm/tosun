from pathlib import Path
from playwright.sync_api import sync_playwright
import re, json, os
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','', (root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 page.evaluate('''()=>{const m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},configurable:true});}''')
 page.evaluate('''()=>{document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;
 window.T10XApp={getData:()=>({settings:{currentSoc:80,batteryUsableCapacity:88.5,preferredMinSoc:20,preferredMaxSoc:80},trips:[],charges:[]})};
 window.TOSUNEpdkRegistryUI={routeRows:()=>[]};window._calls=[];window._status=200;window._delay=0;window._missing=false;
 window.fetch=async(url,opt)=>{if(!String(url).includes('/directions/driving-car/geojson'))throw Error('unexpected fetch '+url);const req=JSON.parse(opt.body);_calls.push({url,body:req,key:opt.headers.Authorization});const status=_status,delay=_delay,missing=_missing;if(delay)await new Promise(r=>setTimeout(r,delay));if(opt.signal?.aborted)throw Object.assign(Error('abort'),{name:'AbortError'});if(status!==200)return {ok:false,status};const c=req.coordinates.map(p=>[...p,missing===true?null:missing==='invalid'?false:850]);const legs=c.slice(1).map((p,i)=>{const d=TOSUNEVRoute.distance(p,c[i])*1000;return {distance:d,duration:d/22};});const data={features:[{geometry:{type:'LineString',coordinates:c},properties:{summary:{distance:legs.reduce((a,l)=>a+l.distance,0),duration:legs.reduce((a,l)=>a+l.duration,0)},way_points:c.map((_,i)=>i),segments:legs}}]};return {ok:true,status:200,text:async()=>JSON.stringify(data)};};}''')
 for f in ['ev-routing-provider-model.js','ev-route-model.js','api-quota-cache-model.js','ev-elevation-provider-model.js','station-data.js','api-services.js','ev-energy-model.js','ev-energy-ui.js','ev-travel-assistant-model.js','ev-tomtom-ev-model.js','ev-navigation-hub-model.js','ev-route-ui.js']:
  page.add_script_tag(path=str(root/f))
 page.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');}''')
 page.wait_for_timeout(100)
 result=page.evaluate('''async()=>{const $=id=>document.getElementById(id);const save=k=>{$('apiOrsKey').value=k;$('apiServiceForm').dispatchEvent(new Event('submit',{cancelable:true}));};save('local-test');const points=[{kind:'start',label:'Ankara',coordinate:[32.85,39.92],pauseMin:0},{kind:'visit',label:'Mola',coordinate:[31.41,39.27],pauseMin:30},{kind:'end',label:'Afyon',coordinate:[30.55,38.78],pauseMin:0}];TOSUNRoutePlannerUI.loadDraftPoints(points);const start=await TOSUNRoutePlannerUI.ensureRoute();const first=TOSUNRoutePlannerUI.getContext().route;const reuse=await TOSUNRoutePlannerUI.ensureRoute();const count1=_calls.length;TOSUNRoutePlannerUI.loadDraftPoints(points.map(p=>p.kind==='visit'?{...p,pauseMin:60}:p));const cache=await TOSUNRoutePlannerUI.ensureRoute();const second=TOSUNRoutePlannerUI.getContext().route;const count2=_calls.length;const final=await TOSUNRoutePlannerUI.verifyWaypoints(points.map(p=>p.coordinate));const count3=_calls.length;return {start,reuse,cache,count1,count2,count3,first: first.routing,final:final.routing,legs:second.legs.length,delta:second.elapsedMin-first.elapsedMin,summary:$('evRouteSummary').textContent,topo:$('evTopoStatus').textContent,allRequests:_calls.every(x=>x.key==='local-test'&&x.body.elevation===true&&x.body.instructions===true),containsSecret:JSON.stringify(second).includes('local-test')};}''')
 assert result['start']=='network' and result['reuse']=='unchanged' and result['cache']=='cache', result
 assert result['count1']==result['count2']==1 and result['count3']==2, result
 assert result['first']==result['final'] and result['first']['providerId']=='heigit' and result['legs']==2 and abs(result['delta']-30)<1e-8 and result['allRequests'] and not result['containsSecret'], result
 print('Browser first route, exact cache reuse, changed visit duration, fresh same-provider verification:',json.dumps(result,ensure_ascii=False))
 # Real API service settings, including invalidating a completed route on credential change.
 page.evaluate("document.getElementById('apiTest_route').click()")
 page.wait_for_function("document.getElementById('apiResult_route').textContent.startsWith('Başarılı:')")
 print('API center:',page.locator('#apiResult_route').text_content())
 changed=page.evaluate('''async()=>{const $=id=>document.getElementById(id);_delay=120;const pending=TOSUNRoutePlannerUI.verifyWaypoints(TOSUNRoutePlannerUI.getDraftPoints().map(p=>p.coordinate)).then(()=>false,e=>e.name==='AbortError');$('apiOrsKey').value='new-local-key';$('apiServiceForm').dispatchEvent(new Event('submit',{cancelable:true}));const aborted=await pending;const cleared=TOSUNRoutePlannerUI.getContext()===null&&!TOSUNRoutePlannerUI.routeCurrent();_delay=0;const fresh=await TOSUNRoutePlannerUI.ensureRoute();const keyOk=_calls.at(-1).key==='new-local-key';return {aborted,cleared,fresh,keyOk};}''')
 assert changed==dict(aborted=True,cleared=True,fresh='network',keyOk=True),changed
 print('Credential change and in-flight verification cancellation:',changed)
 bad=page.evaluate('''async()=>{_status=429;const r=await TOSUNRoutePlannerUI.ensureRoute({force:true});return {r,empty:TOSUNRoutePlannerUI.getContext()===null,status:document.getElementById('evStatus').textContent};}''')
 assert bad['empty'] and '429' in bad['status'],bad
 print('429 rejects and clears route:',bad)
 blocked=page.evaluate('''async()=>{_status=200;const n=_calls.length;await TOSUNRoutePlannerUI.ensureRoute({force:true});return _calls.length===n&&document.getElementById('evStatus').textContent.includes('429');}''')
 assert blocked,'Persisted HeiGIT cooldown failed'
 page.evaluate('window._realNow=Date.now;Date.now=()=>_realNow()+66000')
 missing=page.evaluate('''async()=>{_status=200;_missing=true;await TOSUNRoutePlannerUI.ensureRoute({force:true});return {route:!!TOSUNRoutePlannerUI.getContext(),disabled:document.getElementById('evEnergyCalc').disabled,topo:document.getElementById('evTopoStatus').textContent};}''')
 assert missing['route'] and missing['disabled'] and 'eksik' in missing['topo'],missing
 print('Missing elevation disables energy:',missing)
 invalid=page.evaluate('''async()=>{_missing='invalid';await TOSUNRoutePlannerUI.ensureRoute({force:true});return {route:!!TOSUNRoutePlannerUI.getContext(),disabled:document.getElementById('evEnergyCalc').disabled,topo:document.getElementById('evTopoStatus').textContent};}''')
 assert invalid['route'] and invalid['disabled'] and 'eksik' in invalid['topo'],invalid
 print('Non-numeric elevation disables energy:',invalid)
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_timeout(100)
 assert page.evaluate("TOSUNRoutePlannerUI.getContext()===null && TOSUNApiServices.getKey()===''"), 'logout not cleared'
 assert not errors, errors
 print('Logout clears route and key; JS errors:',errors)
 b.close()
