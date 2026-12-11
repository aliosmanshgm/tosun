"""177-brand actual batch UI with controlled Firebase and storage simulation."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from PIL import Image
import json, os, random
root=Path(__file__).resolve().parent.parent
html=(root/'index.html').read_text();start=html.index('<article class="card" id="logoPanel">');end=html.index('</article>',start)+len('</article>')
fixture=json.loads((root/'tests/logo-fixture.json').read_text())
with sync_playwright() as w, TemporaryDirectory() as td:
    browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
    page.set_content('<main id="appShell">'+html[start:end]+'</main>');page.set_default_timeout(12000)
    page.evaluate("()=>{const disk=new Map(),dbs=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,String(v))}});window._dbs=dbs;let serial=0;Object.defineProperty(crypto,'randomUUID',{configurable:true,value:()=>'test_revision_'+String(++serial).padStart(8,'0')});Object.defineProperty(window,'indexedDB',{configurable:true,value:{open(name){const q={};queueMicrotask(()=>{let stores=dbs.get(name),fresh=!stores;if(fresh){stores=new Map();dbs.set(name,stores);}const db={createObjectStore(n){stores.set(n,new Map());},close(){},transaction(n){const store=stores.get(n),t={};t.objectStore=()=>({get(k){const r={};queueMicrotask(()=>{r.result=structuredClone(store.get(k));r.onsuccess?.();t.oncomplete?.();});return r;},put(v,k){const r={};queueMicrotask(()=>{store.set(k,structuredClone(v));r.result=k;t.oncomplete?.();});return r;},delete(k){const r={};queueMicrotask(()=>{store.delete(k);t.oncomplete?.();});return r;}});return t;}};q.result=db;if(fresh)q.onupgradeneeded?.();q.onsuccess?.();});return q;}}});}")
    for f in ['app.css','theme.css']:page.add_style_tag(path=str(root/f))
    for f in ['charge-tariff-model.js','charge-registry-model.js','brand-logo.js','brand-logo-library.js']:page.add_script_tag(path=str(root/f))
    page.evaluate('''png=>{const M=TOSUNLogoLibrary;window._rows=['Trugo',...Array.from({length:176},(_,i)=>'Marka '+String(i+1).padStart(3,'0'))].map((brand,i)=>({brand,id:String(i),registrySource:'epdk-rest'}));window.TOSUNEpdkRegistryUI={snapshot:()=>({rows:_rows})};window._lib=M.propose(null,[{brand:'Trugo',expected:null,rev:'old_revision_123',at:'2026-12-12T00:00:00Z',value:{png,source:'old'}}]);window._watch=null;window._online=true;window._writes=0;localStorage.setItem('tosun-logo-library-v1:owner',JSON.stringify(_lib));window.TOSUNLogoRemote={connection:cb=>{cb(_online);return()=>{};},watch:cb=>{_watch=cb;if(_online)cb(_lib);return()=>{};},commit:async ops=>{const next=M.propose(_lib,ops);if(!next)return{committed:false};_lib=next;_writes++;_watch(_lib);return{committed:true};}};}''',fixture[0])
    page.add_script_tag(path=str(root/'brand-logo-sync.js'));page.add_script_tag(path=str(root/'brand-logo-ui.js'))
    page.evaluate("TOSUNLogoSync.start('owner')")
    page.wait_for_function('TOSUNLogoSync.status().loaded&&TOSUNLogoSync.status().connected');print('ready',flush=True)
    folder=Path(td)/'catalog_files';folder.mkdir();rng=random.Random(1226)
    # Rich detail ensures the old 750 KB limit is exceeded even after compression.
    img=Image.frombytes('RGB',(96,96),rng.randbytes(96*96*3));sample=folder/'marka001.png';img.save(sample)
    source=sample.read_bytes();assert len(source)>14000
    rows=[]
    for i in range(1,177):
        name=f'marka{i:03}.png';(folder/name).write_bytes(source);rows.append(f'<tr><td><img src="./catalog_files/{name}">Marka {i:03}</td></tr>')
    catalog=Path(td)/'catalog.html';catalog.write_text('<table>'+''.join(rows)+'</table>')
    page.locator('#logoCatalogDetails summary').click();page.locator('#logoCatalogFile').set_input_files(str(catalog));page.locator('#logoBatchFolder').set_input_files(str(folder))
    page.wait_for_function("document.getElementById('logoBatchStatus').textContent.includes('176 logo adayı')")
    assert page.locator('#logoBatchResults select').count()==176;print('matched',flush=True)
    page.locator('#logoBatchApply').click();print('clicked',flush=True);page.wait_for_function("document.getElementById('logoBatchStatus').textContent.includes('176 logo Firebase')",timeout=20000)
    print("saved",flush=True)
    result=page.evaluate('''()=>{const s=TOSUNLogoSync.status(),l=TOSUNLogoSync.snapshot();return {usage:s.usage,active:s.active,max:Math.max(...Object.values(l.entries).filter(e=>e.brand!=='Trugo').map(e=>e.png.length)),old:TOSUNLogoSync.entry('Trugo').rev,cacheWarning:s.cacheWarning,writes:_writes};}''')
    assert result['active']==177 and result['usage']['pngBytes']>750000 and result['max']<=14000 and result['old']=='old_revision_123' and result['writes']==1,result
    assert '6 MB' in page.locator('#logoSyncStatus').inner_text()
    page.wait_for_function('''async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('tosun-brand-library-cache-v1',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});const out=await new Promise((res,rej)=>{const r=db.transaction('libraries').objectStore('libraries').get('owner');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});db.close();return Object.keys(out?.entries||{}).length===177;}''')
    assert page.evaluate("Object.keys(JSON.parse(localStorage.getItem('tosun-logo-library-v1:owner')).entries).length===1")
    original=page.evaluate("async()=>{const r=TOSUNLogoSync.revision('Marka 001'),f=await TOSUNLogoSync.original(r);return {size:f.blob.size,name:f.name};}")
    assert original=={'size':len(source),'name':'marka001.png'},original
    page.evaluate("_online=false;TOSUNLogoSync.stop();TOSUNLogoSync.start('owner')")
    page.wait_for_function('TOSUNLogoSync.status().active===177&&!TOSUNLogoSync.status().loaded')
    page.evaluate("TOSUNLogoSync.start('other')")
    page.wait_for_function('TOSUNLogoSync.status().active===0')
    assert not errors,errors
    print('PASS 177 logos:',result,'simulated IndexedDB reload, original bytes retained, old local cache preserved, UID separation.')
    browser.close()
