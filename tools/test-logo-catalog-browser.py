"""Controlled Chromium test: actual logo UI, saved page files and mocked cross-origin failure / cloud backend."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import base64, json, os, re

root=Path(__file__).resolve().parent.parent
html=(root/'index.html').read_text()
start=html.index('<article class="card" id="logoPanel">')
end=html.index('</article>',start)+len('</article>')
fixture=json.loads((root/'tests/logo-fixture.json').read_text())
red,blue,green=[base64.b64decode(x.split(',',1)[1]) for x in fixture]
with sync_playwright() as w, TemporaryDirectory() as td:
    browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    page=browser.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.set_content('<main id="appShell">'+html[start:end]+'</main>')
    for f in ['app.css','theme.css']:
        page.add_style_tag(path=str(root/f))
    for f in ['charge-tariff-model.js','charge-registry-model.js','brand-logo.js','brand-logo-library.js']:
        page.add_script_tag(path=str(root/f))
    page.evaluate('''()=>{const M=TOSUNLogoLibrary,L=TOSUNBrandLogos;window._net=[];window._writes=[];window._serial=0;window._lib=M.normalize(null);window._rows=['Trugo','ZES','Eşarj','WAT Mobilite','Yeni Marka'].map((brand,i)=>({brand,id:String(i),registrySource:'epdk-rest'}));window.TOSUNEpdkRegistryUI={snapshot:()=>({rows:_rows})};window.fetch=async(u,o)=>{_net.push(String(u));throw new TypeError('Failed to fetch');};window.TOSUNLogoSync={status:()=>({uid:'test-owner',loaded:true,connected:true,busy:false,active:Object.values(_lib.entries).filter(e=>!e.deleted).length,archived:0}),entry:b=>M.entry(_lib,b),revision:b=>M.entry(_lib,b)?.rev||null,snapshot:()=>_lib,changeMany:async ops=>{const prepared=ops.map(op=>({...op,rev:'test_revision_'+String(++_serial).padStart(8,'0'),at:'2026-12-12T00:00:00Z'}));const next=M.propose(_lib,prepared);if(!next)throw Error('conflict');_lib=next;_writes.push(ops.map(op=>op.brand));L.replaceVisible(M.visible(_lib));return {count:ops.length,originalFailures:0};}};}''')
    page.add_script_tag(path=str(root/'brand-logo-ui.js'))
    page.locator('#logoCatalogDetails summary').click()
    page.locator('#logoCatalogDefaults').click()
    trugo=page.locator('#logoCatalogResults .oc-row-actions').filter(has=page.get_by_role('link',name='Trugo · Görseli aç',exact=True))
    trugo.get_by_role('button',name='Logoyu al').click()
    page.wait_for_function("document.getElementById('logoFeedback').textContent.includes('CORS')")
    assert page.evaluate('_writes.length===0&&_net.length===1')
    assert trugo.locator('input[type=file]').is_visible()
    assert 'Mevcut logo değiştirilmedi' in trugo.inner_text()
    trugo.locator('input[type=file]').set_input_files({'name':'trugo.png','mimeType':'image/png','buffer':red})
    page.wait_for_function("TOSUNLogoSync.entry('Trugo')!=null")
    assert page.evaluate('_writes.length===1')
    # Saved page contains rewritten paths, app-badge images, unrelated files,
    # a previously saved brand, an unknown label and a malicious external link.
    folder=Path(td)/'TumSarjlar_files';folder.mkdir()
    for name, data in [('trugo.png',blue),('zes-sarj.png',blue),('esarj.png',green),('yeni-marka.webp',red),('play-store.png',blue),('unrelated.png',red),('bad.png',red)]:
        # Real PNG data with a matching extension for the new example.
        if name=='yeni-marka.webp':name='yeni-marka.png'
        (folder/name).write_bytes(data)
    catalog=Path(td)/'TumSarjlar.html'
    catalog.write_text('''<!doctype html><table><tr><td><img src="./TumSarjlar_files/trugo.png">Trugo</td><td><img src="./TumSarjlar_files/play-store.png"></td></tr><tr><td><img src="./TumSarjlar_files/zes-sarj.png"></td><td><a>ZES</a></td></tr><tr><td><img src="./TumSarjlar_files/esarj.png">Eşarj</td></tr><tr><td><img src="./TumSarjlar_files/yeni-marka.png">Yeni Marka</td></tr><tr><td><img src="https://untrusted.invalid/bad.png">WAT Mobilite</td></tr></table><script>window._executed=true</script>''',encoding='utf-8')
    page.locator('#logoCatalogFile').set_input_files(str(catalog))
    page.locator('#logoBatchFolder').set_input_files(str(folder))
    page.wait_for_function("document.getElementById('logoBatchStatus').textContent.includes('4 logo adayı')")
    assert page.locator('#logoBatchResults select').count()==4
    assert set(page.locator('#logoBatchResults select').evaluate_all('(a)=>a.map(x=>x.value)'))=={'Trugo','ZES','Eşarj','Yeni Marka'}
    assert page.evaluate('_writes.length===1 && _net.length===1 && !window._executed')
    prev=page.evaluate("TOSUNLogoSync.entry('Trugo').rev")
    page.locator('#logoBatchApply').click()
    page.wait_for_function("document.getElementById('logoBatchStatus').textContent.includes('3 logo Firebase')")
    assert page.evaluate("TOSUNLogoSync.entry('Trugo').rev")==prev
    assert page.evaluate("_net.length===1 && _writes.length===2 && TOSUNLogoSync.status().active===4")
    # Distinct status for HTTP 404 and cross-origin/network errors; no writes.
    out=page.evaluate('''async()=>{window.fetch=async()=>new Response('',{status:404});try{await TOSUNBrandLogos.remoteFile('Trugo');return null;}catch(e){return {code:e.code,message:e.message};}}''')
    assert out['code']=='HTTP' and '404' in out['message']
    # A permitted image can still be acquired without folder selection.
    result=page.evaluate('''async png=>{window.fetch=async()=>new Response(Uint8Array.from(atob(png.split(',')[1]),x=>x.charCodeAt(0)),{status:200,headers:{'Content-Type':'image/png'}});const r=await TOSUNBrandLogos.remoteFile('Trugo');return {valid:TOSUNLogoLibrary.pngOk(r.png),bytes:r.blob.size};}''',fixture[0]);assert result['valid'] and result['bytes']>0
    assert not errors,errors
    print('PASS: CORS fallback, inline local upload, saved HTML + directory, first-column-only matching, exclusion of unrelated files and external links, approval, existing logo preservation, 404 and permitted response.')
    browser.close()
