"""V4 dashboard regression, real app modules, mocked auth/local storage and network."""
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
 page.set_viewport_size({'width':390,'height':960})
 page.evaluate("""()=>{
  const d=T10XApp.getData();
  d.socSnapshots=[
   {id:'out',date:'2026-12-12T18:39:10+03:00',odo:37116,soc:37,kind:'observation'},
   {id:'back',date:'2026-12-12T23:21:11+03:00',odo:37156,soc:70,kind:'observation'}
  ];
  d.charges=[{id:'bounded',date:'2026-12-12T19:11',durationMin:105,type:'AC',odo:37116,startSoc:37,endSoc:75,energy:34,provider:'Örnek AC'}];
  T10XApp.replaceData(d);
 }""")
 assert page.locator('.appnav [data-tab="planner"]').count()==0
 assert not page.locator('#d26Legacy').is_visible()
 assert not page.locator('#activeDriveFinish55').is_visible()
 page.evaluate("document.querySelector('.appnav [data-tab=trips]').click()")
 rows=page.locator('#historyRows532 .history-row532')
 assert rows.count()==3
 assert '%37' not in rows.nth(0).inner_text()
 charge=rows.nth(1)
 assert '19:11' in charge.inner_text() and '20:56' in charge.inner_text() and '+38 puan' in charge.inner_text()
 page.select_option('#historyKind532','charge')
 assert rows.count()==1
 page.screenshot(path='/tmp/tosun55-history.png')
 rows.first.get_by_role('button',name='Düzenle').click()
 assert page.locator('#charges').is_visible()
 assert page.locator('#chargeId').input_value()=='bounded'
 page.evaluate("document.querySelector('.appnav [data-tab=settings]').click()")
 assert page.locator('.settings-group55[open]').count()==0
 page.locator('#settingsVehicle55 > summary').click()
 assert page.locator('#currentOdo').is_visible() and not page.locator('#apiOrsKey').is_visible()
 page.locator('#settingsVehicle55 summary').first.click()
 page.evaluate('scrollTo(0,0)')
 page.screenshot(path='/tmp/tosun55-settings.png')
 page.evaluate("document.querySelector('.appnav [data-tab=evRoute]').click()")
 page.locator('#evstart').fill('39.92, 32.85')
 page.locator('#evstart').press('Enter')
 page.locator('#evend').fill('38.76, 30.54')
 page.locator('#evendSearch').click()
 page.locator('#evAddVia').click()
 page.locator('#evViaList input').fill('39.41, 31.54')
 page.locator('#evViaList input').press('Enter')
 assert '1 / 10' in page.locator('#viaCount55').inner_text()
 assert '39.41' in page.locator('#evViaList summary').inner_text()
 page.locator('#evViaList summary').click()
 assert not page.locator('#evViaList input').is_visible()
 page.locator('#evAddVia').click()
 second=page.locator('#evViaList article').last
 second.locator('input').fill('39.16, 31.21')
 second.locator('input').press('Enter')
 second.get_by_role('button',name='Durak 2 · ↑ Yukarı',exact=True).click()
 assert '39.16' in page.locator('#evViaList summary').first.inner_text()
 page.locator('#evViaList article').first.get_by_role('button',name='Sil').click()
 assert '1 / 10' in page.locator('#viaCount55').inner_text()
 assert page.evaluate("document.querySelector('#planner').closest('.panel').id")=='evRoute'
 assert page.evaluate("document.querySelector('#routeWorkspaceSidebar').scrollWidth<=document.querySelector('#routeWorkspaceSidebar').clientWidth+2")
 page.locator('#routeWorkspaceSidebar').evaluate("element=>element.scrollIntoView({block:'start'})")
 page.evaluate('scrollBy(0,-65)')
 page.screenshot(path='/tmp/tosun55-route.png')
 assert not errors,errors
 print('OK')
