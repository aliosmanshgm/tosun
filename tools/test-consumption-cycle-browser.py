"""Common consumption, real application forms + UI, synthetic ledger, no live services."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,os,base64
root=Path(__file__).resolve().parent.parent
source=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',source,flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
html=html.replace('src="assets/t10x-vehicle.jpg"','src="data:image/jpeg;base64,'+base64.b64encode((root/'assets/t10x-vehicle.jpg').read_bytes()).decode()+'"')
css=re.findall(r'<link rel="stylesheet" href="([^"]+)"',source)
scripts=re.findall(r'<script(?: type="module")? src="([^"]+)"></script>',source)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000},timezone_id='Europe/Istanbul');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html)
 for f in css:page.add_style_tag(path=str(root/f))
 page.evaluate('''()=>{window._uid='alice';window._disk=new Map();window._network=[];Object.defineProperty(window,'localStorage',{value:{getItem:k=>_disk.get(k)??null,setItem:(k,v)=>_disk.set(k,String(v)),removeItem:k=>_disk.delete(k)},configurable:true});window.TOSUNEpvysRemote={uid:()=>_uid};window.fetch=async u=>{_network.push(String(u));throw Error('Network disabled');};window.alert=(m)=>{window._alert=m};}''')
 for f in scripts:
  if f=='firebase-sync.js':continue
  page.add_script_tag(path=str(root/f))
 page.evaluate("document.getElementById('authGate').hidden=true;document.getElementById('appShell').hidden=false;document.body.classList.remove('auth-locked')")
 page.wait_for_timeout(150)
 assert not errors,errors
 page.evaluate('''()=>{const d=T10XApp.getData();d.settings={...d.settings,ownershipStartDate:'2026-05-01',ownershipStartOdo:36000,ownershipStartSoc:80,referenceCapacity:88.5,currentOdo:36200,currentSoc:34,currentSocUpdatedAt:'2026-11-02T10:00:00+03:00',consumptionCounterConfirmed:false,chargingLedgerComplete:false};d.charges=[{id:'a',date:'2026-11-01T08:00',odo:36000,type:'DC',durationMin:30,startSoc:30,endSoc:80,energy:45,cost:450,scope:'owner_history'},{id:'b',date:'2026-11-02T10:00',odo:36200,type:'AC',durationMin:30,startSoc:34,endSoc:80,energy:45,cost:450,scope:'owner_history'}];d.trips=[];d.driveSessions=[];d.consumptionSnapshots=[{id:'p1',date:'2026-11-01T09:00',odo:36050,sinceCharge:18},{id:'p2',date:'2026-11-01T14:00',odo:36100,sinceCharge:20}];d.socSnapshots=[{id:'s1',date:'2026-11-01T09:00',odo:36050,soc:70,temp:8},{id:'s2',date:'2026-11-01T14:00',odo:36100,soc:57,temp:6}];T10XApp.replaceData(d);window._base=JSON.stringify(T10XApp.getData());}''')
 page.evaluate("showTab('analytics');document.getElementById('monthlyEnergyFrom').value='2026-11-01';document.getElementById('monthlyEnergyTo').value='2026-11-30';TOSUNMonthlyEnergyUI.render()")
 assert not page.locator('#cycleConfirm').is_checked()
 assert 'Sayaç teyidi kapalı' in page.locator('#cycleStatus').inner_text()
 assert page.evaluate('T10XApp.getData().settings.consumptionCounterConfirmed===false')
 page.locator('#cycleConfirm').check();page.wait_for_timeout(100)
 assert page.evaluate('T10XApp.getData().settings.consumptionCounterConfirmed===true')
 assert '100 km' in page.locator('#cycleSummary').inner_text() and '20,00' in page.locator('#cycleSummary').inner_text()
 assert 'Kısmi' in page.locator('#cycleRows').inner_text()
 assert page.locator('#personalCounterConfirm').is_checked()
 # Existing charge edit path, optional pre-charge reading closes previous cycle.
 page.evaluate("editCharge('b')")
 assert page.locator('#chargePreConsumption').is_visible()
 assert page.locator('#chargePreConsumption').input_value()==''
 page.locator('#chargePreConsumption').fill('21')
 page.evaluate("document.getElementById('chargeForm').requestSubmit()")
 page.wait_for_timeout(100)
 assert page.evaluate("T10XApp.getData().charges.find(x=>x.id==='b').preChargeConsumption===21"),page.evaluate('window._alert')
 assert page.evaluate("T10XApp.getData().charges.length===2 && T10XApp.getData().consumptionSnapshots.length===2")
 page.evaluate("showTab('analytics');TOSUNMonthlyEnergyUI.render()")
 assert '200 km' in page.locator('#cycleSummary').inner_text() and '21,00' in page.locator('#cycleSummary').inner_text() and '42,00' in page.locator('#cycleSummary').inner_text()
 assert 'Kapandı' in page.locator('#cycleRows').inner_text() and '40,71' in page.locator('#cycleRows').inner_text()
 assert '200' in page.locator('#monthlyEnergySummary').inner_text() and '21,0' in page.locator('#monthlyEnergySummary').inner_text()
 page.evaluate("showTab('dashboard');document.getElementById('d26PeriodAll').click()")
 assert '21,0' in page.locator('#d26EnergyBody').inner_text() and '200 km' in page.locator('#d26EnergyBody').inner_text(),page.locator('#d26EnergyBody').inner_text()
 # Setting persists on reloading data and current UI is consistent; no extra drive records or charge kWh.
 page.evaluate("window._after=JSON.stringify(T10XApp.getData());T10XApp.replaceData(JSON.parse(_after));showTab('analytics');TOSUNMonthlyEnergyUI.render()")
 assert page.locator('#cycleConfirm').is_checked()
 assert page.evaluate('JSON.stringify(T10XApp.getData())===_after')
 assert page.locator('#cycleExport').is_enabled()
 # CSV content via browser hook, inspect real download body.
 page.evaluate('''()=>{window._csv='';const old=URL.createObjectURL;URL.createObjectURL=function(blob){blob.text().then(x=>_csv=x);return old.call(URL,blob);};}''')
 page.locator('#cycleExport').click();page.wait_for_timeout(100)
 assert 'Sayaç farkı' in page.evaluate('_csv') and 'Hesaplanan kWh' in page.evaluate('_csv')
 assert '42,00' not in page.evaluate('_csv') # separate independent intervals, not repeated cumulative energy
 # Mobile / desktop QA, table scroll stays local.
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(60)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,page.evaluate('document.documentElement.scrollWidth'))
  if width==390:page.screenshot(path='/mnt/data/TOSUN_v0.26.2_Tuketim_iPhone.png',full_page=False)
 # Shared checkbox can be disabled from route analysis; no write on viewing / exports.
 assert page.evaluate('JSON.stringify(T10XApp.getData())===_after')
 page.evaluate("showTab('evRoute');document.getElementById('personalCounterConfirm').click()")
 assert page.evaluate('T10XApp.getData().settings.consumptionCounterConfirmed===false')
 page.evaluate("showTab('analytics');TOSUNMonthlyEnergyUI.render()")
 assert not page.locator('#cycleConfirm').is_checked() and 'Sayaç teyidi kapalı' in page.locator('#cycleStatus').inner_text()
 page.locator('#cycleConfirm').check();page.locator('#cycleConfirmFrom').fill('2026-11-02');page.locator('#cycleConfirmFrom').dispatch_event('change');page.wait_for_timeout(100)
 assert page.evaluate("T10XApp.getData().settings.consumptionCounterFrom==='2026-11-02' && T10XApp.getData().settings.consumptionCounterConfirmed===false")
 page.locator('#cycleConfirm').check();assert '0 km sayaç' in page.locator('#cycleStatus').inner_text()
 page.evaluate("document.getElementById('appShell').hidden=true");page.wait_for_timeout(100)
 assert page.locator('#cycleRows').inner_text()=='' and page.locator('#cycleStatus').inner_text()==''
 assert not errors,errors
 print('PASS real charge edit, shared confirmation, cycle closure, dashboard/monthly/ownership evidence, CSV, responsive layout and auth gate.')
 b.close()
