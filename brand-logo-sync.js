/* Firebase is the authoritative thumbnail library. Legacy local data is never erased. */
(function(root){'use strict';const M=root.TOSUNLogoLibrary,L=root.TOSUNBrandLogos;
function create({storage,remote,visible,notify,originals,uuid=()=>crypto.randomUUID()}){
let uid=null,generation=0,lib=M.normalize(null),loaded=false,connected=false,busy=false,error='',cacheWarning='',unwatch=null,unconn=null;
const cacheKey=u=>'tosun-logo-library-v1:'+u;
const status=()=>({uid,loaded,connected,busy,error,cacheWarning,active:Object.values(lib.entries).filter(x=>!x.deleted).length,archived:Object.values(lib.entries).filter(x=>!x.deleted&&x.archive).length});
function tell(){notify(status());}
function display(){visible(M.visible(lib));tell();}
function valid(g,u){return generation===g&&uid===u&&u!=null;}
function stop(){generation++;unwatch?.();unconn?.();unwatch=unconn=null;uid=null;loaded=connected=busy=false;error=cacheWarning='';lib=M.normalize(null);display();}
function accept(raw,g,u){if(!valid(g,u))return;try{lib=M.normalize(raw);loaded=true;error='';try{storage.setItem(cacheKey(u),JSON.stringify(lib));cacheWarning='';}catch{cacheWarning='Cihaz önbelleği kaydedilemedi; bulut kopyası korunuyor.';}display();}catch(e){loaded=false;error=e.message;display();}}
function start(u){if(!u||uid===u)return;stop();uid=u;const g=generation;try{const c=storage.getItem(cacheKey(u));if(c)lib=M.normalize(JSON.parse(c));}catch{cacheWarning='Cihaz logo önbelleği okunamadı.';}display();try{unconn=remote.connection(v=>{if(valid(g,u)){connected=v===true;tell();}},e=>{if(valid(g,u)){connected=false;error=e.message;tell();}});unwatch=remote.watch(raw=>accept(raw,g,u),e=>{if(valid(g,u)){loaded=false;error=e.message;tell();}});}catch(e){error=e.message;tell();}}
const snapshot=()=>structuredClone(lib),revision=brand=>M.entry(lib,brand)?.rev||null,entry=brand=>{const x=M.entry(lib,brand);return x?structuredClone(x):null;};
function requireReady(){if(!uid||!loaded||!connected||busy)throw Error('Logo bulutu hazır değil veya işlem sürüyor. Bağlantıyı kontrol edin.');return {g:generation,u:uid};}
async function commit(ops,ctx){if(!valid(ctx.g,ctx.u)||!connected||!loaded)throw Error('Oturum veya bağlantı değişti.');const next=await remote.commit(ops);if(!valid(ctx.g,ctx.u))throw Error('Oturum değişti.');if(!next.committed)throw Error('Bu marka başka cihazda değişti. Üzerine yazılmadı; güncel logoyu kontrol edin.'); // Listener provides ordered snapshots; do not overwrite a newer listener state with an older result.
return next;}
async function changeMany(updates){const ctx=requireReady();busy=true;error='';tell();let originalFailures=0;try{const ops=updates.map(x=>({brand:x.brand,expected:x.expected===undefined?revision(x.brand):x.expected,value:x.value,rev:uuid(),at:new Date().toISOString()}));const planned=M.propose(lib,ops);if(!planned)throw Error('Logo başka cihazda değişti; tekrar kontrol edin.');for(let i=0;i<ops.length;i++)if(updates[i].original){try{await originals.put(ctx.u,ops[i].rev,updates[i].original);}catch{originalFailures++;}}await commit(ops,ctx);return {count:ops.length,originalFailures};}catch(e){if(valid(ctx.g,ctx.u))error=e.message;throw e;}finally{if(valid(ctx.g,ctx.u)){busy=false;tell();}}}
async function setArchive(brand,expected,a){const ctx=requireReady();busy=true;tell();try{await commit([{mode:'archive',brand,expected,archive:a}],ctx);}finally{if(valid(ctx.g,ctx.u)){busy=false;tell();}}}
return {start,stop,status,snapshot,entry,revision,changeMany,setArchive,original:async rev=>uid?originals.get(uid,rev):null,forgetOriginal:async rev=>uid?originals.remove(uid,rev):null};}
// Original image files are staged on the uploading device, in IndexedDB, until explicit private Drive archival.
let opening;function db(){if(!opening)opening=new Promise((resolve,reject)=>{const q=indexedDB.open('tosun-brand-originals-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Logo dosya deposu açık başka bir sekme tarafından engelleniyor.'));}).catch(e=>{opening=null;throw e;});return opening;}
async function originalOp(u,rev,mode,v){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('files',mode==='get'?'readonly':'readwrite'),s=t.objectStore('files'),k=u+':'+rev,r=mode==='get'?s.get(k):mode==='put'?s.put(v,k):s.delete(k);t.oncomplete=()=>resolve(r.result);t.onabort=t.onerror=()=>reject(t.error||Error('Orijinal logo kaydedilemedi.'));});}
const originals={put:(u,r,v)=>originalOp(u,r,'put',v),get:(u,r)=>originalOp(u,r,'get'),remove:(u,r)=>originalOp(u,r,'delete')};
root.TOSUNLogoSyncFactory=create;
if(root.document&&L){const S=create({storage:root.localStorage,remote:{connection:(...a)=>root.TOSUNLogoRemote.connection(...a),watch:(...a)=>root.TOSUNLogoRemote.watch(...a),commit:ops=>root.TOSUNLogoRemote.commit(ops)},visible:L.replaceVisible,notify:()=>root.dispatchEvent(new Event('tosun-logo-sync-status')),originals});root.TOSUNLogoSync=S;}
if(typeof module==='object'&&module.exports)module.exports=create;
})(globalThis);
