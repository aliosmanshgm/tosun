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
function normalize(raw){return {records:arr(raw?.records).filter(r=>r&&typeof r==='object').map(clean),aliases:arr(raw?.aliases).filter(a=>a&&typeof a==='object').map(a=>({id:text(a.id),alias:text(a.alias),provider:text(a.provider)}))};}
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
function providerOf(station){return text(station?.brand)||text(station?.operator);}
function stopRate(records,station,when,membership,active){const provider=providerOf(station),power=num(station?.power);const sockets=arr(station?.connections).filter(c=>c.currentType==='DC'&&['DC_CCS','DC_CCS2'].includes(c.type)&&num(c.powerKw)===power);const ids=[...new Set(sockets.map(s=>text(s.socketId)))];if(!ids.length)ids.push('');const rates=ids.map(socketId=>resolve(records,{provider,type:'DC',stationId:station?.id,socketId,power,membership,...when},active));if(rates.some(r=>r.price===null))return unknown(rates.find(r=>r.price===null).reason);if(rates.some(r=>r.price!==rates[0].price))return unknown('Aynı nominal güçteki CCS soketlerinin fiyatları farklı.');return {price:rates[0].price,reason:rates[0].reason,records:[...new Map(rates.flatMap(r=>r.records).map(r=>[r.id,r])).values()],stale:rates.some(r=>r.stale)};}
function estimate(plan,data,departure,settings={}){if(!plan?.feasible)return null;const records=normalize(data).records,mode=['tariffs','manual','fallback'].includes(settings.mode)?settings.mode:'tariffs',manual=num(settings.manual),manualOk=manual!==null&&manual>=0&&manual<=MAX_PRICE,membership=text(settings.membership),activeCache=new Map(),getActive=date=>{if(!activeCache.has(date))activeCache.set(date,activeVersions(records,date));return activeCache.get(date);};
 let knownCost=0,knownKwh=0,missingKwh=0,unknownStops=0,fallbackStops=0,staleStops=0,changedStops=0;const stops=arr(plan.stops).map(s=>{const kwh=num(s.gridKwh);if(kwh===null||kwh<0){unknownStops++;return {...unknown('Şarj enerjisi bilinmiyor.'),kwh:null,cost:null,basis:'unknown'};}if(kwh===0)return {price:null,cost:0,kwh:0,basis:'none',reason:'Enerji alınmıyor.',records:[],stale:false};const start=Number.isFinite(departure)&&Number.isFinite(s.arrivalMinute)?departure+s.arrivalMinute*60000:NaN,when=localTime(start);let rate=mode==='manual'?unknown('Manuel tek fiyat'):when?stopRate(records,s.station,when,membership,getActive(when.date)):unknown('Tahmini şarj zamanı bilinmiyor.');let basis='tariff',changedDuring=false;
 if(mode==='manual'||mode==='fallback'&&rate.price===null){if(manualOk){basis=mode==='manual'?'manual':'fallback';rate={price:manual,reason:mode==='manual'?'Manuel tek fiyat':`Manuel yedek: ${rate.reason}`,records:[],stale:false};if(basis==='fallback')fallbackStops++;}}
 if(rate.price===null){basis='unknown';unknownStops++;missingKwh+=kwh;}else{knownKwh+=kwh;knownCost+=rate.price*kwh;if(rate.stale)staleStops++;if(basis==='tariff'&&Number.isFinite(s.chargeMin)&&s.chargeMin>0){const end=localTime(start+Math.max(0,s.chargeMin*60000-1));if(end){const last=stopRate(records,s.station,end,membership,getActive(end.date));changedDuring=last.price!==rate.price;if(changedDuring)changedStops++;}}}
 return {...rate,basis,kwh,cost:rate.price===null?null:kwh*rate.price,when,changedDuring};});return {mode,stops,knownCost,knownKwh,missingKwh,unknownStops,fallbackStops,staleStops,changedStops,total:unknownStops?null:knownCost};}
function providers(data,registry){const names=new Map();const put=(v,official=false)=>{const name=text(v),k=key(name);if(k&&(!names.has(k)||official))names.set(k,{name,official:official||names.get(k)?.official===true});};for(const p of arr(data?.providers))put(p);for(const c of arr(data?.charges))put(c.provider);for(const r of normalize(data?.tariffs).records)put(r.provider);for(const s of arr(registry?.rows))if(!s.missing&&s.registrySource==='epdk-rest')put(s.brand||s.operator,true);return [...names.values()].sort((a,b)=>a.name.localeCompare(b.name,'tr'));}
function aliasTarget(aliases,name){const matches=arr(aliases).filter(a=>key(a.alias)===key(name));return matches.length===1?matches[0].provider:text(name);}
function createAlias(raw,aliases=[]){const alias=text(raw.alias),provider=text(raw.provider);if(!alias||!provider||alias.length>160||provider.length>160||key(alias)===key(provider))throw Error('Farklı, geçerli iki sağlayıcı adı girin.');if(arr(aliases).some(a=>key(a.alias)===key(alias)))throw Error('Bu kayıt adı zaten eşleştirilmiş; önce mevcut eşleştirmeyi kaldırın.');return {id:id(),alias,provider};}
// Observations are never automatically valid tariffs. Peak observed kW is not nominal socket power.
function observations(data){const d=normalize(data?.tariffs),out=[],seen=new Set(),today=localTime().date;for(const c of arr(data?.charges)){const energy=num(c.energy),cost=num(c.cost),date=dateOf(c.date);if(c.scope==='previous_owner'||!text(c.id)||seen.has(c.id)||!date||date>today||!text(c.provider)||!['AC','DC'].includes(c.type)||energy===null||energy<=0||cost===null||cost<0||cost/energy>MAX_PRICE)continue;seen.add(c.id);const provider=c.providerSource==='epdk'?text(c.provider):aliasTarget(d.aliases,c.provider);out.push({id:c.id,date,provider,recordProvider:c.provider,type:c.type,energy,cost,price:cost/energy,observedPower:num(c.power),location:text(c.location),stationId:text(c.stationId),stationName:text(c.stationName)});}return out.sort((a,b)=>b.date.localeCompare(a.date)||a.provider.localeCompare(b.provider,'tr'));}
function generalRates(records,provider,type,date){return activeVersions(records,date).filter(r=>key(r.provider)===key(provider)&&r.type===type&&!r.stationId&&!r.socketId&&!r.membership);}
return {TZ,STALE_DAYS,key,num,localTime,dateOf,defaultData,normalize,selector,errors,create,invalidate,recordState,recordStates,activeVersions,resolve,estimate,providers,createAlias,observations,generalRates,providerOf,stopRate,stale,safeUrl};
});
