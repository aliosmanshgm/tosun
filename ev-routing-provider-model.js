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
function fromORS(raw,pointCount,index=0){const f=raw?.features?.[index],p=f?.properties;if(f?.geometry?.type!=='LineString')throw Error('Rota yanıtında geçerli yol geometrisi bulunamadı.');return validate({schema:SCHEMA,routing:metadata(ORS),coordinates:f.geometry.coordinates,distanceMeters:p?.summary?.distance,durationSeconds:p?.summary?.duration,waypointIndices:p?.way_points,segments:p?.segments?.map(s=>({distance:s.distance,duration:s.duration}))},pointCount);}
// OSRM step geometries identify each ordered leg even on loops or revisited roads.
// A waypoint must never be located by a global nearest-point search.
function fromOSRM(raw,pointCount,index=0){
 if(raw?.code!=='Ok')throw Error('OSRM: '+(['NoRoute','NoSegment','TooBig','InvalidQuery','InvalidValue','InvalidOptions'].includes(raw?.code)?raw.code:'Geçersiz servis yanıtı')+'.');
 const r=raw.routes?.[index],w=raw.waypoints,legs=r?.legs,overview=r?.geometry?.coordinates;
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
const heigitAdapter=Object.freeze({descriptor:ORS,needsKey:true,buildRequest(coordinates,key,alternatives=0,discovery={}){return {url:ORS.endpoint,options:{method:'POST',headers:{Authorization:key,'Content-Type':'application/json'},body:JSON.stringify({coordinates,instructions:true,elevation:true,...(discovery.avoidFeatures?.length?{options:{avoid_features:discovery.avoidFeatures}}:{}),...(alternatives?{alternative_routes:{target_count:Math.min(3,alternatives+1),share_factor:.6,weight_factor:1.4}}:{})})}};},normalize:fromORS,normalizeMany:(data,n)=>normalizeMany(data,n,fromORS,'features')});
const osrmAdapter=Object.freeze({descriptor:OSRM,needsKey:false,buildRequest(coordinates,key,alternatives=0,discovery={}){const query=new URLSearchParams({overview:'full',geometries:'geojson',steps:'true',alternatives:alternatives?String(alternatives):'false',generate_hints:'false',...(discovery.probe?{continue_straight:'true'}:{})});return {url:OSRM.endpoint+'/'+coordinates.map(p=>p.join(',')).join(';')+'?'+query,options:{method:'GET',referrerPolicy:'strict-origin-when-cross-origin'}};},normalize:fromOSRM,normalizeMany:(data,n)=>normalizeMany(data,n,fromOSRM,'routes')});
// Validate every candidate independently; a malformed alternative cannot discard a valid main route.
function normalizeMany(data,n,normalize,field){const rows=data?.[field];if(!Array.isArray(rows)||!rows.length){normalize(data,n);throw Error('Rota adayı bulunamadı.');}const routes=[],rejected=[];for(let i=0;i<Math.min(rows.length,3);i++){try{routes.push({route:normalize(data,n,i),rank:i+1});}catch(e){rejected.push({rank:i+1,message:e.message});}}if(!routes.length)throw Error(rejected[0]?.message||'Geçerli rota adayı yok.');return {routes,rejected};}
// Geometry similarity is a heuristic, not a road-ID or turn-by-turn match. Compare both directions.
const RADIUS=6371000,rad=v=>v*Math.PI/180;
function air(a,b){const h=Math.sin(rad(b[1]-a[1])/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(rad(b[0]-a[0])/2)**2;return 2*RADIUS*Math.asin(Math.sqrt(Math.min(1,h)));}
function geometrySamples(coords){const lengths=[0];for(let i=1;i<coords.length;i++)lengths.push(lengths.at(-1)+air(coords[i-1],coords[i]));const total=lengths.at(-1),step=Math.max(100,total/7999),out=[];let j=1;for(let d=0;d<total;d+=step){while(j<coords.length-1&&lengths[j]<d)j++;const t=lengths[j]===lengths[j-1]?0:(d-lengths[j-1])/(lengths[j]-lengths[j-1]);out.push([coords[j-1][0]+t*(coords[j][0]-coords[j-1][0]),coords[j-1][1]+t*(coords[j][1]-coords[j-1][1])]);}out.push(coords.at(-1).slice(0,2));return {out,step,total};}
function geometrySimilarity(a,b){const A=geometrySamples(a.coordinates),B=geometrySamples(b.coordinates),tol=Math.max(180,Math.max(A.step,B.step)*.8);const lat=(a.coordinates[0][1]+b.coordinates[0][1])/2,c=Math.max(.05,Math.cos(rad(lat))),xy=p=>[rad(p[0])*RADIUS*c,rad(p[1])*RADIUS];function covered(src,target){const grid=new Map(),bucket=(x,y)=>Math.floor(x/tol)+','+Math.floor(y/tol);for(const p of target){const [x,y]=xy(p),k=bucket(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);}let hit=0;for(const p of src){const [x,y]=xy(p);let found=false;for(let i=-1;i<=1&&!found;i++)for(let j=-1;j<=1&&!found;j++)for(const q of grid.get(bucket(x+i*tol,y+j*tol))||[])if(air(p,q)<=tol){found=true;break;}if(found)hit++;}return hit/src.length;}const ab=covered(A.out,B.out),ba=covered(B.out,A.out),delta=Math.abs(A.total-B.total)/Math.max(A.total,B.total,1);return {overlap:Math.min(ab,ba),a:ab,b:ba,distanceDelta:delta,duplicate:Math.min(ab,ba)>=.97&&delta<=.03};}
function similarity(a,b){const all=geometrySimilarity(a,b);if(!all.duplicate)return all;const indices=r=>r.waypointIndices|| (r.legs?.length?[r.legs[0].from,...r.legs.map(l=>l.to)]:null),ai=indices(a),bi=indices(b);if(ai&&bi&&ai.length===bi.length&&ai.length>2){for(let i=1;i<ai.length;i++){const leg=geometrySimilarity({coordinates:a.coordinates.slice(ai[i-1],ai[i]+1)},{coordinates:b.coordinates.slice(bi[i-1],bi[i]+1)});if(!leg.duplicate)return {...all,duplicate:false,legMismatch:i};}}return all;}
function distinctCandidates(rows,max=3){const result=[];for(const row of rows.slice().sort((a,b)=>a.route.durationSeconds-b.route.durationSeconds||a.route.distanceMeters-b.route.distanceMeters)){const same=result.find(x=>similarity(x.route,row.route).duplicate);if(same){same.sources.push({providerId:row.route.routing.providerId,rank:row.rank});continue;}result.push({...row,sources:[{providerId:row.route.routing.providerId,rank:row.rank}]});}return {candidates:result.slice(0,max),duplicates:rows.length-result.length,omitted:Math.max(0,result.length-max)};}
// ORS alternatives are restricted to two endpoints and <=100 km by hosted service. Only use
// when a validated primary route establishes <=90 km headroom; no speculative extra requests.
function orsAlternativeEligible(points,primary){return points.length===2&&primary?.routing?.providerId==='heigit'&&primary.distanceMeters<=90000;}
// Shared across live routers (including the API settings test) in this page. No automatic retry.
let lastOSRM=-Infinity,osrmBusy=false;
// A future adapter implements descriptor, needsKey, buildRequest and normalize. The router never chooses a fallback by itself.
// c3-r1: bounded discovery. Probes are routing constraints, never user visit/charge events.
const DISCOVERY_MAX=4,DISCOVERY_MIN_LEG=60000;
function discoverySettings(raw={}){const mode=['native','smart','manual'].includes(raw.mode)?raw.mode:'smart',target=Number(raw.target),extra=Number(raw.extra);if(![2,3].includes(target)||!Number.isInteger(extra)||extra<5||extra>50)throw Error('Alternatif hedefi 2/3, ilave mesafe %5–50 olmalı.');return {mode,target,extra};}
function pathMeasure(coords){const lengths=[0];for(let i=1;i<coords.length;i++)lengths.push(lengths.at(-1)+air(coords[i-1],coords[i]));return {coords,lengths,total:lengths.at(-1)};}
function atDistance(p,d){d=Math.max(0,Math.min(p.total,d));let l=0,h=p.lengths.length-1;while(l+1<h){const m=(l+h)>>1;if(p.lengths[m]<=d)l=m;else h=m;}const a=p.coords[l],b=p.coords[h],t=p.lengths[h]>p.lengths[l]?(d-p.lengths[l])/(p.lengths[h]-p.lengths[l]):0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
function discoveryProbes(base){validate(base);const legs=base.segments.map((s,i)=>({leg:i,path:pathMeasure(base.coordinates.slice(base.waypointIndices[i],base.waypointIndices[i+1]+1)),distance:s.distance})).filter(x=>x.distance>=DISCOVERY_MIN_LEG&&x.path.total>=DISCOVERY_MIN_LEG*.8).sort((a,b)=>b.distance-a.distance||a.leg-b.leg);const out=[];for(const [fraction,side] of [[.5,1],[.5,-1],[.33,1],[.67,-1],[.33,-1],[.67,1]]){for(const {leg,path,distance} of legs.slice(0,2)){const d=path.total*fraction,p=atDistance(path,d),a=atDistance(path,d-5000),b=atDistance(path,d+5000),c=Math.cos(rad(p[1])),dx=(b[0]-a[0])*c,dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-7||c<.2)continue;const offset=Math.min(45000,Math.max(10000,distance*.09)),deg=offset/RADIUS*180/Math.PI,q=[+(p[0]-side*dy/len*deg/c).toFixed(6),+(p[1]+side*dx/len*deg).toFixed(6)];if(!coord(q)||out.some(x=>air(x.coordinate,q)<3000))continue;out.push({leg,coordinate:q,manual:false});}}return out.slice(0,DISCOVERY_MAX);}
function insertDiscoveryProbe(coordinates,probe){if(!Array.isArray(coordinates)||coordinates.length<2||!coordinates.every(coord)||!coord(probe?.coordinate)||!Number.isInteger(probe.leg)||probe.leg<0||probe.leg>=coordinates.length-1)throw Error('Geçerli keşif noktası ve etap seçin.');if(coordinates.some(p=>air(p,probe.coordinate)<300))throw Error('Keşif noktası mevcut bir durağa çok yakın.');return [...coordinates.slice(0,probe.leg+1),probe.coordinate.slice(0,2),...coordinates.slice(probe.leg+1)];}
function collapseDiscoveryProbe(raw,coordinates,probe){const expanded=insertDiscoveryProbe(coordinates,probe),r=validate(raw,expanded.length),at=probe.leg+1,w=r.waypointIndices,k=w[at],actual=r.coordinates[k].slice(0,2),snap=air(probe.coordinate,actual);if(snap>(probe.manual?300:2000))throw Error('Keşif noktası uygun yola yeterince yakın eşlenmedi.');for(let i=0;i<expanded.length;i++)if(i!==at&&air(expanded[i],r.coordinates[w[i]])>300)throw Error('Zorunlu durak 300 metreden uzağa eşlendi.');const path=pathMeasure(r.coordinates),center=path.lengths[k];let reversals=0;for(const d of [300,600,1200,2400])if(center-path.lengths[w[at-1]]>=d&&path.lengths[w[at+1]]-center>=d&&air(atDistance(path,center-d),atDistance(path,center+d))<Math.max(90,d*.32))reversals++;if(reversals>=2)throw Error('Keşif noktasında belirgin geri dönüş/saplama oluştu.');const parts=r.segments.slice(),a=parts[at-1],b=parts[at];parts.splice(at-1,2,{distance:a.distance+b.distance,duration:a.duration+b.duration});const result={...r,waypointIndices:w.filter((_,i)=>i!==at),segments:parts};return {route:validate(result,coordinates.length),anchor:{leg:probe.leg,coordinate:actual,requested:probe.coordinate.slice(0,2),snapMeters:Math.round(snap),manual:!!probe.manual}};}
function discoveryRejection(candidate,base,existing,extra){validate(candidate,base.waypointIndices.length);if(candidate.distanceMeters>base.distanceMeters*(1+extra/100)+1) return 'İlave mesafe sınırı aşıldı.';if(candidate.durationSeconds>base.durationSeconds*1.5+1)return 'Sürüş süresi ana rotadan %50 fazla.';for(const r of existing){const sim=similarity(r,candidate);if(sim.duplicate)return 'Mevcut güzergâhla benzer.';const a=pathMeasure(r.coordinates).total,b=pathMeasure(candidate.coordinates).total,minimum=Math.min(1000,Math.min(a,b)*.15);if((1-sim.a)*a<Math.max(minimum,a*.03)||(1-sim.b)*b<Math.max(minimum,b*.03))return 'Her iki yönde anlamlı farklı yol kesimi bulunamadı.';}return null;}

function createRouter({adapters=[heigitAdapter,osrmAdapter],fetcher,timeoutMs=TIMEOUT_MS}={}){
 const registry=new Map();for(const a of adapters){const m=metadata(a.descriptor);if(registry.has(m.providerId)||typeof a.buildRequest!=='function'||typeof a.normalize!=='function')throw Error('Geçersiz veya yinelenen rota adaptörü.');registry.set(m.providerId,a);}
 function adapter(id){const a=registry.get(id);if(!a)throw Error('Bu rota sağlayıcısı henüz etkin değil: '+id);return a;}
 function descriptor(id=DEFAULT){return metadata(adapter(id).descriptor);}
 async function requestRoute({providerId=DEFAULT,coordinates,apiKey='',signal,alternatives=0,many=false,avoidFeatures=[],probe=false}={}){
  const a=adapter(providerId),expected=descriptor(providerId);if(!Array.isArray(coordinates)||coordinates.length<2||!coordinates.every(coord))throw Error('Geçerli sıralı yol noktaları gerekli.');if(a.needsKey&&!apiKey)throw Error('Missing key');if(!Array.isArray(avoidFeatures)||avoidFeatures.some(x=>!['tollways','highways'].includes(x))||avoidFeatures.length&&(providerId!=='heigit'||alternatives))throw Error('Desteklenmeyen keşif yol tercihi.');if(signal?.aborted)throw abortError();
  const limited=providerId==='osrm'&&!fetcher;if(limited&&(osrmBusy||Date.now()-lastOSRM<1100))throw Error('OSRM demo hız sınırı: Önceki isteğin tamamlanmasını ve en az 1,1 saniye geçmesini bekleyip tekrar deneyin.');
  const req=a.buildRequest(coordinates.map(c=>c.slice(0,2)),apiKey,alternatives,{avoidFeatures,probe:!!probe}),controller=new AbortController(),abort=()=>controller.abort();let rejectAbort;const aborted=new Promise((_,reject)=>{rejectAbort=()=>reject(abortError());controller.signal.addEventListener('abort',rejectAbort,{once:true});});
  signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,timeoutMs);if(limited){lastOSRM=Date.now();osrmBusy=true;}
  try{const task=(async()=>{const f=fetcher||globalThis.fetch;const opts={...req.options,signal:controller.signal,credentials:'omit',cache:'no-store'},budget=!fetcher&&globalThis.TOSUNApiBudget?.shared;const response=await (budget?budget.request(providerId==='osrm'?'osrm':'heigit',req.url,opts):f(req.url,opts));if(!response.ok)throw Error('HTTP '+response.status);const data=JSON.parse(await response.text());const check=r=>{validate(r,coordinates.length);if(!sameProvider(expected,r.routing))throw Error('Rota yanıtı sağlayıcı kimliğiyle uyuşmuyor.');return r;};if(many){const group=a.normalizeMany?await a.normalizeMany(data,coordinates.length):{routes:[{route:await a.normalize(data,coordinates.length),rank:1}],rejected:[]};group.routes.forEach(x=>check(x.route));return group;}return check(await a.normalize(data,coordinates.length));})();return await Promise.race([task,aborted]);}
  finally{if(limited)osrmBusy=false;clearTimeout(timer);signal?.removeEventListener('abort',abort);controller.signal.removeEventListener('abort',rejectAbort);}
 }
 return {descriptor,needsKey:(id=DEFAULT)=>adapter(id).needsKey,route:args=>requestRoute({...args,alternatives:0,many:false}),routes:args=>requestRoute({...args,alternatives:Math.max(0,Math.min(2,Number.isInteger(args?.alternatives)?args.alternatives:0)),many:true}),list:()=>[...registry.keys()].map(descriptor)};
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
const defaultRouter=createRouter();return {SCHEMA,DEFAULT,ORS,OSRM,TIMEOUT_MS,metadata,providerIdentity,cacheKey,sameProvider,assertPinned,validElevation,hasElevation,validate,fromORS,fromOSRM,createRouter,heigitAdapter,osrmAdapter,defaultRouter,preferences,createPreferenceStore,recommend,comparisonMetrics,similarity,distinctCandidates,orsAlternativeEligible,DISCOVERY_MAX,DISCOVERY_MIN_LEG,discoverySettings,discoveryProbes,insertDiscoveryProbe,collapseDiscoveryProbe,discoveryRejection};});
