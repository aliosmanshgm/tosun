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
      && (visual.pages===undefined || Array.isArray(visual.pages) && visual.pages.length<=8
        && visual.pages.every(p=>p && Number.isInteger(p.slide) && p.slide>=1 && p.slide<=20 && string(p.text,850)))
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

  const periodLabel = (start,end) => start && end ? `${dateLabel(start)} – ${dateLabel(end)}`
    : end ? `${dateLabel(end)} son gün` : start ? `${dateLabel(start)} başlangıç` : 'Tarih belirsiz';
  const prettyValue = (value,unit) => {
    if (!Number.isFinite(value)) return '';
    const formatted = value.toLocaleString('tr-TR',{maximumFractionDigits:4});
    return unit==='%' ? '%'+formatted : formatted+' '+unit;
  };

  function writtenPeriod(text) {
    const match = /\b(\d{1,2})[./](\d{1,2})[./](20\d{2})\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](20\d{2})\b/.exec(text);
    if (!match) return null;
    const iso = (d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');
    const start = iso(match[1],match[2],match[3]), end = iso(match[4],match[5],match[6]);
    return validDate(start) && validDate(end) && start<=end ? {start,end} : null;
  }

  function packageConditions(text) {
    return [
      [/\ben\s*win\b/i,'EnWin üzerinden satın alma'],
      [/kullanım süresi\s+sınırsız/i,'Paket enerjisinin kullanım süresi sınırsız'],
      [/iade edilemez/i,'İade yok'],[/nakde\s+çevrilemez/i,'Nakde çevrilemez'],
      [/tüm En Yakıt elektrikli şarj\s+noktalarında/i,'En Yakıt şarj noktalarında geçerli'],
    ].filter(([pattern])=>pattern.test(text)).map(([,label])=>label).join(' · ') || 'Paket satın alma koşulu';
  }

  function instagramCandidates(item) {
    const caption = item.evidence || '';
    const pages = item.visual?.pages || [];
    const texts = [caption,...pages.map(p=>p.text)];
    const normalized = text=>TOSUNChargeTariffs.key(text).normalize('NFKD').replace(/\p{M}/gu,'');
    const operators = [...sourceHost.keys()].filter(name=>{
      const brand = normalized(name).replace(/\s+/g,'\\s*');
      return new RegExp(`(?:^|[^a-z0-9])${brand}(?:tan|ten|dan|den)?(?:[^a-z0-9]|$)`).test(normalized(caption));
    });
    const operator = item.operator || (operators.length===1 ? operators[0] : '');
    const terms = {slide:0,operator,kind:'',method:'',value:null,unit:'',start:item.start,end:item.end,
      evidence:caption,conditions:''};
    // A package's total price is intentionally kept outside the per-kWh tariff model.
    const packagePattern = /\ben\s*win\b|enerji\s+paket|toplu\s+enerji/i;
    const packageText = texts.find(text=>packagePattern.test(text));
    if (packageText) {
      const pricePattern = /\b(\d[\d.,]*\s*TL)\b(?!\s*\/)/i;
      const energyPattern = /\b(\d[\d.,]*\s*kwh)\b/i;
      const pageDetails = pages.find(p=>energyPattern.test(p.text) && pricePattern.test(p.text) && writtenPeriod(p.text))
        || pages.find(p=>energyPattern.test(p.text) && pricePattern.test(p.text))
        || pages.find(p=>packagePattern.test(p.text));
      const packageEvidence = [pageDetails?.text,caption || packageText].filter(Boolean).join(' ');
      const quantity = energyPattern.exec(packageEvidence)?.[1] || /\b(\d[\d.,]*\s*kw)\b/i.exec(packageEvidence)?.[1];
      const price = pricePattern.exec(packageEvidence)?.[1]?.replace(/\s*TL$/i,' TL');
      const energy = quantity && (/kwh\b/i.test(quantity) ? quantity : `${quantity} · birim teyidi gerekli`);
      const enwin = /\ben\s*win\b/i.test(packageEvidence);
      const purchase = writtenPeriod(pageDetails?.text || '') || writtenPeriod(caption);
      const trNumber = text=>Number(text?.match(/[\d.,]+/)?.[0].replace(/\.(?=\d{3}(?:\D|$))/g,'').replace(',','.'));
      return [{...terms,...purchase,slide:pageDetails?.slide || 0,operator:operator || (enwin && operators.length===0?'En Yakıt':''),
        mode:'package',title:enwin?'EnWin enerji paketi':'Enerji paketi',
        purchaseKwh:quantity&&/kwh\b/i.test(quantity)?trNumber(quantity):null,purchasePaid:price?trNumber(price):null,
        benefit:[price && `${price} paket bedeli`,energy].filter(Boolean).join(' · '),
        conditions:packageConditions(packageEvidence),evidence:pageDetails?.text || caption || packageText}];
    }
    const visual = (item.visual?.rows || []).filter(row=>row.value!==null || row.operator || row.kind)
      .map(row=>({...row,mode:/cekilis|cashback|iade|puan kazan|mil kazan|kwh hediye/.test(normalized(row.evidence))?'reward':'visual',
        title:row.method==='percent'?'Şarj indirimi':row.method==='fixed'?'Kampanyalı şarj fiyatı':
          row.method==='amount'?'Birim fiyat indirimi':'Görseldeki kampanya',benefit:prettyValue(row.value,row.unit)}));
    if (visual.length) return visual;
    if (item.signal!=='text' || !caption) return [];
    const searchable = normalized(caption);
    const types = [...new Set((caption.match(/\b(?:AC|DC)\b/gi)||[]).map(kind=>kind.toUpperCase()))];
    const rate = [...caption.matchAll(/\b(\d{1,3}(?:[.,]\d{1,4})?)\s*TL\s*\/\s*kWh\b/gi)];
    const percents = [...caption.matchAll(/%\s*(\d{1,3}(?:[.,]\d{1,4})?)\b|\b(\d{1,3}(?:[.,]\d{1,4})?)\s*%/g)];
    const reward = /cekilis|cashback|iade|puan kazan|mil kazan|kwh hediye/.test(searchable);
    const discount = percents.length===1 ? Number((percents[0][1]||percents[0][2]).replace(',','.')) : null;
    const fixed = rate.length===1 ? Number(rate[0][1].replace(',','.')) : null;
    const validDiscount = discount>0 && discount<=100;
    const validFixed = fixed>0 && fixed<=1000;
    const uncertain = reward || /\b(?:varan|azami|baslayan|yerine|liste fiyati|eski fiyat)\b/.test(searchable)
      || (percents.length && rate.length);
    const method = uncertain ? '' : validDiscount && /indirim/.test(searchable) ? 'percent'
      : validFixed ? (/kwh\s*(?:tutarinda\s+)?indirim\b|\bindirim\s+tutari\b/.test(searchable)?'amount':'fixed') : '';
    const value = validDiscount ? discount : validFixed ? fixed : null;
    const unit = validDiscount?'%':validFixed?'TL/kWh':'';
    return [{...terms,mode:reward?'reward':'caption',title:item.title,kind:types.length===1?types[0]:'',
      method,value,unit,benefit:prettyValue(value,unit),conditions:/\bozel\b|kosul|kod|uygulama|secili|istasyon|kart/.test(searchable)
        ? 'Katılım veya kapsam koşulu var' : ''}];
  }

  function candidateState(row) {
    if (row.mode==='package') return 'Enerji paketi';
    if (row.mode==='reward') return 'Ödül / iade';
    return row.operator && row.method && row.kind && row.start && row.end ? 'Teyit bekliyor' : 'Eksik bilgi';
  }

  function conditionLabel(row) {
    if (row.mode==='package') return row.conditions.split(' · ').slice(0,2).join(' · ');
    const evidence = `${row.evidence} ${row.conditions}`;
    const parts = [
      [/\bTogg\b/i,'Togg'],[/seçili\s+(?:istasyon|soket)|kampanyaya dahil/i,'Seçili noktalar'],
      [/üy[eı]|müşteriler/i,'Üyelik'],[/\b(?:uygulama|mobil|autocharge)\b/i,'Uygulama'],
      [/\bkart|ödeme|harcama/i,'Ödeme koşulu'],[/kupon|kampanya kodu/i,'Kod'],
      [/\bsaat\b|\b\d{1,2}:\d{2}\b/i,'Saat koşulu'],[/\b(?:kW)\b/i,'Güç koşulu'],
    ].filter(([pattern])=>pattern.test(evidence)).map(([,label])=>label);
    return parts.join(' · ') || (row.conditions?'Koşulları incele':'Koşul belirsiz');
  }

  function openInstagramDetail(item,row) {
    const dialog = $('campaignWatchDetail');
    $('campaignWatchDetailTitle').textContent = row.title;
    const body = $('campaignWatchDetailBody');
    body.replaceChildren();
    const summary = add(body,'dl','', 'campaign-candidate-summary');
    for (const [field,value] of [
      ['İşletmeci',row.operator || 'Belirlenemedi'],['Avantaj',row.benefit || 'Belirlenemedi'],
      ['Şarj türü',row.kind || 'Belirtilmemiş'],[row.mode==='package'?'Satın alma dönemi':'Geçerlilik',periodLabel(row.start,row.end)],
      ['Durum',candidateState(row)],
    ]) { add(summary,'dt',field); add(summary,'dd',value); }
    if (row.conditions) add(body,'p',row.conditions);
    const missing = [!row.operator && 'işletmeci',!row.kind && 'AC/DC',!row.method && 'indirim türü veya birim fiyat',
      !row.start && 'başlangıç',!row.end && 'bitiş'].filter(Boolean);
    if (row.mode==='package' || row.mode==='reward') {
      add(body,'p',row.mode==='package'?'Paket bedeli peşin alıma ait. Kullanım ve geçerlilik koşullarını operatörün duyurusundan incele.'
        :'Ödül ve iade koşullarını resmî duyurudan incele.','muted');
    } else if (missing.length) add(body,'p','Doğrulanacak alanlar · '+missing.join(', '),'muted');
    if (row.evidence && (row.mode!=='package' || !row.slide)) {
      add(body,'h3',row.slide ? `Görsel ${row.slide} · okunan satır` : 'Gönderi açıklaması');
      add(body,'p',row.evidence,'campaign-ocr-text');
    }
    if (row.slide && item.evidence && item.evidence!==row.evidence) {
      const detail=add(body,'details','');
      add(detail,'summary','Gönderi açıklaması');
      add(detail,'p',item.evidence);
    }
    for (const photo of item.visual?.pages || []) {
      if (row.slide && photo.slide!==row.slide) continue;
      const detail=add(body,'details','');
      add(detail,'summary',`Görsel ${photo.slide} · OCR metni`);
      add(detail,'p',photo.text,'campaign-ocr-text');
    }
    const actions = add(body,'div','','ev-actions');
    sourceLink(actions,'Instagram gönderisini aç',item.url);
    if (row.mode==='package' && window.TOSUNEnergyPackages) {
      const purchase=add(actions,'button','Satın aldığım paketi kaydet','secondary');
      purchase.type='button';
      purchase.onclick=()=>{
        dialog.close();
        window.TOSUNEnergyPackages.openPurchase({name:row.title,provider:row.operator,
          kwh:row.purchaseKwh,paid:row.purchasePaid,note:[row.conditions,item.url].filter(Boolean).join(' · ')});
      };
    }
    if (row.mode!=='package' && row.mode!=='reward') {
      const draft=add(actions,'button','Kampanya taslağı aç','secondary');
      draft.type='button';
      draft.onclick=()=>{dialog.close();window.TOSUNCampaignUI.openReview(item,row);};
    }
    if (!dialog.open) dialog.showModal();
  }

  function paginate(length) {
    const pages = Math.max(1,Math.ceil(length/pageSize));
    page = Math.min(page,pages-1);
    $('campaignWatchPagination').hidden = pages<=1;
    $('campaignWatchPrevious').disabled = page===0;
    $('campaignWatchNext').disabled = page===pages-1;
    $('campaignWatchPage').textContent = `${page+1} / ${pages}`;
  }

  function renderInstagramTable(box,items,channel,filter,query,today) {
    const candidates=items.flatMap(item=>instagramCandidates(item)
      .filter(row=>channel!=='image'||row.slide>0)
      .map(row=>({item,row,status:row.end && row.end<today?'ended':item.status})));
    const matches=candidates.filter(({item,row,status})=>(filter==='all'||filter===status)
      && TOSUNChargeTariffs.key([row.operator,row.title,row.evidence,item.handle].join(' ')).includes(query));
    paginate(matches.length);
    if (!matches.length) { add(box,'p','Bu seçime uygun Instagram kampanya adayı yok.','muted');return; }
    add(box,'p',`${matches.length} aday · Ayrıntı için kampanya satırına tıkla.`,'muted');
    const wrapper=add(box,'div','','oc-table-wrap campaign-instagram-scroll');
    wrapper.tabIndex=0;
    wrapper.setAttribute('role','region');
    wrapper.setAttribute('aria-label','Instagram kampanya tablosu');
    const table=add(wrapper,'table','','tariff-benefit-table campaign-instagram-table');
    const header=add(add(table,'thead',''),'tr','');
    for (const label of ['İşletmeci / kampanya','Avantaj','Geçerlilik','Koşul','Kaynak / durum']) add(header,'th',label).scope='col';
    const tbody=add(table,'tbody','');
    for (const {item,row,status} of matches.slice(page*pageSize,(page+1)*pageSize)) {
      const line=add(tbody,'tr','');
      line.onclick=()=>openInstagramDetail(item,row);
      const campaign=add(line,'td','');
      add(campaign,'strong',row.operator || 'İşletmeci belirsiz');
      const button=add(campaign,'button',row.title,'campaign-table-title');
      button.type='button';
      const advantage=add(line,'td',row.benefit || 'Belirlenemedi');
      if (row.kind) add(advantage,'small',row.kind);
      add(line,'td',periodLabel(row.start,row.end));
      add(line,'td',conditionLabel(row));
      const source=add(line,'td',`@${item.handle}${row.slide ? ` · Görsel ${row.slide}` : ''}`);
      add(source,'small',`${labels[status]} · ${candidateState(row)}`);
    }
  }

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
      button.onclick=()=>openInstagramDetail(item,{...row,mode:'visual',title:row.evidence,benefit:display});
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
    if (['instagram','operator','community','image'].includes(channel)) {
      const instagram=(report.instagram?.items||[]).filter(item=>!['operator','community'].includes(channel)||item.category===channel);
      renderInstagramTable(box,instagram,channel,filter,query,today);
      return;
    }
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
    paginate(matches.length);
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
        const row = item.postedAt && instagramCandidates(item)[0];
        if (item.postedAt && !row) continue;
        const button = add(actions,'button',row?'Ayrıntıyı aç':'Aktarım taslağı aç','secondary');
        button.type='button';
        button.onclick=()=>row?openInstagramDetail(item,row):window.TOSUNCampaignUI.openReview(item);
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
