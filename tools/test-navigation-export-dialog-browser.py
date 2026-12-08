"""Use a real dynamically verified optimizer fixture; test the actual modal and links."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os, json, tempfile, subprocess
from urllib.parse import urlparse, parse_qs
root=Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as tmp:
    fixture=Path(tmp)/'plan.json'
    subprocess.run(['node','tests/ev-journey-result.test.js'],cwd=root,env={**os.environ,'TOSUN_NAV_FIXTURE':str(fixture)},check=True)
    plan=json.loads(fixture.read_text())
html=re.sub(r'<script\b[^>]*>.*?</script>','',(root/'index.html').read_text(),flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(html)
    for f in ['app.css','theme.css','ev-navigation-export.css']:
        page.add_style_tag(path=str(root/f))
    page.evaluate('''f=>{window._fixture=f;window._busy=false;window._failed=false;window._pilot=false;window._confirmed=true;window._stations=[];window._disk=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>_disk.get(k)??null,setItem:(k,v)=>_disk.set(k,String(v)),removeItem:k=>_disk.delete(k)},configurable:true});window.TOSUNEpvysRemote={uid:()=> 'test-account'};window.TOSUNRoutePlannerUI={isBrowsingAlternatives:()=>false,getStations:()=>_stations};window.TOSUNGuidedNavigation={canExport:()=>_confirmed};window.TOSUNChargeOptUI={getAssistantState:()=>({busy:_busy,failed:_failed,selected:0}),getResultContext:()=>_fixture.source,getJourneySnapshot:()=>_fixture.snapshot};document.body.classList.remove('auth-locked');document.getElementById('appShell').hidden=false;document.getElementById('evRoute').classList.add('active');document.getElementById('evRoute').dataset.plannerMode='standard';}''',plan)
    for f in ['ev-routing-provider-model.js','ev-route-model.js','ev-navigation-export-engine.js','ev-navigation-export-ui.js']:
        page.add_script_tag(path=str(root/f))
    page.wait_for_function("!document.getElementById('guidedNavExport').disabled")
    page.evaluate("document.getElementById('guidedNavExport').click()")
    page.wait_for_timeout(200)
    page.wait_for_function("document.getElementById('navExportDialog').open",timeout=3000)
    assert page.locator('#navExportPoints li').count()==len(plan['snapshot']['points'])
    links=page.locator('#navExportPlatforms a').evaluate_all('(nodes)=>nodes.map(n=>n.href)')
    google=next(x for x in links if 'google.com/maps/dir' in x)
    q=parse_qs(urlparse(google).query)
    expected=[f"{p['coordinate'][1]:.6f},{p['coordinate'][0]:.6f}" for p in plan['snapshot']['points']]
    assert [q['origin'][0],*q['waypoints'][0].split('|'),q['destination'][0]]==expected
    assert page.locator('#gezTargetList li').count()==len(expected)-1
    assert page.evaluate("TOSUNNavigationExportUI.canOpen()")
    page.evaluate("window._busy=true;TOSUNNavigationExportUI.refresh()")
    page.wait_for_function("!document.getElementById('navExportDialog').open && document.getElementById('guidedNavExport').disabled")
    assert 'sürüyor' in page.locator('#navReason-guidedNavExport').text_content()
    page.evaluate("window._busy=false;window._fixture.source.baseRoute.routing={providerId:'tomtom'};TOSUNNavigationExportUI.refresh()")
    page.wait_for_function("document.getElementById('navReason-guidedNavExport').textContent.includes('TomTom pilot')")
    assert page.evaluate("!TOSUNNavigationExportUI.open()")
    page.evaluate("delete window._fixture.source.baseRoute.routing;TOSUNNavigationExportUI.refresh()")
    page.wait_for_function("!document.getElementById('guidedNavExport').disabled")
    assert page.evaluate("TOSUNNavigationExportUI.open()")
    page.wait_for_function("document.getElementById('navExportDialog').open")
    page.evaluate("document.getElementById('navExportClose').click()")
    assert not errors,errors
    print('PASS real verified fixture: actual dialog click, Google exact ordered coordinates, GEZ list, common open, busy invalidation, explicit pilot block.')
    b.close()
