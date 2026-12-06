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
 assert page.locator('#d26Grid > article').count()==7
 assert page.locator('#d26Grid').is_visible()
 assert page.locator('.d26-hero img').evaluate('(img)=>img.complete && img.naturalWidth>0')
 assert page.locator('#d26Files > button').count()==12
 assert page.locator('.appnav .tab').count()==28
 page.evaluate("""()=>{const d=T10XApp.getData();d.settings={...d.settings,ownershipStartSoc:null,ownershipStartOdo:32356,trackingStartOdo:33537,currentOdo:38912,currentSoc:42,retainedPreference:'preserve-me'};d.vehicleIdentity={profile:{brand:'Togg',plate:'MASK-TEST',vin:'PRIVATE-VIN'},reports:[]};d.maintenance.records=[{id:'m1',date:'2026-05-01',type:'periodic',odo:35000,documentUrl:'https://example.com/maintenance'}];d.phase5.documents=[{id:'doc1',linkType:'maintenance',linkId:'m1',kind:'invoice',name:'Example private document',url:'https://example.com/maintenance'}];T10XApp.replaceData(d);window._before=JSON.stringify(T10XApp.getData());}""")
 page.wait_for_timeout(100)
 assert page.evaluate("T10XApp.getData().settings.currentOdo===38912&&T10XApp.getData().settings.currentSoc===42&&T10XApp.getData().settings.ownershipStartSoc===null")
 assert page.locator('#ownershipStartSoc').input_value()==''
 assert '38.912' in page.locator('#d26CockpitMetrics').inner_text()
 assert page.locator('#vfRecords').locator('article').count()==0
 assert page.locator('#p5DocumentList').locator('article').count()==0
 page.evaluate("TOSUNDashboard26UI.open('vehicleFile')");page.wait_for_timeout(60)
 assert page.locator('#vfRecords article').count()>0
 page.evaluate("T10XPhase5UI.openIndex('all')");page.wait_for_timeout(60)
 assert page.locator('#p5DocumentList article').count()==1
 assert page.locator('#vfRecords article').count()==0
 page.evaluate("TOSUNDashboard26UI.open('dashboard')");page.wait_for_timeout(50)
 assert page.locator('#p5DocumentList article').count()==0
 # Reopening restores all document links, not a stale index, and read-only visits do not save data.
 page.evaluate("TOSUNDashboard26UI.open('documents')");assert page.locator('#p5DocumentList article').count()==1
 assert page.evaluate("JSON.stringify(T10XApp.getData())===_before")
 # Settings save preserves unknown additive keys and a missing ownership SOC.
 page.on('dialog',lambda d:d.accept())
 page.evaluate("TOSUNDashboard26UI.open('settings');document.getElementById('settingsForm').dispatchEvent(new Event('submit',{cancelable:true}))")
 assert page.evaluate("T10XApp.getData().settings.ownershipStartSoc===null&&T10XApp.getData().settings.retainedPreference==='preserve-me'&&T10XApp.getData().settings.currentOdo===38912")
 page.evaluate("(()=>{const d=T10XApp.getData();delete d.settings.ownershipStartSoc;T10XApp.replaceData(d)})()")
 assert page.evaluate("T10XApp.getData().settings.ownershipStartSoc===null&&T10XApp.getData().settings.currentSoc===42")
 assert page.evaluate("JSON.stringify(T10XApp.getData().phase5.documents).includes('doc1')")
 page.evaluate("TOSUNDashboard26UI.open('dashboard')")
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(50)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
 assert not errors,errors
 print('PASS final release: migration without stale SOC/km, lazy file/document renders, original reference, settings merge, six viewport widths.')
 b.close()
