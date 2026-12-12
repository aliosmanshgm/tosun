(function(root){
'use strict';
const reasons={busy:'Tüm soketler dolu',fault:'Arızalı',payment:'Ödeme veya uygulama',access:'Erişim engeli',other:'Diğer'};
const access={easy:'Kolay',normal:'Normal',hard:'Zor'};
const amenities={wc:'WC',food:'Yeme içme',market:'Market',shelter:'Üstü kapalı',parking:'Ücretli otopark'};
const text=x=>String(x??'').trim(),key=x=>text(x).normalize('NFC').toLocaleUpperCase('tr-TR');
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:typeof x==='string'&&x.trim()&&Number.isFinite(+x)?+x:null;
const arr=a=>Array.isArray(a)?a:[];
const local=t=>new Date(t+10800000).toISOString().slice(0,16);
function stamp(x){
 const s=text(x);if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?$/.test(s))return '';
 const t=Date.parse(/(Z|[+-]\d\d:\d\d)$/.test(s)?s:s+'+03:00');
 return Number.isFinite(t)&&Number.isFinite(Date.parse(s.slice(0,10)))&&new Date(s.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)===s.slice(0,10)?local(t):'';
}
function index(db,now=Date.now()){
 const map=new Map(),until=local(now),mem=db.stationMemory||{};
 const get=(sid,name)=>{
  const id=key(sid);if(!id)return;
  if(!map.has(id))map.set(id,{id,name:text(name)||id,favorite:false,charges:[],visits:[],duplicates:0});
  const g=map.get(id);if(name)g.name=text(name);return g;
 };
 for(const x of arr(mem.favorites)){const g=get(x?.stationId,x?.name);if(g)g.favorite=true;}
 const ids=new Set(),signatures=new Set();
 for(const c of arr(db.charges)){
  if(!c||c.scope==='previous_owner'||c.providerSource==='private'||!text(c.id)||!key(c.stationId))continue;
  const at=stamp(c.date)||(/^\d{4}-\d\d-\d\d$/.test(c.date)?stamp(c.date+'T00:00'):'');
  if(!at||at>until)continue;
  const g=get(c.stationId,c.stationName),id=text(c.id),energy=num(c.energy),mins=num(c.durationMin);
  const sig=JSON.stringify([g.id,at,energy,c.type]);
  if(ids.has(id)||(stamp(c.date)&&energy>0&&signatures.has(sig))){g.duplicates++;continue;}
  ids.add(id);if(stamp(c.date)&&energy>0)signatures.add(sig);
  if(!(energy>0||num(c.startSoc)!==null&&num(c.endSoc)>num(c.startSoc)&&num(c.startSoc)>=0&&num(c.endSoc)<=100))continue;
  g.charges.push({id,at,type:c.type,energy,mins,cost:num(c.cost)});
 }
 for(const v of arr(mem.visits)){
  if(!v?.id)continue;
  const g=get(v.stationId,v.name);if(!g)continue;
  const c=g.charges.find(x=>x.id===v.chargeId),at=c?.at||stamp(v.at);
  const invalid=!at||at>until||(v.chargeId?!c:(!Object.hasOwn(reasons,v.reason)||g.charges.some(y=>y.at===at)))||g.visits.some(x=>!x.invalid&&(v.chargeId?x.chargeId===v.chargeId:!x.chargeId&&x.at===at));
  g.visits.push({...v,at,invalid});
 }
 for(const g of map.values()){
  g.charges.sort((a,b)=>b.at.localeCompare(a.at));g.visits.sort((a,b)=>b.at.localeCompare(a.at));
  const valid=g.visits.filter(x=>!x.invalid),wait=valid.map(x=>num(x.wait)).filter(x=>x!==null&&x>=0&&x<=1440);
  g.success=g.charges.length;g.failed=valid.filter(x=>!x.chargeId).length;
  g.total=g.success+g.failed;g.rate=g.total?100*g.success/g.total:null;
  g.last=[valid[0]?.at,g.charges[0]?.at].filter(Boolean).sort().at(-1);
  g.wait=wait.length?wait.reduce((a,b)=>a+b,0)/wait.length:null;g.waitCount=wait.length;
  g.features=Object.keys(amenities).filter(k=>valid.some(v=>arr(v.features).includes(k)));
  g.access=valid.find(v=>Object.hasOwn(access,v.access))?.access;
  g.power={};g.spend={};
  for(const type of ['AC','DC']){
   const paid=g.charges.filter(c=>c.type===type&&c.energy>0&&c.cost!==null&&c.cost>=0);
   if(paid.length){
    const cost=paid.reduce((n,c)=>n+c.cost,0),energy=paid.reduce((n,c)=>n+c.energy,0);
    g.spend[type]={count:paid.length,cost,energy,price:cost/energy};
   }
   const cs=g.charges.filter(c=>c.type===type&&c.energy>0&&c.mins>0&&c.energy*60/c.mins<=500);
   if(cs.length)g.power[type]={count:cs.length,kw:60*cs.reduce((s,c)=>s+c.energy,0)/cs.reduce((s,c)=>s+c.mins,0)};
  }
 }
 return map;
}
function update(db,station,action,now=Date.now()){
 const stationId=key(station.id),name=text(station.name).slice(0,200);
 if(!stationId)throw Error('İstasyon kimliği eksik.');
 const mem=db.stationMemory??{};
 if(typeof mem!=='object'||Array.isArray(mem)||['visits','favorites'].some(k=>mem[k]!=null&&!Array.isArray(mem[k])))throw Error('İstasyon geçmişi okunamadı.');
 const visits=arr(mem.visits).slice(),favorites=arr(mem.favorites).slice(),id=text(action.id);
 if(!id)throw Error('Kayıt kimliği eksik.');
 const i=visits.findIndex(x=>x.id===id&&key(x.stationId)===stationId);
 if(action.kind==='favorite'){
  const keep=favorites.filter(x=>key(x.stationId)!==stationId);
  if(action.value)keep.push({id,stationId,name});
  return {...mem,favorites:keep,visits};
 }
 if(action.kind==='remove'){
  if(i<0)throw Error('Deneyim bulunamadı.');visits.splice(i,1);
 }else if(action.kind==='visit'){
  if(i<0&&visits.some(v=>v.id===id))throw Error('Kayıt kimliği kullanımda.');
  const g=index(db,now).get(stationId),chargeId=text(action.chargeId),c=g?.charges.find(x=>x.id===chargeId);
  const at=chargeId?c?.at:stamp(action.at);
  if(chargeId&&!c)throw Error('Geçerli bir şarj seçin.');
  if(!at||at>local(now))throw Error('Geçerli bir geçmiş tarih ve saat seçin.');
  if(!chargeId&&!Object.hasOwn(reasons,action.reason))throw Error('Başarısızlık nedenini seçin.');
  if(visits.some((v,j)=>j!==i&&key(v.stationId)===stationId&&(chargeId?v.chargeId===chargeId:!v.chargeId&&stamp(v.at)===at)))throw Error('Bu oturum veya deneme zaten kayıtlı. Geçmişten düzenleyin.');
  if(!chargeId&&g?.charges.some(x=>x.at===at))throw Error('Bu dakikada başarılı şarj var. Deneme saatini kontrol edin.');
  const wait=num(action.wait);
  if(text(action.wait)&&(!Number.isInteger(wait)||wait<0||wait>1440))throw Error('Bekleme süresi 0–1440 dakika olmalı.');
  const v={id,stationId,name,at,chargeId,reason:chargeId?'':action.reason,wait,access:Object.hasOwn(access,action.access)?action.access:'',features:Object.keys(amenities).filter(x=>arr(action.features).includes(x)),note:text(action.note).slice(0,500)};
  if(i<0)visits.push(v);else visits[i]=v;
 }else throw Error('Geçersiz işlem.');
 return {...mem,favorites,visits};
}
function ranked(map,mode='frequent'){
 const rows=Array.from(map.values()).filter(g=>mode==='favorite'?g.favorite:mode==='failed'?g.failed:g.total||mode==='frequent'&&g.favorite);
 return rows.sort((a,b)=>(mode==='frequent'?b.success-a.success:mode==='failed'?b.failed-a.failed:0)||(b.last||'').localeCompare(a.last||'')||a.name.localeCompare(b.name,'tr'));
}
function directions(e,valid){
 const s=e?.s,c=s?.location?.coordinate;
 if(!e?.public||s?.registrySource!=='epdk-rest'||s.missing||!['official','manual'].includes(e.quality)||!Array.isArray(c)||!valid?.(c))return null;
 return 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+encodeURIComponent(c[1]+','+c[0]);
}
const api={ranked,directions,index,update,key,local,reasons,access,amenities};root.TOSUNStationMemory=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
