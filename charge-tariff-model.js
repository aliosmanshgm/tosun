/* TOSUN v0.22.3d: local, user-confirmed price book. No live prices, no historical charge writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNChargeTariffs=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const TZ='Europe/Istanbul',STALE_DAYS=30,MAX_PRICE=1000;
const text=v=>typeof v==='string'?v.trim():'';
const key=v=>text(v).normalize('NFKC').toLocaleLowerCase('tr-TR').replace(/\s+/g,' ').replace(/ı/g,'i');
const num=v=>(typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))?Number(v):null;
const arr=v=>Array.isArray(v)?v:[];
const id=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`tariff-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const dateOk=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const hourOk=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const partsFmt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function localTime(ms=Date.now()){if(!Number.isFinite(ms))return null;const p=Object.fromEntries(partsFmt.formatToParts(ms).map(x=>[x.type,x.value]));return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
function dateOf(value){const s=text(value);if(dateOk(s))return s;if(!/^\d{4}-\d{2}-\d{2}T/.test(s)||!dateOk(s.slice(0,10)))return '';if(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(s))return localTime(Date.parse(s))?.date||'';return /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d/.test(s)?s.slice(0,10):'';}
function clean(r={}){return {id:text(r.id),provider:text(r.provider),type:text(r.type),stationId:text(r.stationId),socketId:text(r.socketId),minPower:num(r.minPower),maxPower:num(r.maxPower),membership:text(r.membership),from:text(r.from),until:text(r.until),timeFrom:text(r.timeFrom),timeUntil:text(r.timeUntil),price:num(r.price),checkedOn:text(r.checkedOn),source:text(r.source),url:text(r.url),note:text(r.note),confirmed:r.confirmed===true,zeroConfirmed:r.zeroConfirmed===true,sourceChargeId:text(r.sourceChargeId),createdAt:text(r.createdAt),voidedAt:text(r.voidedAt),voidReason:text(r.voidReason)};}
function defaultData(){return {records:[],aliases:[]};}
function normalize(raw){return {records:arr(raw?.records).filter(r=>r&&typeof r==='object').map(clean),aliases:arr(raw?.aliases).filter(a=>a&&typeof a==='object').map(a=>({id:text(a.id),alias:text(a.alias),provider:text(a.provider)})),...(arr(raw?.campaigns).length?{campaigns:arr(raw.campaigns).filter(r=>r&&typeof r==='object').map(cleanCampaign)}:{}),...(arr(raw?.entitlements).length?{entitlements:arr(raw.entitlements).filter(r=>r&&typeof r==='object').map(cleanRight)}:{}),...(arr(raw?.energyPackages).length?{energyPackages:arr(raw.energyPackages).filter(p=>p&&typeof p==='object').map(cleanPackage)}:{})};}
const PACKAGE_EPS=1e-8;
function cleanPackage(p){
  const uses=arr(p.uses).filter(x=>x&&typeof x==='object').map(x=>({
    id:text(x.id),date:text(x.date),kwh:num(x.kwh),note:text(x.note),chargeId:text(x.chargeId),voided:x.voided===true
  }));
  return {id:text(p.id),name:text(p.name),provider:text(p.provider),boughtOn:text(p.boughtOn),
    lastDay:text(p.lastDay),kwh:num(p.kwh),paid:num(p.paid),kind:text(p.kind),scope:text(p.scope),
    stationIds:[...new Set(arr(p.stationIds).map(String).map(text).filter(Boolean))],
    split:p.split===true,archived:p.archived===true,note:text(p.note),uses};
}
function packageBalance(p){
  const used=arr(p.uses).filter(x=>!x.voided&&x.kwh>0).reduce((n,x)=>n+x.kwh,0);
  return {used,remaining:Math.max(0,(p.kwh||0)-used),unit:p.kwh>0&&p.paid!==null?p.paid/p.kwh:null};
}
function savePackage(raw,previous,today=localTime().date){
  const p=cleanPackage({...raw,id:previous?.id||id(),uses:previous?.uses,archived:previous?.archived});
  if(!p.name||!p.provider||p.name.length>160||p.provider.length>160||p.note.length>600)throw Error('Paket adını, operatörü ve notu kontrol edin.');
  if(!(p.kwh>0&&p.kwh<=1000000&&p.paid!==null&&p.paid>=0&&p.paid<=100000000))throw Error('Satın alınan kWh ve ödenen TL tutarını kontrol edin.');
  if(!dateOk(p.boughtOn)||p.boughtOn>today||p.lastDay&&(!dateOk(p.lastDay)||p.lastDay<p.boughtOn))throw Error('Satın alma ve son kullanım tarihlerini kontrol edin.');
  if(!['unknown','network','stations'].includes(p.scope)||p.scope!=='unknown'&&!['AC','DC','both'].includes(p.kind)
     ||p.scope==='stations'&&!p.stationIds.length||p.stationIds.length>100||p.stationIds.some(s=>s.length>160))throw Error('Şarj türünü ve doğruladığınız istasyon kapsamını seçin.');
  if(packageBalance(p).used>p.kwh+PACKAGE_EPS||p.uses.some(x=>!x.voided&&(x.date<p.boughtOn||p.lastDay&&x.date>p.lastDay)))throw Error('Paket bilgileri kayıtlı kullanımlarla uyuşmuyor.');
  return p;
}
function recordPackageUse(p,raw,today=localTime().date){
  const date=text(raw.date),kwh=num(raw.kwh),note=text(raw.note),chargeId=text(raw.chargeId);
  if(!dateOk(date)||date<p.boughtOn||date>today||p.lastDay&&date>p.lastDay)throw Error('Kullanım tarihi paket döneminde ve bugün ya da geçmişte olmalı.');
  if(!(kwh>0&&kwh<=packageBalance(p).remaining+PACKAGE_EPS)||note.length>320)throw Error('Kullanılan kWh kalan paket bakiyesini aşamaz.');
  if(chargeId&&p.uses.some(x=>x.chargeId===chargeId&&!x.voided))throw Error('Bu şarj zaten pakete işlendi.');
  return {...p,uses:[...p.uses,{id:id(),date,kwh,note,chargeId,voided:false}]};
}
function packageInventory(data){
  return arr(data?.energyPackages).filter(p=>p.id&&!p.archived&&p.provider&&dateOk(p.boughtOn)
    &&(!p.lastDay||dateOk(p.lastDay))&&['DC','both'].includes(p.kind)
    &&(p.scope==='network'||p.scope==='stations'&&p.stationIds.length))
    .map(p=>({p,...packageBalance(p)})).filter(x=>x.remaining>PACKAGE_EPS&&Number.isFinite(x.unit)&&x.unit>=0);
}
function packageEligible(entry,station,when,end=when){
  const p=entry.p;
  return entry.remaining>PACKAGE_EPS&&when&&end&&p.boughtOn<=when.date&&(!p.lastDay||p.lastDay>=end.date)
    &&key(p.provider)===key(providerOf(station))&&(p.scope==='network'||p.stationIds.includes(String(station?.id??'')));
}
function packageSearchRate(inventory,station,when){
  return inventory.filter(e=>packageEligible(e,station,when))
    .reduce((min,e)=>min===null?e.unit:Math.min(min,e.unit),null);
}
function allocatePackage(inventory,station,when,end,kwh,price){
  let best=null;
  for(const e of inventory){
    if(!packageEligible(e,station,when,end)||price!==null&&e.unit>price||!e.p.split&&e.remaining+PACKAGE_EPS<kwh)continue;
    const amount=Math.min(kwh,e.remaining), cost=amount*e.unit, extra=kwh-amount;
    const rank=price===null?[extra,cost]:[cost+extra*price,extra];
    const expiry=e.p.lastDay||'9999';
    if(!best||rank[0]<best.rank[0]-PACKAGE_EPS||Math.abs(rank[0]-best.rank[0])<=PACKAGE_EPS
      &&(rank[1]<best.rank[1]-PACKAGE_EPS||Math.abs(rank[1]-best.rank[1])<=PACKAGE_EPS&&expiry<best.expiry)){
      best={e,amount,cost,extra,rank,expiry};
    }
  }
  if(!best)return null;
  const {e,amount,cost,extra}=best;
  e.remaining=Math.max(0,e.remaining-amount);
  return {id:e.p.id,name:e.p.name,kwh:amount,cost,extra,unit:e.unit,remaining:e.remaining};
}
function safeUrl(v){if(!v)return true;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
function selector(r){return JSON.stringify([key(r.provider),r.type,key(r.stationId),key(r.socketId),r.minPower,r.maxPower,key(r.membership),r.timeFrom,r.timeUntil]);}
function errors(raw,records=[],today=localTime().date){const r=clean(raw),e=[];
 if(!r.provider||r.provider.length>160)e.push('Sağlayıcı adı gerekli (en çok 160 karakter).');
 if(!['AC','DC'].includes(r.type))e.push('AC veya DC seçin.');
 if(r.price===null||r.price<0||r.price>MAX_PRICE)e.push('Birim fiyat 0–1000 TL/kWh olmalı.');
 if(r.price===0&&!r.zeroConfirmed)e.push('0 TL/kWh için ücretsiz tarife teyidi gerekli.');
 if(!dateOk(r.from))e.push('Geçerli bir yürürlük başlangıcı gerekli.');
 if(r.until&&(!dateOk(r.until)||r.until<=r.from))e.push('Bitiş (hariç) başlangıçtan sonra olmalı.');
 if(!dateOk(r.checkedOn)||r.checkedOn>today)e.push('Son kontrol tarihi geçerli ve bugünden ileri olmamalı.');
 if(!r.source||r.source.length>300)e.push('Kaynak/teyit açıklaması gerekli (en çok 300 karakter).');
 if(!safeUrl(r.url)||r.url.length>1000)e.push('Kaynak bağlantısı boş veya geçerli HTTPS olmalı.');
 if(!r.confirmed)e.push('Tarife koşullarını ve KDV dahil kWh bedelini teyit edin.');
 if(r.socketId&&!r.stationId)e.push('Soket istisnası için istasyon no da gerekli.');
 if([r.stationId,r.socketId,r.membership].some(s=>s.length>160)||r.note.length>1200)e.push('Koşul veya not alanı çok uzun.');
 if([r.minPower,r.maxPower].some(n=>n!==null&&(n<0||n>5000))||r.maxPower!==null&&r.maxPower<=(r.minPower??0))e.push('Nominal güç aralığı geçersiz (alt dahil, üst hariç; 0–5000 kW).');
 // Reject nonnumeric, nonempty input rather than treating it as an omitted boundary.
 for(const f of ['minPower','maxPower'])if(raw?.[f]!=null&&String(raw[f]).trim()!==''&&num(raw[f])===null)e.push('Güç sınırı sayısal olmalı.');
 if((r.timeFrom||r.timeUntil)&&(!hourOk(r.timeFrom)||!hourOk(r.timeUntil)||r.timeFrom===r.timeUntil))e.push('Saat aralığı için iki farklı geçerli saat gerekli (geceyi aşabilir).');
 if(arr(records).some(x=>!x.voidedAt&&x.id!==r.id&&selector(clean(x))===selector(r)&&x.from===r.from))e.push('Aynı koşullar ve başlangıç tarihiyle kayıt var; hatalıysa önce iptal edin.');
 return e;
}
function create(raw,records=[],today=localTime().date){const r=clean({...raw,id:id(),createdAt:new Date().toISOString(),voidedAt:'',voidReason:''});const e=errors({...raw,...r,minPower:raw.minPower,maxPower:raw.maxPower},records,today);if(e.length)throw Error(e.join(' '));return r;}
function invalidate(records,recordId,reason,now=new Date().toISOString()){if(!text(reason)||text(reason).length>300)throw Error('İptal gerekçesi gerekli (en çok 300 karakter).');let found=false;const rows=arr(records).map(r=>{if(r.id!==recordId||r.voidedAt)return r;found=true;return {...r,voidedAt:now,voidReason:text(reason)};});if(!found)throw Error('Etkin kayıt bulunamadı.');return rows;}
function valid(r,today=localTime().date){return !!r.id&&!r.voidedAt&&!errors(r,[],today).length;}
// Latest version for an identical selector supersedes older versions permanently, including after explicit expiry.
function activeVersions(records,date){if(!dateOk(date))return [];const groups=new Map(),today=localTime().date;for(const raw of arr(records)){const r=clean(raw);if(!valid(r,today)||r.from>date)continue;const k=selector(r),g=groups.get(k);if(!g||r.from>g[0].from)groups.set(k,[r]);else if(r.from===g[0].from)g.push(r);}return [...groups.values()].flat().filter(r=>!r.until||date<r.until);}
function recordStates(records,date){const today=localTime().date,latest=new Map(),rows=arr(records).map(clean),flags=rows.map(r=>valid(r,today));for(const [i,r] of rows.entries()){if(!flags[i]||r.from>date)continue;const k=selector(r);if(!latest.has(k)||latest.get(k)<r.from)latest.set(k,r.from);}return rows.map((r,i)=>r.voidedAt?'İptal':!flags[i]?'Geçersiz':r.from>date?'Gelecek':latest.get(selector(r))>r.from?'Önceki sürüm':r.until&&date>=r.until?'Süresi doldu':'Yürürlükte');}
function recordState(raw,records,date){const rows=arr(records);const i=rows.findIndex(x=>x.id===raw.id);return i>=0?recordStates(rows,date)[i]:recordStates([...rows,raw],date).at(-1);}
function inTime(r,t){return !r.timeFrom||hourOk(t)&&(r.timeFrom<r.timeUntil?t>=r.timeFrom&&t<r.timeUntil:t>=r.timeFrom||t<r.timeUntil);}
function stale(r,date){return (Date.parse(date+'T00:00:00Z')-Date.parse(r.checkedOn+'T00:00:00Z'))/86400000>STALE_DAYS;}
function unknown(reason){return {price:null,reason,records:[],stale:false};}
function scopeMatches(r,q){return (!r.stationId||key(r.stationId)===key(q.stationId))&&(!r.socketId||key(r.socketId)===key(q.socketId));}
function powerMatches(r,p){return (r.minPower===null&&r.maxPower===null)||p!==null&&(r.minPower===null||p>=r.minPower)&&(r.maxPower===null||p<r.maxPower);}
function rank(r){return [r.socketId?2:r.stationId?1:0,r.membership?1:0,r.timeFrom?1:0,r.minPower!==null||r.maxPower!==null?1:0];}
// Location-specific overrides take priority. Within that location scope, an
// overriding record must be at least as specific in every remaining dimension;
// incomparable conditions (e.g. member vs time band) remain ambiguous.
function dominates(a,b){const x=rank(a),y=rank(b);return x.every((v,i)=>v>=y[i])&&x.some((v,i)=>v>y[i]);}
function resolve(records,q,active){if(!dateOk(q.date)||!key(q.provider)||!['AC','DC'].includes(q.type))return unknown('Sağlayıcı, tür veya tarih bilinmiyor.');const p=num(q.power),membership=key(q.membership),all=(active||activeVersions(records,q.date)).filter(r=>key(r.provider)===key(q.provider)&&r.type===q.type&&(!r.membership||key(r.membership)===membership)&&inTime(r,q.time));
 const applicable=all.filter(r=>scopeMatches(r,q)&&powerMatches(r,p));
 // Unknown socket or nominal power cannot justify falling back to an otherwise lower-priority rate.
 if(!q.socketId&&q.stationId&&all.some(r=>r.socketId&&key(r.stationId)===key(q.stationId)&&powerMatches(r,p)))return unknown('Soket seçimi belirsiz; soket istisnası var.');
 if(p===null&&all.some(r=>scopeMatches(r,q)&&(r.minPower!==null||r.maxPower!==null)))return unknown('Nominal güç bilinmiyor; güç tarifesi var.');
 if(!hourOk(q.time)&& (active||activeVersions(records,q.date)).some(r=>key(r.provider)===key(q.provider)&&r.type===q.type&&(!r.membership||key(r.membership)===membership)&&scopeMatches(r,q)&&powerMatches(r,p)&&r.timeFrom))return unknown('Şarj saati bilinmiyor; saat tarifesi var.');
 const maxScope=Math.max(-1,...applicable.map(r=>rank(r)[0])),scoped=applicable.filter(r=>rank(r)[0]===maxScope),top=scoped.filter(a=>!scoped.some(b=>dominates(b,a)));if(!top.length)return unknown('Uygun kayıtlı tarife yok.');if(top.some(r=>r.price!==top[0].price))return unknown('Çakışan tarife koşulları; kullanıcı kontrolü gerekli.');
 return {price:top[0].price,reason:top.length>1?'Birden fazla eş fiyatlı kayıt':top[0].membership?'Üyelik/kampanya':'Kayıtlı genel tarife',records:top,stale:top.some(r=>stale(r,q.date))};
}
// Independent, confirmed finite campaigns; never overwrite base price versions.
function cleanCampaign(r={}){const c=clean(r);delete c.price;delete c.membership;delete c.sourceChargeId;return {...c,name:text(r.name),method:text(r.method),value:num(r.value),right:text(r.right),vehicleBrand:text(r.vehicleBrand),vehicleModel:text(r.vehicleModel)};}
function cleanRight(r={}){return {id:text(r.id),provider:text(r.provider),name:text(r.name),from:text(r.from),until:text(r.until),checkedOn:text(r.checkedOn),source:text(r.source),confirmed:r.confirmed===true,createdAt:text(r.createdAt),voidedAt:text(r.voidedAt),voidReason:text(r.voidReason)};}
function campaignErrors(raw,today=localTime().date){const r=cleanCampaign(raw),e=errors({...raw,...r,price:1,membership:'',minPower:raw.minPower,maxPower:raw.maxPower},[],today);if(!r.name||r.name.length>160)e.push('Kampanya adı gerekli.');if(!r.until)e.push('Kampanyada bitiş tarihi zorunlu.');if(!['percent','amount','fixed'].includes(r.method)||r.value===null||r.value<0||r.value>(r.method==='percent'?100:MAX_PRICE)||r.method!=='fixed'&&r.value===0)e.push('İndirim yöntemi veya değeri geçersiz.');if((r.method==='percent'&&r.value===100||r.method==='fixed'&&r.value===0)&&!r.zeroConfirmed)e.push('Ücretsiz kampanya ayrıca teyit edilmeli.');if([r.right,r.vehicleBrand,r.vehicleModel].some(x=>x.length>160))e.push('Uygunluk koşulu çok uzun.');return e;}
function rightErrors(raw,today=localTime().date){const r=cleanRight(raw),e=[];if(!r.provider||!r.name||r.provider.length>160||r.name.length>160)e.push('EPDK marka ve hak adı gerekli.');if(!dateOk(r.from)||r.until&&(!dateOk(r.until)||r.until<=r.from))e.push('Hak tarihleri geçersiz.');if(!dateOk(r.checkedOn)||r.checkedOn>today||!r.source||r.source.length>300||!r.confirmed)e.push('Hak kaynağı, kontrol tarihi ve teyidi gerekli.');return e;}
function benefitSignature(r,kind){const c=kind==='campaign'?cleanCampaign(r):cleanRight(r);delete c.id;delete c.createdAt;delete c.voidedAt;delete c.voidReason;return JSON.stringify(c);}
function createBenefit(raw,kind,existing=[],today=localTime().date){const campaign=kind==='campaign';const r=(campaign?cleanCampaign:cleanRight)({...raw,id:id(),createdAt:new Date().toISOString(),voidedAt:'',voidReason:''});const e=campaign?campaignErrors({...raw,...r,minPower:raw.minPower,maxPower:raw.maxPower},today):rightErrors(r,today);if(e.length)throw Error(e.join(' '));if(arr(existing).some(x=>!x.voidedAt&&benefitSignature(x,kind)===benefitSignature(r,kind)))throw Error('Aynı kayıt zaten var.');if(campaign&&arr(existing).some(x=>!x.voidedAt&&key(x.name)===key(r.name)&&selector({...x,membership:''})===selector({...r,membership:''})&&key(x.right)===key(r.right)&&key(x.vehicleBrand)===key(r.vehicleBrand)&&key(x.vehicleModel)===key(r.vehicleModel)&&x.from<r.until&&r.from<x.until))throw Error('Aynı kampanya ve koşullarda tarih aralıkları çakışıyor. Uzatma için önceki bitişten başlayın.');return r;}
function benefits(data){const d=normalize(data),today=localTime().date;return {campaigns:arr(d.campaigns).filter(r=>r.id&&!r.voidedAt&&!campaignErrors(r,today).length),entitlements:arr(d.entitlements).filter(r=>r.id&&!r.voidedAt&&!rightErrors(r,today).length)};}
function applicableDate(r,date){return r.from<=date&&(!r.until||date<r.until);}
function rightsFor(b,q){return arr(b?.entitlements).filter(r=>key(r.provider)===key(q.provider)&&applicableDate(r,q.date));}
function matchingCampaign(c,q,rights){return key(c.provider)===key(q.provider)&&c.type===q.type&&applicableDate(c,q.date)&&(!c.right||rights.some(r=>key(r.name)===key(c.right)))&&(!c.vehicleBrand||key(c.vehicleBrand)===key(q.vehicleBrand))&&(!c.vehicleModel||key(c.vehicleModel)===key(q.vehicleModel));}
function effective(records,q,active,b){if(!b||!arr(b.campaigns).length&&!arr(b.entitlements).length)return resolve(records,q,active);const rights=rightsFor(b,q),candidates=arr(b.campaigns).filter(c=>matchingCampaign(c,q,rights));if(!rights.length&&!candidates.length)return resolve(records,q,active);const members=[...new Set([text(q.membership),...rights.map(r=>r.name)].filter(Boolean))];const normal=resolve(records,{...q,membership:''},active),legacy=members.map(m=>resolve(records,{...q,membership:m},active));if(normal.price===null){const eligible=legacy.filter(x=>x.price!==null);return eligible.length?eligible.sort((a,b)=>a.price-b.price)[0]:resolve(records,q,active);} // never infer discount from unknown base
const options=[normal,...legacy.filter(r=>r.price!==null)];for(const c of candidates){if(!scopeMatches(c,q)||!powerMatches(c,num(q.power))||!inTime(c,q.time))continue;if(c.socketId&&!q.socketId)continue;let price=c.method==='percent'?normal.price*(1-c.value/100):c.method==='amount'?Math.max(0,normal.price-c.value):c.value;if(price===0&&!c.zeroConfirmed)continue;if(price>normal.price)continue;price=Math.round(price*1e8)/1e8;options.push({price,basePrice:normal.price,campaignId:c.id,campaignName:c.name,reason:'Kampanya: '+c.name,records:normal.records,stale:normal.stale||stale(c,q.date)});}options.sort((a,b)=>a.price-b.price||Number(!!a.campaignId)-Number(!!b.campaignId));return options[0];}
// Alerts only for currently applicable or recently expired independent records. A confirmed extension supersedes the alert, not the old record.
function benefitReminders(data,today=localTime().date,{includeUpcoming=false}={}){const b=benefits(data),out=[];for(const [kind,rows] of [['campaign',b.campaigns],['right',b.entitlements]])for(const r of rows){if(!r.until||(!includeUpcoming&&r.from>today))continue;const end=new Date(Date.parse(r.until+'T00:00:00Z')-86400000).toISOString().slice(0,10),left=(Date.parse(end)-Date.parse(today))/86400000;if(left>7||left< -7)continue;const signature=x=>kind==='campaign'?JSON.stringify([selector({...x,membership:''}),key(x.name),key(x.right),key(x.vehicleBrand),key(x.vehicleModel)]):JSON.stringify([key(x.provider),key(x.name)]);if(rows.some(x=>x.id!==r.id&&signature(x)===signature(r)&&x.from<=r.until&&(!x.until||x.until>r.until)))continue;out.push({id:'tariff-'+kind+'-'+r.id,title:r.provider+' · '+r.name+' · '+(kind==='campaign'?'kampanya':'indirim hakkı')+' son gün',date:end});}return out;}
function providerOf(station){return text(station?.brand)||text(station?.operator);}
function stopRate(records,station,when,membership,active,benefitBook,vehicle={}){const provider=providerOf(station),power=num(station?.power);const sockets=arr(station?.connections).filter(c=>c.currentType==='DC'&&['DC_CCS','DC_CCS2'].includes(c.type)&&num(c.powerKw)===power);const ids=[...new Set(sockets.map(s=>text(s.socketId)))];if(!ids.length)ids.push('');const rates=ids.map(socketId=>effective(records,{...vehicle,provider,type:'DC',stationId:station?.id,socketId,power,membership,...when},active,benefitBook));if(rates.some(r=>r.price===null))return unknown(rates.find(r=>r.price===null).reason);if(rates.some(r=>r.price!==rates[0].price))return unknown('Aynı nominal güçteki CCS soketlerinin fiyatları farklı.');return {...rates[0],price:rates[0].price,reason:rates[0].reason,records:[...new Map(rates.flatMap(r=>r.records).map(r=>[r.id,r])).values()],stale:rates.some(r=>r.stale)};}
function estimate(plan,data,departure,settings={}){
  if(!plan?.feasible)return null;
  const normalized=normalize(data),records=normalized.records,benefitBook=settings.useCampaigns===false?null:benefits(data);
  const vehicle={vehicleBrand:settings.vehicleBrand,vehicleModel:settings.vehicleModel};
  const mode=['tariffs','manual','fallback'].includes(settings.mode)?settings.mode:'tariffs';
  const manual=num(settings.manual),manualOk=manual!==null&&manual>=0&&manual<=MAX_PRICE;
  const membership=text(settings.membership),activeCache=new Map();
  const inventory=mode==='manual'?[]:packageInventory(normalized);
  const getActive=date=>{
    if(!activeCache.has(date))activeCache.set(date,activeVersions(records,date));
    return activeCache.get(date);
  };
  let knownCost=0,knownKwh=0,missingKwh=0,unknownStops=0,fallbackStops=0,staleStops=0,changedStops=0;
  let packageKwh=0,packageCost=0;
  const stops=arr(plan.stops).map(s=>{
    const kwh=num(s.gridKwh);
    if(kwh===null||kwh<0){unknownStops++;return {...unknown('Şarj enerjisi bilinmiyor.'),kwh:null,cost:null,basis:'unknown'};}
    if(kwh===0)return {price:null,cost:0,kwh:0,basis:'none',reason:'Enerji alınmıyor.',records:[],stale:false};
    const start=Number.isFinite(departure)&&Number.isFinite(s.arrivalMinute)?departure+s.arrivalMinute*60000:NaN;
    const when=localTime(start),duration=Number.isFinite(s.chargeMin)&&s.chargeMin>0;
    const end=duration?localTime(start+Math.max(0,s.chargeMin*60000-1)):when;
    let rate=mode==='manual'?unknown('Manuel tek fiyat'):when?stopRate(records,s.station,when,membership,getActive(when.date),benefitBook,vehicle):unknown('Tahmini şarj zamanı bilinmiyor.');
    let basis='tariff',changedDuring=false;
    if((mode==='manual'||mode==='fallback'&&rate.price===null)&&manualOk){
      basis=mode==='manual'?'manual':'fallback';
      rate={price:manual,reason:mode==='manual'?'Manuel tek fiyat':'Manuel yedek: '+rate.reason,records:[],stale:false};
    }
    const pack=allocatePackage(inventory,s.station,when,end,kwh,rate.price);
    if(pack){packageKwh+=pack.kwh;packageCost+=pack.cost;knownCost+=pack.cost;knownKwh+=pack.kwh;}
    const extra=pack?pack.extra:kwh,hasExtra=extra>PACKAGE_EPS;
    let cash=0;
    if(hasExtra&&rate.price===null){basis='unknown';unknownStops++;missingKwh+=extra;cash=null;}
    if(hasExtra&&rate.price!==null){
      knownKwh+=extra;cash=rate.price*extra;knownCost+=cash;
      if(rate.stale)staleStops++;
      if(basis==='fallback')fallbackStops++;
      if(basis==='tariff'&&duration&&end){
        changedDuring=stopRate(records,s.station,end,membership,getActive(end.date),benefitBook,vehicle).price!==rate.price;
        if(changedDuring)changedStops++;
      }
    }
    const cost=cash===null?null:(pack?.cost||0)+cash;
    if(!pack)return {...rate,basis,kwh,cost,when,changedDuring};
    return {...rate,basis:'package',kwh,cost,price:cost===null?null:cost/kwh,when,changedDuring,
      stale:hasExtra&&rate.stale,packageUses:[pack],packageKwh:pack.kwh,packageCost:pack.cost,cashKwh:extra,cashCost:cash,cashRate:hasExtra?rate.price:null};
  });
  return {mode,stops,knownCost,knownKwh,missingKwh,unknownStops,fallbackStops,staleStops,changedStops,total:unknownStops?null:knownCost,
    ...(packageKwh>PACKAGE_EPS?{packageKwh,packageCost,cashKnownCost:Math.max(0,knownCost-packageCost)}:{})};
}
function providers(data,registry){const names=new Map();const put=(v,official=false)=>{const name=text(v),k=key(name);if(k&&(!names.has(k)||official))names.set(k,{name,official:official||names.get(k)?.official===true});};for(const p of arr(data?.providers))put(p);for(const c of arr(data?.charges))put(c.provider);for(const r of normalize(data?.tariffs).records)put(r.provider);for(const s of arr(registry?.rows))if(!s.missing&&s.registrySource==='epdk-rest')put(s.brand||s.operator,true);return [...names.values()].sort((a,b)=>a.name.localeCompare(b.name,'tr'));}
function aliasTarget(aliases,name){const matches=arr(aliases).filter(a=>key(a.alias)===key(name));return matches.length===1?matches[0].provider:text(name);}
function createAlias(raw,aliases=[]){const alias=text(raw.alias),provider=text(raw.provider);if(!alias||!provider||alias.length>160||provider.length>160||key(alias)===key(provider))throw Error('Farklı, geçerli iki sağlayıcı adı girin.');if(arr(aliases).some(a=>key(a.alias)===key(alias)))throw Error('Bu kayıt adı zaten eşleştirilmiş; önce mevcut eşleştirmeyi kaldırın.');return {id:id(),alias,provider};}
// Observations are never automatically valid tariffs. Peak observed kW is not nominal socket power.
function observations(data){const d=normalize(data?.tariffs),out=[],seen=new Set(),today=localTime().date;for(const c of arr(data?.charges)){const energy=num(c.energy),cost=num(c.cost),date=dateOf(c.date);if(c.scope==='previous_owner'||!text(c.id)||seen.has(c.id)||!date||date>today||!text(c.provider)||!['AC','DC'].includes(c.type)||energy===null||energy<=0||cost===null||cost<0||cost/energy>MAX_PRICE)continue;seen.add(c.id);const provider=c.providerSource==='epdk'?text(c.provider):aliasTarget(d.aliases,c.provider);out.push({id:c.id,date,provider,recordProvider:c.provider,type:c.type,energy,cost,price:cost/energy,observedPower:num(c.power),location:text(c.location),stationId:text(c.stationId),stationName:text(c.stationName)});}return out.sort((a,b)=>b.date.localeCompare(a.date)||a.provider.localeCompare(b.provider,'tr'));}
function generalRates(records,provider,type,date){return activeVersions(records,date).filter(r=>key(r.provider)===key(provider)&&r.type===type&&!r.stationId&&!r.socketId&&!r.membership);}
return {TZ,STALE_DAYS,key,num,localTime,dateOf,defaultData,normalize,selector,errors,create,invalidate,recordState,recordStates,activeVersions,resolve,estimate,providers,createAlias,observations,generalRates,providerOf,stopRate,stale,safeUrl,cleanCampaign,cleanRight,campaignErrors,rightErrors,createBenefit,benefitSignature,benefits,effective,benefitReminders,packageBalance,savePackage,recordPackageUse,packageInventory,packageSearchRate};
});
