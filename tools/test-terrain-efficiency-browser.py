from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os
root=Path(__file__).resolve().parent.parent
html=re.sub(r'<script\b[^>]*>.*?</script>','',(root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),headless=True,args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':430,'height':900});errors=[]
 def load(user='alice',stored=None):
  p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_content(html);p.evaluate('''entries=>{window._store=new Map(entries||[]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>_store.get(k)??null,setItem:(k,v)=>_store.set(k,String(v)),removeItem:k=>_store.delete(k)},configurable:true});}''',stored or []);p.add_style_tag(path=str(root/'app.css'));p.add_style_tag(path=str(root/'theme.css'))
  p.evaluate('''u=>{window._user=u;window.TOSUNEpvysRemote={uid:()=>_user};document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true;window._calls=0;window.fetch=async url=>{_calls++;const n=new URL(url).searchParams.get('latitude').split(',').length;return {ok:true,status:200,json:async()=>({elevation:Array(n).fill(850)})};};}''',user)
  for f in ['api-quota-cache-model.js','ev-routing-provider-model.js','ev-route-model.js','ev-elevation-provider-model.js','terrain-efficiency-ui.js']:p.add_script_tag(path=str(root/f))
  p.evaluate('''()=>{document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('settings').classList.add('active');document.getElementById('terrainEfficiency').open=true;window._road=(()=>{const c=[[32.85,39.92],[32.88,39.93]],d=TOSUNEVRoute.distance(...c)*1000,P=TOSUNRoutingProvider;return P.validate({schema:P.SCHEMA,routing:P.metadata(P.OSRM),coordinates:c,waypointIndices:[0,1],segments:[{distance:d,duration:d/22}],distanceMeters:d,durationSeconds:d/22});})();}''')
  p.wait_for_function("document.getElementById('terrainStatsTotals').children.length===7")
  return p
 p=load();assert p.evaluate('TOSUNApiBudget.shared.snapshot().persistent')
 p.evaluate("TOSUNApiBudget.terrain.configure(true)")
 first=p.evaluate("async()=>{const r=await TOSUNElevationProvider.defaultService.enrich(_road,{mode:'balanced',stage:'plan'});return r.elevationDetails}")
 assert first['newPoints']>0 and first['cachedPoints']==0
 p.wait_for_function("TOSUNApiBudget.efficiency.snapshot().stages.plan.success===1")
 p.evaluate("document.getElementById('terrainMapDetails').open=true")
 p.wait_for_function("!document.getElementById('terrainMapCanvas').hidden")
 assert p.evaluate("document.getElementById('terrainMapStatus').textContent.includes('nokta')")
 before=p.evaluate('_calls');p.evaluate("document.getElementById('terrainStatsRefresh').click();document.getElementById('terrainMapZoomIn').click();document.getElementById('terrainMapFit').click();document.getElementById('terrainMapAge').value='old';document.getElementById('terrainMapAge').dispatchEvent(new Event('change'))")
 p.wait_for_function("document.getElementById('terrainMapCanvas').hidden")
 p.evaluate("document.getElementById('terrainMapAge').value='all';document.getElementById('terrainMapAge').dispatchEvent(new Event('change'))")
 assert p.evaluate('_calls')==before
 assert p.evaluate("document.getElementById('terrainEfficiency').scrollWidth<=document.getElementById('terrainEfficiency').clientWidth+2")
 p.locator('#terrainEfficiency').scroll_into_view_if_needed();p.locator('#terrainEfficiency').screenshot(path='/tmp/r2_efficiency_panel.png')
 stored=p.evaluate('[..._store.entries()]');p.close();p=load(stored=stored);repeat=p.evaluate("async()=>{const r=await TOSUNElevationProvider.defaultService.enrich(_road,{mode:'balanced',stage:'compare'});return {details:r.elevationDetails,calls:_calls,stats:TOSUNApiBudget.efficiency.snapshot()}}")
 assert repeat['calls']==0 and repeat['details']['cachedPoints']==repeat['details']['uniquePoints'] and repeat['stats']['stages']['plan']['success']==1 and repeat['stats']['stages']['compare']['success']==1,repeat
 print('Recreated Chromium page with simulated localStorage and zero-network repeat:',repeat['details']['cachedPoints'])
 # Simulated persisted records are scoped to the authenticated account.
 other=load(stored=p.evaluate('[..._store.entries()]'));other.evaluate("async()=>await TOSUNApiBudget.efficiency.record('alice',{stage:'final',status:'success',unique:5,cache:5})");other.evaluate("async()=>await TOSUNApiBudget.efficiency.record('alice',{stage:'final',status:'success',unique:7,cache:7})")
 assert other.evaluate('TOSUNApiBudget.efficiency.snapshot().stages.final.cache')==12
 bob=load('bob',stored=other.evaluate('[..._store.entries()]'));assert bob.evaluate('TOSUNApiBudget.efficiency.snapshot().history.length===0 && TOSUNApiBudget.terrain.snapshot().count===0')
 p.evaluate("document.getElementById('terrainMapDetails').open=true");p.wait_for_function("!document.getElementById('terrainMapCanvas').hidden")
 p.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 p.wait_for_function("document.getElementById('terrainMapCanvas').hidden && !document.getElementById('terrainStatsTotals').children.length")
 count=other.evaluate('TOSUNApiBudget.terrain.snapshot().count');used=other.evaluate('TOSUNApiBudget.shared.snapshot().day');other.on('dialog',lambda d:d.accept());other.evaluate("document.getElementById('terrainStatsClear').click()")
 other.wait_for_function('TOSUNApiBudget.efficiency.snapshot().history.length===0');assert other.evaluate('TOSUNApiBudget.terrain.snapshot().count')==count and other.evaluate('TOSUNApiBudget.shared.snapshot().day')==used
 print('Account isolation, logout canvas clearing, independent reset:',errors);assert not errors
 b.close()
