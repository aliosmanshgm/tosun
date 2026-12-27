"""Browser acceptance: real app shell, synthetic EPDK records, actual XLSX round trip."""
from pathlib import Path
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
from openpyxl import load_workbook
import re, os, base64, json
root=Path(__file__).resolve().parent.parent
source=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>','',source,flags=re.S|re.I)
html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
html=html.replace('src="assets/t10x-vehicle.jpg"','src="data:image/jpeg;base64,'+base64.b64encode((root/'assets/t10x-vehicle.jpg').read_bytes()).decode()+'"')
css=re.findall(r'<link rel="stylesheet" href="([^\"]+)"',source)
scripts=re.findall(r'<script(?: type="module")? src="([^\"]+)"></script>',source)
with sync_playwright() as w, TemporaryDirectory() as td:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000},timezone_id='Europe/Istanbul',accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.set_content(html)
 for f in css: page.add_style_tag(path=str(root/f))
 page.evaluate('''()=>{window._uid='alice';window._disk=new Map();window._network=[];Object.defineProperty(window,'localStorage',{value:{getItem:k=>_disk.get(k)??null,setItem:(k,v)=>_disk.set(k,String(v)),removeItem:k=>_disk.delete(k)},configurable:true});window.TOSUNEpvysRemote={uid:()=>_uid};window.fetch=async u=>{_network.push(String(u));throw Error('Network disabled in acceptance test');};}''')
 for f in scripts:
  if f=='firebase-sync.js':continue
  page.add_script_tag(path=str(root/f))
 page.evaluate("document.getElementById('authGate').hidden=true;document.getElementById('appShell').hidden=false;document.body.classList.remove('auth-locked')")
 page.wait_for_timeout(250)
 # Supply official EPDK snapshot via the same registry interface; no live account access.
 page.evaluate('''()=>{window._registry={rows:[{registrySource:'epdk-rest',id:'ŞRJ/1',brand:'Trugo',name:'Söğütözü',province:'ANKARA',address:'Çankaya, Ankara',sockets:[{id:'SKT/1',type:'DC'}]},{registrySource:'epdk-rest',id:'ŞRJ/2',brand:'Trugo',name:'Bolu Merkez',province:'BOLU',address:'Bolu'},{registrySource:'epdk-rest',id:'ŞRJ/3',brand:'ZES',name:'Başka istasyon'},{registrySource:'excel',id:'ŞRJ/4',brand:'Kişisel olmayan eski liste'},{registrySource:'epdk-rest',id:'ŞRJ/5',brand:'Kapanmış marka',missing:true}]};TOSUNEpdkRegistryUI.snapshot=()=>_registry;const d=T10XApp.getData();d.settings={...d.settings,currentOdo:36906,currentSoc:54};d.providers=['Trugo Şarj','ZES Şarj','Eski liste'];d.charges=[{id:'c1',date:'2026-10-01T09:00',odo:33001,scope:'owner_history',type:'DC',provider:'Trugo Şarj',energy:40,cost:500,startSoc:15,endSoc:70,power:120,durationMin:30,location:'Ankara - Söğütözü',notes:'Fatura korunmalı'},{id:'c2',date:'2026-10-02T09:00',odo:33002,scope:'owner_history',type:'DC',provider:'Trugo Şarj',energy:20,cost:250,startSoc:25,endSoc:55,durationMin:20,location:'Bolu'},{id:'c3',date:'2026-10-03T09:00',scope:'owner_history',type:'AC',provider:'Ev',providerSource:'private',energy:10,cost:0}];d.tariffs={records:[],aliases:[]};T10XApp.replaceData(d);window._before=JSON.parse(JSON.stringify(d.charges));window._settings=JSON.stringify(T10XApp.getData().settings);window.dispatchEvent(new Event('tosun-epvys-changed'));TOSUNDashboard26UI.open('tariffs');}''')
 assert not errors,errors
 assert page.locator('#tariffProviderRows tr').count()==2
 assert 'Trugo Şarj' not in page.locator('#tariffProviderRows').inner_text()
 assert 'Trugo' in page.locator('#tariffProviderRows').inner_text()
 page.locator('#tariff-tab-tools').click()
 page.locator('#chargeMappingPanel > summary').click()
 page.locator('#chargeMappingOld').select_option(label='Trugo Şarj (2 kayıt)')
 page.locator('#chargeMappingTarget').select_option('Trugo')
 assert page.locator('#chargeMappingRows tr').count()==2
 page.locator('#chargeMappingApply').click()
 assert page.evaluate("T10XApp.getData().charges.filter(c=>c.provider==='Trugo').length===2 && T10XApp.getData().charges[0].providerOriginal==='Trugo Şarj'")
 assert page.evaluate("T10XApp.getData().charges.every((c,i)=>Object.keys(_before[i]).filter(k=>k!=='provider').every(k=>c[k]===_before[i][k]))")
 assert page.evaluate("JSON.stringify(T10XApp.getData().settings)===_settings")
 # Missing station queue leads into the same record editor. Only metadata save is applied.
 page.locator('#chargeMappingOld').select_option('__no_station__')
 page.locator('#chargeMappingRows button[data-charge-map-edit=c1]').click()
 assert page.locator('#charges').is_visible()
 assert page.locator('#chargeProvider').input_value()=='Trugo'
 page.locator('#chargeStationSearch').fill('Ankara')
 assert page.locator('#chargeStationSelect option').count()==2
 page.locator('#chargeStationSelect').select_option('ŞRJ/1')
 page.locator('#chargeCost').fill('9999')  # should not affect the saved payment when saving identity only
 page.locator('#chargeIdentitySave').click()
 assert page.evaluate("T10XApp.getData().charges[0].stationId==='ŞRJ/1'&&T10XApp.getData().charges[0].stationName==='Söğütözü'&&T10XApp.getData().charges[0].cost===500&&T10XApp.getData().charges[0].location==='Ankara - Söğütözü'")
 assert page.locator('#chargeCost').input_value()=='500'
 # New charge provider list is official-only plus explicitly private choice.
 page.locator('#chargeReset').click()
 assert page.evaluate("Array.from(document.getElementById('chargeProvider').options).map(x=>x.value).join('|')==='|Trugo|ZES|__tosun_private__'")
 page.locator('#chargeProvider').select_option('__tosun_private__')
 assert page.locator('#chargePrivateWrap').is_visible() and page.locator('#chargeStationPicker').is_hidden()
 page.locator('#chargeReset').click()
 page.evaluate("TOSUNDashboard26UI.open('tariffs');window._chargesBeforeExcel=JSON.stringify(T10XApp.getData().charges)")
 page.locator('#tariff-tab-tools').click()
 # Native XLSX download: read with openpyxl, edit with native spreadsheet-compatible writer.
 out=Path(td)/'template.xlsx'
 with page.expect_download() as dl: page.locator('#tariffExcelExport').click()
 dl.value.save_as(str(out))
 wb=load_workbook(out);ws=wb['01 Genel Tarifeler'];assert ws.max_row==5 and ws.max_column==17
 today=page.evaluate('TOSUNChargeTariffs.localTime().date')
 row=next(i for i in range(2,ws.max_row+1) if ws.cell(i,2).value=='Trugo' and ws.cell(i,3).value=='DC')
 ws.cell(row,4,12.5);ws.cell(row,5,today);ws.cell(row,14,today);ws.cell(row,15,'Synthetic provider confirmation');file1=Path(td)/'edited.xlsx';wb.save(file1)
 page.locator('#tariffExcelFile').set_input_files(str(file1));page.locator('#tariffExcelPreview').click();page.wait_for_function("document.getElementById('tariffExcelFeedback').textContent.includes('tarife teyidi gerekli')");assert page.locator('#tariffExcelApply').is_disabled();page.locator('#tariffExcelConfirm').check();page.wait_for_function("!document.getElementById('tariffExcelApply').disabled")
 assert '1 yeni sürüm' in page.locator('#tariffExcelFeedback').inner_text()
 assert page.evaluate('TOSUNChargeTariffs.normalize(T10XApp.getData().tariffs).records.length===0')
 page.locator('#tariffExcelApply').click()
 assert page.evaluate("T10XApp.getData().tariffs.records.length===1&&T10XApp.getData().tariffs.records[0].price===12.5&&JSON.stringify(T10XApp.getData().charges)===_chargesBeforeExcel")
 # Verify same-file idempotency; exported existing row then new start date changes price without rewriting history.
 page.locator('#tariffExcelFile').set_input_files(str(file1));page.locator('#tariffExcelConfirm').check();page.locator('#tariffExcelPreview').click();page.wait_for_function("document.getElementById('tariffExcelFeedback').textContent.includes('değişmemiş')")
 assert page.locator('#tariffExcelApply').is_disabled()
 assert '1 değişmemiş' in page.locator('#tariffExcelFeedback').inner_text()
 # formula rejected; no application of anything from the workbook.
 ws.cell(row,4,'=1+2');formula=Path(td)/'formula.xlsx';wb.save(formula)
 page.locator('#tariffExcelFile').set_input_files(str(formula));page.locator('#tariffExcelPreview').click();page.wait_for_function("document.getElementById('tariffExcelFeedback').textContent.includes('Formül')")
 assert page.locator('#tariffExcelApply').is_disabled()
 assert page.evaluate('T10XApp.getData().tariffs.records.length===1')
 # The campaign row opens a prefilled right and does not create it without confirmation.
 page.evaluate("""()=>{
   const T=TOSUNChargeTariffs, now=T.localTime().date;
   const offset=n=>new Date(Date.parse(now+'T00:00:00Z')+86400000*n).toISOString().slice(0,10);
   const base={provider:'Trugo',type:'DC',method:'percent',value:10,checkedOn:now,source:'Synthetic operator page',url:'https://example.com/campaign',confirmed:true};
   T10XApp.updateData(d=>{
     d.tariffs=T.normalize(d.tariffs);
     for(const row of [
       {name:'Kodlu indirim',right:'Test kişisel hakkı',from:now,until:offset(4)},
       {name:'Yaklaşan indirim',from:offset(2),until:offset(4)},
       {name:'Geçmiş indirim',from:offset(-4),until:offset(-1)}
     ]) (d.tariffs.campaigns ??= []).push(T.createBenefit({...base,...row},'campaign',d.tariffs.campaigns));
   });
 }""")
 page.locator('#tariff-tab-prices').focus()
 page.keyboard.press('ArrowRight')
 assert page.locator('#tariff-tab-campaigns').get_attribute('aria-selected')=='true'
 rows=page.locator('#campaignRows')
 assert 'Yaklaşan indirim' in rows.inner_text() and 'Geçmiş indirim' not in rows.inner_text()
 assert 'Yaklaşan indirim' in page.locator('#campaignWarnings').inner_text()
 page.locator('#campaignStatus').select_option('expired')
 assert 'Geçmiş indirim' in rows.inner_text() and 'Kodlu indirim' not in rows.inner_text()
 page.locator('#campaignStatus').select_option('current')
 campaign=rows.get_by_role('row').filter(has_text='Kodlu indirim')
 assert campaign.get_by_role('link').get_attribute('href')=='https://example.com/campaign'
 campaign.get_by_role('button',name='Hak tanımla',exact=True).click()
 form=page.locator('#rightForm')
 assert page.locator('#tariff-tab-rights').get_attribute('aria-selected')=='true'
 assert form.locator('[name=provider]').input_value()=='Trugo'
 assert form.locator('[name=name]').input_value()=='Test kişisel hakkı'
 assert form.locator('[name=from]').input_value()==today
 assert form.locator('[name=until]').input_value()>today
 assert not form.locator('[name=confirmed]').is_checked()
 assert page.evaluate('!(T10XApp.getData().tariffs.entitlements || []).length')
 form.locator('[name=source]').fill('Synthetic activation checked')
 form.locator('[name=confirmed]').check()
 form.get_by_role('button',name='Kişisel hakkı kaydet').click()
 assert 'Test kişisel hakkı' in page.locator('#rightRows').inner_text()
 assert page.evaluate("T10XApp.getData().tariffs.entitlements.length===1 && JSON.stringify(T10XApp.getData().charges)===_chargesBeforeExcel")
 page.locator('#tariff-tab-campaigns').click()
 assert 'Hak kayıtlı' in campaign.inner_text()
 assert campaign.get_by_role('button',name='Hak tanımla',exact=True).count()==0
 page.get_by_text('Uygulanabilir fiyatı kontrol et',exact=True).click()
 page.locator('#benefitQuoteForm [name=provider]').fill('Trugo')
 page.locator('#benefitQuote').click()
 assert '11,25 TL/kWh' in page.locator('#benefitQuoteResult').inner_text()
 # A public report is review-only. Local JSON and generated XLSX use the normal import path.
 day=date.fromisoformat(today)
 stamp=f"{today}T09:23:00+03:00"
 source='https://www.trugo.com.tr/individual/news/test'
 candidate={'id':'1'*24,'operator':'Trugo','title':'Haftalık tarama önerisi','status':'changed',
            'url':source,'evidence':'AC %8 indirim', 'priorEvidence':'AC %5 indirim',
            'start':today,'end':str(day+timedelta(days=3)), 'priorStart':today,'priorEnd':str(day+timedelta(days=2)),
            'lastSeen':stamp,'changedAt':stamp}
 ended={**candidate,'id':'2'*24,'title':'Süresi biten duyuru','status':'new','start':str(day-timedelta(days=3)),
        'end':str(day-timedelta(days=1))}
 report={'version':1,'scannedAt':stamp,'sources':[{'operator':'Trugo','status':'ok','url':'https://www.trugo.com.tr/','count':2}],
         'items':[candidate,ended]}
 page.locator('#campaignWatch > details > summary').click()
 file=page.locator('#campaignWatchFile')
 file.set_input_files({'name':'report.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
 page.locator('#campaignWatchFilter').select_option('ended')
 assert 'Süresi biten duyuru' in page.locator('#campaignWatchItems').inner_text()
 assert page.locator('#campaignWatchItems button').count()==0
 page.locator('#campaignWatchFilter').select_option('changed')
 assert 'Haftalık tarama önerisi' in page.locator('#campaignWatchItems').inner_text()
 page.get_by_role('button',name='Aktarım taslağı aç').click()
 campaign_form=page.locator('#campaignForm')
 assert campaign_form.locator('[name=url]').input_value()==source
 assert campaign_form.locator('[name=until]').input_value()==str(day+timedelta(days=4))
 assert campaign_form.locator('[name=type]').input_value()==''
 assert not campaign_form.locator('[name=confirmed]').is_checked()
 assert page.evaluate('T10XApp.getData().tariffs.campaigns.length===3')
 campaign_form.locator('[name=type]').select_option('AC')
 campaign_form.locator('[name=method]').select_option('percent')
 campaign_form.locator('[name=value]').fill('8')
 campaign_form.locator('[name=confirmed]').check()
 invalid = campaign_form.evaluate("f=>[...f.elements].filter(x=>x.validity && !x.validity.valid).map(x=>[x.name,x.value,x.validationMessage])")
 assert not invalid,invalid
 try:
  with page.expect_download(timeout=5000) as draft:
   page.locator('#campaignReviewExcel').click()
 except Exception as exc:
  raise AssertionError(page.locator('#campaignFeedback').inner_text()) from exc
 campaign_file=Path(td)/'campaign.xlsx'
 draft.value.save_as(str(campaign_file))
 assert page.evaluate('T10XApp.getData().tariffs.campaigns.length===3')
 page.locator('#tariff-tab-tools').click()
 page.locator('#tariffExcelFile').set_input_files(str(campaign_file))
 page.locator('#tariffExcelConfirm').check()
 page.locator('#tariffExcelPreview').click()
 page.wait_for_function("!document.getElementById('tariffExcelApply').disabled")
 page.locator('#tariffExcelApply').click()
 assert page.evaluate("T10XApp.getData().tariffs.campaigns.length===4 && JSON.stringify(T10XApp.getData().charges)===_chargesBeforeExcel")
 # Official tariff candidates remain outside the price book until explicitly confirmed.
 page.evaluate("""catalog=>{
  const base=document.createElement('base');base.href='https://example.test/';document.head.append(base);
  const previous=window.fetch;
  window.fetch=async (url,...args)=>String(url).endsWith('/tariff-sources.json')
    ? new Response(JSON.stringify(catalog),{headers:{'Content-Type':'application/json'}}) : previous(url,...args);
  _registry.rows.push({id:'ŞRJ/6',brand:'Voltrun',name:'Demo Voltrun',registrySource:'epdk-rest'});
  window.dispatchEvent(new Event('tosun-epvys-changed'));
 }""",{'checkedOn':today,'operators':[
     {'operator':'Voltrun','url':'https://www.voltrun.com/tr/tarifeler','note':'AC lokasyona bağlı','reference':['AC'],
      'rates':{'AC':[9.90,9.90],'DC':[12.90,12.90]}},
     {'operator':'Eşarj','url':'https://esarj.com/','note':'Kaynak teyidi gerekli','rates':{}}
 ]})
 report['tariffs']=[
     {'operator':'Voltrun','status':'ok','observed':['AC','DC'],'rates':{
        'AC':{'value':[9.90,9.90],'previous':None,'checkedOn':today,'from':''},
        'DC':{'value':[13.90,13.90],'previous':[12.90,12.90],'checkedOn':today,'from':''}}}
 ]
 page.locator('#tariff-tab-campaigns').click()
 file.set_input_files({'name':'tariffs.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
 page.wait_for_function("document.getElementById('campaignWatchStatus').textContent.includes('2 duyuru')")
 page.locator('#tariff-tab-prices').click()
 page.locator('#tariffWatch > summary').click()
 page.wait_for_function("document.getElementById('tariffWatchItems').textContent.includes('13,90')")
 assert '12,90' in page.locator('#tariffWatchItems').inner_text()
 assert page.get_by_role('button',name='AC taslağı aç',exact=True).count()==0
 assert page.evaluate("T10XApp.getData().tariffs.records.length===1")
 page.locator('#tariffWatchFilter').select_option('changed')
 assert 'Eşarj' not in page.locator('#tariffWatchItems').inner_text()
 page.get_by_role('button',name='DC taslağı aç',exact=True).click()
 assert page.locator('#tariffProvider').input_value()=='Voltrun'
 assert page.locator('#tariffPrice').input_value()=='13.9'
 assert page.locator('#tariffFrom').input_value()==''
 assert not page.locator('#tariffConfirm').is_checked()
 page.locator('#tariffFrom').fill(today)
 page.locator('#tariffConfirm').check()
 page.locator('#tariffSave').click()
 assert page.evaluate("""()=>{
  const book=T10XApp.getData().tariffs;
  const route={feasible:true,stops:[{gridKwh:30,arrivalMinute:0,chargeMin:20,station:{brand:'Voltrun',power:120,connections:[{type:'DC_CCS',currentType:'DC',powerKw:120,socketId:'SKT/6'}]}}]};
  const cost=TOSUNChargeTariffs.estimate(route,book,Date.parse(TOSUNChargeTariffs.localTime().date+'T10:00:00+03:00'));
  return Math.abs(cost.total-417)<0.01 && cost.unknownStops===0 && JSON.stringify(T10XApp.getData().charges)===_chargesBeforeExcel;
 }""")
 # Instagram channel candidates do not activate a tariff; a community row starts without a provider.
 social={**candidate,'id':'3'*24,'title':'Derlemedeki şarj fırsatı','operator':'','status':'new',
         'url':'https://www.instagram.com/p/example123/','category':'community','handle':'sarj.kampanyasi',
         'postedAt':stamp,'signal':'text','evidence':'Bu kampanya şarjda %8 fırsatı duyurur.'}
 report['instagram']={'sources':[
     {'label':'Şarj Kampanyası','handle':'sarj.kampanyasi','status':'ok','count':1},
     {'label':'Eksik izin','handle':'sample','status':'auth','count':0}],
     'items':[social]}
 page.locator('#tariff-tab-campaigns').click()
 file.set_input_files({'name':'instagram.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
 page.locator('#campaignWatchFilter').select_option('all')
 page.locator('#campaignWatchChannel').select_option('community')
 page.wait_for_function("document.getElementById('campaignWatchItems').textContent.includes('Derlemedeki')")
 assert 'Haftalık tarama önerisi' not in page.locator('#campaignWatchItems').inner_text()
 assert 'Meta yetkisini yenileyin' in page.locator('#campaignWatchInstagramSources').text_content()
 page.locator('#campaignWatchItems').get_by_role('button',name='Derlemedeki şarj fırsatı').click()
 page.locator('#campaignWatchDetail').get_by_role('button',name='Kampanya taslağı aç').click()
 assert campaign_form.locator('[name=provider]').input_value()==''
 assert campaign_form.locator('[name=url]').input_value()==''
 assert campaign_form.locator('[name=url]').get_attribute('required') is not None
 assert not campaign_form.locator('[name=confirmed]').is_checked()
 campaign_form.locator('[name=provider]').fill('Trugo')
 campaign_form.locator('[name=type]').select_option('AC')
 campaign_form.locator('[name=method]').select_option('percent')
 campaign_form.locator('[name=value]').fill('8')
 campaign_form.locator('[name=source]').fill('Derleme')
 campaign_form.locator('[name=url]').fill(social['url'])
 campaign_form.locator('[name=confirmed]').check()
 campaign_form.get_by_role('button',name='Kampanyayı kaydet',exact=True).click()
 assert 'resmî duyuru' in page.locator('#campaignFeedback').inner_text()
 assert page.evaluate('T10XApp.getData().tariffs.campaigns.length===4')
 page.locator('#campaignReset').click()
 assert campaign_form.locator('[name=url]').get_attribute('required') is None
 def next_day(day):
  return (date.fromisoformat(day)+timedelta(days=1)).isoformat()
 social['visual']={'key':'4'*64,'status':'ok','pages':[{'slide':2,'text':'Trugo DC 9,90 TL/kWh'}],'rows':[
     {'operator':'Trugo','kind':'DC','method':'fixed','unit':'TL/kWh','value':9.9,'slide':2,
      'start':today,'end':next_day(today),'evidence':'Trugo DC 9,90 TL/kWh','conditions':'Yalnız üyelere özel'},
     {'operator':'Zes','kind':'AC','method':'percent','unit':'%','value':20,'slide':2,
      'start':'','end':'','evidence':'Zes AC %20 indirim','conditions':''}]}
 file.set_input_files({'name':'visual.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
 page.locator('#campaignWatchChannel').select_option('image')
 rows=page.locator('.campaign-instagram-table tbody tr')
 rows.first.wait_for()
 assert rows.count()==2
 page.locator('#campaignWatchSearch').fill('Zes')
 assert rows.count()==1
 page.locator('#campaignWatchSearch').fill('')
 rows.first.get_by_role('button').click()
 detail=page.locator('#campaignWatchDetail')
 assert detail.get_by_text('Görsel 2 · OCR metni').count()==1
 detail.get_by_role('button',name='Kampanya taslağı aç').click()
 for name,value in {'provider':'Trugo','type':'DC','method':'fixed','value':'9.9','from':today,
                    'until':next_day(next_day(today)),'url':''}.items():
  assert campaign_form.locator(f'[name={name}]').input_value()==value,(name,value)
 assert 'Yalnız üyelere özel' in campaign_form.locator('[name=note]').input_value()
 assert not campaign_form.locator('[name=confirmed]').is_checked()
 assert page.evaluate('T10XApp.getData().tariffs.campaigns.length===4')
 package={**social,'id':'5'*24,'title':'En Yakıt EnWin','url':'https://www.instagram.com/p/DhXp64QDU6T/',
          'evidence':'En yakıttan toplu enerji paketi. EnWin Yeni Yıl Enerjisi: 850 kW enerjiyi 9.990 TL’ye alın.',
          'visual':{'key':'6'*64,'status':'ok','rows':[]}}
 report['instagram']['items'].append(package)
 file.set_input_files({'name':'package.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
 page.locator('#campaignWatchChannel').select_option('instagram')
 package_button=page.get_by_role('button',name='EnWin enerji paketi')
 package_button.wait_for()
 assert '9.990 TL paket bedeli' in package_button.locator('../..').inner_text()
 package_button.click()
 assert detail.get_by_text('En Yakıt',exact=True).count()==1
 assert '850 kW · birim teyidi gerekli' in detail.inner_text()
 assert detail.get_by_role('button',name='Kampanya taslağı aç').count()==0
 detail.get_by_role('button',name='Kapat').click()
 package['visual']['pages']=[{'slide':2,'text':'Yeni Yıl Enerjisi - 9.990TL\n850 kWh enerji\n'
     '25.12.2026-15.01.2027 tarihleri arasında\nEnWin Kullanım Koşulları\n'
     'Paketlerinin kullanım süresi sınırsızdır. Satın alınan paketler iade edilemez.'}]
 file.set_input_files({'name':'package-ocr.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
 page.locator('.campaign-instagram-table').get_by_text('9.990 TL paket bedeli · 850 kWh',exact=True).wait_for()
 package_button.click()
 assert '25.12.2026 – 15.01.2027' in detail.inner_text()
 assert 'Paket enerjisinin kullanım süresi sınırsız' in detail.inner_text()
 assert 'İade yok' in detail.inner_text()
 assert detail.get_by_role('button',name='Kampanya taslağı aç').count()==0
 detail.get_by_role('button',name='Kapat').click()
 for width in [390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});page.wait_for_timeout(50)
  for tab in ['prices','campaigns','rights','tools']:
   page.locator('#tariff-tab-'+tab).click()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(width,tab)
 assert not errors,errors
 print('PASS v0.27.3: EPDK-only list, bulk migration, exact station picker and metadata-only save, private choice, real XLSX export/openpyxl edit/import, idempotency, formula rejection, responsive layout.')
 b.close()
