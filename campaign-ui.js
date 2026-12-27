/* Independent price benefits. Local user-confirmed conditions, no inferred entitlements. */
(function(){'use strict';const T=window.TOSUNChargeTariffs,R=window.TOSUNChargeRegistry,W=window.TOSUNTariffWorkbook,app=window.T10XApp,$=id=>document.getElementById(id);if(!app||!$('campaignPanel'))return;
const lock=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden,registry=()=>window.TOSUNEpdkRegistryUI?.snapshot(),today=()=>T.localTime().date,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const datePrev=s=>s&&Number.isFinite(Date.parse(s+'T00:00:00Z'))?new Date(Date.parse(s+'T00:00:00Z')-86400000).toISOString().slice(0,10):'';let wasLocked=null,communityReviewUrl='';
const formFields={campaign:['provider','name','type','method','value','from','until','minPower','maxPower','stationId','socketId','right','vehicleBrand','vehicleModel','timeFrom','timeUntil','checkedOn','source','url','note','confirmed','zeroConfirmed'],right:['provider','name','from','until','checkedOn','source','confirmed']};
function msg(k,s,err=false){const n=$(k+'Feedback');n.textContent=s;n.className=s?'oc-alert '+(err?'oc-danger':'oc-success'):'';}
function read(k){const form=$(k+'Form');return Object.fromEntries(formFields[k].map(f=>{const n=form.elements.namedItem(f);return [f,n.type==='checkbox'?n.checked:n.value.trim()];}));}
function fill(k,r={}){const form=$(k+'Form');form.reset();for(const f of formFields[k]){const n=form.elements.namedItem(f);if(n.type==='checkbox')n.checked=false;else if(r[f]!=null)n.value=r[f];}form.elements.checkedOn.value=today();if(k==='campaign'){communityReviewUrl='';form.elements.url.required=false;$('campaignQuotePower').value='';$('campaignReviewExcel').hidden=true;live();}}
function save(k){if(lock())return;try{const raw=read(k),snap=registry();if(k==='campaign')validateCommunity(raw);raw.provider=R.canonical(snap,raw.provider);if(!raw.provider)throw Error('EPDK listesinden geçerli marka seçin.');if(k==='campaign')W.validateScope(raw,snap);const field=k==='campaign'?'campaigns':'entitlements';const data=T.normalize(app.getData().tariffs);const r=T.createBenefit(raw,k,data[field]||[],today());app.updateData(d=>{d.tariffs=T.normalize(d.tariffs);d.tariffs[field]=[...(d.tariffs[field]||[]),r];});fill(k);msg(k,'Kaydedildi. Genel tarife ve gerçekleşen şarj tutarları korunuyor.');render();}catch(e){msg(k,e.message,true);}}
function showEditor(kind) {
  const input = $(kind+'Form').elements.provider;
  window.TOSUNTariffWorkspace.revealEditor(kind === 'right' ? 'rights' : 'campaigns',kind+'Editor',input);
}
function validateCommunity(raw) {
  if (!communityReviewUrl) return;
  const same = new URL(communityReviewUrl);
  if (!raw.url || !T.safeUrl(raw.url)) throw Error('İşletmecinin resmî duyuru bağlantısını girin.');
  const selected = new URL(raw.url);
  if (same.hostname.replace(/^www\./,'')===selected.hostname.replace(/^www\./,'')
      && same.pathname.replace(/\/$/,'')===selected.pathname.replace(/\/$/,'')) {
    throw Error('Derleme kaydını işletmecinin resmî duyuru bağlantısıyla doğrulayın.');
  }
}
function openReview(item, visual) {
  if (lock()) return;
  const lastDay = visual ? visual.end : item.end;
  const end = lastDay ? new Date(Date.parse(lastDay+'T00:00:00Z')+86400000).toISOString().slice(0,10) : '';
  const operator = visual ? visual.operator : item.operator;
  const provider = operator ? (R.canonical(registry(),operator)||operator) : '';
  const community = item.category==='community' || Boolean(visual?.operator && visual.operator!==item.operator);
  const note = [community ? 'Derleme duyurusu: '+item.url : '',
    visual ? (visual.slide?'Görsel '+visual.slide:'Gönderi açıklaması')+' · '+visual.evidence : '',visual?.conditions || ''].filter(Boolean).join('\n').slice(0,1200);
  fill('campaign',{
    provider,name:(visual?.title || visual?.evidence || item.title).slice(0,155),from:visual?visual.start:item.start,until:end,url:community?'':item.url,
    source:community?'':item.handle?'Instagram @'+item.handle:provider+' resmî duyurusu',
    note,type:visual?.kind,method:visual?.method,value:visual?.method?visual.value:null,
  });
  const form = $('campaignForm');
  if (community) {
    communityReviewUrl=item.url;
    form.elements.url.required=true;
  }
  if (!visual?.kind) form.elements.type.selectedIndex = -1;
  if (!visual?.method) form.elements.method.selectedIndex = -1;
  $('campaignReviewExcel').hidden = false;
  live();
  showEditor('campaign');
  msg('campaign',(visual?'Aday bilgileri taslağa işlendi. Okunan alanları ve varsa üyelik, araç, istasyon veya saat koşullarını kontrol et. ':'')+(community
    ? 'İşletmeciyi seç, resmî duyuru bağlantısını ekle ve koşulları doğrula.'
    : 'Türü, fiyatı, geçerli saatleri, kapsamı ve kişisel koşulları resmî duyurudan doğrula. Tarihleri kontrol edip teyit kutusunu işaretle.'));
}
$('campaignReviewExcel').onclick = () => {
  const form = $('campaignForm');
  if (lock() || !form.reportValidity()) return;
  try {
    const raw = read('campaign');
    validateCommunity(raw);
    const sheet = [W.CAMP_HEAD,W.CAMP_FIELDS.map(field=>raw[field]??'')];
    const options = {today:today(),confirmed:raw.confirmed,zeroConfirmed:raw.zeroConfirmed};
    const preview = W.preview([[W.HEAD],sheet],app.getData().tariffs,registry(),options);
    if (preview.issues.length) throw Error(preview.issues[0].message);
    if (!preview.additions.length) throw Error('Bu kampanya zaten kayıtlı.');
    const blob = new Blob([W.exportSheets([['01 Genel Tarifeler',[W.HEAD]],['02 Kampanyalar',sheet],['03 Kişisel Haklar',[W.RIGHT_HEAD]]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const url = URL.createObjectURL(blob);
    try {
      const a = document.createElement('a');
      a.href=url;
      a.download='TOSUN-Kampanya-Taslagi-'+today()+'.xlsx';
      a.click();
    } finally { setTimeout(()=>URL.revokeObjectURL(url),1000); }
    msg('campaign','Excel taslağı indirildi. Kaydetmek için Excel ve Araçlar bölümünden önizle.');
  } catch (error) { msg('campaign',error.message,true); }
};
for (const kind of ['campaign','right']) {
  $(kind+'OpenEditor').onclick = () => { if (!lock()) showEditor(kind); };
}
for(const k of ['campaign','right']){$(k+'Form').onsubmit=e=>{e.preventDefault();save(k);};$(k+'Reset').onclick=()=>{fill(k);msg(k,'');};}
const kindLabel={percent:'%',amount:'TL/kWh indirim',fixed:'TL/kWh sabit fiyat'};
function live(){const form=$('campaignForm'),method=form.elements.method.value,n=form.elements.value; $('campaignValueLabel').textContent={percent:'İndirim oranı (%)',amount:'İndirim tutarı (TL/kWh)',fixed:'Kampanyalı fiyat (TL/kWh)'}[method]||'Kampanya değeri';n.max=method==='percent'?100:1000;n.placeholder=method==='percent'?'20':'2,00';if(lock()){ $('campaignLivePrice').textContent='';return;}if(!method||!form.elements.type.value){$('campaignLivePrice').textContent='Şarj türünü ve indirim yöntemini seç.';return;}const raw=read('campaign');raw.power=$('campaignQuotePower').value;const snap=registry(),brand=R.canonical(snap,raw.provider);if(!brand){$('campaignLivePrice').textContent='EPDK markasını seçin.';return;}raw.provider=brand;if(raw.stationId){const station=R.stationMatches(snap,brand,raw.stationId);if(!station){$('campaignLivePrice').textContent='İstasyon EPDK markasıyla eşleşmiyor.';return;}if(raw.socketId){const socket=(station.sockets||[]).find(x=>String(x.id)===raw.socketId&&x.type===raw.type&&!x.qualityIssues?.length);if(!socket){$('campaignLivePrice').textContent='Soket seçimi doğrulanamadı.';return;}raw.power=socket.powerKw;}}if(raw.power!==''&&((raw.minPower!==''&&Number(raw.power)<Number(raw.minPower))||(raw.maxPower!==''&&Number(raw.power)>=Number(raw.maxPower)))){$('campaignLivePrice').textContent='Seçilen nominal güç kampanya aralığı dışında.';return;}const P=window.TOSUNStationPrices,d=P.draft(P.context(app.getData()),raw);$('campaignLivePrice').textContent=d.base==null?d.message:`Genel: ${P.fmt(d.base)} · İndirim: ${P.fmt(d.saving)} · Kampanya fiyatı: ${P.fmt(d.price)} TL/kWh${d.stale?' · eski fiyat teyidi':''}. ${d.price>d.base?'Kampanya genel fiyattan yüksek; uygulanmaz. ':''}${d.message}`;}
$('campaignForm').addEventListener('input',live);$('campaignForm').addEventListener('change',live);$('campaignQuotePower').addEventListener('input',live);
function state(r,d){return r.voidedAt?'İptal':r.from>d?'Gelecek':r.until&&r.until<=d?'Süresi doldu':'Yürürlükte';}
function renderDeadlines(data, date) {
  const box = $('campaignWarnings');
  box.replaceChildren();
  const groups = new Map();
  for (const reminder of T.benefitReminders(data,date,{includeUpcoming:true})) {
    if (reminder.date < date) continue;
    groups.set(JSON.stringify([reminder.title,reminder.date]),reminder);
  }
  const sorted = [...groups.values()].sort((a,b) => a.date.localeCompare(b.date));
  box.hidden = !sorted.length;
  if (!sorted.length) return;
  const heading = document.createElement('h3');
  heading.textContent = 'Önümüzdeki 7 günde sona erenler';
  const list = document.createElement('ul');
  for (const r of sorted) {
    const item = document.createElement('li');
    item.textContent = r.date + ' · ' + r.title;
    list.append(item);
  }
  box.append(heading,list);
}
function matchesStatus(record, date) {
  const status = state(record,date);
  const selected = $('campaignStatus').value;
  return selected === 'all' ||
    (status === 'Yürürlükte' && ['current','active'].includes(selected)) ||
    (status === 'Gelecek' && ['current','upcoming'].includes(selected)) ||
    (status === 'Süresi doldu' && selected === 'expired');
}
function hasRight(record, rights, date) {
  const firstDay = record.from > date ? record.from : date;
  return rights.some(right => T.key(right.provider) === T.key(record.provider)
    && T.key(right.name) === T.key(record.right)
    && right.from <= firstDay && (!right.until || right.until > firstDay));
}
function benefitRow(record, kind, date, rights) {
  const r = record;
  const campaign = kind === 'campaign';
  const status = state(r,date);
  const condition = campaign ? [
    r.type,
    r.minPower !== null || r.maxPower !== null ? `${r.minPower??0}–${r.maxPower??'∞'} kW` : '',
    r.stationId,r.socketId,r.right,r.vehicleBrand,r.vehicleModel,
    r.timeFrom ? r.timeFrom+'–'+r.timeUntil : ''
  ].filter(Boolean).join(' · ') : '';
  const source = campaign && r.url && T.safeUrl(r.url)
    ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.source)}</a>`
    : esc(r.source);
  const assignable = campaign && r.right && ['Yürürlükte','Gelecek'].includes(status);
  const assign = assignable && !hasRight(r,rights,date);
  const actions = r.voidedAt ? esc(r.voidReason) : `<div class="oc-row-actions">
    ${assign ? `<button type="button" data-benefit-right="${esc(r.id)}">Hak tanımla</button>` : ''}
    <button class="secondary" type="button" data-benefit-copy="${esc(r.id)}">Yeni dönem</button>
    <button class="secondary" type="button" data-benefit-void="${esc(r.id)}">İptal</button></div>`;
  const value = r.method === 'percent' ? '%'+r.value : r.value+' '+kindLabel[r.method];
  return `<tr>
    <td data-label="${campaign?'Kampanya':'Hak'}"><strong>${esc(r.provider)} · ${esc(r.name)}</strong>${condition?`<div class="muted">${esc(condition)}</div>`:''}</td>
    ${campaign?`<td data-label="Avantaj"><strong>${esc(value)}</strong></td>`:''}
    <td data-label="Geçerlilik">${esc(r.from)} – ${esc(r.until?datePrev(r.until):'Açık uçlu')}</td>
    <td data-label="Durum ve kaynak">${esc(status)}${assignable?` · ${assign?'Hak gerekiyor':'Hak kayıtlı'}`:''}<div class="muted">${source} · ${esc(r.checkedOn)}</div></td>
    <td data-label="İşlem">${actions}</td></tr>`;
}
function render() {
  if (lock()) return;
  live();
  const data = app.getData();
  const tariffs = T.normalize(data.tariffs);
  const date = today();
  const profile = data.vehicleIdentity?.profile || {};
  $('campaignVehicle').textContent = profile.brand || profile.model
    ? `Araç koşullarında kullanılan profil · ${profile.brand||''} ${profile.model||''}`.trim()
    : 'Model koşullu kampanyalar için Araç Kimliği ekranında marka ve model girin.';
  renderDeadlines(tariffs,date);
  const rights = T.benefits(tariffs).entitlements;
  for (const [kind,field,search] of [['campaign','campaigns','benefitSearch'],['right','entitlements','rightSearch']]) {
    const filter = T.key($(search).value);
    const rows = (tariffs[field] || []).filter(r => (kind === 'right' || matchesStatus(r,date))
      && (!filter || T.key([r.provider,r.name,r.right].join(' ')).includes(filter)))
      .sort((a,b) => (a.until || '9999').localeCompare(b.until || '9999') || a.provider.localeCompare(b.provider,'tr'));
    $(kind+'Rows').innerHTML = rows.map(row => benefitRow(row,kind,date,rights)).join('')
      || `<tr><td colspan="${kind==='campaign'?5:4}" class="muted">Bu seçime uygun kayıt yok.</td></tr>`;
  }
}
for (const [kind,field] of [['campaign','campaigns'],['right','entitlements']]) {
  $(kind+'Rows').onclick = event => {
    if (lock()) return;
    const button = event.target.closest('[data-benefit-copy],[data-benefit-void],[data-benefit-right]');
    if (!button) return;
    const {benefitCopy,benefitVoid,benefitRight} = button.dataset;
    const rows = T.normalize(app.getData().tariffs)[field] || [];
    const record = rows.find(x => x.id === (benefitCopy || benefitVoid || benefitRight));
    if (!record) return;
    if (benefitRight) {
      const date = today();
      fill('right',{provider:record.provider,name:record.right,from:record.from > date ? record.from : date,until:record.until});
      showEditor('right');
      msg('right','Başlangıç tarihini ve kaynak bilgini kontrol et. Teyit verdikten sonra kaydet.');
      return;
    }
    if (benefitCopy) {
      fill(kind,{...record,from:record.until||'',until:''});
      showEditor(kind);
      msg(kind,'Yeni dönemin bitiş tarihini ve güncel kaynağını teyit et.');
      return;
    }
    const reason = prompt('İptal gerekçesi (hatalı kayıt için; geçmiş tahminleri etkiler):');
    if (!reason?.trim()) return;
    try {
      const updated = T.invalidate(rows,record.id,reason);
      app.updateData(d=>{d.tariffs=T.normalize(d.tariffs);d.tariffs[field]=updated;});
      render();
      showEditor(kind);
      msg(kind,'Gerekçeli iptal kaydedildi.');
    } catch (error) {
      showEditor(kind);
      msg(kind,error.message,true);
    }
  };
}
$('benefitSearch').oninput = render;
$('rightSearch').oninput = render;
$('campaignStatus').onchange = render;
// Price simulator uses exactly the same resolver as the EV engine, for a single nominal socket.
$('benefitQuote').onclick=()=>{if(lock())return;const f=$('benefitQuoteForm'),d=app.getData(),raw=T.normalize(d.tariffs),p=d.vehicleIdentity?.profile||{},q=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,String(v).trim()]));q.vehicleBrand=p.brand;q.vehicleModel=p.model;const base=T.resolve(raw.records,{...q,membership:''}),rate=T.effective(raw.records,q,null,T.benefits(raw));$('benefitQuoteResult').textContent=rate.price===null?rate.reason:`Genel: ${base.price===null?'Bilinmiyor':base.price.toLocaleString('tr-TR')} · Uygulanabilir: ${rate.price.toLocaleString('tr-TR',{maximumFractionDigits:4})} TL/kWh · ${rate.reason}${rate.stale?' · yeniden teyit önerilir':''}`;};
function gate(){const l=lock();if(wasLocked===l)return;wasLocked=l;if(l){for(const k of ['campaign','right']){fill(k);$(k+'Rows').replaceChildren();msg(k,'');}$('campaignWarnings').replaceChildren();$('campaignWarnings').hidden=true;$('benefitSearch').value='';$('rightSearch').value='';$('campaignStatus').value='current';$('campaignEditor').open=false;$('rightEditor').open=false;$('campaignVehicle').textContent='';$('benefitQuoteResult').textContent='';$('benefitQuoteForm').reset();}else{for(const k of ['campaign','right'])fill(k);$('benefitQuoteForm').elements.date.value=today();render();}}
window.TOSUNCampaignUI={render,openReview};window.addEventListener('tosun-personal-data-changed',render);window.addEventListener('t10x:data-changed',render);window.addEventListener('tosun-epvys-changed',render);new MutationObserver(gate).observe(document.body,{attributes:true,attributeFilter:['class']});new MutationObserver(gate).observe($('appShell'),{attributes:true,attributeFilter:['hidden']});gate();})();
