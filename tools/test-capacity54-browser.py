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
 page.set_viewport_size({'width':390,'height':1220})
 page.evaluate("""()=>{
 const d=T10XApp.getData(),day=n=>TOSUNJourneyReview.localDay(Date.now()-n*86400000);
 Object.assign(d.settings,{ownershipStartOdo:100,ownershipStartDate:day(300),currentOdo:33000,chargingLedgerComplete:true,consumptionCounterConfirmed:true,referenceCapacity:88,batteryUsableCapacity:85,acChargeEfficiency:90});
 d.charges=[];d.driveSessions=[];d.consumptionSnapshots=[];d.trips=[];d.socSnapshots=[];
 for(let i=0;i<12;i++){
 const date=day(1+(11-i)*11)+'T',odo=30000+i*200,id='d'+i,rate=20+(i%3-1)*.3;
 d.charges.push({id:'c'+i,date:date+'08:00',odo,type:'AC',durationMin:220,startSoc:30,endSoc:80,energy:45,scope:'owner_current'});
 const endAt=date+'16:00';
 for(const j of [1,2]){
 const at=j===1?date+'14:00':endAt;
 d.socSnapshots.push({id:'s'+i+j,date:at,odo:odo+(j===1?140:200),soc:(j===1?45:30),kind:'observation',source:'quick'});
 d.consumptionSnapshots.push({id:'r'+i+j,date:at,odo:odo+(j===1?140:200),sinceCharge:rate});
 }
 }
 T10XApp.replaceData(d);document.querySelector('.appnav [data-tab=soh]').click();window.before53=JSON.stringify(T10XApp.getData())}""")
 page.wait_for_timeout(350)
 print(errors,page.inner_text('#cap53')[:400],page.text_content('#route53'))
 page.evaluate("document.querySelector('#cap53').scrollIntoView({behavior:'instant'});scrollBy({top:-75,behavior:'instant'})")
 page.screenshot(path='/tmp/m54.png')
 hist=page.locator('#cap53 > details').filter(has=page.get_by_text('Şarj çevrimleri ve ara okumalar',exact=True))
 hist.locator('summary').first.click()
 cycle=hist.locator('details').first
 cycle.locator('summary').first.click()
 assert 'Başlangıç şarjı' in cycle.inner_text() and '08:00' in cycle.inner_text()
 assert 'Sonraki şarj kaydı bekleniyor' in cycle.inner_text()
 previous=hist.locator('details').nth(1)
 previous.locator('summary').first.click()
 assert 'Sonraki şarj başlangıcı' in previous.inner_text()
 hist.evaluate("element=>element.scrollIntoView()")
 page.evaluate('scrollBy(0,-75)')
 page.screenshot(path='/tmp/m54-cycles.png')
 health=page.locator('#cap53 > details').filter(has=page.get_by_text('Batarya sağlığı ve net kapasite referansı',exact=True))
 health.locator('summary').click()
 health.locator('input').fill('84')
 health.get_by_role('button',name='Net referansı kaydet').click()
 assert page.evaluate('T10XApp.getData().settings.factoryUsableCapacity54')==84
 assert '95,2' in health.text_content()
 page.evaluate("window.before53=JSON.stringify(T10XApp.getData())")
 assert '24' in page.inner_text('.obs531')
 assert '80,0' in page.inner_text('#cap53')
 assert page.evaluate("document.querySelector('#cap53').scrollWidth<=document.querySelector('#cap53').clientWidth+1")
 page.evaluate("document.querySelector('#route53 button').click()")
 assert page.input_value('#evCapacity')=='80'
 page.evaluate("document.querySelectorAll('#route53 button')[1].click()")
 assert page.input_value("#evCapacity")=="85"
 assert page.evaluate("before53===JSON.stringify(T10XApp.getData())")
 loss=page.locator('#cap53 > details').filter(has=page.get_by_text('AC ve DC şarj kayıpları',exact=True))
 loss.locator('summary').click()
 proposal=loss.get_by_role('button',name='AC verim ayarını %89 yap')
 assert proposal.count()==1
 assert page.evaluate('T10XApp.getData().settings.acChargeEfficiency')==90
 page.once('dialog',lambda modal: modal.accept())
 proposal.click()
 assert page.evaluate('T10XApp.getData().settings.acChargeEfficiency')==89
 assert not errors,errors
 print('OK')
