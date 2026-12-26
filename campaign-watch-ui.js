/* Public weekly reports. Imported data stays in the review interface. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('campaignWatch');
  if (!panel) return;

  const labels = {new:'Yeni',changed:'Değişen',ended:'Biten',missing:'Kaynakta görülmedi'};
  const health = {ok:'Kontrol edildi',partial:'Kısmi kontrol',error:'Kaynak okunamadı'};
  const sourceHost = new Map([
    ['Trugo','trugo.com.tr'],['wat mobilite','watmobilite.com'],['Otopriz','otopriz.com.tr'],
    ['Zes','zes.net'],['Aksa Şarj','aksasarj.com.tr'],['Lumicle','lumicle.com.tr'],
    ['Oncharge','oncharge.com.tr'],['GIOEV','gioev.com'],['POWERŞARJ','tr.linkedin.com'],
  ]);
  const maxSize = 7_000_000;
  const pageSize = 12;
  let report = null, page = 0, request = 0, attempted = false;

  function validLink(raw, operator) {
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && !url.username && !url.password && !url.port
        && sourceHost.get(operator) === url.hostname.replace(/^www\./,'')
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

  function readReport(text) {
    if (text.length > maxSize) throw Error('Tarama raporu boyut sınırını aşıyor.');
    const data = JSON.parse(text);
    if (data?.version !== 1 || !timestamp(data.scannedAt) || !Array.isArray(data.items) ||
        data.items.length > 600 || !Array.isArray(data.sources) || data.sources.length > sourceHost.size) {
      throw Error('TOSUN kampanya raporu biçimi tanınmadı.');
    }
    const ids = new Set();
    for (const item of data.items) {
      if (!item || !/^[0-9a-f]{24}$/.test(item.id) || ids.has(item.id) || !owns(labels,item.status)
        || !timestamp(item.changedAt) || !timestamp(item.lastSeen) || !validLink(item.url,item.operator)
        || !string(item.title,160) || !item.title.trim() || !string(item.evidence,2400)
        || !validTerms(item.terms) || !validTerms(item.priorTerms) || !string(item.priorEvidence,2400) || ![item.start,item.end,item.priorStart,item.priorEnd].every(value=>typeof value==='string'&&validDate(value))) {
        throw Error('Rapor satırlarından biri geçersiz.');
      }
      ids.add(item.id);
    }
    for (const entry of data.sources) {
      if (!entry || !validLink(entry.url,entry.operator) || !owns(health,entry.status)
          || !Number.isInteger(entry.count) || entry.count < 0 || entry.count > 100) {
        throw Error('Raporun kaynak listesi geçersiz.');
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

  function render() {
    const box = $('campaignWatchItems');
    box.replaceChildren();
    $('campaignWatchSources').replaceChildren();
    $('campaignWatchPagination').hidden = true;
    if (!report) return;
    for (const entry of report.sources) {
      const row = add($('campaignWatchSources'),'li','');
      sourceLink(row,entry.operator,entry.url);
      row.append(' · '+health[entry.status]+(entry.status==='error'?'':` · ${entry.count} duyuru`));
    }
    const filter = $('campaignWatchFilter').value;
    const query = TOSUNChargeTariffs.key($('campaignWatchSearch').value);
    const today = TOSUNChargeTariffs.localTime().date;
    const items = report.items.map(item => item.end && item.end < today
      ? {...item,status:'ended'} : item);
    const matches = items.filter(item => (filter==='all'||item.status===filter)
      && TOSUNChargeTariffs.key(item.operator+' '+item.title).includes(query));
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
      add(card,'p',`${item.operator} · ${labels[item.status]} · ${dateLabel(item.status==='ended' && item.end ? item.end : item.changedAt.slice(0,10))}`,'muted');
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
      const actions = add(card,'div','','ev-actions');
      sourceLink(actions,'Resmî kaynağı aç',item.url);
      if (['new','changed'].includes(item.status)) {
        const button = add(actions,'button','Aktarım taslağı aç','secondary');
        button.type='button';
        button.onclick=()=>window.TOSUNCampaignUI.openReview(item);
      }
    }
  }

  function setReport(text) {
    report = readReport(text);
    page = 0;
    const issues = report.sources.filter(source=>source.status!=='ok').length;
    $('campaignWatchStatus').textContent = `Son tarama ${prettyTime(report.scannedAt)} · ${report.items.length} duyuru`
      + (issues ? ` · ${issues} kaynak eksik veya erişilemedi` : '');
    render();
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
  $('campaignWatchFilter').onchange = $('campaignWatchSearch').oninput = () => {page=0;render();};
  $('campaignWatchPrevious').onclick = () => {page=Math.max(0,page-1);render();};
  $('campaignWatchNext').onclick = () => {page++;render();};
  $('campaignWatchStatus').textContent = 'Rapor, Kampanyalar sekmesi açıldığında yüklenir.';
  const tab = $('tariff-tab-campaigns');
  function initial() { if (!attempted && tab.getAttribute('aria-selected')==='true') refresh(); }
  new MutationObserver(initial).observe(tab,{attributes:true,attributeFilter:['aria-selected']});
  initial();
})();
