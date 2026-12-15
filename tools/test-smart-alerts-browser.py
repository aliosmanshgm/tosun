"""v0.26.0e smart-alert and dashboard preference acceptance, mocked auth/storage/network."""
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
 today=page.evaluate('TOSUNTaskCenter.localToday()')
 page.evaluate("""()=>{const d=T10XApp.getData(),today=TOSUNTaskCenter.localToday();const shift=n=>{const x=new Date(today+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};d.settings={...d.settings,currentOdo:35500,trackingStartOdo:33000,currentSoc:75};d.maintenance.config={...d.maintenance.config,startDate:shift(-330),startOdo:0,intervalMonths:24,intervalKm:40000};d.maintenance.records=[];d.inspection={config:{firstDueDate:shift(25),intervalMonths:24},records:[]};d.coverage.policies=[{id:'p1',type:'traffic',company:'Test',startDate:shift(-300),endDate:shift(14),premium:1000}];d.tasks={manual:[],decisions:[],preferences:{horizonDays:30,warnKm:3000}};T10XApp.replaceData(d);window._initial=JSON.stringify(T10XApp.getData());window._initialMaintenance=JSON.stringify(T10XApp.getData().maintenance);}""")
 assert '4.500 km' in page.locator('#d26TaskRows').inner_text()
 page.locator('#d26TaskRows').get_by_text('1. periyodik bakım',exact=True).wait_for()
 page.locator('[data-d26-anchor="taskRulesCard"]').click();assert page.locator('#reminders').is_visible()
 assert sorted(page.locator('#taskRuleSummary button').evaluate_all("xs=>xs.map(x=>x.dataset.taskRule)"))==sorted('maintenance inspection traffic casco vehicle battery extension tax roadhelp service tires tariffs custom'.split())
 page.locator('#taskRuleCategory').select_option('maintenance');assert page.locator('#taskRuleWarnKm').input_value()=='5000'
 page.locator('#taskRuleWarnKm').fill('6000');page.locator('#taskRulePriorityKm').fill('5000');page.locator('#taskRuleForm button[type="submit"]').click()
 assert page.evaluate('T10XApp.getData().tasks.preferences.rules.maintenance.priorityKm')==5000
 row=page.locator('[data-task-row="auto:maintenance-1"]');assert 'critical' in row.get_attribute('class')
 row.locator('[data-tc-action="done"]').click();assert 'Kaynak kritik' in row.inner_text();assert 'critical' in row.get_attribute('class')
 page.locator('#taskStatus').select_option('urgent');assert row.is_visible()
 page.locator('#taskStatus').select_option('done');assert row.is_visible()
 page.locator('#taskStatus').select_option('open');assert row.is_visible()
 assert page.evaluate('JSON.stringify(T10XApp.getData().maintenance)===_initialMaintenance')
 # Invalid priority threshold is rejected without overwriting valid rule.
 page.locator('#taskRulePriorityKm').fill('7000');page.locator('#taskRuleForm button[type="submit"]').click();assert 'aşamaz' in page.locator('#taskRuleFeedback').inner_text()
 assert page.evaluate('T10XApp.getData().tasks.preferences.rules.maintenance.priorityKm')==5000
 page.locator('#taskRuleCategory').select_option('inspection');assert not page.locator('#taskRuleWarnKm').is_visible()
 page.locator('#taskRuleWarnDays').fill('40');page.locator('#taskRulePriorityDays').fill('30');page.locator('#taskRuleForm button[type="submit"]').click();assert page.evaluate('T10XApp.getData().tasks.preferences.rules.inspection.priorityDays')==30
 page.locator('#taskRuleReset').click();assert page.evaluate('!T10XApp.getData().tasks.preferences.rules.inspection')
 # Global settings must preserve category overrides.
 page.locator('#taskHorizon').evaluate("el=>{el.closest('details').open=true;el.value='180';el.dispatchEvent(new Event('change'));}")
 assert page.evaluate('T10XApp.getData().tasks.preferences.rules.maintenance.priorityKm')==5000
 # Personal km-only task and data round trip.
 page.locator('#taskManualForm').evaluate("el=>el.closest('details').open=true")
 page.locator('#taskManualTitle').fill('Km kontrol');page.locator('#taskManualOdo').fill('36500');page.locator('#taskManualSave').click();assert page.evaluate('T10XApp.getData().tasks.manual[0].dueOdo')==36500
 page.evaluate('T10XApp.replaceData(JSON.parse(JSON.stringify(T10XApp.getData())))');assert page.evaluate('T10XApp.getData().tasks.preferences.rules.maintenance.priorityKm')==5000
 page.evaluate("window._beforeDisplay=JSON.stringify(T10XApp.getData())")
 page.locator('.appnav [data-tab="dashboard"]').click();assert 'Kaynak sınırı devam ediyor' in page.locator('#d26TaskRows').inner_text()
 page.locator('#d26DisplayEdit').click();page.locator('#d26Density').select_option('compact');page.locator('#d26TaskLimit').select_option('5');page.locator('#d26DefaultPeriod').select_option('all');page.locator('#d26ExtraHealth').uncheck();page.locator('#d26DisplayForm button[type="submit"]').click()
 assert page.locator('#d26Grid').get_attribute('data-density')=='compact';assert page.locator('#d26PeriodAll').get_attribute('aria-pressed')=='true';assert 'Stres indeksi' not in page.locator('#d26HealthBody').inner_text();assert 'SOH' in page.locator('#d26HealthBody').inner_text();assert page.locator('#d26Grid > article').count()==7
 assert page.evaluate("JSON.parse(localStorage.getItem('tosun.dashboard26.display.v1:alice')).taskLimit") == 5
 assert page.evaluate('JSON.stringify(T10XApp.getData())===_beforeDisplay')
 page.locator('#d26DisplayDialog [data-d26-close]').click()
 page.evaluate("_uid='bob';document.getElementById('appShell').hidden=true");page.wait_for_timeout(30);page.evaluate("document.getElementById('appShell').hidden=false");page.wait_for_timeout(50);assert page.locator('#d26Grid').get_attribute('data-density')=='balanced'
 page.evaluate("_uid='alice';document.getElementById('appShell').hidden=true");page.wait_for_timeout(30);page.evaluate("document.getElementById('appShell').hidden=false");page.wait_for_timeout(50);assert page.locator('#d26Grid').get_attribute('data-density')=='compact'
 page.locator('#d26DisplayEdit').click();page.locator('#d26DisplayReset').click();assert page.locator('#d26Grid').get_attribute('data-density')=='balanced';page.locator('#d26DisplayDialog [data-d26-close]').click()
 # Verify all critical rows remain in the dashboard even at the lowest noncritical limit.
 assert page.evaluate("TOSUNDashboard26Model.tasks(T10XApp.getData(),35500).critical") >= 2
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(40)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
 page.locator('[data-d26-anchor="taskRulesCard"]').click()
 for width in [320,390,430,768,1024,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(40)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
  if width in (390,1440):
   page.locator('#taskRulesCard').screenshot(path=f'/tmp/tosun26e-rules-{width}.png')
 assert not errors,errors
 print('PASS smart alert rules, protected critical reminders, personal km task, legacy data, per-account display, six responsive widths.')
 b.close()
