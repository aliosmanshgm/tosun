"""Maintenance hub: integration, read-only source records and responsive layout."""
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


 page.evaluate("""()=>{const d=T10XApp.getData();d.settings={...d.settings,currentOdo:39000,ownershipStartDate:'2024-05-01',ownershipStartOdo:0};d.maintenance={config:{startDate:'2025-01-01',startOdo:0,intervalMonths:24,intervalKm:40000,warnDays:90,warnKm:3000},records:[]};d.coverage={warranties:{vehicle:{startDate:'2024-05-01',durationMonths:36,maxOdo:100000}},extensions:[]};d.service={components:[{id:'c1',name:'Amortisör'}],issues:[{id:'i1',title:'Ses',componentId:'c1',status:'resolved',reportDate:'2026-01-01'},{id:'i2',title:'Tekrar',componentId:'c1',status:'open',reportDate:'2026-02-01'}],visits:[{id:'v1',entryDate:'2026-02-01',status:'closed',odo:38000,paidCost:300,totalCost:1000}],actions:[{id:'a1',date:'2026-02-01',visitId:'v1',issueId:'i1',type:'replacement',description:'Amortisör değişimi',newPartNo:'ABC-123',coverageType:'vehicle',coverageDecision:'approved',paid:300,cost:1000}]};T10XApp.replaceData(d);TOSUNDashboard26UI.open('maintenance');}""")
 page.wait_for_timeout(150)
 assert page.locator('#maintenanceHub').is_visible()
 assert 'Akıllı Bakım ve Garanti Takip Merkezi' in page.locator('#maintenanceHub').inner_text()
 assert '40.000 km' in page.locator('#maintenanceHubBody').inner_text()
 assert 'Amortisör' in page.locator('#maintenanceHubBody').inner_text()
 assert '300,00' in page.locator('#maintenanceHubBody').inner_text()
 page.locator('#maintenanceHubBody summary').filter(has_text='Parça değişimleri').click()
 assert page.locator('#maintenanceHubBody').get_by_text('ABC-123',exact=False).is_visible()
 page.locator('#maintenanceHub button[data-goto="warranty"]').click()
 assert page.locator('#warranty').is_visible()
 page.evaluate("TOSUNDashboard26UI.open('maintenance')")
 for width in [390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(50)
  assert page.evaluate("document.getElementById('maintenanceHub').scrollWidth <= document.getElementById('maintenanceHub').clientWidth+2")
 assert page.evaluate("T10XApp.getData().service.actions[0].newPartNo==='ABC-123' && T10XApp.getData().maintenance.records.length===0 && _network.length===0")
 assert not errors,errors
 print('PASS v0.26.6 browser: source data, schedule, warranty navigation, costs, part history, responsive centre, no writes or network.')
 b.close()
