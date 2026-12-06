"""Timeline integration: actual app modules, mocked auth/local storage and network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os, json, base64
root=Path(__file__).resolve().parent.parent
source=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',source,flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
# Local page URL navigation is blocked; embed the exact repository image for visual QA.
html=html.replace('src="assets/t10x-vehicle.jpg"','src="data:image/jpeg;base64,'+base64.b64encode((root/'assets/t10x-vehicle.jpg').read_bytes()).decode()+'"')
html=html.replace('src="assets/icon-192.png"','src="data:image/png;base64,'+base64.b64encode((root/'assets/icon-192.png').read_bytes()).decode()+'"')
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
 page.evaluate('''()=>{const d=T10XApp.getData();d.settings={...d.settings,ownershipStartDate:'2025-01-01',ownershipStartOdo:30000,currentOdo:36540,currentSoc:76};d.vehicleIdentity={profile:{brand:'Togg',model:'T10X',plate:'PRIVATE-PLATE',vin:'PRIVATE-VIN',firstRegistration:'2024-01-01',registrationDate:'2025-01-01',registrationOdo:30000},reports:[{id:'e1',purpose:'purchase',date:'2025-01-01',odo:30000,soh:96.3},{id:'e2',purpose:'other',odo:36500}]};d.maintenance.records=[{id:'m1',type:'periodic',milestone:1,date:'2025-02-01',odo:31000,cost:2000,documentUrl:'https://example.com/private-legacy',nextAdviceDate:'2090-01-01',nextAdviceOdo:71000}];d.service.visits=[{id:'v1',maintenanceId:'m1',status:'closed',entryDate:'2025-02-01',exitDate:'2025-02-02',odo:31000,totalCost:3000}];d.service.actions=[{id:'a1',visitId:'v1',date:'2025-02-01',type:'repair',cost:500}];d.coverage.policies=[{id:'p1',type:'traffic',startDate:'2025-01-01',endDate:'2090-01-01',premium:4000,paymentDate:'2025-01-03'}];d.vehicleFileExtras={tax:[{id:'t1',year:2025,period:'1',paidDate:'2025-01-05',dueDate:'2025-01-31',expenseId:'tx',odo:30000}],roadhelp:[{id:'r1',provider:'PRIVATE-PROVIDER',startDate:'2025-01-01',endDate:'2090-01-01',maxOdo:50000}]};d.costs.manual=[{id:'tx',date:'2025-01-05',category:'tax',title:'PRIVATE-TAX',amount:1000}];d.charges=[{id:'c1',date:'2025-02-03',type:'AC',energy:20,cost:200,odo:31100,startSoc:40,endSoc:60}];d.sohTests=[{id:'s1',date:'2025-03-01',method:'bms',measuredSoh:95.6,soh:95.6,odo:32000}];d.phase5.documents=[{id:'doc1',kind:'invoice',name:'PRIVATE-DOC',date:'2025-02-01',url:'https://example.com/private-legacy',linkType:'maintenance',linkId:'m1'}];T10XApp.replaceData(d);window._before=JSON.stringify(T10XApp.getData());}''')
 page.locator('#d26Grid [data-d26-tab="vehicleTimeline"]').click()
 page.locator('#vltRows .vlt-event').first.wait_for()
 assert page.locator('#vehicleTimeline').is_visible()
 assert page.locator('#vltKind').input_value()=='history'
 assert 'İlk tescil' in page.locator('#vltRows').inner_text()
 assert '8.200,00' in page.locator('#vltSummary').inner_text(),page.locator('#vltSummary').inner_text()
 for word in ['PRIVATE-PLATE','PRIVATE-VIN','PRIVATE-DOC','PRIVATE-PROVIDER','PRIVATE-TAX','https://example.com']:
  assert word not in page.locator('#vehicleTimeline').inner_text(),word
 page.locator('#vltGroup').select_option('maintenance')
 assert 'Toplama dahil değil' in page.locator('#vltRows').inner_text()
 assert '2.000,00' in page.locator('#vltRows').inner_text()
 assert '3.000,00' not in page.locator('#vltRows').inner_text()
 page.locator('#vltRows').get_by_role('button',name='Belgeler (1)').click()
 assert page.locator('#documents').is_visible();assert page.locator('#p5DocumentList article').count()==1
 assert page.locator('#vfDocTarget').is_visible()
 page.evaluate("TOSUNDashboard26UI.open('vehicleTimeline')")
 page.locator('#vltGroup').select_option('tax')
 assert '1.000,00' in page.locator('#vltRows').inner_text()
 page.locator('#vltRows').get_by_role('button',name='Kaynak kayıt').click()
 assert page.locator('#vfDialog').is_visible();page.locator('#vfCancel').click()
 page.evaluate("TOSUNDashboard26UI.open('vehicleTimeline')")
 page.locator('#vltReset').click();page.locator('#vltKind').select_option('schedule');page.locator('#vltGroup').select_option('maintenance');page.locator('#vltAdvanced summary').click();page.locator('#vltMin').fill('70000');page.locator('#vltMin').press('Tab')
 assert '71.000 km' in page.locator('#vltRows').inner_text()
 assert '2.000,00' not in page.locator('#vltRows').inner_text()
 page.locator('#vltReset').click();page.locator('#vltKind').select_option('undated');assert 'Ekspertiz raporu' in page.locator('#vltRows').inner_text()
 page.locator('#vltReset').click();page.locator('#vltGroup').select_option('battery');assert '95,6%' in page.locator('#vltRows').inner_text();assert '32.000 km' in page.locator('#vltRows').inner_text()
 page.locator('#vltAdvanced summary').click();page.locator('#vltFrom').fill('2026-01-01');page.locator('#vltFrom').press('Tab');page.locator('#vltTo').fill('2025-01-01');page.locator('#vltTo').press('Tab');assert 'aralığını kontrol' in page.locator('#vltNotice').inner_text();assert page.locator('#vltExport').is_disabled()
 page.locator('#vltReset').click();page.locator('#vltAdvanced summary').click();page.locator('#vltScope').select_option('previous');assert 'İlk tescil' in page.locator('#vltRows').inner_text();assert 'AC şarj' not in page.locator('#vltRows').inner_text()
 page.locator('#vltReset').click();page.locator('#vltAdvanced summary').click();page.locator('#vltDocsOnly').check();assert 'Periyodik bakım' in page.locator('#vltRows').inner_text();assert 'AC şarj' not in page.locator('#vltRows').inner_text()
 page.locator('#vltReset').click();page.evaluate('''()=>{window._csv='';window._oldBlob=Blob;window.Blob=function(parts,options){_csv=parts.join('');return new _oldBlob(parts,options)};window.URL.createObjectURL=()=> 'blob:mock';window.URL.revokeObjectURL=()=>{};HTMLAnchorElement.prototype.click=function(){}}''');page.locator('#vltExport').click();assert 'Araç km' in page.evaluate('_csv') and 'PRIVATE' not in page.evaluate('_csv') and 'https://' not in page.evaluate('_csv');page.evaluate('()=>{window.Blob=_oldBlob}')
 assert page.evaluate('JSON.stringify(T10XApp.getData())===_before');assert page.evaluate('_network.length')==0
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(60);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
  if width in (390,1440):
   page.screenshot(path=f'/tmp/tosun26d-timeline-{width}.png',full_page=True)
   page.locator('#vltRows').locator('.vlt-event').first.scroll_into_view_if_needed();page.screenshot(path=f'/tmp/tosun26d-events-{width}.png');page.evaluate('window.scrollTo(0,0)')
 page.evaluate("document.documentElement.setAttribute('data-theme','dark')");page.set_viewport_size({'width':390,'height':900});page.wait_for_timeout(70);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 page.evaluate('''()=>{let d=T10XApp.getData();d.charges.push({id:'c2',date:'2025-04-01',type:'DC',odo:32100,cost:300});T10XApp.replaceData(d);}''');assert 'DC şarj' in page.locator('#vltRows').inner_text()
 page.evaluate("document.getElementById('appShell').hidden=true;_uid=null");page.wait_for_timeout(70);assert page.locator('#vltRows').inner_text()=='';assert page.locator('#vltSummary').inner_text()=='';assert page.locator('#vltExport').is_disabled();assert not errors,errors
 print('PASS timeline navigation, canonical costs, date/km filters, source documents, CSV, privacy, live refresh, responsive and no data/network changes.')
 b.close()
