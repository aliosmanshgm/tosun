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
 assert page.locator('#d26Grid > article').count()==7
 assert page.locator('#d26Grid').is_visible()
 assert page.locator('.d26-hero img').evaluate('(img)=>img.complete && img.naturalWidth>0')
 assert page.locator('#d26Files > button').count()==3
 assert page.locator('#d26VehicleFiles > button').count()==12
 assert page.locator('.appnav .tab').count()==27
 today=page.evaluate('TOSUNDashboard26Model.today()')
 day1=today[:7]+'-01';day2=today
 page.evaluate('''([from,to])=>{const d=T10XApp.getData();d.settings={...d.settings,vehicleName:'Acceptance T10X',ownershipStartDate:'2025-01-01',ownershipStartOdo:30000,currentOdo:36540,currentSoc:76,currentSocUpdatedAt:to+'T10:30:00+03:00'};d.charges=[{id:'old',date:'2024-12-31',odo:29900,type:'DC',scope:'previous_owner',energy:99,cost:9999},{id:'charge1',date:to,odo:36500,type:'AC',scope:'owner_current',energy:20,cost:200,startSoc:30,endSoc:55,durationMin:120},{id:'charge2',date:to,odo:36510,type:'DC',scope:'owner_current',energy:10,cost:null,startSoc:55,endSoc:68,durationMin:10}];d.trips=[{id:'trip1',date:to,distance:100,consumption:18,startSoc:90,endSoc:70}];d.sohTests=[{id:'soh1',method:'bms',date:from,odo:36123,measuredSoh:98.2,soh:98.2}];d.maintenance.config={...d.maintenance.config,startDate:'2024-05-01',startOdo:0,intervalMonths:24,intervalKm:40000};d.maintenance.records=[];d.inspection={config:{firstDueDate:'2025-01-01',intervalMonths:24,warnDays:60},records:[]};d.coverage.policies=[{id:'traffic',type:'traffic',company:'Private Company',startDate:'2025-01-01',endDate:'2027-12-31',premium:5000}];d.phase5.documents=[{id:'doc1',kind:'other',name:'PRIVATE-IDENTIFIER-123456789',date:to,linkType:'general',url:'https://example.com/private'}];d.costs.manual=[{id:'tax1',date:to,category:'tax',title:'Vergi',amount:500}];window._baseBefore=JSON.stringify(d);T10XApp.replaceData(d);window._after=JSON.stringify(T10XApp.getData());}''',[day1,day2])
 page.wait_for_timeout(100)
 assert not errors,errors
 assert '36.540' in page.locator('#d26CockpitMetrics').inner_text()
 assert '98,2' in page.locator('#d26CockpitMetrics').inner_text() and '36.123' in page.locator('#d26CockpitMetrics').inner_text()
 assert '18,0' in page.locator('#d26EnergyBody').inner_text() and '≥ 200,00' in page.locator('#d26EnergyBody').inner_text()
 assert '9999' not in page.locator('#d26EnergyBody').inner_text()
 assert '36.510 km' in page.locator('#d26EnergyBody').inner_text()
 assert 'PRIVATE-IDENTIFIER' not in page.locator('#d26Grid').inner_text()
 assert 'kritik' in page.locator('#d26TaskCount').inner_text()
 page.locator('#d26Files [data-d26-file="maintenance"]').click();assert page.locator('#d26FileDialog').is_visible();assert '40.000' in page.locator('#d26FileBody').inner_text();page.locator('#d26FileGo').click();assert page.locator('#maintenance').is_visible()
 page.locator('.appnav [data-tab="dashboard"]').click();page.locator('#d26EditShortcuts').click();page.locator('[data-d26-remove="charge"]').click();assert page.locator('#d26Shortcuts button').count()==7
 page.locator('#d26ShortcutAdd').select_option('soh');page.locator('#d26ShortcutAddBtn').click();assert page.locator('#d26Shortcuts [data-d26-tab="soh"]').count()==1
 page.locator('[data-d26-move="7"][data-direction="-1"]').click();page.locator('#d26ShortcutDialog [data-d26-close]').click()
 assert page.evaluate("JSON.stringify(T10XApp.getData())===_after")
 assert page.evaluate("JSON.parse(localStorage.getItem('tosun.dashboard26.shortcuts.v1:alice')).includes('soh')")
 page.evaluate("_uid='bob';document.getElementById('appShell').hidden=true") ;page.wait_for_timeout(30);page.evaluate("document.getElementById('appShell').hidden=false");page.wait_for_timeout(50)
 assert page.locator('#d26Shortcuts [data-d26-tab="charges"]').count()==1 and page.locator('#d26Shortcuts [data-d26-tab="soh"]').count()==0
 page.evaluate("_uid='alice';document.getElementById('appShell').hidden=true");page.wait_for_timeout(30);page.evaluate("document.getElementById('appShell').hidden=false");page.wait_for_timeout(50)
 assert page.locator('#d26Shortcuts [data-d26-tab="soh"]').count()==1
 page.locator('#d26PeriodAll').click();assert '01.01.2025' in page.locator('#d26PeriodLabel').inner_text()
 page.locator('#d26PeriodMonth').click()
 page.locator('#d26Shortcuts [data-d26-anchor="quickCurrentOdo"]').click();assert page.locator('#d26QuickEntry').get_attribute('open') is not None;assert page.locator('#quickCurrentOdo').is_visible();page.evaluate("document.getElementById('d26QuickEntry').open=false")
 page.locator('#d26Shortcuts [data-d26-tab="evRoute"][data-d26-anchor=""]').click();assert page.locator('#evRoute').is_visible();assert page.locator('#evRoute').locator('#guidedModeCard').is_visible()
 page.locator('.appnav [data-tab="dashboard"]').click()
 # Every old screen remains reachable through the grouped menu (plus vehicleFile).
 targets=page.locator('.appnav .tab').evaluate_all('(xs)=>xs.map(x=>x.dataset.tab)')
 for tab in targets:
  page.evaluate("""tab=>{const button=document.querySelector('.appnav .tab[data-tab="'+CSS.escape(tab)+'"]');const group=button.closest('.nav-group');if(group&&!group.classList.contains('open'))group.querySelector('.nav-trigger').click();button.click();}""",tab)
  assert page.locator('#'+tab).is_visible(),tab
 page.locator('.appnav [data-tab="dashboard"]').click()
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(70)
  sizes=page.evaluate('''()=>({w:innerWidth,scroll:document.documentElement.scrollWidth,grid:document.querySelector('#d26Grid').getBoundingClientRect().width,nav:document.querySelector('.appnav').getBoundingClientRect().width})''')
  print('Viewport',sizes,flush=True);assert sizes['scroll']<=width+2,sizes
  if width in (390,1440):
   # Screenshots are optional local QA; do not include synthetic data in the patch.
   page.screenshot(path=f'/tmp/d26-dashboard-{width}.png',full_page=True)
 page.evaluate("document.documentElement.setAttribute('data-theme','dark')");page.set_viewport_size({'width':390,'height':900});page.wait_for_timeout(80);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 assert page.evaluate('JSON.stringify(T10XApp.getData())===_after')
 assert not errors,errors
 print('PASS: real dashboard, all seven cards, routing, dates, missing data, local account shortcuts, privacy, period, navigation and responsive layout.')
 b.close()
