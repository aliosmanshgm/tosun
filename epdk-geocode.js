/* EPVYS geocoding: suggestions are NOT verified charger coordinates. */
(function(root){'use strict';
const M=typeof module==='object'&&module.exports?require('./epdk-registry'):root.TOSUNEpdkRegistry;
const n=M.norm, valid=M.valid, SOURCE='HeiGIT / Pelias', LICENSE='CC BY-SA 4.0; underlying data provider terms apply';
function eligible(s){return s.registrySource!=='epdk-rest'&&!s.missing&&n(s.service)==='halka acik'&&!!s.acceptedAt&&!valid(s.location?.coordinate)&&n(s.address).length>=12;}
function queue(rows,{retry=false,dcFirst=true}={}){return rows.filter(s=>eligible(s)&&(!s.geoReview||(retry&&s.geoReview.status==='none'))).sort((a,b)=>dcFirst?Number(b.sockets.some(x=>n(x.type)==='dc'))-Number(a.sockets.some(x=>n(x.type)==='dc')):0);}
function matchesProvince(s,p){const pr=n(s.province);if(!pr)return false;return [p.region,p.region_a,p.county,p.locality,p.localadmin,p.macrocounty].some(x=>n(x)===pr)||n(p.label).split(' ').includes(pr)&&!pr.includes(' ');}
function parse(s,payload,at=new Date().toISOString()){
 if(!Array.isArray(payload?.features))throw Error('Geçersiz Pelias yanıtı.');
 const candidates=[];const seen=new Set();for(const f of payload.features){const p=f.properties||{},c=f.geometry?.coordinates;if(f.geometry?.type!=='Point'||!valid(c)||!['tr','tur'].includes(n(p.country_a)))continue;const label=String(p.label||p.name||'').slice(0,500);if(!label)continue;const gid=String(p.gid||'').slice(0,250),key=gid||c.join(',');if(seen.has(key))continue;seen.add(key);
 const confidence=typeof p.confidence==='number'&&Number.isFinite(p.confidence)?p.confidence:null,provinceOK=matchesProvince(s,p),layer=String(p.layer||''),nameMatch=n(s.name).length>=6&&n(p.name)===n(s.name);
 const address=M.cleanAddress(s.address), words=[...new Set(n(address).split(' ').filter(w=>w.length>=3&&!['turkiye','turkey','mah','mahalle','mahallesi','cad','caddesi','sok','sokak','sokagi','no'].includes(w)))];
 const labelWords=new Set(n([p.label,p.street,p.housenumber,p.locality,p.county,p.region,p.localadmin,p.neighbourhood].join(' ')).split(' '));
 const addressMatch=words.length>=3&&words.every(w=>labelWords.has(w));
 const number=address.match(/\bno\s*:\s*(\d+[a-z]?(?:[\/\\]\d+[a-z]?)?)/i),house=String(p.housenumber||'').trim(),houseOK=!!house&&(number?n(number[1])===n(house):n(address).split(' ').includes(n(house)));
 const strong=!!gid&&layer==='venue'&&nameMatch&&provinceOK&&addressMatch&&houseOK&&confidence!==null&&confidence>=.95&&p.match_type!=='fallback';
 const grade=strong?'A':layer==='address'&&provinceOK&&addressMatch&&houseOK&&confidence!==null&&confidence>=.85&&p.match_type!=='fallback'?'B':'C';
 const reasons=[!provinceOK?'İl doğrulanmadı':'',!nameMatch?'İstasyon adı birebir değil':'',!addressMatch?'Adres bileşenleri eksik veya farklı':'',!houseOK?'Bina numarası doğrulanmadı':'',layer!=='venue'?'Konum türü: '+layer:'',confidence===null||confidence<.95?'Güven skoru A için yetersiz':''].filter(Boolean);
 candidates.push({coordinate:c.slice(0,2),label,layer,confidence,gid,provider:String(p.source||'').slice(0,100),provinceOK,strong,grade,reasons});if(candidates.length>=5)break;
 }
 return {status:candidates.length?'review':'none',at,source:SOURCE,candidates};
}
function strongProposals(rows){const occupied=new Set(),counts=new Map(),out=[];const coordKey=c=>c.map(v=>v.toFixed(5)).join(',');for(const s of rows){if(!s.missing&&valid(s.location?.coordinate)){occupied.add('c:'+coordKey(s.location.coordinate));if(s.location.geoId)occupied.add('g:'+s.location.geoId);}}for(const s of rows){if(!eligible(s))continue;const cs=s.geoReview?.candidates||[];const strong=cs.filter(c=>c.strong);if(strong.length!==1||!valid(strong[0].coordinate)||!strong[0].gid)continue;const c=strong[0];if(cs.some(o=>o!==c&&o.provinceOK&&o.confidence!==null&&o.confidence>=c.confidence-.05&&o.coordinate.some((v,i)=>Math.abs(v-c.coordinate[i])>.0005)))continue;const keys=['g:'+c.gid,'c:'+coordKey(c.coordinate)];for(const k of keys)counts.set(k,(counts.get(k)||0)+1);out.push({id:s.id,c,keys});}return out.filter(x=>x.keys.every(k=>counts.get(k)===1&&!occupied.has(k)));}
function location(c,at=new Date().toISOString(),bulk=false){if(!valid(c.coordinate))throw Error('Geçersiz koordinat.');return {coordinate:c.coordinate.slice(),source:bulk?'heigit-bulk':'heigit-reviewed',geoId:c.gid||'',at,quality:bulk?'strong-venue-match':'user-reviewed',attribution:{source:'heigit',provider:c.provider||SOURCE,license:LICENSE,detailId:c.gid||''}};}
function approve(rows,ids=null,at=new Date().toISOString()){const proposals=strongProposals(rows).filter(p=>!ids||ids.has(p.id)),map=new Map(proposals.map(p=>[p.id,p.c]));return {count:map.size,rows:rows.map(s=>map.has(s.id)?{...s,location:location(map.get(s.id),at,true)}:s)};}
function stats(rows){const e=rows.filter(eligible);return {eligible:e.length,pending:e.filter(s=>!s.geoReview).length,review:e.filter(s=>s.geoReview?.status==='review').length,none:e.filter(s=>s.geoReview?.status==='none').length,strong:strongProposals(rows).length};}
function day(now=new Date()){return now.toISOString().slice(0,10);}
const DEFAULT_CAP=100, MAX_CAP=5000;
function validateCap(value){const v=Number(value);if(!Number.isInteger(v)||v<1||v>MAX_CAP)throw Error(`Günlük TOSUN sınırı 1–${MAX_CAP} arasında tam sayı olmalı.`);return v;}
function budget(state,now=new Date(),cap=DEFAULT_CAP){cap=validateCap(cap);const d=day(now),used=state?.day===d?Math.max(0,Number(state.used)||0):0,blocked=Number(state?.blockedUntil)||0;return {day:d,used,blockedUntil:blocked,remaining:blocked>now.getTime()?0:Math.max(0,cap-used)};}
function retryDelay(value,now=Date.now()){if(value){const v=Number(value);if(Number.isFinite(v)&&v>=0)return Math.max(3600000,v*1000);const t=Date.parse(value);if(Number.isFinite(t))return Math.max(3600000,t-now);}return 3600000;}
async function request(s,key,fetcher=fetch,mode='named'){const q=new URLSearchParams({text:[mode==='address'?'':s.name,M.cleanAddress(s.address),'Türkiye'].filter(Boolean).join(', '),'boundary.country':'TR',size:'5'});const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),25000);try{const r=await fetcher('https://api.heigit.org/pelias/v1/search?'+q,{headers:{Authorization:key},signal:ctrl.signal,credentials:'omit',cache:'no-store'});if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;e.retryAfter=r.headers?.get('Retry-After');throw e;}return {...parse(s,await r.json()),query:q.get('text'),mode};}finally{clearTimeout(t);}}
const api={eligible,queue,parse,strongProposals,location,approve,stats,budget,validateCap,DEFAULT_CAP,MAX_CAP,retryDelay,request};if(typeof module==='object'&&module.exports)module.exports=api;else root.TOSUNEpdkGeo=api;
})(typeof window!=='undefined'?window:globalThis);
