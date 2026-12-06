/* TOSUN v0.25.0b-r2 - terrain elevation, session and optional persistent point cache, shared quota. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./ev-routing-provider-model'):root.TOSUNRoutingProvider,common?require('./ev-route-model'):root.TOSUNEVRoute);if(common)module.exports=api;root.TOSUNElevationProvider=api;})(globalThis,function(P,G){'use strict';
const OPEN_METEO=Object.freeze({providerId:'open-meteo',endpoint:'https://api.open-meteo.com/v1/elevation',source:'Open-Meteo / Copernicus DEM GLO-90',resolutionMeters:90,batchSize:100});
const OFFLINE=Object.freeze({providerId:'offline-dem',source:'Yerel Copernicus DEM GLO-90 (2021)',resolutionMeters:90});
const HYBRID=Object.freeze({providerId:'hybrid-dem',source:'Karma: yerel Copernicus GLO-90 / Open-Meteo',resolutionMeters:90});
const localProvider=id=>id===OFFLINE.providerId||id===HYBRID.providerId;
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
// Reuse only measured coordinates lying on the road to within rounding tolerance.
// Query coordinates stay exact; projection affects geometry placement by <= 0.15 m.
const MODES=Object.freeze({economic:2000,balanced:1000,fine:500}),ANCHOR_TOLERANCE=.15,CELL=.02;
function cell(x){return Math.floor(x/CELL);}
function anchorIndex(anchors){const cells=new Map(),all=[];for(const [k,v] of anchors||[]){const p=k.split(',').map(Number);if(!G.validCoord(p)||!P.validElevation(v)||key(p)!==k)continue;const a={p,v},id=cell(p[0])+','+cell(p[1]);if(!cells.has(id))cells.set(id,[]);cells.get(id).push(a);all.push(a);}return {cells,all};}
function edgeAnchors(a,b,index){if(!index.all.length)return [];const lonScale=111320*Math.cos((a[1]+b[1])/2*Math.PI/180),latScale=111320;if(lonScale<1000||Math.abs(b[0]-a[0])>180)return [];const dx=(b[0]-a[0])*lonScale,dy=(b[1]-a[1])*latScale,len=dx*dx+dy*dy;if(len<1e-8)return [];const padX=ANCHOR_TOLERANCE/lonScale,padY=ANCHOR_TOLERANCE/latScale,x0=cell(Math.min(a[0],b[0])-padX),x1=cell(Math.max(a[0],b[0])+padX),y0=cell(Math.min(a[1],b[1])-padY),y1=cell(Math.max(a[1],b[1])+padY);let candidates=[];if((x1-x0+1)*(y1-y0+1)>Math.max(1000,index.all.length))candidates=index.all;else for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const c=index.cells.get(x+','+y);if(c)candidates.push(...c);}const out=[];for(const q of candidates){const x=(q.p[0]-a[0])*lonScale,y=(q.p[1]-a[1])*latScale,t=(x*dx+y*dy)/len;if(t<=0||t>=1)continue;if(Math.hypot(x-t*dx,y-t*dy)<=ANCHOR_TOLERANCE)out.push({...q,t});}return out;}
function sampleSmartRoad(road,{mode='balanced',anchors=new Map(),maxSamples=MAX_SAMPLES}={}){
 const step=MODES[mode];if(!step)throw Error('Geçersiz rakım hassasiyeti.');const base=sampleRoad(road,{stepMeters:step,maxSamples});if(!anchors.size)return {...base,mode};const index=anchorIndex(anchors),samples=[],ranges=[];let maxGap=0;const c=road.coordinates;
 for(const [l,r] of base.ranges.entries()){
  const {from,to,cum,raw}=r,scale=road.segments[l].distance/raw,spacing=base.stepMeters/scale;const candidates=[];
  for(let j=from+1;j<=to;j++){const a=c[j-1],b=c[j],start=cum[j-from-1],span=cum[j-from]-start;if(span<=0)continue;const v=anchors.get(key(a));if(j>from+1&&P.validElevation(v))candidates.push({d:start,p:a.slice(0,2)});for(const q of edgeAnchors(a,b,index))candidates.push({d:start+q.t*span,p:q.p});}
  candidates.sort((a,b)=>a.d-b.d);const rows=[{d:0,p:c[from].slice(0,2)}];let cursor=0,k=0,j=1;
  function pointAt(d){while(j<cum.length-1&&cum[j]<d)j++;const span=cum[j]-cum[j-1];return interpolate(c[from+j-1],c[from+j],span>0?(d-cum[j-1])/span:0);}
  while(raw-cursor>spacing+.25/scale){while(k<candidates.length&&candidates[k].d<=cursor+.25/scale)k++;let end=k;while(end<candidates.length&&candidates[end].d<=cursor+spacing+.25/scale&&candidates[end].d<raw-.25/scale)end++;let row;if(end>k){row=candidates[end-1];k=end;}else{const next=candidates[k]?.d??raw;const target=Math.min(raw, cursor+(next-cursor)/Math.max(1,Math.ceil((next-cursor)/spacing-1e-8)));if(target<=cursor+EPS)throw Error('Rakım örnekleme ilerlemesi sağlanamadı.');row={d:target,p:pointAt(target)};}rows.push(row);cursor=row.d;if(rows.length>maxSamples)return {...base,mode};}
  rows.push({d:raw,p:c[to].slice(0,2)});const start=samples.length-(l?1:0);for(let i=0;i<rows.length;i++){if(i||!l)samples.push(rows[i].p);if(i)maxGap=Math.max(maxGap,(rows[i].d-rows[i-1].d)*scale);}ranges.push({...r,start,count:rows.length-1,positions:rows.map(x=>x.d)});if(samples.length>maxSamples)return {...base,mode};
 }
 // With no useful match, avoid needlessly changing legacy equal-distance sampling.
 const oldHits=base.samples.filter(p=>anchors.has(key(p))).length,newHits=samples.filter(p=>anchors.has(key(p))).length;
 return samples.length-newHits>=base.samples.length-oldHits?{...base,mode}:{samples,ranges,maxGapMeters:maxGap,stepMeters:base.stepMeters,mode};
}
function refineRoad(road,plan,values){const samples=[],ranges=[];let maxGap=0,added=0;for(const [l,r] of plan.ranges.entries()){const {from,cum,raw,start,count}=r,scale=road.segments[l].distance/raw,positions=r.positions||Array.from({length:count+1},(_,i)=>raw*i/count),rows=[];let j=1;
 for(let i=0;i<=count;i++){if(i){const d0=positions[i-1],d1=positions[i],meters=(d1-d0)*scale,dh=Math.abs(values[start+i]-values[start+i-1]);if(meters>750&&dh/meters>=.05){const n=Math.ceil(meters/500);for(let m=1;m<n;m++){const d=d0+(d1-d0)*m/n;while(j<cum.length-1&&cum[j]<d)j++;const span=cum[j]-cum[j-1];rows.push({d,p:interpolate(road.coordinates[from+j-1],road.coordinates[from+j],span>0?(d-cum[j-1])/span:0)});added++;}}}rows.push({d:positions[i],p:plan.samples[start+i]});}
 const nextStart=samples.length-(l?1:0);for(let i=0;i<rows.length;i++){if(i||!l)samples.push(rows[i].p);if(i)maxGap=Math.max(maxGap,(rows[i].d-rows[i-1].d)*scale);}ranges.push({...r,start:nextStart,count:rows.length-1,positions:rows.map(x=>x.d)});}
 return !added||samples.length>MAX_SAMPLES?null:{...plan,samples,ranges,maxGapMeters:maxGap,adaptiveAdded:added};}
function merge(road,plan,values,descriptor,requests,uniquePoints){
 if(values.length!==plan.samples.length||!values.every(P.validElevation))throw Error('Rakım yanıtı eksik veya geçersiz.');
 const coordinates=[],waypointIndices=[0];
 for(const [li,r] of plan.ranges.entries()){
  const {from,to,cum,start,count,raw}=r,positions=r.positions||Array.from({length:count+1},(_,i)=>raw*i/count);let k=1;
  if(!li)coordinates.push([...road.coordinates[from].slice(0,2),values[start]]);
  for(let i=from+1;i<=to;i++){
   const d=cum[i-from],prev=cum[i-from-1],span=d-prev;
   while(k<count&&positions[k]<d-EPS){const t=span>0?Math.max(0,Math.min(1,(positions[k]-prev)/span)):0;coordinates.push([...interpolate(road.coordinates[i-1],road.coordinates[i],t),values[start+k]]);k++;}
   const low=k-1,t=positions[k]>positions[low]?Math.max(0,Math.min(1,(d-positions[low])/(positions[k]-positions[low]))):0;
   const elevation=values[start+low]+(values[start+k]-values[start+low])*t;
   coordinates.push([...road.coordinates[i].slice(0,2),i===to?values[start+count]:elevation]);
   while(k<count&&positions[k]<=d+EPS)k++;
  }
  waypointIndices.push(coordinates.length-1);
 }
 return P.validate({...road,coordinates,waypointIndices,routing:{...road.routing,elevationSource:descriptor.source},elevationDetails:{providerId:descriptor.providerId,source:descriptor.source,resolutionMeters:descriptor.resolutionMeters,sampleCount:values.length,uniquePoints,requests,maxGapMeters:plan.maxGapMeters,interpolated:true,...(plan.mode?{mode:plan.mode,targetStepMeters:MODES[plan.mode],adaptiveAdded:plan.adaptiveAdded||0,preliminary:plan.mode!=='fine'}:{})}},road.waypointIndices.length);
}
const openMeteoAdapter=Object.freeze({descriptor:OPEN_METEO,buildRequest(points){const q=new URLSearchParams({latitude:points.map(p=>p[1].toFixed(6)).join(','),longitude:points.map(p=>p[0].toFixed(6)).join(',')});return OPEN_METEO.endpoint+'?'+q;},normalize(raw,count){if(raw?.error||!Array.isArray(raw?.elevation)||raw.elevation.length!==count||!raw.elevation.every(P.validElevation))throw Error('Open-Meteo rakım yanıtı eksik veya geçersiz.');return raw.elevation;}});
// A coordinate is conservatively budgeted as one quota unit, not one HTTP request.
// Local rolling windows leave headroom for weather and other clients. They cannot see IP-wide usage.
const QUOTA=Object.freeze({minute:500,hour:4000,day:8000,windowMs:61000,cacheSize:12000});
function quotaError(until,now,reason='',local=false){const seconds=Math.max(1,Math.ceil((until-now)/1000));return Object.assign(Error(`${local?'Yerel kota koruması':'Open-Meteo HTTP 429'}${reason?' · '+reason:''}. En az ${seconds} sn sonra yeniden deneyin; alınan rakım noktaları oturum belleğinde korundu. Servis kotasının açılması garanti değildir.`),{...(local?{code:'LOCAL_QUOTA'}:{status:429,code:'SERVER_429'}),retryAt:until});}
function wait(ms,signal){return new Promise((resolve,reject)=>{check(signal);const done=()=>{signal?.removeEventListener('abort',cancel);resolve();},cancel=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);reject(abortError());},timer=setTimeout(done,ms);signal?.addEventListener('abort',cancel,{once:true});});}
function createService({adapters=[openMeteoAdapter],fetcher,timeoutMs=25000,totalTimeoutMs=600000,now=()=>Date.now(),sleep=wait,limits=QUOTA,budget=null,terrain=null,efficiency=null,offline=null,clock=()=>globalThis.performance?.now?.()??Date.now()}={}){
 const registry=new Map();for(const a of adapters){const d=a.descriptor;if(!d?.providerId||!d.source||!Number.isInteger(d.batchSize)||d.batchSize<1||d.batchSize>100||typeof a.buildRequest!=='function'||typeof a.normalize!=='function'||registry.has(d.providerId))throw Error('Geçersiz rakım adaptörü.');registry.set(d.providerId,a);}
 const caches=new Map(),usage=new Map(),cooldowns=new Map();let cacheEpoch=0,active=false,localActive=false;
 function adapter(id){const a=registry.get(id);if(!a)throw Error('Rakım sağlayıcısı desteklenmiyor: '+id);return a;}
 function clearCache(){cacheEpoch++;caches.clear();terrain?.dropMemo?.();} // No locations retained after logout. Non-location quota counters remain until page closes.
 function cacheFor(id){if(!caches.has(id))caches.set(id,new Map());return caches.get(id);}
 function save(cache,k,v){cache.delete(k);cache.set(k,v);while(cache.size>QUOTA.cacheSize)cache.delete(cache.keys().next().value);}
 function ledger(id){if(!usage.has(id))usage.set(id,[]);const records=usage.get(id),t=now();while(records.length&&records[0].at<=t-86400000)records.shift();return records;}
 function retryDelay(records,windowMs,limit,weight,t){const recent=records.filter(r=>r.at>t-windowMs);let sum=recent.reduce((n,r)=>n+r.weight,0);if(sum+weight<=limit)return 0;for(const r of recent){sum-=r.weight;if(sum+weight<=limit)return Math.max(1,r.at+windowMs-t);}return windowMs;}
 async function reserve(id,weight,signal,report){if(id!==OPEN_METEO.providerId)return;for(;;){check(signal);const t=now(),cool=cooldowns.get(id);if(cool?.until>t)throw quotaError(cool.until,t,cool.reason);const records=ledger(id);for(const [windowMs,limit,label] of [[86400000,limits.day,'Yerel günlük güvenlik sınırı'],[3600000,limits.hour,'Yerel saatlik güvenlik sınırı']]){const ms=retryDelay(records,windowMs,limit,weight,t);if(ms)throw quotaError(t+ms,t,label,true);}const ms=retryDelay(records,limits.windowMs,limits.minute,weight,t);if(!ms){records.push({at:t,weight});return;}report(ms);await sleep(ms,signal);}}
 async function responseError(r,id){if(r.status!==429)return Error('Rakım HTTP '+r.status);let reason='';try{const body=await r.json();if(typeof body?.reason==='string')reason=body.reason.slice(0,240);}catch{}const t=now();let delay=/daily|day limit/i.test(reason)?86400000:/hourly|hour limit/i.test(reason)?3600000:65000;const raw=r.headers?.get?.('Retry-After');if(raw){const seconds=Number(raw),ms=Number.isFinite(seconds)?seconds*1000:Date.parse(raw)-t;if(Number.isFinite(ms)&&ms>0)delay=Math.max(delay,ms);}const until=Math.max(cooldowns.get(id)?.until||0,t+delay);cooldowns.set(id,{until,reason:reason||'Servis kota/hız sınırı'});return quotaError(until,t,reason||'Servis kota/hız sınırı');}
 async function lookupNetwork(points,{providerId=OPEN_METEO.providerId,signal,onProgress,fresh=false,smart=false,trace=null,sessionOnly=false}={}){
  const a=adapter(providerId);if(!Array.isArray(points)||!points.length||points.length>MAX_SAMPLES||!points.every(G.validCoord))throw Error('Geçersiz rakım koordinatları.');check(signal);if(active)throw Error('Başka bir rakım sorgusu sürüyor; tamamlanınca tekrar deneyin.');active=true;
  const epoch=cacheEpoch,cache=cacheFor(providerId),unique=new Map();for(const p of points)if(!unique.has(key(p)))unique.set(key(p),p);
  const entries=[...unique.entries()];if(trace)for(const [k] of entries)trace.unique.add(k);const persistent=!sessionOnly&&providerId===OPEN_METEO.providerId?terrain?.get([...unique.keys()]):null,result=new Map(),controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});
  const totalTimer=setTimeout(abort,totalTimeoutMs);let requests=0,cachedPoints=0,persistentPoints=0,networkPoints=0,plannedNewPoints=0;
  const guard=()=>{check(controller.signal);if(epoch!==cacheEpoch)throw abortError();};
  const report=(waitMs=0)=>onProgress?.({completed:result.size,total:entries.length,requests,cachedPoints,persistentPoints,networkPoints,plannedNewPoints,quota:smart?budget?.previewElevation?.():null,waitMs});
  try{
   if(!fresh)for(const [k] of entries){const inMemory=cache.has(k),v=inMemory?cache.get(k):persistent?.values.get(k);if(P.validElevation(v)){if(!inMemory)persistentPoints++;result.set(k,v);save(cache,k,v);cachedPoints++;if(trace&&!trace.sent.has(k)){trace.hits.add(k);if(!inMemory)trace.persistent.add(k);}}}
   const missing=entries.filter(([k])=>!result.has(k));plannedNewPoints=missing.length;report();
   for(let i=0;i<missing.length;){guard();let n=Math.min(a.descriptor.batchSize,missing.length-i);const reserveStart=clock();try{if(budget&&providerId===OPEN_METEO.providerId){if(smart&&budget.reserveElevation)n=await budget.reserveElevation(n,{signal:controller.signal,onWait:report});else await budget.reserve('elevation',n,{signal:controller.signal,onWait:report});}else await reserve(providerId,n,controller.signal,report);}finally{if(trace)trace.quotaMs+=Math.max(0,clock()-reserveStart);}guard();const batch=missing.slice(i,i+n);i+=n;report();const batchController=new AbortController(),cancel=()=>batchController.abort();controller.signal.addEventListener('abort',cancel,{once:true});let rejectAbort;const aborted=new Promise((_,reject)=>{rejectAbort=()=>reject(abortError());batchController.signal.addEventListener('abort',rejectAbort,{once:true});});const timer=setTimeout(cancel,timeoutMs);
    const fetchStart=clock();try{requests++;networkPoints+=batch.length;if(trace){trace.requests++;trace.network+=batch.length;for(const [k] of batch)trace.sent.add(k);}const task=(async()=>{const r=await (fetcher||globalThis.fetch)(a.buildRequest(batch.map(x=>x[1])),{method:'GET',signal:batchController.signal,credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw r.status===429&&budget&&providerId===OPEN_METEO.providerId?await budget.limited('elevation',r):await responseError(r,providerId);return a.normalize(await r.json(),batch.length);})();const values=await Promise.race([task,aborted]);guard();if(!Array.isArray(values)||values.length!==batch.length||!values.every(P.validElevation))throw Error('Rakım adaptörü geçersiz değer döndürdü.');batch.forEach(([k],j)=>{result.set(k,values[j]);save(cache,k,values[j]);});if(trace)trace.received+=batch.length;if(persistent?.scope)await terrain.put(persistent.scope,batch.map(([k],j)=>[k,values[j]]));guard();report();}finally{if(trace)trace.networkMs+=Math.max(0,clock()-fetchStart);clearTimeout(timer);controller.signal.removeEventListener('abort',cancel);batchController.signal.removeEventListener('abort',rejectAbort);}
   }
   guard();return {values:points.map(p=>result.get(key(p))),requests,uniquePoints:entries.length,cachedPoints,persistentPoints,networkPoints,descriptor:a.descriptor};
  }finally{active=false;clearTimeout(totalTimer);signal?.removeEventListener('abort',abort);}
 }
 // Local values are never written into the online coordinate cache. Hybrid only
 // delegates genuinely missing samples to the existing quota-controlled path.
 async function lookup(points,opts={}){
  const {providerId=OPEN_METEO.providerId,signal,onProgress,fresh=false,smart=false,trace=null,sessionOnly=false}=opts;
  if(localActive||active)throw Error('Başka bir rakım sorgusu sürüyor; tamamlanınca tekrar deneyin.');
  if(!localProvider(providerId))return lookupNetwork(points,opts);
  if(!offline)throw Error('Yerel DEM modülü kullanılamıyor.');
  if(!Array.isArray(points)||!points.length||points.length>MAX_SAMPLES||!points.every(G.validCoord))throw Error('Geçersiz rakım koordinatları.');
  const epoch=cacheEpoch,unique=new Map(points.map(p=>[key(p),p])),entries=[...unique.entries()];check(signal);localActive=true;
  try{
   if(trace)for(const [k] of entries)trace.unique.add(k);
   const local=await offline.lookup(entries.map(x=>x[1]),{signal,onProgress:(done,total)=>onProgress?.({completed:0,total:entries.length,requests:0,offlineTilesRead:done,offlineTilesTotal:total})});
   check(signal);if(epoch!==cacheEpoch)throw abortError();if(!Array.isArray(local?.values)||local.values.length!==entries.length)throw Error('Yerel DEM yanıtı geçersiz.');
   if(trace){if(trace.localRevision!==undefined&&trace.localRevision!==local.revision)throw Error('Yerel DEM değişti; yeniden hesaplayın.');trace.localRevision=local.revision;}
   const values=new Map(),missing=[];entries.forEach(([k,p],i)=>{const v=local.values[i];if(P.validElevation(v)){values.set(k,v);if(trace)trace.offline.add(k);}else missing.push([k,p]);});const offlinePoints=values.size;
   onProgress?.({completed:offlinePoints,total:entries.length,requests:0,offlinePoints,plannedNewPoints:providerId===HYBRID.providerId?missing.length:0});
   if(missing.length&&providerId===OFFLINE.providerId)throw Object.assign(Error(`Yerel DEM kapsamı eksik: ${missing.length}/${entries.length} örnek bulunamadı. Eksik bölge paketini yükleyin veya Karma rakım modunu seçin. Rakım API isteği yapılmadı.`),{code:'DEM_COVERAGE',missingPoints:missing.length});
   let remote={requests:0,cachedPoints:0,persistentPoints:0,networkPoints:0};if(missing.length){remote=await lookupNetwork(missing.map(x=>x[1]),{providerId:OPEN_METEO.providerId,signal,fresh,smart,trace,sessionOnly,onProgress:p=>onProgress?.({...p,total:entries.length,completed:offlinePoints+p.completed,offlinePoints})});missing.forEach(([k],i)=>values.set(k,remote.values[i]));}
   check(signal);if(epoch!==cacheEpoch)throw abortError();if(await offline.revision()!==local.revision)throw Error('Yerel DEM değişti; yeniden hesaplayın.');
   return {...remote,values:points.map(p=>values.get(key(p))),uniquePoints:entries.length,offlinePoints,localRevision:local.revision,descriptor:providerId===OFFLINE.providerId?OFFLINE:HYBRID};
  }finally{localActive=false;}
 }
 // One measurement per enrichment, not per batch or adaptive lookup. Previously fetched
 // points read during refinement are not counted again as avoided external requests.
 async function enrich(road,{providerId=OPEN_METEO.providerId,signal,onProgress,fresh=false,mode=null,stage='plan'}={}){
  check(signal);P.validate(road);if(P.hasElevation(road))return road;
  const sessionOnly=road.routing?.providerId==='tomtom',smart=!!mode,epoch=cacheEpoch,scope=efficiency?.scope?.(),started=clock();
  const trace={unique:new Set(),hits:new Set(),persistent:new Set(),offline:new Set(),sent:new Set(),network:0,received:0,requests:0,sampleMs:0,quotaMs:0,networkMs:0};
  let status='failed',reason='other';
  function measure(fn){const t=clock();try{return fn();}finally{trace.sampleMs+=Math.max(0,clock()-t);}}
  function metrics(){return {stage,mode,fresh,status,reason,unique:trace.unique.size,cache:trace.hits.size,persistent:trace.persistent.size,offline:trace.offline.size,network:trace.network,received:trace.received,requests:trace.requests,sampleMs:trace.sampleMs,networkMs:trace.networkMs,quotaMs:trace.quotaMs,elapsedMs:Math.max(0,clock()-started)};}
  try{
   const anchors=new Map();let plan=measure(()=>{if(smart&&!fresh){if(!sessionOnly&&providerId===OPEN_METEO.providerId)for(const [k,v] of terrain?.entries?.()||[])anchors.set(k,v);for(const [k,v] of cacheFor(providerId))anchors.set(k,v);}return smart?sampleSmartRoad(road,{mode,anchors}):sampleRoad(road);});
   if(mode==='fine'&&plan.maxGapMeters>501)throw Error('500 m nihai rakım hedefi örnek sınırı içinde karşılanamadı. Rotayı daha kısa yolculuklara bölün.');
   let r=await lookup(plan.samples,{providerId,signal,onProgress,fresh,smart,trace,sessionOnly});check(signal);if(epoch!==cacheEpoch)throw abortError();
   if(smart&&mode!=='fine'){const refined=measure(()=>refineRoad(road,plan,r.values));if(refined){const initial=r;const phaseProgress=p=>onProgress?.({...p,requests:initial.requests+p.requests,networkPoints:initial.networkPoints+p.networkPoints,persistentPoints:trace.persistent.size,adaptive:true});r=await lookup(refined.samples,{providerId,signal,onProgress:phaseProgress,fresh:false,smart,trace,sessionOnly});check(signal);if(epoch!==cacheEpoch)throw abortError();plan=refined;}}
   const enriched=measure(()=>merge(road,plan,r.values,r.descriptor,trace.requests,r.uniquePoints));status='success';reason='';const m=metrics();if(localProvider(providerId)){enriched.elevationDetails.offlinePoints=r.offlinePoints;enriched.elevationDetails.onlineSourcePoints=r.uniquePoints-r.offlinePoints;enriched.elevationDetails.demRevision=r.localRevision;}enriched.elevationDetails.cachedPoints=m.cache;enriched.elevationDetails.persistentPoints=m.persistent;enriched.elevationDetails.newPoints=m.network;enriched.elevationDetails.efficiency={uniquePoints:m.unique,cachePoints:m.cache,persistentPoints:m.persistent,offlinePoints:m.offline,newPoints:m.network,requests:m.requests,sampleMs:Math.round(m.sampleMs),networkMs:Math.round(m.networkMs),quotaMs:Math.round(m.quotaMs),elapsedMs:Math.round(m.elapsedMs)};return enriched;
  }catch(e){if(signal?.aborted||epoch!==cacheEpoch){status='cancelled';reason='abort';}else reason=e?.code==='LOCAL_QUOTA'?'LOCAL_QUOTA':e?.code==='SERVER_429'||e?.status===429?'SERVER_429':e?.name==='AbortError'?'abort':'other';throw e;}
  finally{if(scope&&epoch===cacheEpoch&&(providerId===OPEN_METEO.providerId||localProvider(providerId)))try{await efficiency.record(scope,metrics());}catch{/* Statistics must never invalidate a route. */}}
 }
 function recordProfileReuse(stage='plan',mode=null){const scope=efficiency?.scope?.();if(scope)try{Promise.resolve(efficiency.record(scope,{stage,mode,status:'reused'})).catch(()=>{});}catch{} }

 return {lookup,enrich,clearCache,recordProfileReuse,descriptor:id=>({... (id===OFFLINE.providerId?OFFLINE:id===HYBRID.providerId?HYBRID:adapter(id||OPEN_METEO.providerId).descriptor)})};
}
return {OPEN_METEO,OFFLINE,HYBRID,localProvider,QUOTA,STEP_METERS,MAX_SAMPLES,MODES,sampleRoad,sampleSmartRoad,refineRoad,merge,createService,defaultService:createService({budget:globalThis.TOSUNApiBudget?.shared,terrain:globalThis.TOSUNApiBudget?.terrain,efficiency:globalThis.TOSUNApiBudget?.efficiency,offline:globalThis.TOSUNOfflineDEM?.store})};
});
