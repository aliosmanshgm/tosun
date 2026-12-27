/* Public weekly reports. Imported data stays in the review interface. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('campaignWatch');
  if (!panel) return;

  const labels = {new:'Yeni',changed:'Değişen',ended:'Biten',missing:'Kaynakta görülmedi'};
  const health = {ok:'Kontrol edildi',partial:'Kısmi kontrol',error:'Kaynak okunamadı'};
  const instagramHealth = {...health,auth:'Meta yetkisini yenileyin',disabled:'Meta bağlantısı bekleniyor',handle:'Profil adı bekleniyor'};
  const handlePattern = /^[a-zA-Z0-9_.]{1,30}$/;
  const postPattern = /^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[a-zA-Z0-9_-]{3,64}\/$/;
  const sourceHost = new Map([
    ['Trugo','trugo.com.tr'],['wat mobilite','watmobilite.com'],['Otopriz','otopriz.com.tr'],
    ['Zes','zes.net'],['Aksa Şarj','aksasarj.com.tr'],['Lumicle','lumicle.com.tr'],
    ['Oncharge','oncharge.com.tr'],['GIOEV','gioev.com'],['POWERŞARJ','tr.linkedin.com'],
    ['Eşarj','esarj.com'],['En Yakıt','enyakit.com.tr'],['Voltrun','voltrun.com'],
  ]);
  const maxSize = 7_000_000;
  const pageSize = 12;
  let report = null, catalog = null, catalogLoad = null, page = 0, request = 0, attempted = false;

  function validLink(raw, operator) {
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && !url.username && !url.password && !url.port
        && (sourceHost.get(operator) === url.hostname.replace(/^www\./,'')
          || operator==='Eşarj' && url.hostname==='www.allianz.com.tr'
            && url.pathname==='/tr_TR/faaliyetlerimiz/kampanyalar/elektrikli-arac-sarj-kampanyasi.html')
        && (operator !== 'POWERŞARJ' || /^\/company\/powersarj(?:\/|$)/.test(url.pathname));
    } catch { return false; }
  }

  function validDate(value) {
    if (value === '') return true;
    const time = Date.parse(value + 'T00:00:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(time)
      && new Date(time).toISOString().slice(0,10) === value;
  }
  const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
  const string = (value,max) => typeof value === 'string' && value.length <= max;
  const validTerms = values => values === undefined || (Array.isArray(values) && values.length<=12 && values.every(value=>string(value,40)));
  const owns = (table,key) => typeof key === 'string' && Object.hasOwn(table,key);

  function validVisual(visual) {
    return visual && /^[0-9a-f]{64}$/.test(visual.key)
      && ['ok','partial','unavailable'].includes(visual.status)
      && Array.isArray(visual.rows) && visual.rows.length<=32 && visual.rows.every(row=>row
        && (row.operator==='' || sourceHost.has(row.operator)) && ['', 'AC','DC'].includes(row.kind)
        && ['', 'percent','amount','fixed'].includes(row.method) && ['', '%','TL/kWh'].includes(row.unit)
        && (row.value===null ? row.unit==='' && row.method==='' : Number.isFinite(row.value)
          && row.value>=0 && row.value<=(row.unit==='%'?100:1000) && row.unit!==''
          && (!row.method || (row.unit==='%')===(row.method==='percent')))
        && Number.isInteger(row.slide) && row.slide>=1 && row.slide<=20
        && string(row.evidence,320) && row.evidence.trim() && string(row.conditions,320)
        && [row.start,row.end].every(date=>typeof date==='string' && validDate(date))
        && (!row.start || !row.end || row.start<=row.end));
  }

  function readReport(text) {
    if (text.length > maxSize) throw Error('Tarama raporu boyut sınırını aşıyor.');
    const data = JSON.parse(text);
    if (data?.version !== 1 || !timestamp(data.scannedAt) || !Array.isArray(data.items) ||
        data.items.length > 600 || !Array.isArray(data.sources) || data.sources.length > sourceHost.size) {
      throw Error('TOSUN kampanya raporu biçimi tanınmadı.');
    }
    const ids = new Set();
    function validateItem(item, instagram) {
      const linkOK = item && (instagram
        ? postPattern.test(item.url) && (item.category==='operator' ? sourceHost.has(item.operator) : item.category==='community' && item.operator==='')
          && handlePattern.test(item.handle) && timestamp(item.postedAt) && ['text','review'].includes(item.signal)
          && (item.visual===undefined || validVisual(item.visual))
        : validLink(item.url,item.operator));
      if (!linkOK || !/^[0-9a-f]{24}$/.test(item.id) || ids.has(item.id) || !owns(labels,item.status)
        || !timestamp(item.changedAt) || !timestamp(item.lastSeen)
        || !string(item.title,instagram?320:160) || !item.title.trim() || !string(item.evidence,2400)
        || !validTerms(item.terms) || !validTerms(item.priorTerms) || !string(item.priorEvidence,2400)
        || ![item.start,item.end,item.priorStart,item.priorEnd].every(value=>typeof value==='string'&&validDate(value))) {
        throw Error('Rapor satırlarından biri geçersiz.');
      }
      ids.add(item.id);
    }
    for (const item of data.items) validateItem(item,false);
    if (data.instagram !== undefined) {
      const instagram = data.instagram;
      if (!instagram || !Array.isArray(instagram.items) || instagram.items.length>400
          || !Array.isArray(instagram.sources) || instagram.sources.length>14) throw Error('Instagram raporu geçersiz.');
      for (const item of instagram.items) validateItem(item,true);
      for (const source of instagram.sources) {
        if (!source || !string(source.label,100) || !string(source.handle,30)
            || (source.handle && !handlePattern.test(source.handle))
            || !owns(instagramHealth,source.status) || !Number.isInteger(source.count)
            || source.count<0 || source.count>25) throw Error('Instagram kaynak satırı geçersiz.');
      }
    }
    for (const entry of data.sources) {
      if (!entry || !validLink(entry.url,entry.operator) || !owns(health,entry.status)
          || !Number.isInteger(entry.count) || entry.count < 0 || entry.count > 100) {
        throw Error('Raporun kaynak listesi geçersiz.');
      }
    }
    if (data.tariffs !== undefined) {
      if (!Array.isArray(data.tariffs) || data.tariffs.length>sourceHost.size) throw Error('Tarife listesi geçersiz.');
      const operators = new Set();
      for (const item of data.tariffs) {
        if (!item || operators.has(item.operator) || !sourceHost.has(item.operator)
            || !['ok','unknown','error'].includes(item.status) || !Array.isArray(item.observed)
            || item.observed.some(kind=>!['AC','DC'].includes(kind))
            || !item.rates || typeof item.rates!=='object' || Array.isArray(item.rates)) throw Error('Tarife satırı geçersiz.');
        operators.add(item.operator);
        for (const [kind, entry] of Object.entries(item.rates)) {
          if (!['AC','DC'].includes(kind)||!entry||!pair(entry.value)||!validDate(entry.checkedOn)||!entry.checkedOn
              || !validDate(entry.from)||entry.previous!==null&&!pair(entry.previous)) throw Error('Tarife değeri geçersiz.');
        }
      }
    }
    return data;
  }

  function add(parent, tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function sourceLink(parent,value,url) {
    const a = add(parent,'a',value);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  const dateLabel = day => day ? day.split('-').reverse().join('.') : 'Belirlenemedi';
  const prettyTime = value => new Intl.DateTimeFormat('tr-TR',{
    dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'
  }).format(new Date(value));

  function renderVisual(card,item) {
    if (!item.visual) return;
    const {rows,status} = item.visual;
    if (status!=='ok') add(card,'p',status==='partial'?'Görseller kısmen okundu.':'Görsel bu taramada okunamadı.','muted');
    if (!rows.length) return;
    add(card,'h4','Görselden bulunan kampanya adayları');
    const list = add(card,'ol','');
    for (const row of rows) {
      const line = add(list,'li','');
      const value = row.value===null?'':row.value.toLocaleString('tr-TR',{maximumFractionDigits:4});
      const display = value && (row.unit==='%'?'%'+value:value+' '+row.unit);
      add(line,'strong',[row.operator || 'İşletmeci belirsiz',row.kind,display].filter(Boolean).join(' · '));
      const period = row.start || row.end ? ` · ${dateLabel(row.start)} – ${dateLabel(row.end)} (son gün)` : '';
      add(line,'p',`Görsel ${row.slide}${period} · ${row.evidence}`,'muted');
      if (row.conditions) add(line,'p',row.conditions);
      const button = add(line,'button','Adayı incele','secondary');
      button.type='button';
      button.onclick=()=>window.TOSUNCampaignUI.openReview(item,row);
    }
  }

  function render() {
    const box = $('campaignWatchItems');
    box.replaceChildren();
    $('campaignWatchSources').replaceChildren();
    $('campaignWatchInstagramSources').replaceChildren();
    $('campaignWatchPagination').hidden = true;
    if (!report) return;
    for (const entry of report.sources) {
      const row = add($('campaignWatchSources'),'li','');
      sourceLink(row,entry.operator,entry.url);
      row.append(' · '+health[entry.status]+(entry.status==='error'?'':` · ${entry.count} duyuru`));
    }
    for (const entry of report.instagram?.sources||[]) {
      const row = add($('campaignWatchInstagramSources'),'li',entry.label+' · ');
      if (entry.handle) sourceLink(row,'@'+entry.handle,'https://www.instagram.com/'+entry.handle+'/');
      row.append(' · '+instagramHealth[entry.status]+(entry.status==='ok'||entry.status==='partial'?' · '+entry.count+' gönderi':''));
    }
    const filter = $('campaignWatchFilter').value;
    const channel = $('campaignWatchChannel').value;
    const query = TOSUNChargeTariffs.key($('campaignWatchSearch').value);
    const today = TOSUNChargeTariffs.localTime().date;
    const web = channel==='all'||channel==='web' ? report.items : [];
    const instagram = (report.instagram?.items||[]).filter(item=>channel==='all'||channel===item.category
      || channel==='image' && item.visual?.rows.length);
    const items = [...web,...instagram].sort((a,b)=>(b.postedAt||b.changedAt).localeCompare(a.postedAt||a.changedAt))
      .map(item => item.end && item.end < today
      ? {...item,status:'ended'} : item);
    const matches = items.filter(item => (filter==='all'||item.status===filter)
      && TOSUNChargeTariffs.key([item.operator,item.title,item.handle,
        ...(item.visual?.rows||[]).map(row=>row.operator+' '+row.evidence)].filter(Boolean).join(' ')).includes(query));
    if (!matches.length) add(box,'p','Bu seçime uygun duyuru yok.','muted');
    const pages = Math.max(1,Math.ceil(matches.length/pageSize));
    page = Math.min(page,pages-1);
    $('campaignWatchPagination').hidden = pages<=1;
    $('campaignWatchPrevious').disabled = page===0;
    $('campaignWatchNext').disabled = page===pages-1;
    $('campaignWatchPage').textContent = `${page+1} / ${pages}`;
    for (const item of matches.slice(page*pageSize,(page+1)*pageSize)) {
      const card = add(box,'article','','campaign-watch-item');
      const heading = add(card,'h3',item.title);
      heading.id = 'campaign-watch-'+item.id;
      card.setAttribute('aria-labelledby',heading.id);
      const author = item.category==='community'?'Instagram derlemesi @'+item.handle
        : item.handle?item.operator+' · Instagram @'+item.handle:item.operator;
      add(card,'p',`${author} · ${labels[item.status]} · ${dateLabel(item.status==='ended' && item.end ? item.end : item.changedAt.slice(0,10))}`,'muted');
      if (item.postedAt) add(card,'p','Gönderi tarihi · '+prettyTime(item.postedAt),'muted');
      if (item.signal==='review') add(card,'p','Kampanya bilgisi için gönderi görselini veya videosunu incele.','muted');
      if (item.start || item.end) {
        add(card,'p',`Algılanan dönem · ${dateLabel(item.start)} – ${dateLabel(item.end)} (son gün)`);
      }
      if (item.status==='missing') add(card,'p','Son başarılı listede görünmedi. Bitiş kaynağından ayrıca teyit edilmeli.','muted');
      const before = (item.priorTerms || []).join(' · ');
      const after = (item.terms || []).join(' · ');
      if (item.status==='changed' && before && after && before!==after) {
        add(card,'p',`Duyurudaki değerler · ${before} → ${after}`);
      }
      const detail = add(card,'details','');
      add(detail,'summary','Duyuru içeriğini incele');
      if (item.priorEvidence && item.status==='changed') {
        add(detail,'h4','Önceki bulgu');
        if (item.priorStart || item.priorEnd) add(detail,'p',dateLabel(item.priorStart)+' – '+dateLabel(item.priorEnd));
        add(detail,'p',item.priorEvidence);
        add(detail,'h4','Son bulgu');
      }
      add(detail,'p',item.evidence);
      renderVisual(card,item);
      const actions = add(card,'div','','ev-actions');
      sourceLink(actions,item.postedAt?'Instagram gönderisini aç':'Resmî kaynağı aç',item.url);
      if (['new','changed'].includes(item.status)) {
        const button = add(actions,'button','Aktarım taslağı aç','secondary');
        button.type='button';
        button.onclick=()=>window.TOSUNCampaignUI.openReview(item);
      }
    }
  }

  const pair = value => Array.isArray(value) && value.length===2
    && value.every(n=>Number.isFinite(n)&&n>0&&n<=1000) && value[0]<=value[1];
  const displayPrice = value => value.map(n=>n.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:4}))
    .filter((n,i,numbers)=>!i||n!==numbers[0]).join('–')+' TL/kWh';

  function renderTariffs() {
    const box = $('tariffWatchItems');
    box.replaceChildren();
    if (!catalog) return;
    $('tariffWatchStatus').textContent = report?.tariffs
      ? 'Haftalık kontrol · '+prettyTime(report.scannedAt)
      : 'İlk kaynak kontrolü · '+dateLabel(catalog.checkedOn)+'. Haftalık rapor geldiğinde karşılaştırılır.';
    const search = TOSUNChargeTariffs.key($('tariffWatchSearch').value);
    const filter = $('tariffWatchFilter').value;
    for (const config of catalog.operators) {
      if (!TOSUNChargeTariffs.key(config.operator).includes(search)) continue;
      const live = report?.tariffs?.find(entry=>entry.operator===config.operator);
      const rates = live?.rates ?? Object.fromEntries(Object.entries(config.rates).map(([kind,value])=>
        [kind,{value,checkedOn:catalog.checkedOn,previous:null,from:config.from||''}]));
      if (filter==='changed' && !Object.values(rates).some(entry=>entry.previous && String(entry.previous)!==String(entry.value))) continue;
      if (filter==='unknown' && !live && Object.keys(rates).length===2) continue;
      if (filter==='unknown' && live?.status==='ok' && live.observed.length===2) continue;
      const card = add(box,'article','','campaign-watch-item');
      add(card,'h3',config.operator);
      if (live?.status==='error') add(card,'p','Kaynak okunamadı. Varsa son gözlem gösteriliyor.','muted');
      if (live?.status==='unknown') add(card,'p','Bu kontrolde standart bedel ayrıştırılamadı.','muted');
      for (const kind of ['AC','DC']) {
        const entry = rates[kind];
        const line = add(card,'p',kind+' · '+(entry?displayPrice(entry.value):'Doğrulanmış fiyat yok'));
        if (!entry) continue;
        line.append(' · '+dateLabel(entry.checkedOn));
        if (live && !live.observed.includes(kind)) line.append(' · Bu turda teyit edilemedi');
        if (entry.previous && String(entry.previous)!==String(entry.value)) line.append(' · Önceki '+displayPrice(entry.previous));
        const reference = config.reference?.includes(kind) || entry.value[0]!==entry.value[1];
        if (reference) line.append(' · Soket fiyatı için referans');
        const age = (Date.parse(TOSUNChargeTariffs.localTime().date)-Date.parse(entry.checkedOn))/86400000;
        if (!reference && age>=0 && age<=30 && (!live || live.observed.includes(kind))) {
          const button=add(card,'button',kind+' taslağı aç','secondary');
          button.type='button';
          button.onclick=()=>window.TOSUNTariffUI.openTariffReview(config,kind,entry);
        }
      }
      add(card,'p',config.note,'muted');
      sourceLink(card,'Resmî tarifeyi aç',config.url);
    }
    if (!box.children.length) add(box,'p','Bu seçime uygun tarife yok.','muted');
  }

  function loadCatalog() {
    if (catalogLoad) return catalogLoad;
    catalogLoad = (async()=>{
      try {
        const response = await fetch(new URL('./tariff-sources.json',document.baseURI),{credentials:'omit'});
        if (!response.ok) throw Error('Kaynak listesi okunamadı.');
        catalog=await response.json();
        renderTariffs();
      } catch {
        $('tariffWatchStatus').textContent='Tarife kaynak listesi yüklenemedi.';
        catalogLoad=null;
      }
    })();
    return catalogLoad;
  }

  function setReport(text) {
    report = readReport(text);
    page = 0;
    const issues = report.sources.filter(source=>source.status!=='ok').length;
    const visualCount = (report.instagram?.items||[]).reduce((sum,item)=>sum+(item.visual?.rows.length||0),0);
    $('campaignWatchStatus').textContent = `Son tarama ${prettyTime(report.scannedAt)} · ${report.items.length} duyuru`
      + (report.instagram ? ` · ${report.instagram.items.length} Instagram gönderisi` : '')
      + (visualCount ? ` · ${visualCount} görsel adayı` : '')
      + (issues ? ` · ${issues} kaynak eksik veya erişilemedi` : '');
    render();
    renderTariffs();
  }

  function reportUrls() {
    if (!/^https?:$/.test(location.protocol)) return [];
    const urls = [];
    const github = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
    if (github) {
      const owner = github[1];
      const repo = location.pathname.split('/').filter(Boolean)[0];
      for (const candidate of new Set([repo,location.hostname])) {
        if (candidate && /^[a-zA-Z0-9_.-]+$/.test(candidate)) {
          urls.push(`https://raw.githubusercontent.com/${owner}/${candidate}/HEAD/campaign-scan.json`);
        }
      }
    }
    urls.push(new URL('./campaign-scan.json',location.href).href);
    return urls;
  }

  async function refresh() {
    const seq = ++request;
    attempted = true;
    $('campaignWatchStatus').textContent = 'Haftalık rapor aranıyor…';
    for (const url of reportUrls()) {
      try {
        const response = await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
        if (!response.ok || Number(response.headers.get('content-length')) > maxSize) continue;
        const text = await response.text();
        if (seq !== request) return;
        setReport(text);
        return;
      } catch { if (seq !== request) return; }
    }
    if (seq===request) $('campaignWatchStatus').textContent = report
      ? `Yeni rapora erişilemedi. Gösterilen rapor: ${prettyTime(report.scannedAt)}.`
      : 'Haftalık rapor henüz erişilebilir değil. GitHub Actions raporunu JSON olarak da yükleyebilirsin.';
  }

  $('campaignWatchJump').onclick = () => {
    $('campaignWatchHeading').focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  };
  $('campaignWatchRefresh').onclick = refresh;
  $('tariffWatchRefresh').onclick = () => {loadCatalog();refresh();};
  $('tariffWatchSearch').oninput = $('tariffWatchFilter').onchange = renderTariffs;
  $('tariffWatch').addEventListener('toggle', () => {
    if (!$('tariffWatch').open) return;
    loadCatalog();
    if (!attempted) refresh();
  });
  $('campaignWatchFile').onchange = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const seq = ++request;
    attempted = true;
    try {
      if (file.size > maxSize) throw Error('Tarama raporu boyut sınırını aşıyor.');
      const text = await file.text();
      if (seq===request) setReport(text);
    } catch (error) {
      if (seq===request) $('campaignWatchStatus').textContent=error.message;
    } finally { event.target.value=''; }
  };
  $('campaignWatchChannel').onchange = $('campaignWatchFilter').onchange = $('campaignWatchSearch').oninput = () => {page=0;render();};
  $('campaignWatchPrevious').onclick = () => {page=Math.max(0,page-1);render();};
  $('campaignWatchNext').onclick = () => {page++;render();};
  $('campaignWatchStatus').textContent = 'Rapor, Kampanyalar sekmesi açıldığında yüklenir.';
  const tab = $('tariff-tab-campaigns');
  function initial() { if (!attempted && tab.getAttribute('aria-selected')==='true') refresh(); }
  new MutationObserver(initial).observe(tab,{attributes:true,attributeFilter:['aria-selected']});
  initial();
})();
