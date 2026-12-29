"""Actual TOSUN modules on mobile; isolated test data, mock Firebase gate and network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, os
root=Path(__file__).resolve().parent.parent
src=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',src,flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
css=re.findall(r'<link rel="stylesheet" href="([^"]+)"',src)
scripts=re.findall(r'<script(?: type="module")? src="([^"]+)"></script>',src)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':900},timezone_id='Europe/Istanbul')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_content(html)
 for f in css:p.add_style_tag(path=str(root/f))
 p.evaluate("""()=>{window._disk=new Map();window._changes=0;Object.defineProperty(window,'localStorage',{value:{getItem:k=>_disk.get(k)??null,setItem:(k,v)=>_disk.set(k,String(v)),removeItem:k=>_disk.delete(k)},configurable:true});window.fetch=async()=>{throw Error('Offline test')};window.addEventListener('t10x:data-changed',()=>_changes++);}""")
 for f in scripts:
  if f!='firebase-sync.js':p.add_script_tag(path=str(root/f))
 p.evaluate("""()=>{document.getElementById('authGate').hidden=true;document.getElementById('appShell').hidden=false;document.body.classList.remove('auth-locked');document.querySelector('.appnav [data-tab=maintenance]').click();window.before=T10XApp.getData();}""")
 p.locator('[data-care-new=dtc]').click()
 p.locator('#systemCareForm [name=version]').fill('2.2.0')
 p.locator('#systemCareForm [name=version]').press('Tab')
 assert p.locator('[data-step=press]').is_disabled()
 assert p.locator('[data-step=consult]').count()==0
 for k in ['park','evidence','safe','mode','home','menu','vehicle','info','more','locate','press','confirm','wait','restart','wake','verify']:p.locator('[data-step='+k+']').check()
 assert p.inner_text('#systemCareProgress')=='16 / 16 adım'
 assert p.locator('#systemCareEditor').get_by_text('RESMÎ ÜRETİCİ TALİMATI DEĞİLDİR',exact=False).is_visible()
 assert p.locator('#systemCareEditor a').count()==3
 p.locator('[data-step=more]').uncheck()
 assert p.locator('[data-step=press]').is_disabled() and not p.locator('[data-step=verify]').is_checked()
 for k in ['more','locate','press','confirm','wait','restart','wake','verify']:p.locator('[data-step='+k+']').check()
 p.locator('#systemCareForm [name=critical]').check()
 assert p.locator('[data-step=press]').is_disabled()
 p.locator('#systemCareForm [name=result]').select_option('stopped')
 p.locator('#systemCareFinish').click()
 assert p.evaluate("T10XApp.getData().systemCare.records[0].status")=='aborted'
 p.locator('[data-care-new=ecu]').click()
 p.locator('#systemCareForm [name=version]').fill('2.2.0')
 p.locator('#systemCareForm [name=version]').press('Tab')
 for k in ['park','evidence','safe','mode','menu','reset','wake','verify']:p.locator('[data-step='+k+']').check()
 p.locator('#systemCareForm [name=result]').select_option('clear')
 p.locator('#systemCareFinish').click()
 assert p.evaluate("T10XApp.getData().systemCare.records.filter(r=>r.status==='complete').length") == 1
 p.locator('[data-care-new=update]').click()
 p.locator('#systemCareForm [name=version]').fill('2.3.0')
 p.locator('#systemCareForm [name=version]').press('Tab')
 p.locator('[data-step=notes]').check()
 assert p.evaluate("JSON.parse(_disk.get(T10XApp.storageKey)).systemCare.records.find(r=>r.kind==='update').checked.notes")
 p.evaluate("T10XApp.replaceData(JSON.parse(_disk.get(T10XApp.storageKey)))")
 assert p.locator('[data-step=notes]').is_checked()
 # Cancel deletion, then confirm via history. All statuses have delete buttons.
 before_count=p.evaluate("T10XApp.getData().systemCare.records.length")
 draft_id=p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='draft').id")
 history_delete=p.locator('#systemCareHistory [data-care-delete="'+draft_id+'"]')
 assert p.locator('#systemCareHistory [data-care-delete]').count()==before_count
 p.once('dialog',lambda d:d.dismiss())
 history_delete.click()
 assert p.evaluate("T10XApp.getData().systemCare.records.length")==before_count
 p.once('dialog',lambda d:d.accept())
 history_delete.click()
 assert p.evaluate("T10XApp.getData().systemCare.records.length")==before_count-1
 assert p.locator('#systemCareHistory [data-care-delete]').count()==before_count-1
 assert p.locator('#systemCareForm').count()==0
 assert p.evaluate("JSON.parse(_disk.get(T10XApp.storageKey)).systemCare.records.every(r=>r.status!=='draft')")
 p.locator('[data-care-new=dtc]').click()
 p.once('dialog',lambda d:d.accept())
 p.locator('#systemCareEditor [data-care-delete]').click()
 assert p.locator('#systemCareForm').count()==0
 assert p.evaluate("T10XApp.getData().systemCare.records.length")==before_count-1
 completed_id=p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='complete').id")
 before_record=p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='complete')")
 p.locator('#systemCareHistory [data-care-edit="'+completed_id+'"]').click()
 p.locator('#systemCareForm [name=notes]').fill('Düzenleme iptal testi')
 p.locator('#systemCareForm [name=notes]').press('Tab')
 assert p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='complete').notes")==before_record['notes']
 p.locator('#systemCareRevisionCancel').click()
 assert p.locator('#systemCareRevisionSave').count()==0
 p.locator('#systemCareHistory [data-care-edit="'+completed_id+'"]').click()
 p.locator('#systemCareForm [name=notes]').fill('Düzeltilmiş ECU kaydı')
 p.locator('#systemCareForm [name=version]').fill('2.2.1')
 p.locator('#systemCareRevisionSave').click()
 updated_record=p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='complete')")
 assert updated_record['notes']=='Düzeltilmiş ECU kaydı' and updated_record['version']=='2.2.1'
 assert updated_record['id']==before_record['id'] and updated_record['finishedAt']==before_record['finishedAt']
 assert p.locator('#systemCareSummary').get_by_text('2.2.1',exact=True).count()==1
 aborted_id=p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='aborted').id")
 p.locator('#systemCareHistory [data-care-edit="'+aborted_id+'"]').click()
 p.locator('#systemCareForm [name=notes]').fill('Durduruldu notu düzeltildi')
 p.locator('#systemCareRevisionSave').click()
 assert p.evaluate("T10XApp.getData().systemCare.records.find(r=>r.status==='aborted').notes")=='Durduruldu notu düzeltildi'
 p.locator('#systemCareHistory [data-care-open="'+completed_id+'"]').click()
 assert p.locator('#systemCareEditor [data-care-delete]').inner_text()=='Kaydı sil'
 p.once('dialog',lambda d:d.dismiss())
 p.locator('#systemCareEditor [data-care-delete]').click()
 assert p.evaluate("T10XApp.getData().systemCare.records.some(r=>r.status==='complete')")
 p.once('dialog',lambda d:d.accept())
 p.locator('#systemCareEditor [data-care-delete]').click()
 assert p.evaluate("T10XApp.getData().systemCare.records.every(r=>r.status!=='complete')")
 assert p.locator('#systemCareSummary').get_by_text('Henüz yok',exact=True).count()==1
 p.once('dialog',lambda d:d.accept())
 p.locator('#systemCareHistory [data-care-delete]').click()
 assert p.locator('#systemCareHistory').get_by_text('Henüz işlem kaydı yok.').is_visible()
 assert p.evaluate("JSON.parse(_disk.get(T10XApp.storageKey)).systemCare.records.length")==0
 assert p.evaluate("JSON.stringify(before.charges)===JSON.stringify(T10XApp.getData().charges)&&JSON.stringify(before.maintenance)===JSON.stringify(T10XApp.getData().maintenance)&&JSON.stringify(before.settings)===JSON.stringify(T10XApp.getData().settings)&&_changes>0")
 assert p.locator('#systemCare').evaluate('(el)=>el.scrollWidth<=el.clientWidth+2')
 p.locator('#systemCare').scroll_into_view_if_needed()
 p.screenshot(path='/tmp/tosun-system-care-mobile.png')
 assert not errors,errors
 guide=(root/'system-care-guide.html').read_text()
 guide=guide.replace('<script src="system-care-model.js"></script>','<script>'+ (root/'system-care-model.js').read_text()+'</script>')
 p.set_content(guide)
 assert p.locator('#dtc input').count()==16
 assert p.locator('#dtc [data-id=press]').is_disabled()
 for k in ['park','evidence','safe','mode','home','menu','vehicle','info','more','locate']:p.locator('#dtc [data-id='+k+']').check()
 assert p.locator('#dtc [data-id=press]').is_enabled()
 assert not errors,errors
 print('PASS: mobile, DTC blocked/aborted, ECU complete, durable checkboxes, sync event, unrelated data unchanged.')
 b.close()
