from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','',(root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 ctx=b.new_context();errors=[]
 def load(page,stored=None):
  page.set_content(html)
  page.evaluate('''entries=>{window._store=new Map(entries||[]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>_store.get(k)??null,setItem:(k,v)=>_store.set(k,String(v)),removeItem:k=>_store.delete(k)},configurable:true});}''',stored or [])
  page.evaluate('''()=>{window._user='alice';window.TOSUNEpvysRemote={uid:()=>_user};document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;window._calls=0;window._status=200;window.fetch=async(url,opts)=>{_calls++;const n=new URL(url).searchParams.get('latitude').split(',').length;return {ok:_status===200,status:_status,headers:{get:()=> '120'},json:async()=>_status===200?{elevation:Array(n).fill(850),current:{temperature_2m:20}}:{reason:'Minutely limit'}};};}''')
  for f in ['api-quota-cache-model.js','weather.js','ev-routing-provider-model.js','ev-route-model.js','ev-elevation-provider-model.js','api-services.js']: page.add_script_tag(path=str(root/f))
  page.evaluate("document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false")
  page.wait_for_function("!document.getElementById('apiTerrainRemember').disabled")
 p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));load(p)
 assert p.evaluate('TOSUNApiBudget.shared.snapshot().persistent')
 p.evaluate("document.getElementById('apiTerrainRemember').click()")
 p.wait_for_function('TOSUNApiBudget.terrain.snapshot().enabled')
 first=p.evaluate('''async()=>{const r=await TOSUNElevationProvider.defaultService.lookup([[32.85,39.92],[32.9,39.95]]);return {requests:r.requests,count:TOSUNApiBudget.terrain.snapshot().count,calls:_calls,used:TOSUNApiBudget.shared.snapshot().day};}''')
 assert first==dict(requests=1,count=2,calls=1,used=2),first
 stored=p.evaluate('[..._store.entries()]');p.close();p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));load(p,stored)
 repeat=p.evaluate('''async()=>{const r=await TOSUNElevationProvider.defaultService.lookup([[32.85,39.92],[32.9,39.95]]);return {requests:r.requests,persistent:r.persistentPoints,calls:_calls,used:TOSUNApiBudget.shared.snapshot().day};}''')
 assert repeat==dict(requests=0,persistent=2,calls=0,used=2),repeat
 print('Fresh browser page with preserved simulated local storage:',repeat)
 second=ctx.new_page();second.on('pageerror',lambda e:errors.append(str(e)));load(second,p.evaluate('[..._store.entries()]'))
 r=second.evaluate('''async()=>{_status=429;try{await TOSUNElevationProvider.defaultService.lookup([[33,39]]);}catch(e){return {status:e.status,calls:_calls};}}''')
 assert r==dict(status=429,calls=1),r
 p.evaluate('entries=>{for(const [k,v] of entries)_store.set(k,v);}',second.evaluate('[..._store.entries()]'))
 blocked=p.evaluate('''async()=>{try{await T10XWeather.openMeteoCurrent(39.92,32.85);}catch(e){return {status:e.status,calls:_calls,day:TOSUNApiBudget.shared.snapshot().day};}}''')
 assert blocked==dict(status=429,calls=0,day=3),blocked
 print('Persisted 429 blocks device weather in recreated page:',blocked)
 p.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;window._user='bob'")
 p.wait_for_function('document.getElementById("apiTerrainRemember").disabled')
 assert p.evaluate('TOSUNApiBudget.terrain.snapshot().count===0')
 p.evaluate("document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false")
 p.wait_for_function('!document.getElementById("apiTerrainRemember").disabled')
 assert p.evaluate('!TOSUNApiBudget.terrain.snapshot().enabled && TOSUNApiBudget.terrain.snapshot().count===0')
 second.on('dialog',lambda d:d.accept());second.evaluate("document.getElementById('apiTerrainClear').click()")
 second.wait_for_function('TOSUNApiBudget.terrain.snapshot().count===0')
 assert second.evaluate('TOSUNApiBudget.shared.snapshot().day===3')
 print('Account isolation, UI deletion retains quota, JS errors:',errors)
 assert not errors,errors
 b.close()
