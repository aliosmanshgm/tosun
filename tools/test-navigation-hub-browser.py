"""Final release: legacy missing SOC, hidden rendering, data and navigation preservation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os, json, base64
root=Path(__file__).resolve().parent.parent
source=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',source,flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
# Local page URL navigation is blocked; embed the exact repository image for visual QA.
html=html.replace('src="assets/t10x-vehicle.jpg"','src="data:image/jpeg;base64,'+base64.b64encode((root/'assets/t10x-vehicle.jpg').read_bytes()).decode()+'"')
css=re.findall(r'<link rel="stylesheet" href="([^"]+)"',source)
scripts=re.findall(r'<script(?: type="module")? src="([^"]+)"></script>',source)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000},timezone_id='Europe/Istanbul');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 for f in css: page.add_style_tag(path=str(root/f))
 page.evaluate('''()=>{window._uid='alice';window._disk=new Map();window._network=[];Object.defineProperty(window,'localStorage',{value:{getItem:k=>_disk.get(k)??null,setItem:(k,v)=>_disk.set(k,String(v)),removeItem:k=>_disk.delete(k)},configurable:true});window.TOSUNEpvysRemote={uid:()=>_uid};window.fetch=async u=>{_network.push(String(u));throw Error('Network disabled in acceptance test');};}''')
 for f in scripts:
  if f=='firebase-sync.js':continue
  try:page.add_script_tag(path=str(root/f))
  except Exception as e:raise RuntimeError(f) from e
 page.evaluate("document.getElementById('authGate').hidden=true;document.getElementById('appShell').hidden=false;document.body.classList.remove('auth-locked')")
 page.wait_for_timeout(150)
 assert not errors,errors
 page.evaluate("document.querySelector('[data-tab=evRoute]').click()")
 page.wait_for_function("!document.getElementById('navigationHub').hidden",timeout=10000)
 assert page.locator('#navigationHub').is_visible() and page.locator('#hubExport').is_disabled()
 assert 'HeiGIT' in page.locator('#hubServices').inner_text()
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('evSearchProvider').value='tomtom';$('evSearchProvider').dispatchEvent(new Event('change'));$('evRoutingProvider').value='osrm';$('evRoutingProvider').dispatchEvent(new Event('change'));$('evOsrmElevation').value='open-meteo';$('evOsrmElevation').dispatchEvent(new Event('change'));$('optDestination').value='45';$('optArrivalTolerance').value='5';$('evReserve').value='15';$('optDestination').dispatchEvent(new Event('input',{bubbles:true}));}""")
 page.wait_for_function("document.getElementById('hubServices').textContent.includes('OSRM') && document.getElementById('hubSoc').textContent.includes('%40')")
 assert 'TomTom Search' in page.locator('#hubServices').inner_text()
 assert page.evaluate('_network.length===0')
 page.locator('#hubSettings').click();assert page.locator('#routeWorkspaceApi').evaluate('(e)=>e.open')
 page.locator('#hubCompare').click();assert page.locator('#evTomTomEV').is_visible()
 page.evaluate("""()=>{const $=id=>document.getElementById(id);$('apiTomTomKey').value='test-only-key';$('apiTomTomConsent').checked=true;$('apiTomTomEnable').click();TOSUNRoutePlannerUI.loadDraftPoints([{kind:'start',label:'Test A',coordinate:[32,39]},{kind:'end',label:'Test B',coordinate:[32.1,39]}]);for(const [id,v] of Object.entries({evCapacity:88.5,evStartSoc:54,evReserve:15,evBase:22,optDestination:45,optMaxPower:180,optPowerFactor:85,optEfficiency:96}))$(id).value=String(v);$('evTTConsent').checked=true;window.fetch=async(url)=>{const u=new URL(url);_network.push(u.pathname);if(!u.pathname.includes('calculateLongDistanceEVRoute'))throw Error('unexpected API');return {ok:true,status:200,json:async()=>({routes:[{summary:{lengthInMeters:8600,travelTimeInSeconds:400,totalChargingTimeInSeconds:0,remainingChargeAtArrivalInkWh:44.25},legs:[{summary:{lengthInMeters:8600,remainingChargeAtArrivalInkWh:44.25},points:[{longitude:32,latitude:39},{longitude:32.1,latitude:39}]}]}]})};};$('evTTRun').click();}""")
 page.wait_for_function("document.getElementById('evTTStatus').textContent.includes('hedefleri karşılıyor')",timeout=12000)
 assert page.locator('#evTTAdopt').is_disabled() and not page.locator('#evTTMap').is_disabled()
 assert 'Şarj durağı yok' in page.locator('#evTTCompare').inner_text()
 assert page.locator('#hubExport').is_disabled()
 assert page.evaluate("_network.length===1&&!JSON.stringify([..._disk]).includes('test-only-key')&&!TOSUNRoutePlannerUI.getContext()")
 page.evaluate("document.getElementById('optDestination').value='46';document.getElementById('optDestination').dispatchEvent(new Event('input',{bubbles:true}))")
 page.wait_for_function("document.getElementById('evTTCompare').children.length===0")
 assert page.locator('#evTTAdopt').is_disabled()
 page.locator('#guidedAdvanced').click();assert page.locator('#navigationHub').is_visible()
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(100)
  assert page.locator('#navigationHub').evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),width
 page.evaluate("document.body.classList.add('auth-locked');document.getElementById('appShell').hidden=true")
 page.wait_for_function("document.getElementById('navigationHub').hidden && document.getElementById('hubServices').textContent===''")
 assert page.evaluate("TOSUNApiServices.getTomTomKey()===''")
 assert not errors,errors
 print('PASS shared navigation hub: independent service selections, zero unsolicited API calls, SOC floor, shortcuts, mock EV result/no stops, input invalidation, disabled export, responsive layout, logout.')
 b.close()
