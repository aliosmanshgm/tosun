/* TOSUN v0.25.0b4 - terrain elevation, session and optional persistent point cache, shared quota. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./ev-routing-provider-model'):root.TOSUNRoutingProvider,common?require('./ev-route-model'):root.TOSUNEVRoute);if(common)module.exports=api;root.TOSUNElevationProvider=api;})(globalThis,function(P,G){'use strict';
const OPEN_METEO=Object.freeze({providerId:'open-meteo',endpoint:'https://api.open-meteo.com/v1/elevation',source:'Open-Meteo / Copernicus DEM GLO-90',resolutionMeters:90,batchSize:100});
const STEP_METERS=500,MAX_SAMPLES=2400,EPS=1e-6;
const abortError=()=>Object.assign(Error('Rakım sorgusu iptal edildi veya zaman aşımına uğradı.'),{name:'AbortError'});
function check(signal){if(signal?.aborted)throw abortError();}
function key(p){return p.slice(0,2).map(x=>x.toFixed(6)).join(',');}
function interpolate(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
// Sample by along-road distance, not vertex index. Include every ordered waypoint.
// Preserve all original vertices, insert samples within edges, remap waypoint indices.
function sampleRoad(road,{stepMeters=STEP_METERS,maxSamples=MAX_SAMPLES}={}){
 P.validate(road);if(!Number.isFinite(stepMeters)||stepMeters<100||!Number.isInteger(maxSamples)||maxSamples>MAX_SAMPLES||maxSamples<road.waypointIndices.length)throw Error('Geçersiz rakım örnekleme sınırı.');
 const c=road.coordinates,w=road.waypointIndices,legs=road.segments;const total=legs.reduce((s,x)=>s+x.distance,0);
 const spacing=Math.max(stepMeters,total/Math.max(1,maxSamples-w.length));
 const samples=[],ranges=[];let maxGap=0;
 for(let l=0;l<legs.length;l++){
  const from=w[l],to=w[l+1],cum=[0];for(let i=from+1;i<=to;i++)cum.push(cum.at(-1)+G.distance(c[i-1],c[i])*1000);
  const raw=cum.at(-1);if(!Number.isFinite(raw)||raw<=0)throw Error('Rakım örneklemesi için geçerli etap geometrisi gerekli.');
  const count=Math.max(1,Math.ceil(legs[l].distance/spacing));maxGap=Math.max(maxGap,legs[l].distance/count);
  const start=samples.length-(l?1:0);let j=1;
  for(let k=l?1:0;k<=count;k++){
   const target=raw*k/count;while(j<cum.length-1&&cum[j]<target)j++;
   const span=cum[j]-cum[j-1],t=span>0?Math.max(0,Math.min(1,(target-cum[j-1])/span)):0;
   const coord=k===0?c[from].slice(0,2):k===count?c[to].slice(0,2):interpolate(c[from+j-1],c[from+j],t);
   samples.push(coord);
  }
  ranges.push({from,to,cum,start,count,raw});
 }
 if(samples.length>maxSamples)throw Error('Rakım örnekleme sınırı aşıldı.');return {samples,ranges,maxGapMeters:maxGap,stepMeters:spacing};
}
function merge(road,plan,values,descriptor,requests,uniquePoints){
 if(values.length!==plan.samples.length||!values.every(P.validElevation))throw Error('Rakım yanıtı eksik veya geçersiz.');
 const coordinates=[],waypointIndices=[0];
 for(const [li,r] of plan.ranges.entries()){
  const {from,to,cum,start,count,raw}=r;let k=1;
  if(!li)coordinates.push([...road.coordinates[from].slice(0,2),values[start]]);
  for(let i=from+1;i<=to;i++){
   const d=cum[i-from];
   while(k<count&&raw*k/count<d-EPS){coordinates.push([...plan.samples[start+k],values[start+k]]);k++;}
   const q=Math.max(0,Math.min(count,d/raw*count)),low=Math.min(count-1,Math.floor(q)),t=q-low;
   const elevation=values[start+low]+(values[start+low+1]-values[start+low])*t;
   coordinates.push([...road.coordinates[i].slice(0,2),i===to?values[start+count]:elevation]);
   while(k<count&&raw*k/count<=d+EPS)k++;
  }
  waypointIndices.push(coordinates.length-1);
 }
 return P.validate({...road,coordinates,waypointIndices,routing:{...road.routing,elevationSource:descriptor.source},elevationDetails:{providerId:descriptor.providerId,source:descriptor.source,resolutionMeters:descriptor.resolutionMeters,sampleCount:values.length,uniquePoints,requests,maxGapMeters:plan.maxGapMeters,interpolated:true}},road.waypointIndices.length);
}
const openMeteoAdapter=Object.freeze({descriptor:OPEN_METEO,buildRequest(points){const q=new URLSearchParams({latitude:points.map(p=>p[1].toFixed(6)).join(','),longitude:points.map(p=>p[0].toFixed(6)).join(',')});return OPEN_METEO.endpoint+'?'+q;},normalize(raw,count){if(raw?.error||!Array.isArray(raw?.elevation)||raw.elevation.length!==count||!raw.elevation.every(P.validElevation))throw Error('Open-Meteo rakım yanıtı eksik veya geçersiz.');return raw.elevation;}});
// A coordinate is conservatively budgeted as one quota unit, not one HTTP request.
// Local rolling windows leave headroom for weather and other clients. They cannot see IP-wide usage.
const QUOTA=Object.freeze({minute:500,hour:4000,day:8000,windowMs:61000,cacheSize:12000});
function quotaError(until,now,reason=''){const seconds=Math.max(1,Math.ceil((until-now)/1000));return Object.assign(Error(`Open-Meteo HTTP 429${reason?' · '+reason:''}. En az ${seconds} sn sonra yeniden deneyin; alınan rakım noktaları oturum belleğinde korundu. Servis kotasının açılması garanti değildir.`),{status:429,retryAt:until});}
function wait(ms,signal){return new Promise((resolve,reject)=>{check(signal);const done=()=>{signal?.removeEventListener('abort',cancel);resolve();},cancel=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);reject(abortError());},timer=setTimeout(done,ms);signal?.addEventListener('abort',cancel,{once:true});});}
function createService({adapters=[openMeteoAdapter],fetcher,timeoutMs=25000,totalTimeoutMs=600000,now=()=>Date.now(),sleep=wait,limits=QUOTA,budget=null,terrain=null}={}){
 const registry=new Map();for(const a of adapters){const d=a.descriptor;if(!d?.providerId||!d.source||!Number.isInteger(d.batchSize)||d.batchSize<1||d.batchSize>100||typeof a.buildRequest!=='function'||typeof a.normalize!=='function'||registry.has(d.providerId))throw Error('Geçersiz rakım adaptörü.');registry.set(d.providerId,a);}
 const caches=new Map(),usage=new Map(),cooldowns=new Map();let cacheEpoch=0,active=false;
 function adapter(id){const a=registry.get(id);if(!a)throw Error('Rakım sağlayıcısı desteklenmiyor: '+id);return a;}
 function clearCache(){cacheEpoch++;caches.clear();} // No locations retained after logout. Non-location quota counters remain until page closes.
 function cacheFor(id){if(!caches.has(id))caches.set(id,new Map());return caches.get(id);}
 function save(cache,k,v){cache.delete(k);cache.set(k,v);while(cache.size>QUOTA.cacheSize)cache.delete(cache.keys().next().value);}
 function ledger(id){if(!usage.has(id))usage.set(id,[]);const records=usage.get(id),t=now();while(records.length&&records[0].at<=t-86400000)records.shift();return records;}
 function retryDelay(records,windowMs,limit,weight,t){const recent=records.filter(r=>r.at>t-windowMs);let sum=recent.reduce((n,r)=>n+r.weight,0);if(sum+weight<=limit)return 0;for(const r of recent){sum-=r.weight;if(sum+weight<=limit)return Math.max(1,r.at+windowMs-t);}return windowMs;}
 async function reserve(id,weight,signal,report){if(id!==OPEN_METEO.providerId)return;for(;;){check(signal);const t=now(),cool=cooldowns.get(id);if(cool?.until>t)throw quotaError(cool.until,t,cool.reason);const records=ledger(id);for(const [windowMs,limit,label] of [[86400000,limits.day,'Yerel günlük güvenlik sınırı'],[3600000,limits.hour,'Yerel saatlik güvenlik sınırı']]){const ms=retryDelay(records,windowMs,limit,weight,t);if(ms)throw quotaError(t+ms,t,label);}const ms=retryDelay(records,limits.windowMs,limits.minute,weight,t);if(!ms){records.push({at:t,weight});return;}report(ms);await sleep(ms,signal);}}
 async function responseError(r,id){if(r.status!==429)return Error('Rakım HTTP '+r.status);let reason='';try{const body=await r.json();if(typeof body?.reason==='string')reason=body.reason.slice(0,240);}catch{}const t=now();let delay=/daily|day limit/i.test(reason)?86400000:/hourly|hour limit/i.test(reason)?3600000:65000;const raw=r.headers?.get?.('Retry-After');if(raw){const seconds=Number(raw),ms=Number.isFinite(seconds)?seconds*1000:Date.parse(raw)-t;if(Number.isFinite(ms)&&ms>0)delay=Math.max(delay,ms);}const until=Math.max(cooldowns.get(id)?.until||0,t+delay);cooldowns.set(id,{until,reason:reason||'Servis kota/hız sınırı'});return quotaError(until,t,reason||'Servis kota/hız sınırı');}
 async function lookup(points,{providerId=OPEN_METEO.providerId,signal,onProgress,fresh=false}={}){
  const a=adapter(providerId);if(!Array.isArray(points)||!points.length||points.length>MAX_SAMPLES||!points.every(G.validCoord))throw Error('Geçersiz rakım koordinatları.');check(signal);if(active)throw Error('Başka bir rakım sorgusu sürüyor; tamamlanınca tekrar deneyin.');active=true;
  const epoch=cacheEpoch,cache=cacheFor(providerId),unique=new Map();for(const p of points)if(!unique.has(key(p)))unique.set(key(p),p);
  const entries=[...unique.entries()],persistent=providerId===OPEN_METEO.providerId?terrain?.get([...unique.keys()]):null,result=new Map(),controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});
  const totalTimer=setTimeout(abort,totalTimeoutMs);let requests=0,cachedPoints=0,persistentPoints=0;
  const guard=()=>{check(controller.signal);if(epoch!==cacheEpoch)throw abortError();};
  const report=(waitMs=0)=>onProgress?.({completed:result.size,total:entries.length,requests,cachedPoints,persistentPoints,waitMs});
  try{
   if(!fresh)for(const [k] of entries){const inMemory=cache.has(k),v=inMemory?cache.get(k):persistent?.values.get(k);if(P.validElevation(v)){if(!inMemory)persistentPoints++;result.set(k,v);save(cache,k,v);cachedPoints++;}}
   report();const missing=entries.filter(([k])=>!result.has(k));
   for(let i=0;i<missing.length;i+=a.descriptor.batchSize){guard();const batch=missing.slice(i,i+a.descriptor.batchSize);if(budget&&providerId===OPEN_METEO.providerId)await budget.reserve('elevation',batch.length,{signal:controller.signal,onWait:report});else await reserve(providerId,batch.length,controller.signal,report);guard();report();const batchController=new AbortController(),cancel=()=>batchController.abort();controller.signal.addEventListener('abort',cancel,{once:true});let rejectAbort;const aborted=new Promise((_,reject)=>{rejectAbort=()=>reject(abortError());batchController.signal.addEventListener('abort',rejectAbort,{once:true});});const timer=setTimeout(cancel,timeoutMs);
    try{requests++;const task=(async()=>{const r=await (fetcher||globalThis.fetch)(a.buildRequest(batch.map(x=>x[1])),{method:'GET',signal:batchController.signal,credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw r.status===429&&budget&&providerId===OPEN_METEO.providerId?await budget.limited('elevation',r):await responseError(r,providerId);return a.normalize(await r.json(),batch.length);})();const values=await Promise.race([task,aborted]);guard();if(!Array.isArray(values)||values.length!==batch.length||!values.every(P.validElevation))throw Error('Rakım adaptörü geçersiz değer döndürdü.');batch.forEach(([k],j)=>{result.set(k,values[j]);save(cache,k,values[j]);});if(persistent?.scope)await terrain.put(persistent.scope,batch.map(([k],j)=>[k,values[j]]));guard();report();}finally{clearTimeout(timer);controller.signal.removeEventListener('abort',cancel);batchController.signal.removeEventListener('abort',rejectAbort);}
   }
   guard();return {values:points.map(p=>result.get(key(p))),requests,uniquePoints:entries.length,cachedPoints,persistentPoints,descriptor:a.descriptor};
  }finally{active=false;clearTimeout(totalTimer);signal?.removeEventListener('abort',abort);}
 }
 async function enrich(road,{providerId=OPEN_METEO.providerId,signal,onProgress,fresh=false}={}){check(signal);P.validate(road);if(P.hasElevation(road))return road;const plan=sampleRoad(road);const r=await lookup(plan.samples,{providerId,signal,onProgress,fresh});check(signal);const enriched=merge(road,plan,r.values,r.descriptor,r.requests,r.uniquePoints);enriched.elevationDetails.cachedPoints=r.cachedPoints;enriched.elevationDetails.persistentPoints=r.persistentPoints;return enriched;}
 return {lookup,enrich,clearCache,descriptor:id=>({...adapter(id||OPEN_METEO.providerId).descriptor})};
}
return {OPEN_METEO,QUOTA,STEP_METERS,MAX_SAMPLES,sampleRoad,merge,createService,defaultService:createService({budget:globalThis.TOSUNApiBudget?.shared,terrain:globalThis.TOSUNApiBudget?.terrain})};
});
