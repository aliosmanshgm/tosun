/* EPDK charge identity, explicit migration, never alters measured charge fields. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./charge-tariff-model'):root.TOSUNChargeTariffs);if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNChargeRegistry=api;})(globalThis,function(T){'use strict';
const arr=v=>Array.isArray(v)?v:[],text=v=>String(v??'').trim(),key=T.key,stationKey=v=>key(text(v)),brand=r=>text(r?.brand)||text(r?.operator);
const PRIVATE='__tosun_private__';
function officialRows(registry){return arr(registry?.rows).filter(r=>r&&r.registrySource==='epdk-rest'&&!r.missing&&brand(r)&&text(r.id));}
function brands(registry){const names=new Map();for(const r of officialRows(registry)){const n=brand(r),k=key(n);if(!names.has(k))names.set(k,{name:n,official:true});}return [...names.values()].sort((a,b)=>a.name.localeCompare(b.name,'tr'));}
function canonical(registry,name){return brands(registry).find(x=>key(x.name)===key(name))?.name||'';}
function station(registry,id){const k=stationKey(id);return k?arr(registry?.rows).find(r=>r&&r.registrySource==='epdk-rest'&&stationKey(r.id)===k)||null:null;}
function stationMatches(registry,name,id,{allowMissing=false}={}){const s=station(registry,id);return s&&(allowMissing||!s.missing)&&key(brand(s))===key(name)?s:null;}
function stations(registry,name,query='',limit=80){const tokens=key(query).split(' ').filter(Boolean);const matching=officialRows(registry).filter(s=>key(brand(s))===key(name)&&tokens.every(t=>key([s.id,s.name,s.address,s.province].join(' ')).includes(t))).sort((a,b)=>text(a.name).localeCompare(text(b.name),'tr')||text(a.id).localeCompare(text(b.id)));return {total:matching.length,rows:matching.slice(0,limit)};}
function stationFields(s){return {stationId:text(s?.id),stationName:text(s?.name),stationAddress:text(s?.address),stationProvince:text(s?.province)};}
function sameStation(a,b){return stationKey(a)===stationKey(b);}
function identity(previous,registry,{provider,stationId='',privateName='',preserveLegacy=false},at=new Date().toISOString()){
 const old=previous||{},input=text(provider),isPrivate=input===PRIVATE;let name=isPrivate?text(privateName):canonical(registry,input),source=isPrivate?'private':'epdk';
 if(isPrivate&&(!name||name.length>160))throw Error('Özel / şebeke dışı sağlayıcı adını girin (en çok 160 karakter).');
 if(isPrivate&&canonical(registry,name))throw Error('Bu ad EPDK listesinde var; resmî markayı seçin.');
 if(!isPrivate&&!name){if(preserveLegacy&&previous&&input===text(old.provider)){name=input;source=old.providerSource||'legacy';}else if(!input){name='';source='';}else throw Error('EPDK listesinden geçerli bir sağlayıcı seçin.');}
 const sameProvider=key(name)===key(old.provider),sid=text(stationId);let fields={};
 if(sid){if(isPrivate||!name)throw Error('EPDK istasyonu için EPDK markası gerekli.');const s=stationMatches(registry,name,sid);if(s)fields=stationFields(s);else if(previous&&sameProvider&&sameStation(old.stationId,sid)&&old.stationId)fields=stationFields({id:old.stationId,name:old.stationName,address:old.stationAddress,province:old.stationProvince});else throw Error('İstasyon seçilen EPDK markasına ait aktif bir kayıt değil.');}
 else if(old.stationId||old.stationName||old.stationAddress||old.stationProvince)fields=stationFields(null);
 const out={...fields,provider:name,providerSource:source};if(previous&&text(old.provider)!==name){if(!Object.prototype.hasOwnProperty.call(old,'providerOriginal'))out.providerOriginal=text(old.provider);out.providerMappedAt=at;}
 return out;
}
function groups(charges,registry){const known=new Set(brands(registry).map(x=>key(x.name))),g=new Map();for(const c of arr(charges)){if(!c||!text(c.id)||!text(c.provider)||c.providerSource==='private')continue;const name=text(c.provider);if(known.has(key(name)))continue;const k=key(name),entry=g.get(k)||{key:k,name,count:0,ids:[]};entry.count++;entry.ids.push(c.id);g.set(k,entry);}return [...g.values()].sort((a,b)=>a.name.localeCompare(b.name,'tr'));}
function migrateGroup(charges,registry,legacy,target,expectedIds,at=new Date().toISOString()){
 const name=canonical(registry,target);if(!name)throw Error('Geçerli EPDK markası seçin.');const g=groups(charges,registry).find(x=>x.key===key(legacy));if(!g||!g.ids.length)throw Error('Eşleştirilecek eski kayıt kalmadı.');
 if(JSON.stringify([...g.ids].sort())!==JSON.stringify([...arr(expectedIds)].sort()))throw Error('Kayıtlar değişti; eşleştirmeyi yeniden kontrol edin.');
 const ids=new Set(g.ids);return arr(charges).map(c=>{if(!ids.has(c.id))return c;if(c.stationId&&!stationMatches(registry,name,c.stationId,{allowMissing:true}))throw Error('Bağlı istasyon başka markaya ait veya doğrulanamıyor. Kaydı tek tek düzenleyin.');return {...c,provider:name,providerSource:'epdk',providerOriginal:c.providerOriginal??text(c.provider),providerMappedAt:at};});
}
return {PRIVATE,officialRows,brands,canonical,brand,station,stationMatches,stations,identity,groups,migrateGroup};});
