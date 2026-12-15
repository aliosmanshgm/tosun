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
 page.set_default_timeout(3200)
 page.set_viewport_size({'width':390,'height':945})
 page.evaluate("""()=>{
 const d=T10XApp.getData(),start=Date.parse('2026-12-01T10:00Z');
 d.charges=[0,1,2].map(i=>({id:'x'+i,stationId:'s',type:'DC',energy:30,durationMin:20,cost:[0,300,null][i],date:'2026-12-01T1'+i+':00'}));
 d.journeys={records:Array.from({length:6},(_,i)=>({id:'j'+i,plan:{label:'Örnek',departure:new Date(start+i).toISOString(),metrics:{distanceKm:200}},actual:{from:'2026-12-01',to:'2026-12-01',metrics:{arrivalSoc:25}},tracking50:{started:start+i,finished:start+900000+i,log:[85,60,40,25].map((actual,j)=>({actual,km:j*50,now:start+i+j*300000}))}}))};
 T10XApp.replaceData(d);
 const before=JSON.stringify(T10XApp.getData());
 try{T10XApp.updateData(db=>{db.charges=[];throw Error('cancel')})}catch{}
 if(before!==JSON.stringify(T10XApp.getData()))throw Error('mutation escaped');
 const original=localStorage.setItem;window.alert=()=>{};
 localStorage.setItem=(k,v)=>{if(k===T10XApp.storageKey)throw Error('quota');original(k,v)};
 try{T10XApp.updateData(db=>db.charges.pop())}catch{}
 try{T10XApp.replaceData({charges:[]})}catch{}
 localStorage.setItem=original;
 if(before!==JSON.stringify(T10XApp.getData()))throw Error('rollback failed');
 window.ref51=before;
 document.querySelector('.appnav [data-tab=settings]').click();
 integrityScanBtn.click();
 }""")
 page.wait_for_timeout(220)
 print(errors,page.inner_text('#audit51')[:250])
 assert page.locator('#audit51 strong').all_text_contents()==['6','24','1','1']
 page.evaluate("dataIntegrityCard.scrollIntoView({behavior:'instant'});scrollBy({top:-75,behavior:'instant'})")
 page.screenshot(path='/tmp/m51.png')
 assert page.evaluate('ref51===JSON.stringify(T10XApp.getData())')
 page.evaluate("""()=>{localStorage.setItem('tosun-active50-alice','broken');appShell.hidden=true}""")
 page.wait_for_timeout(100)
 page.evaluate("""()=>{appShell.hidden=false;document.querySelector('.appnav [data-tab=evRoute]').click()}""")
 page.wait_for_timeout(120)
 assert 'Üzerine yazılmadı' in page.inner_text('#live49')
 assert page.evaluate("localStorage.getItem('tosun-active50-alice')==='broken'") and not errors,errors
 print('PASS')
