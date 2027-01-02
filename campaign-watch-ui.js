/* Daily public web reports. Imported data stays in the review interface. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('campaignWatch');
  if (!panel) return;

  const labels = {new:'Yeni',changed:'Değişen',ended:'Biten',missing:'Kaynakta görülmedi'};
  const health = {ok:'Kontrol edildi',partial:'Kısmi kontrol',error:'Kaynak okunamadı'};
  const issueLabels = {
    denied:'Erişim reddedildi', 'rate-limited':'İstek sınırı',
    unavailable:'Servis geçici olarak kapalı', timeout:'Zaman aşımı',
    http:'HTTP hatası', network:'Bağlantı kurulamadı', parse:'İçerik ayrıştırılamadı',
    detail:'Duyuru ayrıntısı okunamadı', limited:'Sayfa sınırı',
    'no-offer':'Kamuya açık teklif metni bulunamadı',
    'app-only':'Kampanyalar operatör uygulamasında',
    javascript:'Kampanya verisi sayfanın HTML yanıtında görünmüyor',
  };
  const sourceHost = new Map();
  let webCatalogLoad = null;
  const maxSize = 7_000_000;
  const pageSize = 12;
  let report = null, catalog = null, catalogLoad = null, page = 0, request = 0, attempted = false;

  function parsedLink(raw) {
    try {
      const url = new URL(raw);
      if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url;
    } catch {}
    return null;
  }

  function validLink(raw, operator) {
    const url = parsedLink(raw);
    const source = sourceHost.get(operator);
    if (!url || !source) return false;
    const host = url.hostname.replace(/^www\./,'');
    if (source.extraLinks.includes(url.origin + url.pathname)) return true;
    if (!source.hosts.has(host)) return false;
    return host !== 'tr.linkedin.com' || /^\/company\/powersarj(?:\/|$)/.test(url.pathname);
  }

  function loadWebCatalog() {
    if (sourceHost.size) return Promise.resolve();
    if (webCatalogLoad) return webCatalogLoad;
    webCatalogLoad = (async()=>{
      const response = await fetch(new URL('./campaign-web-sources.json',document.baseURI),{credentials:'omit'});
      if (!response.ok) throw Error('Resmî web kaynak listesi okunamadı.');
      const data = await response.json();
      if (!Array.isArray(data.sources)) throw Error('Resmî web kaynak listesi geçersiz.');
      for (const config of data.sources) {
        const url = parsedLink(config.url);
        if (!url || !['network','bank'].includes(config.kind) || !string(config.operator,100)) continue;
        const host = url.hostname.replace(/^www\./,'');
        const extraLinks = (config.extras||[]).map(parsedLink).filter(Boolean)
          .map(item=>item.origin+item.pathname);
        sourceHost.set(config.operator,{...config,hosts:new Set([host,...(config.hosts||[]),...(config.legacyHosts||[])]),extraLinks});
      }
      if (!sourceHost.size) throw Error('Resmî web kaynak listesi boş.');
    })().finally(()=>{webCatalogLoad=null;});
    return webCatalogLoad;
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

  function readReport(text) {
    if (text.length > maxSize) throw Error('Tarama raporu boyut sınırını aşıyor.');
    const data = JSON.parse(text);
    if (data?.version !== 1 || !timestamp(data.scannedAt) || !Array.isArray(data.items) ||
        data.items.length > 600 || !Array.isArray(data.sources) || data.sources.length > sourceHost.size) {
      throw Error('TOSUN kampanya raporu biçimi tanınmadı.');
    }
    const ids = new Set();
    for (const item of data.items) {
      if (!item || !validLink(item.url,item.operator) || !/^[0-9a-f]{24}$/.test(item.id)
        || ids.has(item.id) || !owns(labels,item.status)
        || !timestamp(item.changedAt) || !timestamp(item.lastSeen)
        || !string(item.title,160) || !item.title.trim() || !string(item.evidence,2400)
        || !validTerms(item.terms) || !validTerms(item.priorTerms) || !string(item.priorEvidence,2400)
        || ![item.start,item.end,item.priorStart,item.priorEnd].every(value=>typeof value==='string'&&validDate(value))
        || (item.benefit!==undefined && !['reward','direct','review'].includes(item.benefit))
        || (item.minimum!==undefined && !string(item.minimum,40)) || (item.coupon!==undefined && !string(item.coupon,40))
        || (item.networks!==undefined && (!Array.isArray(item.networks) || item.networks.length>20
           || !item.networks.every(network=>string(network,100))))) throw Error('Rapor satırlarından biri geçersiz.');
      ids.add(item.id);
    }
    if (data.epdk!==undefined) {
      const epdk = data.epdk;
      if (!epdk || !['ok','error'].includes(epdk.status) || !timestamp(epdk.attemptedAt)
          || (epdk.checkedAt!==undefined && !timestamp(epdk.checkedAt))
          || !Array.isArray(epdk.operators) || epdk.operators.length>1000
          || !epdk.operators.every(entry=>entry && string(entry.brand,120) && entry.brand.trim()
             && Number.isInteger(entry.national) && Number.isInteger(entry.ankara)
             && entry.ankara>=0 && entry.national>=entry.ankara
             && (entry.source==='' || sourceHost.get(entry.source)?.kind==='network'))) {
        throw Error('EPDK kaynak kapsamı geçersiz.');
      }
    }
    for (const entry of data.sources) {
      if (!entry || !validLink(entry.url,entry.operator) || !owns(health,entry.status)
          || !Number.isInteger(entry.count) || entry.count < 0 || entry.count > 100
          || entry.checkedAt!==undefined && !timestamp(entry.checkedAt)
          || entry.lastSuccessAt && !timestamp(entry.lastSuccessAt)
          || entry.issues!==undefined && (!Array.isArray(entry.issues) || entry.issues.length>20
             || !entry.issues.every(issue=>owns(issueLabels,issue)))) {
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

  function paginate(total) {
    const pages = Math.max(1,Math.ceil(total/pageSize));
    page = Math.min(page,pages-1);
    $('campaignWatchPagination').hidden = pages===1;
    $('campaignWatchPage').textContent = `${page+1} / ${pages} · ${total} duyuru`;
    $('campaignWatchPrevious').disabled = page===0;
    $('campaignWatchNext').disabled = page===pages-1;
  }

  const normalized = value=>TOSUNChargeTariffs.key(value).normalize('NFKD').replace(/\p{M}/gu,'');
  const foldBrand = value=>normalized(value).replace(/[^a-z0-9]/g,'');
  const coverage = () => report.epdk?.operators||[];

  function renderCoverage() {
    const list = $('campaignWatchEpdkRows');
    list.replaceChildren();
    if (!report.epdk) {
      $('campaignWatchEpdkStatus').textContent = 'Ankara kaynak kapsamı ilk günlük raporda gösterilir.';
      return;
    }
    const rows = coverage().filter(entry=>entry.ankara>0);
    const matched = rows.filter(entry=>entry.source).length;
    const prefix = report.epdk.checkedAt ? 'EPDK verisi · '+prettyTime(report.epdk.checkedAt) : 'EPDK verisi alınamadı';
    $('campaignWatchEpdkStatus').textContent = prefix
      + (rows.length ? ` · Ankara ${rows.length} marka · ${matched} resmî site eşleştirildi` : '')
      + (report.epdk.status==='error' && rows.length ? ' · Son başarılı liste gösteriliyor' : '');
    const query = normalized($('campaignWatchEpdkSearch').value);
    const filter = $('campaignWatchEpdkFilter').value;
    for (const row of rows.filter(x=>normalized(x.brand).includes(query)
      && (filter==='all' || (filter==='matched')===Boolean(x.source)))) {
      const entry = add(list,'li','');
      const config = sourceHost.get(row.source);
      if (config) sourceLink(entry,row.brand,config.url);
      else entry.append(row.brand);
      entry.append(` · ${row.ankara} halka açık istasyon`+(config?'':' · Resmî site teyidi bekleniyor'));
    }
    if (!list.children.length && rows.length) add(list,'li','Bu seçime uygun marka yok.');
  }

  function renderSources() {
    const list = $('campaignWatchSources');
    list.replaceChildren();
    if (!report) return;
    const filter = $('campaignWatchSourceFilter').value;
    const query = normalized($('campaignWatchSourceSearch').value);
    const matches = report.sources.filter(entry=>normalized(entry.operator).includes(query)
      && (filter==='all' || entry.status===filter || filter==='issues' && entry.status!=='ok'));
    for (const entry of matches) {
      const row = add(list,'li','');
      sourceLink(row,entry.operator,entry.url);
      row.append(' · '+health[entry.status]+(entry.status==='error'?'':` · ${entry.count} duyuru`));
      if (entry.issues?.length) row.append(' · '+entry.issues.map(key=>issueLabels[key]).join(', '));
      if (entry.lastSuccessAt) row.append(' · Son tam kontrol '+prettyTime(entry.lastSuccessAt));
    }
    if (!matches.length) add(list,'li','Bu seçime uygun kaynak yok.');
  }

  function render() {
    const box = $('campaignWatchItems');
    box.replaceChildren();
    $('campaignWatchPagination').hidden = true;
    if (!report) return;
    const ankara = new Set(coverage().filter(row=>row.ankara>0 && row.source).map(row=>foldBrand(row.source)));
    renderSources();
    renderCoverage();
    const filter = $('campaignWatchFilter').value;
    const channel = $('campaignWatchChannel').value;
    const query = normalized($('campaignWatchSearch').value);
    const today = TOSUNChargeTariffs.localTime().date;
    const soon = new Date(Date.parse(today+'T00:00:00Z')+7*86400000).toISOString().slice(0,10);
    const subjects = item => [item.operator,...(item.networks||[])];
    const bank = item => sourceHost.get(item.operator)?.kind==='bank';
    const relevant = item => channel==='all'
      || channel==='web' && !bank(item)
      || channel==='bank' && bank(item)
      || channel==='ankara' && subjects(item).some(value=>ankara.has(foldBrand(value)))
      || channel==='trugo' && subjects(item).some(value=>foldBrand(value)==='trugo');
    const priority = item => subjects(item).some(value=>foldBrand(value)==='trugo') ? 0
      : bank(item) ? 1 : ankara.has(foldBrand(item.operator)) ? 2 : 3;
    const matches = report.items.map(item=>item.end && item.end<today ? {...item,status:'ended'} : item)
      .filter(item=>relevant(item) && (filter==='all' || item.status===filter ||
        filter==='soon' && item.status!=='ended' && item.status!=='missing' && item.end>=today && item.end<=soon)
        && normalized([item.title,...subjects(item)].join(' ')).includes(query))
      .sort((a,b)=>(a.status==='ended'||a.status==='missing')-(b.status==='ended'||b.status==='missing')
        || priority(a)-priority(b) || b.changedAt.localeCompare(a.changedAt));
    if (!matches.length) add(box,'p','Bu seçime uygun duyuru yok.','muted');
    paginate(matches.length);
    for (const item of matches.slice(page*pageSize,(page+1)*pageSize)) {
      const card = add(box,'article','','campaign-watch-item');
      const heading = add(card,'h3',item.title);
      heading.id = 'campaign-watch-'+item.id;
      card.setAttribute('aria-labelledby',heading.id);
      const reward = item.benefit==='reward';
      const group = reward ? ' · Puan / iade' : bank(item) ? ' · Banka kampanyası' : '';
      add(card,'p',`${item.operator} · ${labels[item.status]}${group}`,'muted');
      if (item.start || item.end) add(card,'p',`Algılanan dönem · ${dateLabel(item.start)} – ${dateLabel(item.end)} (son gün)`);
      if (item.minimum || item.coupon) add(card,'p',[
        item.minimum&&'Alt harcama '+item.minimum,item.coupon&&'Kupon '+item.coupon
      ].filter(Boolean).join(' · '));
      if (item.lastSeen) add(card,'p','Son görülme · '+prettyTime(item.lastSeen),'muted');
      if (item.status==='missing') add(card,'p','Son başarılı listede bulunamadı. Bitiş tarihini kaynaktan teyit et.','muted');
      if (reward) add(card,'p','Puan veya iade, şarj tarifesinden düşülmez. Katılım koşullarını kontrol et.','muted');
      const before = (item.priorTerms || []).join(' · '), after = (item.terms || []).join(' · ');
      if (item.status==='changed' && before && after && before!==after) add(card,'p',`Duyurudaki değerler · ${before} → ${after}`);
      const detail = add(card,'details','');
      add(detail,'summary','Duyuru içeriğini incele');
      if (item.priorEvidence && item.status==='changed') {
        add(detail,'h4','Önceki bulgu');
        if (item.priorStart || item.priorEnd) add(detail,'p',dateLabel(item.priorStart)+' – '+dateLabel(item.priorEnd));
        add(detail,'p',item.priorEvidence);
        add(detail,'h4','Son bulgu');
      }
      add(detail,'p',item.evidence);
      const actions = add(card,'div','','ev-actions');
      sourceLink(actions,'Resmî kaynağı aç',item.url);
      if (!reward && !bank(item) && ['new','changed'].includes(item.status)
           && (!item.benefit || item.benefit==='direct')) {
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
      ? 'Son kontrol · '+prettyTime(report.scannedAt)
      : 'İlk kaynak kontrolü · '+dateLabel(catalog.checkedOn)+'. Günlük rapor geldiğinde karşılaştırılır.';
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
    const active = report.sources.length-issues;
    $('campaignWatchStatus').textContent = `Son tarama ${prettyTime(report.scannedAt)} · ${active}/${report.sources.length} kaynak tam · ${report.items.length} duyuru`
      + (issues ? ` · ${issues} kaynak kısmi veya erişilemedi` : '');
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
    $('campaignWatchStatus').textContent = 'Günlük rapor aranıyor…';
    try { await loadWebCatalog(); }
    catch (error) {
      if (seq===request) $('campaignWatchStatus').textContent=error.message;
      return;
    }
    if (seq!==request) return;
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
      : 'Günlük rapor henüz erişilebilir değil. GitHub Actions raporunu JSON olarak da yükleyebilirsin.';
  }

  $('campaignWatchSourceSearch').oninput = $('campaignWatchSourceFilter').onchange = renderSources;
  $('campaignWatchEpdkSearch').oninput = $('campaignWatchEpdkFilter').onchange = () => {
    if (report) renderCoverage();
  };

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
      await loadWebCatalog();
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
