/* TOSUN v0.25.0b2 - provider-independent road contract. No storage, UI or automatic fallback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNRoutingProvider=api;})(globalThis,function(){'use strict';
const SCHEMA='tosun-road-v1',DEFAULT='heigit',TIMEOUT_MS=25000;
const ORS=Object.freeze({providerId:DEFAULT,endpoint:'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson',profile:'driving-car',source:'OpenRouteService',elevationSource:'HeiGIT'});
const OSRM=Object.freeze({providerId:'osrm',endpoint:'https://router.project-osrm.org/route/v1/driving',profile:'driving',source:'OSRM',elevationSource:null});
const coord=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const positive=x=>Number.isFinite(x)&&x>0;
const abortError=()=>Object.assign(new Error('Rota isteği iptal edildi veya zaman aşımına uğradı.'),{name:'AbortError'});
function providerIdentity(m){if(!m||!['providerId','endpoint','profile','source'].every(k=>typeof m[k]==='string'&&m[k].length>0))throw Error('Rota sağlayıcı kimliği eksik.');return JSON.stringify([m.providerId,m.endpoint,m.profile]);}
function metadata(m){providerIdentity(m);return {providerId:m.providerId,endpoint:m.endpoint,profile:m.profile,source:m.source,elevationSource:typeof m.elevationSource==='string'?m.elevationSource:null};}
function validate(r,pointCount){
 if(r?.schema!==SCHEMA)throw Error('Rota veri modeli desteklenmiyor.');providerIdentity(r.routing);
 const {coordinates:c,distanceMeters:d,durationSeconds:t,waypointIndices:w,segments:s}=r;
 if(!Array.isArray(c)||c.length<2||!c.every(coord)||!positive(d)||!positive(t))throw Error('Rota yanıtında geçerli yol geometrisi veya özet bulunamadı.');
 if(!Array.isArray(w)||w.length<2||(pointCount!=null&&w.length!==pointCount)||!Array.isArray(s)||s.length!==w.length-1||w[0]!==0||w.at(-1)!==c.length-1||!w.every((x,i)=>Number.isInteger(x)&&x>=0&&x<c.length&&(!i||x>w[i-1])))throw Error('Yol servisi her durağa ayrı bir etap döndürmedi. Ardışık aynı/yakın noktaları kontrol edin.');
 if(!s.every(x=>x&&positive(x.distance)&&positive(x.duration)))throw Error('Geçersiz yol etabı.');
 const sumD=s.reduce((a,x)=>a+x.distance,0),sumT=s.reduce((a,x)=>a+x.duration,0);
 if(Math.abs(sumD-d)>Math.max(100,d*.005)||Math.abs(sumT-t)>Math.max(30,t*.005))throw Error('Etap toplamları rota özetiyle uyuşmuyor.');return r;
}
function fromORS(raw,pointCount){const f=raw?.features?.[0],p=f?.properties;if(f?.geometry?.type!=='LineString')throw Error('Rota yanıtında geçerli yol geometrisi bulunamadı.');return validate({schema:SCHEMA,routing:metadata(ORS),coordinates:f.geometry.coordinates,distanceMeters:p?.summary?.distance,durationSeconds:p?.summary?.duration,waypointIndices:p?.way_points,segments:p?.segments?.map(s=>({distance:s.distance,duration:s.duration}))},pointCount);}
// OSRM step geometries identify each ordered leg even on loops or revisited roads.
// A waypoint must never be located by a global nearest-point search.
function fromOSRM(raw,pointCount){
 if(raw?.code!=='Ok')throw Error('OSRM: '+(['NoRoute','NoSegment','TooBig','InvalidQuery','InvalidValue','InvalidOptions'].includes(raw?.code)?raw.code:'Geçersiz servis yanıtı')+'.');
 const r=raw.routes?.[0],w=raw.waypoints,legs=r?.legs,overview=r?.geometry?.coordinates;
 if(r?.geometry?.type!=='LineString'||!Array.isArray(overview)||overview.length<2||!overview.every(coord)||!Array.isArray(w)||w.length<2||(pointCount!=null&&w.length!==pointCount)||!w.every(x=>coord(x?.location))||!Array.isArray(legs)||legs.length!==w.length-1)throw Error('OSRM yol geometrisi veya etap bilgileri eksik.');
 const near=(a,b)=>Math.abs(a[0]-b[0])<=1e-6+1e-12&&Math.abs(a[1]-b[1])<=1e-6+1e-12;
 const identical=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const compact=arr=>arr.reduce((out,p)=>{if(!out.length||!identical(out.at(-1),p))out.push(p.slice(0,2));return out;},[]);
 const coordinates=[],waypointIndices=[0];
 for(const [i,leg] of legs.entries()){
  if(!Array.isArray(leg?.steps)||!leg.steps.length)throw Error('OSRM etap adımları eksik.');
  const points=[];
  for(const step of leg.steps){const g=step?.geometry,c=g?.coordinates;if(g?.type!=='LineString'||!Array.isArray(c)||!c.length||!c.every(coord))throw Error('OSRM adım geometrisi geçersiz.');if(points.length&&!near(points.at(-1),c[0]))throw Error('OSRM adım geometrileri birbirine bağlanmıyor.');for(let j=points.length?1:0;j<c.length;j++)points.push(c[j].slice(0,2));}
  const clean=compact(points);if(clean.length<2||!near(clean[0],w[i].location)||!near(clean.at(-1),w[i+1].location))throw Error('OSRM etap sınırı durakla uyuşmuyor.');
  if(coordinates.length&&!near(coordinates.at(-1),clean[0]))throw Error('OSRM etapları birbirine bağlanmıyor.');
  for(let j=i?1:0;j<clean.length;j++)coordinates.push(clean[j]);waypointIndices.push(coordinates.length-1);
 }
 const whole=compact(overview);if(whole.length!==coordinates.length||!whole.every((p,i)=>near(p,coordinates[i])))throw Error('OSRM etap geometrileri tam rota ile uyuşmuyor.');
 return validate({schema:SCHEMA,routing:metadata(OSRM),coordinates:whole,distanceMeters:r.distance,durationSeconds:r.duration,waypointIndices,segments:legs.map(l=>({distance:l.distance,duration:l.duration}))},pointCount);
}
function validElevation(v){return Number.isFinite(v)&&Math.abs(v)<10000;}
function hasElevation(r){return !!r?.coordinates?.length&&r.coordinates.every(a=>Array.isArray(a)&&validElevation(a[2]));}
function cacheKey(m,points){const coordinates=points.map(p=>p.coordinate||p);if(coordinates.length<2||!coordinates.every(coord))throw Error('Geçerli sıralı yol noktaları gerekli.');return JSON.stringify([providerIdentity(m),coordinates.map(p=>p.slice(0,2))]);}
function sameProvider(a,b){return providerIdentity(a)===providerIdentity(b);}
function assertPinned(base,result){if(base?.routing&&(!result?.routing||!sameProvider(base.routing,result.routing)))throw Error('Yol doğrulama sağlayıcısı ilk planla uyuşmuyor. Rotayı yeniden planlayın.');}
const heigitAdapter=Object.freeze({descriptor:ORS,needsKey:true,buildRequest(coordinates,key){return {url:ORS.endpoint,options:{method:'POST',headers:{Authorization:key,'Content-Type':'application/json'},body:JSON.stringify({coordinates,instructions:true,elevation:true})}};},normalize:fromORS});
const osrmAdapter=Object.freeze({descriptor:OSRM,needsKey:false,buildRequest(coordinates){const query=new URLSearchParams({overview:'full',geometries:'geojson',steps:'true',alternatives:'false',generate_hints:'false'});return {url:OSRM.endpoint+'/'+coordinates.map(p=>p.join(',')).join(';')+'?'+query,options:{method:'GET',referrerPolicy:'strict-origin-when-cross-origin'}};},normalize:fromOSRM});
// Shared across live routers (including the API settings test) in this page. No automatic retry.
let lastOSRM=-Infinity,osrmBusy=false;
// A future adapter implements descriptor, needsKey, buildRequest and normalize. The router never chooses a fallback by itself.
function createRouter({adapters=[heigitAdapter,osrmAdapter],fetcher,timeoutMs=TIMEOUT_MS}={}){
 const registry=new Map();for(const a of adapters){const m=metadata(a.descriptor);if(registry.has(m.providerId)||typeof a.buildRequest!=='function'||typeof a.normalize!=='function')throw Error('Geçersiz veya yinelenen rota adaptörü.');registry.set(m.providerId,a);}
 function adapter(id){const a=registry.get(id);if(!a)throw Error('Bu rota sağlayıcısı henüz etkin değil: '+id);return a;}
 function descriptor(id=DEFAULT){return metadata(adapter(id).descriptor);}
 async function route({providerId=DEFAULT,coordinates,apiKey='',signal}={}){
  const a=adapter(providerId),expected=descriptor(providerId);if(!Array.isArray(coordinates)||coordinates.length<2||!coordinates.every(coord))throw Error('Geçerli sıralı yol noktaları gerekli.');if(a.needsKey&&!apiKey)throw Error('Missing key');if(signal?.aborted)throw abortError();
  const limited=providerId==='osrm'&&!fetcher;if(limited&&(osrmBusy||Date.now()-lastOSRM<1100))throw Error('OSRM demo hız sınırı: Önceki isteğin tamamlanmasını ve en az 1,1 saniye geçmesini bekleyip tekrar deneyin.');
  const req=a.buildRequest(coordinates.map(c=>c.slice(0,2)),apiKey),controller=new AbortController(),abort=()=>controller.abort();let rejectAbort;const aborted=new Promise((_,reject)=>{rejectAbort=()=>reject(abortError());controller.signal.addEventListener('abort',rejectAbort,{once:true});});
  signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,timeoutMs);if(limited){lastOSRM=Date.now();osrmBusy=true;}
  try{const task=(async()=>{const f=fetcher||globalThis.fetch;const opts={...req.options,signal:controller.signal,credentials:'omit',cache:'no-store'},budget=!fetcher&&globalThis.TOSUNApiBudget?.shared;const response=await (budget?budget.request(providerId==='osrm'?'osrm':'heigit',req.url,opts):f(req.url,opts));if(!response.ok)throw Error('HTTP '+response.status);const data=JSON.parse(await response.text());const result=validate(await a.normalize(data,coordinates.length),coordinates.length);if(!sameProvider(expected,result.routing))throw Error('Rota yanıtı sağlayıcı kimliğiyle uyuşmuyor.');return result;})();return await Promise.race([task,aborted]);}
  finally{if(limited)osrmBusy=false;clearTimeout(timer);signal?.removeEventListener('abort',abort);controller.signal.removeEventListener('abort',rejectAbort);}
 }
 return {descriptor,needsKey:(id=DEFAULT)=>adapter(id).needsKey,route,list:()=>[...registry.keys()].map(descriptor)};
}
// Device/account-specific preferences. Only provider IDs are persisted, never keys or points.
const PREFERENCE_PREFIX='tosun_route_provider_b_v1_';
function preferences(raw){return {providerId:raw?.providerId==='osrm'?'osrm':'heigit',osrmElevation:raw?.osrmElevation==='none'?'none':'open-meteo'};}
function createPreferenceStore({storage,scope=()=>null}={}){const name=()=>{const id=scope();return typeof id==='string'&&id?PREFERENCE_PREFIX+encodeURIComponent(id):null;};return {load(){const k=name();try{return preferences(k&&storage?JSON.parse(storage.getItem(k)||'null'):null);}catch{return preferences(null);}},save(value){const k=name();if(!k||!storage)return false;try{storage.setItem(k,JSON.stringify(preferences(value)));return true;}catch{return false;}}};}
// Local advice, not a health check, not an automatic fallback. A road-only request stays road-only.
function recommend({selected='heigit',hasKey=false,osrmElevation='open-meteo',budget=null,now=Date.now()}={}){
 const wantTerrain=selected!=='osrm'||osrmElevation!=='none';
 const blocked=id=>Number(budget?.cooldowns?.[id]?.until)>now;
 const cap=budget?.limits||{},exhausted=['hour','day','month'].some(k=>Number.isFinite(cap[k])&&Number(budget?.[k])>=cap[k]);
 const meteoBlocked=blocked('open-meteo')||exhausted;
 const heigitReady=hasKey&&!blocked('heigit'),osrmRoadReady=!blocked('osrm'),osrmReady=osrmRoadReady&&(!wantTerrain||!meteoBlocked);
 const activeReady=selected==='osrm'?osrmReady:heigitReady;
 const suggested=activeReady?selected:selected==='heigit'?(osrmReady?'osrm':null):(heigitReady?'heigit':null);
 const issues=[];
 if(!hasKey)issues.push('HeiGIT anahtarı yok');else if(blocked('heigit'))issues.push('HeiGIT bekleme kilidi etkin');
 if(!osrmRoadReady)issues.push('OSRM bekleme kilidi etkin');
 if(meteoBlocked)issues.push('Open-Meteo ortak kota/bekleme engeli; rakım ve meteoroloji sınırlı');
 if(!meteoBlocked&&Number(budget?.minute)>=cap.minute)issues.push('Open-Meteo dakikalık bütçesi dolu; yeni rakım paketleri bekleyebilir');
 return {providerId:suggested,osrmElevation:wantTerrain?'open-meteo':'none',wantTerrain,heigitReady,osrmRoadReady,meteoBlocked,issues};
}
// Comparative metrics use the same pure energy model/options, without weather or charging.
// A missing elevation or invalid options cannot manufacture energy or SOC values.
function comparisonMetrics(route,{energyModel,options=null}={}){
 const out={distanceKm:route.distanceKm,durationMin:route.durationMin,ascent:null,descent:null,kwh:null,arrivalSoc:null,firstEmpty:null,firstReserve:null,energyAvailable:false};
 if(!hasElevation(route)||!energyModel)return out;
 const profile=energyModel.profile(route);if(!profile.elevation)return out;out.ascent=profile.ascent;out.descent=profile.descent;
 if(options)try{const n=energyModel.estimate(profile,options,[]).normal;Object.assign(out,{kwh:n.kwh,arrivalSoc:n.arrivalSoc,firstEmpty:n.firstEmpty,firstReserve:n.firstReserve,energyAvailable:true});}catch{}
 return out;
}
const defaultRouter=createRouter();return {SCHEMA,DEFAULT,ORS,OSRM,TIMEOUT_MS,metadata,providerIdentity,cacheKey,sameProvider,assertPinned,validElevation,hasElevation,validate,fromORS,fromOSRM,createRouter,heigitAdapter,osrmAdapter,defaultRouter,preferences,createPreferenceStore,recommend,comparisonMetrics};});
