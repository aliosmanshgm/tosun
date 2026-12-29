/* Compact phone navigation and views. Route and station operations use the existing controls. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id), phone=matchMedia('(max-width:760px)');
  const shell=$('appShell'), app=window.T10XApp, T=window.TOSUNChargeTariffs, P=window.TOSUNEpdkCenter;
  if(!shell||!app||!T||!P||!$('phoneMenu'))return;
  const enabled=()=>phone.matches&&!shell.hidden&&!document.body.classList.contains('auth-locked');
  const number=(n,d=0)=>n.toLocaleString('tr-TR',{maximumFractionDigits:d});
  const nav=(tab,id)=>window.TOSUNDashboard26UI?.open(tab,id);
  const emit=(el,type)=>el.dispatchEvent(new Event(type,{bubbles:true}));
  const set=(id,value,type='change')=>{const n=$(id);if(n){n.value=value;emit(n,type);}};
  const node=(tag,label,cls)=>{const n=document.createElement(tag);if(label!=null)n.textContent=label;if(cls)n.className=cls;return n;};
  const button=(label,fn)=>{const b=node('button',label,'secondary');b.type='button';b.onclick=fn;return b;};
  let origin=null, gpsSerial=0, rows=[], indexed=null, mapMode='all', explore=false, rateType='all', sortRates=false, rateLimit=16;
  let publicRates=null, catalogPending=null;

  function stationEntries(refresh=false){
    if(!indexed||refresh){
      rows=window.TOSUNEpdkRegistryUI?.snapshot()?.rows||[];
      indexed=P.prepare(rows);
    }
    return indexed;
  }
  function listen(id,event,fn){$(id)?.addEventListener(event,fn);}
  function dialogClose(id){if($(id).open)$(id).close();}
  function activate(tab,anchor,chip){
    nav(tab,anchor);
    if(tab==='stationCenter'&&!anchor)requestAnimationFrame(()=>{
      if(enabled()&&$('stationCenter').classList.contains('active')&&$('scMap').hidden&&!$('scOpenMap').disabled)$('scOpenMap').click();
    });
    if(chip)window.TOSUNTariffWorkspace?.showView(chip);
  }
  document.querySelectorAll('[data-phone-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  $('phoneMore').onclick=()=>{
    const d=app.getData(),text=$('d26VehicleName')?.textContent;
    $('phoneGarageName').textContent=text||d.vehicleIdentity?.profile?.name||'Aracım';
    const soc=d.settings?.currentSoc;
    $('phoneGarageSoc').textContent=Number.isFinite(soc)?'Kayıtlı SOC · %'+number(soc,1):'Araç dosyası';
    $('phoneMenu').showModal();
  };
  for(const item of document.querySelectorAll('.appnav .tab[data-tab]')){
    const name=item.lastElementChild?.textContent?.trim()||item.textContent.trim();
    const b=button(name,()=>{dialogClose('phoneMenu');activate(item.dataset.tab);});
    $('phoneMenuAll').append(b);
  }
  document.querySelectorAll('[data-phone-go]').forEach(b=>b.addEventListener('click',()=>{
    if(!enabled())return;
    dialogClose('phoneMenu');
    if(b.hasAttribute('data-phone-favorites')){
      activate('stationCenter','scList');
      set('smFilter','favorite');
      return;
    }
    if(b.dataset.phoneAction==='templates'){
      activate('evRoute','guidedTemplateHost');
      if($('evRoute').dataset.plannerMode!=='standard')$('guidedStandard').click();
      nav('evRoute','guidedTemplateHost');
      return;
    }
    if(b.dataset.phoneGo==='stationCenter'&&$('smFilter').value==='favorite')set('smFilter','');
    activate(b.dataset.phoneGo,b.dataset.phoneAnchor,b.dataset.phoneTariff);
  }));

  function mapSearch(q){
    if(!enabled())return;
    if($('smFilter').value)set('smFilter','');
    if(!$('stationCenter').classList.contains('active'))activate('stationCenter');
    else if($('scMap').hidden&&!$('scOpenMap').disabled)$('scOpenMap').click();
    set('scQuery',q.trim(),'input');$('phoneMapSearch').elements[0].value=q.trim();
  }
  for(const id of ['phoneMapSearch','phoneHomeSearch'])$(id).onsubmit=event=>{
    event.preventDefault();mapSearch(event.currentTarget.elements[0].value);
  };
  function paintMapChips(){
    document.querySelectorAll('[data-phone-map-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.phoneMapFilter===mapMode)));
  }
  document.querySelectorAll('[data-phone-map-filter]').forEach(b=>b.onclick=()=>{
    const mode=b.dataset.phoneMapFilter;
    $('scService').value='HALKA_ACIK';
    $('scState').value='active';
    $('scType').value=mode==='AC'?'AC':mode==='DC'||mode==='180'?'DC':'';
    $('scConnector').value='';
    $('scMin').value=mode==='180'?'180':'';
    set('scPriceFilter',mode==='price'?'known':'');
    if($('scMap').hidden)$('scOpenMap').click();
    else $('scFit').click();
  });
  function syncMapFilters(){
    const type=$('scType').value,min=$('scMin').value,price=$('scPriceFilter').value,connector=$('scConnector').value;
    mapMode=connector||price&&price!=='known'||price&&type?'custom':price==='known'?'price':type==='DC'&&min==='180'?'180':
      min?'custom':type||'all';
    paintMapChips();
    $('phoneMapSearch').elements[0].value=$('scQuery').value;
  }
  const watchMapIds=['scType','scMin','scConnector','scPriceFilter'];
  for(const id of watchMapIds)listen(id,'change',syncMapFilters);
  listen('scQuery','input',syncMapFilters);
  listen('scReset','click',syncMapFilters);
  $('phoneMapFilters').onclick=()=>{
    const show=$('stationCenter').classList.toggle('phone-show-filters');
    $('phoneMapFilters').setAttribute('aria-expanded',String(show));
    if(show)$('scNearSection').scrollIntoView({block:'start'});
  };
  $('phoneMapFilters').setAttribute('aria-expanded','false');

  function metric(label,value){
    const item=node('div');item.append(node('dt',label),node('dd',number(value)));return item;
  }
  function home(){
    const entries=stationEntries().filter(e=>!e.s.missing&&e.s.registrySource==='epdk-rest'),s=P.summarize(entries);
    $('phoneStationMetrics').replaceChildren(metric('Aktif istasyon',s.active),metric('Aktif soket',s.sockets),
      metric('120+ kW CCS istasyonu',entries.filter(e=>e.maxCCS>=120).length),
      metric('İl',new Set(entries.map(e=>e.s.province).filter(Boolean)).size));
    $('phoneStationMetrics').hidden=!entries.length;
    if(!origin){
      $('phoneNearby').replaceChildren();
      if(!$('phoneLocate').disabled)$('phoneNearStatus').textContent=entries.length
        ?'Yakın istasyonları sıralamak için konumunu kullan.':'İstasyon verisi bekleniyor. EPDK kayıtlarını istasyon merkezinden kontrol edebilirsin.';
      return;
    }
    const list=P.nearby(entries,{state:'active'},origin,25);
    $('phoneNearStatus').textContent=list.length?'25 km içinde · kuş uçuşu mesafe · anlık müsaitlik bilinmiyor':'25 km içinde teyitli istasyon bulunamadı.';
    const context=window.TOSUNStationPrices.context(app.getData());
    $('phoneNearby').replaceChildren(...list.slice(0,4).map(({entry:e,km})=>{
      const s=e.s, card=node('article',null,'phone-card'), head=node('div',null,'phone-card-head');
      head.append(node('h3',s.name||s.id),node('span',number(km,1)+' km','phone-distance'));card.append(head);
      card.append(node('p',[s.brand,s.province,s.address].filter(Boolean).join(' · '),'muted'));
      const quote=context.station(s), socketCount=e.valid.length, power=Math.max(0,...e.valid.map(x=>Number(x.powerKw)||0));
      const split=['AC','DC'].map(k=>[k,e.valid.filter(x=>x.type===k).length]).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(' / ');
      card.append(node('p',[power?number(power)+' kW':'',socketCount+' soket',split,quote.summary].filter(Boolean).join(' · '),'phone-station-facts'));
      const actions=node('div',null,'phone-card-actions'), coordinates=s.location.coordinate.slice(0,2).reverse().join(',');
      for(const [label,link] of [['Google ile yol tarifi','https://www.google.com/maps/dir/?api=1&destination='],
          ['Apple Harita','https://maps.apple.com/?daddr=']]){
        const a=node('a',label);a.href=link+encodeURIComponent(coordinates);a.target='_blank';a.rel='noopener noreferrer';actions.append(a);
      }
      actions.append(button('İstasyon ayrıntısı',()=>{activate('stationCenter','scList');window.TOSUNStationCenterUI?.inspect(s.id);}));
      card.append(actions);return card;
    }));
  }
  $('phoneLocate').onclick=()=>{
    if(!enabled())return;
    const serial=++gpsSerial;
    if(!navigator.geolocation){$('phoneNearStatus').textContent='Bu tarayıcı konum erişimini desteklemiyor.';return;}
    $('phoneLocate').disabled=true;$('phoneNearStatus').textContent='Cihaz konumu bekleniyor…';
    const finish=message=>{
      if(serial!==gpsSerial||!enabled()||!$('dashboard').classList.contains('active'))return false;
      $('phoneLocate').disabled=false;if(message)$('phoneNearStatus').textContent=message;
      return true;
    };
    try{navigator.geolocation.getCurrentPosition(position=>{
      if(!finish(''))return;
      const next=[position.coords.longitude,position.coords.latitude];
      if(!P.validOrigin(next))return finish('Geçerli konum alınamadı.');
      origin=next;home();
    },error=>finish(error.code===1?'Konum izni verilmedi. Haritadan aramaya devam edebilirsin.':'Konum alınamadı.'),{timeout:10000,maximumAge:60000});}
    catch{finish('Konum isteği başlatılamadı.');}
  };

  function readRateSources(){
    if(publicRates||catalogPending)return;
    const json=file=>Promise.resolve().then(()=>fetch(new URL(file,document.baseURI),{credentials:'omit',cache:'no-store'}))
      .then(r=>r.ok?r.json():null).catch(()=>null);
    catalogPending=Promise.all([json('tariff-sources.json'),json('campaign-scan.json')]).then(([catalog,report])=>{
      publicRates={catalog,report};
      if(enabled()&&$('tariffs').classList.contains('active'))tariffs();
    }).finally(()=>{catalogPending=null;});
  }
  const priceLabel=(min,max= min)=>min===max?number(min,4):number(min,4)+'–'+number(max,4);
  const powerLabel=row=>row.minPower!=null&&row.maxPower!=null?number(row.minPower)+'–'+number(row.maxPower)+' kW':
    row.minPower!=null?number(row.minPower)+'+ kW':row.maxPower!=null?'< '+number(row.maxPower)+' kW':'Genel';
  function tariffs(){
    const book=T.normalize(app.getData().tariffs),today=T.localTime().date,providers=new Map();
    const get=name=>{
      const key=T.key(name);
      if(!providers.has(key))providers.set(key,{name,rates:[],max:0,dates:[],url:''});
      return providers.get(key);
    };
    for(const e of stationEntries()){
      if(e.s.missing||e.s.registrySource!=='epdk-rest'||!e.public||!e.s.brand)continue;
      const item=get(e.s.brand);item.max=Math.max(item.max,...e.valid.filter(x=>x.type==='DC').map(x=>Number(x.powerKw)||0));
    }
    for(const r of T.activeVersions(book.records,today)){
      if(!r.provider||!['AC','DC'].includes(r.type)||r.stationId||r.socketId||r.membership||!Number.isFinite(r.price))continue;
      const item=get(r.provider);
      item.rates.push({...r,value:[r.price,r.price],reference:false});item.dates.push(r.checkedOn);
    }
    const published=publicRates?.report?.tariffs;
    for(const config of publicRates?.catalog?.operators||[]){
      const item=get(config.operator), current=Array.isArray(published)?published.find(r=>r.operator===config.operator):null;
      if(T.safeUrl(config.url))item.url=config.url;
      for(const type of ['AC','DC']){
        if(item.rates.some(x=>x.type===type))continue;
        const entry=current?.rates?.[type],value=entry?.value||config.rates?.[type];
        if(!Array.isArray(value)||value.length!==2||value.some(n=>!Number.isFinite(n)||n<=0||n>1000))continue;
        const checkedOn=entry?.checkedOn||publicRates.catalog.checkedOn;
        item.rates.push({type,value,reference:true,checkedOn,source:'Yayımlanan fiyat referansı',note:config.note});
        item.dates.push(checkedOn);
      }
    }
    const campaigns=T.benefits(book).campaigns.filter(x=>x.from<=today&&(!x.until||x.until>today));
    const searchKey=window.TOSUNEpdkRegistry.norm,query=searchKey($('phoneTariffSearch').value), asValue=item=>item.rates.reduce((min,x)=>Math.min(min,x.value[0]),Infinity);
    const filtered=[...providers.values()].filter(x=>searchKey(x.name).includes(query)).map(item=>({...item,rates:item.rates.filter(r=>
      rateType==='all'||rateType===r.type||rateType==='ultra'&&r.type==='DC'&&Math.max(item.max,r.minPower||0)>=180&&(r.maxPower==null||r.maxPower>180)
    )})).filter(x=>rateType==='all'||x.rates.length);
    filtered.sort((a,b)=>(sortRates?asValue(a)-asValue(b):0)||a.name.localeCompare(b.name,'tr'));
    $('phoneTariffCount').textContent=number(filtered.length)+' operatör · '+(sortRates?'en düşük gösterilen fiyata göre':'ada göre');
    $('phoneTariffMore').hidden=filtered.length<=rateLimit;
    $('phoneTariffList').replaceChildren(...filtered.slice(0,rateLimit).map(item=>{
      const card=node('article',null,'phone-card'),head=node('div',null,'phone-card-head'),title=node('div');
      title.append(node('h3',item.name));
      const count=campaigns.filter(x=>T.key(x.provider)===T.key(item.name)).length;
      if(count||item.max)title.append(node('small',[item.max?'DC '+number(item.max)+' kW’a kadar':'',count?count+' kayıtlı kampanya':''].filter(Boolean).join(' · ')));
      head.append(title,button('Tarife ekle',()=>window.TOSUNTariffUI?.openForProvider(item.name,rateType==='AC'?'AC':'DC')));card.append(head);
      const rateGrid=node('div',null,'phone-rate-grid');
      for(const r of item.rates.slice(0,4)){
        const cell=node('div',null,'phone-rate');cell.append(node('small',r.type+' · '+(r.reference?'Referans':powerLabel(r))),node('strong',priceLabel(...r.value)+' TL/kWh'));
        rateGrid.append(cell);
      }
      if(item.rates.length)card.append(rateGrid);
      else card.append(node('p','Kayıtlı fiyat yok.','muted'));
      const detail=node('details');detail.append(node('summary','Fiyat ayrıntıları'));
      for(const r of item.rates){
        const when=r.checkedOn?' · '+r.checkedOn:'';
        detail.append(node('p',r.type+' · '+priceLabel(...r.value)+' TL/kWh · '+powerLabel(r)+when+(r.reference?' · Referans':'')));
        if(r.source||r.note)detail.append(node('p',[r.source,r.note].filter(Boolean).join(' · '),'muted'));
      }
      if(item.url){const a=node('a','Tarife kaynağı');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';detail.append(a);}
      card.append(detail);
      return card;
    }));
    if(!filtered.length)$('phoneTariffList').append(node('p','Seçili ölçütlere göre tarife bulunamadı.','muted'));
  }
  $('phoneTariffSearch').oninput=()=>{rateLimit=16;tariffs();};
  $('phoneTariffSort').onclick=()=>{
    sortRates=!sortRates;rateLimit=16;$('phoneTariffSort').textContent=sortRates?'Fiyata göre':'Ada göre';
    $('phoneTariffSort').setAttribute('aria-pressed',String(sortRates));tariffs();
  };
  $('phoneTariffMore').onclick=()=>{rateLimit+=16;tariffs();};
  document.querySelectorAll('[data-phone-rate]').forEach(b=>b.onclick=()=>{
    rateType=b.dataset.phoneRate;rateLimit=16;
    document.querySelectorAll('[data-phone-rate]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));tariffs();
  });

  const syncers=[];
  function bind(original,copy,render,mode='input'){
    const sync=()=>{copy.disabled=original.disabled||!!original.closest('[inert]');render();};
    syncers.push(sync);
    for(const type of ['change','input'])original.addEventListener(type,sync);
    copy.addEventListener(mode,()=>{
      if(original.disabled||original.closest('[inert]'))return sync();
      if(copy.type==='checkbox')original.checked=copy.checked;
      else if(copy.multiple){for(const option of original.options)option.selected=[...copy.selectedOptions].some(x=>x.value===option.value);}
      else original.value=copy.value;
      emit(original,'input');emit(original,'change');syncRoute();
    });
    sync();
  }
  const socFields=[['evStartSoc','Hareket SOC'],['optDestination','Varış hedefi'],
    ['evReserve','Asgari rezerv'],['optMaxSoc','Şarj üst sınırı']];
  for(const host of ['phoneQuickSoc','phoneSettingsSoc']){
    for(const [id,label] of socFields){
      const original=$(id), l=node('label',null,'phone-slider'),input=node('input'), output=node('output');
      input.type='range';input.min=original.min;input.max=original.max;input.step=original.step;input.setAttribute('aria-label',label);
      l.append(node('span',label),output,input);$(host).append(l);
      bind(original,input,()=>{input.value=original.value||original.min;output.textContent=original.value?'%'+number(Number(original.value),1):'—';});
    }
  }
  function field(host,id,label){
    const original=$(id);if(!original)return;
    const l=node('label',label), select=original.tagName==='SELECT',input=node(select?'select':'input');
    if(!select)for(const attr of ['type','min','max','step']){if(original.hasAttribute(attr))input.setAttribute(attr,original.getAttribute(attr));}
    input.multiple=original.multiple;l.append(input);$(host).append(l);
    const copyOptions=()=>{
      const choices=[...original.options].map(o=>[o.value,o.textContent,o.disabled]);
      const sig=JSON.stringify(choices);
      if(input.dataset.options!==sig){
        input.replaceChildren(...choices.map(([value,text,disabled])=>{const o=new Option(text,value);o.disabled=disabled;return o;}));
        input.dataset.options=sig;
      }
      if(original.multiple){for(const option of input.options)option.selected=[...original.selectedOptions].some(o=>o.value===option.value);}
      else input.value=original.value;
    };
    bind(original,input,()=>select?copyOptions():input.type==='checkbox'?input.checked=original.checked:input.value=original.value,select?'change':'input');
    if(select)new MutationObserver(copyOptions).observe(original,{childList:true});
  }
  for(const [host,fields] of [
    ['phoneStopBand',[['optPreferredChargeMin','Molaya geliş · en az (%)'],['optPreferredChargeMax','Molaya geliş · en çok (%)']]],
    ['phoneOperatorSettings',[['optMinPower','Asgari CCS gücü (kW)'],['optProviderMode','Operatör kapsamı'],['optProviders','Operatörler']]],
    ['phoneRoadSettings',[['evRoutingProvider','Yol sağlayıcısı'],['evTomTomTraffic','TomTom trafik modu']]],
    ['phoneOptimizationSettings',[['guidedStrategy','Plan önceliği'],['evBase','Tüketim (kWh/100 km)'],['evMargin','Enerji ihtiyat payı (%)'],['optRadius','Arama koridoru'],['optSearchMode','Optimizasyon taraması']]],
  ])for(const [id,label] of fields)field(host,id,label);
  bind($('guidedSocConfirmed'),$('phoneSocConfirm'),()=>$('phoneSocConfirm').checked=$('guidedSocConfirmed').checked,'change');
  function showSettings(operator=false){
    $('phoneOperatorGroup').open=true;
    if(!$('phoneRouteDialog').open)$('phoneRouteDialog').showModal();
    syncRoute();
    if(operator)$('phoneOperatorGroup').scrollIntoView({block:'nearest'});
  }
  $('phoneRouteSettings').onclick=()=>showSettings();
  $('phoneOperators').onclick=()=>showSettings(true);
  $('phoneAdvanced').onclick=()=>{dialogClose('phoneRouteDialog');$('guidedAdvanced').click();$('guidedModeCard').scrollIntoView({block:'start'});};
  $('phoneSettingsReset').onclick=()=>{
    $('guidedRefreshSoc').click();
    const settings=app.getData()?.settings||{};
    const preferred=(x,otherwise)=>Number.isFinite(Number(x))&&Number(x)>5&&Number(x)<=100?Number(x):otherwise;
    for(const [id,value] of Object.entries({optDestination:preferred(settings.preferredMinSoc,20),evReserve:10,
      optMaxSoc:preferred(settings.preferredMaxSoc,80),optPreferredChargeMin:'',optPreferredChargeMax:'',optMinPower:50,
      optProviderMode:'all',guidedStrategy:'fastest'})){
      const n=$(id);n.value=value;emit(n,'input');emit(n,'change');
    }
    for(const id of ['phoneAvoidTolls','phoneAvoidHighways','phoneCampaigns']){
      $(id).checked=id==='phoneCampaigns';emit($(id),'change');
    }
    syncRoute();
  };
  function selectMode(discovery){
    explore=discovery;$('phoneDirect').setAttribute('aria-pressed',String(!explore));$('phoneExplore').setAttribute('aria-pressed',String(explore));syncRoute();
  }
  $('phoneDirect').onclick=()=>selectMode(false);
  $('phoneExplore').onclick=()=>selectMode(true);
  function syncRoute(){
    if(!enabled()||!$('evRoute').classList.contains('active'))return;
    const roadSupport=['heigit','tomtom'].includes($('evRoutingProvider').value), busy=!$('guidedCancel').hidden;
    const avoid=roadSupport&&($('phoneAvoidTolls').checked||$('phoneAvoidHighways').checked);
    for(const id of ['phoneAvoidTolls','phoneAvoidHighways'])$(id).disabled=!roadSupport||busy;
    for(const id of ['phoneRouteSettings','phoneOperators','phoneDirect','phoneCampaigns','phoneAdvanced','phoneSettingsReset'])$(id).disabled=busy;
    $('phoneExplore').disabled=avoid||busy;
    if(avoid&&explore){explore=false;$('phoneExplore').setAttribute('aria-pressed','false');$('phoneDirect').setAttribute('aria-pressed','true');}
    $('phoneRoadHelp').textContent=roadSupport?'Kaçınma seçenekleri Tek rota hesabında uygulanır.':'Kaçınma seçenekleri için HeiGIT veya TomTom seç.';
    $('phoneCalculate').disabled=explore?$('evAlternativeRun').disabled:$('guidedCalculate').disabled;
    $('phoneCalculate').textContent=explore?'Güzergâhları getir':'Rota hesapla';
    const status=(explore?$('evAlternativeStatus'):$('guidedStatus')).textContent;
    if(status!==$('phoneRouteStatus').textContent)$('phoneRouteStatus').textContent=status;
    const count=$('optProviders').selectedOptions.length;
    $('phoneOperators').textContent=$('optProviderMode').value==='all'?'Tüm operatörler':count+' operatör seçili';
    syncers.forEach(sync=>sync());
  }
  $('phoneCalculate').onclick=()=>{
    if(explore){$('evAlternativeRun').click();$('evAlternatives').scrollIntoView({block:'start'});}
    else $('guidedCalculate').click();
  };
  for(const id of ['evRoutingProvider','phoneAvoidTolls','phoneAvoidHighways','optProviderMode','optProviders'])listen(id,'change',syncRoute);
  new MutationObserver(syncRoute).observe($('optProviders'),{childList:true});
  for(const id of ['guidedCalculate','evAlternativeRun','guidedCancel','guidedStatus','evAlternativeStatus']){
    new MutationObserver(syncRoute).observe($(id),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
  }

  function render(){
    if(!enabled()){
      gpsSerial++;origin=null;indexed=null;
      $('phoneNearby').replaceChildren();$('phoneStationMetrics').replaceChildren();$('phoneTariffList').replaceChildren();
      $('phoneLocate').disabled=false;
      for(const id of ['phoneMenu','phoneRouteDialog'])dialogClose(id);
      return;
    }
    const current=document.querySelector('#appShell main > .panel.active')?.id||'dashboard';
    document.querySelectorAll('.phone-nav button').forEach(b=>{
      if(b.dataset.phoneGo===current||!['dashboard','evRoute','stationCenter','tariffs'].includes(current)&&b.id==='phoneMore')b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    });
    if(current!=='dashboard'&&$('phoneLocate').disabled){gpsSerial++;$('phoneLocate').disabled=false;}
    if(current==='dashboard')home();
    if(current==='stationCenter')syncMapFilters();
    if(current==='tariffs'){readRateSources();tariffs();}
    if(current==='evRoute')syncRoute();
  }
  const observer=new MutationObserver(render);
  document.querySelectorAll('#appShell main > .panel').forEach(p=>observer.observe(p,{attributes:true,attributeFilter:['class']}));
  observer.observe(shell,{attributes:true,attributeFilter:['hidden']});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  phone.addEventListener('change',render);
  window.addEventListener('tosun-epvys-changed',()=>{indexed=null;render();});
  for(const event of ['t10x:data-changed','tosun-personal-data-changed','tosun-brand-logos-changed'])window.addEventListener(event,render);
  render();
})();
