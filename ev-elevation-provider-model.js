/* TOSUN v0.25.0b3 - independent terrain elevation. No Firebase or persistent coordinate storage. */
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
function createService({adapters=[openMeteoAdapter],fetcher,timeoutMs=25000,totalTimeoutMs=120000}={}){
 const registry=new Map();for(const a of adapters){const d=a.descriptor;if(!d?.providerId||!d.source||!Number.isInteger(d.batchSize)||d.batchSize<1||d.batchSize>100||typeof a.buildRequest!=='function'||typeof a.normalize!=='function'||registry.has(d.providerId))throw Error('Geçersiz rakım adaptörü.');registry.set(d.providerId,a);}
 function adapter(id){const a=registry.get(id);if(!a)throw Error('Rakım sağlayıcısı desteklenmiyor: '+id);return a;}
 async function lookup(points,{providerId=OPEN_METEO.providerId,signal,onProgress}={}){
  const a=adapter(providerId);if(!Array.isArray(points)||!points.length||points.length>MAX_SAMPLES||!points.every(G.validCoord))throw Error('Geçersiz rakım koordinatları.');check(signal);
  const unique=new Map();for(const p of points)if(!unique.has(key(p)))unique.set(key(p),p);
  const entries=[...unique.entries()],result=new Map(),controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});
  const totalTimer=setTimeout(abort,totalTimeoutMs);let requests=0;
  try{
   for(let i=0;i<entries.length;i+=a.descriptor.batchSize){check(controller.signal);const batch=entries.slice(i,i+a.descriptor.batchSize);const batchController=new AbortController(),cancel=()=>batchController.abort();controller.signal.addEventListener('abort',cancel,{once:true});let rejectAbort;const aborted=new Promise((_,reject)=>{rejectAbort=()=>reject(abortError());batchController.signal.addEventListener('abort',rejectAbort,{once:true});});const timer=setTimeout(cancel,timeoutMs);
    try{requests++;const task=(async()=>{const r=await (fetcher||globalThis.fetch)(a.buildRequest(batch.map(x=>x[1])),{method:'GET',signal:batchController.signal,credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw Error('Rakım HTTP '+r.status);return a.normalize(await r.json(),batch.length);})();const values=await Promise.race([task,aborted]);check(controller.signal);if(!Array.isArray(values)||values.length!==batch.length||!values.every(P.validElevation))throw Error('Rakım adaptörü geçersiz değer döndürdü.');batch.forEach(([k],j)=>result.set(k,values[j]));onProgress?.({completed:result.size,total:entries.length,requests});}finally{clearTimeout(timer);controller.signal.removeEventListener('abort',cancel);batchController.signal.removeEventListener('abort',rejectAbort);}
   }
   check(controller.signal);return {values:points.map(p=>result.get(key(p))),requests,uniquePoints:entries.length,descriptor:a.descriptor};
  }finally{clearTimeout(totalTimer);signal?.removeEventListener('abort',abort);}
 }
 async function enrich(road,{providerId=OPEN_METEO.providerId,signal,onProgress}={}){check(signal);P.validate(road);if(P.hasElevation(road))return road;const plan=sampleRoad(road);const r=await lookup(plan.samples,{providerId,signal,onProgress});check(signal);return merge(road,plan,r.values,r.descriptor,r.requests,r.uniquePoints);}
 return {lookup,enrich,descriptor:id=>({...adapter(id||OPEN_METEO.providerId).descriptor})};
}
return {OPEN_METEO,STEP_METERS,MAX_SAMPLES,sampleRoad,merge,createService,defaultService:createService()};
});
