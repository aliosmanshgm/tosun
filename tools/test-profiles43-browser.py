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
 page.set_default_timeout(3000)
 page.evaluate("""()=>{
 const d=T10XApp.getData();d.settings={...d.settings,ownershipStartDate:'',currentSoc:80,plannerReserveSoc:15,batteryUsableCapacity:84};
 d.trips=Array.from({length:60},(_,i)=>({id:'t'+i,date:new Date(Date.now()-(i*5+1)*86400000).toISOString().slice(0,10),distance:[36,140,70][i%3],roadClass:['urban','intercity','mixed'][i%3],averageSpeedKmh:[32,93,55][i%3],consumption:[16.5,21.4,18.9][i%3]+(i%7)*.3,temp:i%4*5,notes:'Örnek'}));
 T10XApp.replaceData(d);window.before43=JSON.stringify(T10XApp.getData());document.querySelector('.appnav [data-tab=trips]').click()}""")
 page.wait_for_timeout(200)
 page.set_viewport_size({'width':390,'height':980})
 print(page.inner_text('#profiles43')[:260],errors)
 page.evaluate("profiles43.scrollIntoView({behavior:'instant',block:'start'})")
 page.screenshot(path='/tmp/profiles43.png')
 assert '60 sürüş' in page.inner_text('#profiles43')
 for k in ['speed','temp','distance','seasons','roads']:
  page.select_option('#profiles43 select',k)
  assert page.locator('.p43Row').count()>=2
 page.click('#profiles43 button')
 page.click('#filters43 summary')
 page.select_option('#prRoad43','intercity')
 page.fill('#prSpeed43','90')
 assert 'genel modelin' in page.inner_text('#prResult')
 page.evaluate("prPanel.scrollIntoView({behavior:'instant',block:'start'})")
 page.screenshot(path='/tmp/forecast43.png')
 page.select_option('#prDays43','30')
 assert 'En az 5' in page.inner_text('#prResult')
 page.click('#prReset')
 assert page.input_value('#prRoad43')==''
 assert page.evaluate('before43===JSON.stringify(T10XApp.getData())')
 page.evaluate("editTrip('t0')")
 assert page.input_value('#tripSpeed43')=='32'
 page.fill('#tripSpeed43','44')
 page.select_option('#tripRoad43','mixed')
 page.click('#tripForm button[type=submit]')
 assert page.evaluate("T10XApp.getData().trips.some(t=>t.id==='t0'&&t.roadClass==='mixed'&&t.averageSpeedKmh===44&&t.notes==='Örnek')")
 for w0 in [320,390,768,1440]:
  page.set_viewport_size({'width':w0,'height':900})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),w0
 page.evaluate('appShell.hidden=true')
 page.wait_for_timeout(120)
 assert not page.text_content('#profiles43') and not errors,errors
 print('PASS')
