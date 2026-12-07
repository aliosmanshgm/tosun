/* TOSUN v0.25.0b2 - provider-independent road contract. No storage, UI or automatic fallback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNRoutingProvider=api;})(globalThis,function(){'use strict';
const SCHEMA='tosun-road-v1',DEFAULT='heigit',TIMEOUT_MS=25000;
const ORS=Object.freeze({providerId:DEFAULT,endpoint:'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson',profile:'driving-car',source:'OpenRouteService',elevationSource:'HeiGIT'});
const OSRM=Object.freeze({providerId:'osrm',endpoint:'https://router.project-osrm.org/route/v1/driving',profile:'driving',source:'OSRM',elevationSource:null});
const TOMTOM=Object.freeze({providerId:'tomtom',endpoint:'https://api.tomtom.com/maps/orbis/routing/routes/calculate',profile:'car-fast-historical-v3',source:'TomTom Orbis v3',elevationSource:null});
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
// OSRM step geometry gives the ordered leg boundaries, including repeated visits.
// A waypoint is never found by a global nearest-point search. Keep full overview
// authoritative and only reconcile small numerical differences, not road choices.
const OSRM_BOUNDARY_TOL_M=2;
function osrmLegError(code,i,n,detail,extra={}){return Object.assign(Error(`OSRM etap ${i+1}/${n}: ${detail}`),{code,legIndex:i,legCount:n,...extra});}
function fromOSRM(raw,pointCount,index=0){
 if(raw?.code!=='Ok')throw Error('OSRM: '+(['NoRoute','NoSegment','TooBig','InvalidQuery','InvalidValue','InvalidOptions'].includes(raw?.code)?raw.code:'Geçersiz servis yanıtı')+'.');
 const r=raw.routes?.[index],w=raw.waypoints,legs=r?.legs,overview=r?.geometry?.coordinates;
 if(r?.geometry?.type!=='LineString'||!Array.isArray(overview)||overview.length<2||!overview.every(coord)||!Array.isArray(w)||w.length<2||(pointCount!=null&&w.length!==pointCount)||!w.every(x=>coord(x?.location))||!Array.isArray(legs)||legs.length!==w.length-1)throw Error('OSRM yol geometrisi veya etap bilgileri eksik.');
 const near=(a,b)=>Math.abs(a[0]-b[0])<=1e-6+1e-12&&Math.abs(a[1]-b[1])<=1e-6+1e-12;
 const close=(a,b)=>air(a,b)<=OSRM_BOUNDARY_TOL_M;
 const identical=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const compact=arr=>arr.reduce((out,p)=>{if(!out.length||!identical(out.at(-1),p))out.push(p.slice(0,2));return out;},[]);
 const whole=compact(overview),coordinates=[],waypointIndices=[0],boundaries=new Set([0]);
 // Locate ordered boundaries by the count of vertices from consecutive steps.
 // Only step joins/leg boundaries may use the metre tolerance. Interior geometry
 // still must match the full unsimplified overview.
 for(const [i,leg] of legs.entries()){
  const fail=(code,detail,extra)=>osrmLegError(code,i,legs.length,detail,extra);
  const zeroMetrics=Number.isFinite(leg?.distance)&&leg.distance>=0&&leg.distance<=OSRM_BOUNDARY_TOL_M&&Number.isFinite(leg.duration)&&leg.duration>=0&&leg.duration<=10;
  if(!Array.isArray(leg?.steps)||!leg.steps.length){const collapsed=Array.isArray(leg?.steps)&&zeroMetrics&&close(w[i].location,w[i+1].location);throw fail(collapsed?'OSRM_COLLAPSED_LEG':'OSRM_STEPS_MISSING',collapsed?`boş etap; iki yol eşlemesi ${air(w[i].location,w[i+1].location).toFixed(2)} m uzaklıkta (${leg.distance} m, ${leg.duration} sn).`:'etap adımları eksik.',{collapsed});}
  const points=[],joins=new Set([0]);
  for(const [j,step] of leg.steps.entries()){
   const g=step?.geometry,rawPoints=g?.coordinates;if(g?.type!=='LineString'||!Array.isArray(rawPoints)||!rawPoints.length||!rawPoints.every(coord))throw fail('OSRM_STEP_GEOMETRY',`adım ${j+1} geometrisi geçersiz.`);const c=compact(rawPoints);
   if(points.length&&!close(points.at(-1),c[0]))throw fail('OSRM_STEP_JOIN',`adım ${j+1} bağlantı farkı ${air(points.at(-1),c[0]).toFixed(1)} m (sınır ${OSRM_BOUNDARY_TOL_M} m).`);
   if(points.length)joins.add(points.length-1);
   for(let k=points.length?1:0;k<c.length;k++){const p=c[k].slice(0,2);if(!points.length||!identical(points.at(-1),p))points.push(p);}
  }
  const clean=points,startGap=air(clean[0],w[i].location),endGap=air(clean.at(-1),w[i+1].location);
  // A genuinely collapsed leg can be retried only by dropping an optional
  // automatic lock point. Never silently erase real events or discovery pins.
  if(clean.length<2||!positive(leg.distance)||!positive(leg.duration)){
   const collapsed=zeroMetrics&&clean.every(p=>close(p,clean[0]))&&startGap<=OSRM_BOUNDARY_TOL_M&&endGap<=OSRM_BOUNDARY_TOL_M&&close(w[i].location,w[i+1].location);
   throw fail(collapsed?'OSRM_COLLAPSED_LEG':'OSRM_INVALID_LEG',`boş/geçersiz etap (${clean.length} geometri noktası, ${leg.distance} m, ${leg.duration} sn). Başlangıç farkı ${startGap.toFixed(2)} m, bitiş farkı ${endGap.toFixed(2)} m.`,{collapsed});
  }
  if(startGap>OSRM_BOUNDARY_TOL_M||endGap>OSRM_BOUNDARY_TOL_M)throw fail('OSRM_LEG_BOUNDARY',`durakla etap sınırı uyuşmuyor. Başlangıç farkı ${startGap.toFixed(2)} m, bitiş farkı ${endGap.toFixed(2)} m (sınır ${OSRM_BOUNDARY_TOL_M} m).`);
  if(coordinates.length&&!close(coordinates.at(-1),clean[0]))throw fail('OSRM_LEG_JOIN',`önceki etap bağlantı farkı ${air(coordinates.at(-1),clean[0]).toFixed(2)} m.`);
  const offset=i?coordinates.length-1:0;
  for(const j of joins)boundaries.add(offset+j);
  for(let j=i?1:0;j<clean.length;j++)coordinates.push(clean[j]);
  waypointIndices.push(coordinates.length-1);boundaries.add(coordinates.length-1);
 }
 if(whole.length!==coordinates.length)throw Error(`OSRM etap geometrileri tam rota ile uyuşmuyor (tam rota ${whole.length}, etaplar ${coordinates.length} nokta).`);
 for(let i=0;i<whole.length;i++)if(!(boundaries.has(i)?close(whole[i],coordinates[i]):near(whole[i],coordinates[i])))throw Error(`OSRM etap geometrileri tam rota ile uyuşmuyor (geometri noktası ${i+1}, fark ${air(whole[i],coordinates[i]).toFixed(2)} m).`);
 // Check the actual authoritative overview against each declared snapped stop,
 // not just the reconstructed step boundary (avoid accumulated tolerances).
 for(let i=0;i<waypointIndices.length;i++){const gap=air(whole[waypointIndices[i]],w[i].location);if(gap>OSRM_BOUNDARY_TOL_M)throw osrmLegError('OSRM_LEG_BOUNDARY',Math.max(0,i-1),legs.length,`tam rota ile durak ${i+1} farkı ${gap.toFixed(2)} m (sınır ${OSRM_BOUNDARY_TOL_M} m).`);}
 return validate({schema:SCHEMA,routing:metadata(OSRM),coordinates:whole,distanceMeters:r.distance,durationSeconds:r.duration,waypointIndices,segments:legs.map(l=>({distance:l.distance,duration:l.duration}))},pointCount);
}
// Orbis traffic is a snapshot, not a live navigation feed. All values are optional
// unless they are necessary to normalize the road. No API keys or event IDs retained.
const TOMTOM_TRAFFIC_TTL=Object.freeze({live:5*60000,historical:60*60000});
function tomtomOptions(raw={},pointCount,now=Date.now()){
 const mode=raw.mode??'historical',departure=raw.departureDateTime??'now';
 if(!['historical','live'].includes(mode))throw Error('TomTom trafik modu geçersiz.');
 let departureDateTime='now';if(departure!=='now'){const ms=typeof departure==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(departure)?Date.parse(departure):NaN;if(!Number.isFinite(ms)||ms<Math.floor(now/60000)*60000||ms>now+15*86400000)throw Error('TomTom hareket zamanı bugün ile önümüzdeki 15 gün arasında olmalı.');departureDateTime=new Date(ms).toISOString();}
 const pauses=raw.pauseSeconds??Array(Math.max(0,pointCount-1)).fill(0);
 if(!Array.isArray(pauses)||pauses.length!==pointCount-1||pauses.some(x=>!Number.isInteger(x)||x<0||x>172800)||pauses.at(-1)!==0)throw Error('TomTom sıralı durak süreleri geçersiz.');
 return {mode,departureDateTime,pauseSeconds:pauses.slice()};
}
function trafficTTL(road){const t=road?.traffic;return t? t.mode==='live'?TOMTOM_TRAFFIC_TTL.live:t.departureRequest==='now'?15*60000:TOMTOM_TRAFFIC_TTL.historical:60*60000;}
const trafficClock=v=>typeof v==='string'&&/(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v))?Date.parse(v):null;
const trafficNumber=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max?v:null;
const trafficCategories=new Set(['accident','brokenDownVehicle','dangerousConditions','flooding','fog','ice','jam','laneClosed','rain','roadClosed','roadWorks','wind','unknown']);
function trafficMetadata(r,options,queriedAt,driveSeconds){
 const summary=r.summary,legs=r.legs,pauses=options.pauseSeconds,totalPause=pauses.reduce((a,b)=>a+b,0),departureMs=trafficClock(summary.departureDateTime),arrivalMs=trafficClock(summary.arrivalDateTime);
 // Service times may be rounded. Verify clocks separately from the drive sum.
 const scheduleKnown=legs.every(l=>trafficClock(l.summary.departureDateTime)!==null&&trafficClock(l.summary.arrivalDateTime)!==null)&&departureMs!==null&&arrivalMs!==null;
 const scheduleMatches=scheduleKnown&&Math.abs(departureMs-trafficClock(legs[0].summary.departureDateTime))<=3000&&Math.abs(arrivalMs-trafficClock(legs.at(-1).summary.arrivalDateTime))<=3000&&legs.every((l,i)=>Math.abs((trafficClock(l.summary.arrivalDateTime)-trafficClock(l.summary.departureDateTime))/1000-l.summary.travelDurationInSeconds)<=3&&(i===0||Math.abs((trafficClock(l.summary.departureDateTime)-trafficClock(legs[i-1].summary.arrivalDateTime))/1000-pauses[i-1])<=3));
 const validDeparture=options.departureDateTime==='now'||departureMs===null||Math.abs(departureMs-Date.parse(options.departureDateTime))<=60000;
 if(!validDeparture)throw Error('TomTom yanıtının hareket zamanı istekle uyuşmuyor.');
 const sections=Array.isArray(r.sections?.traffic)?r.sections.traffic:null,incidentCounts={};let invalidSections=0;
 if(sections)for(const section of sections){if(!section||!Number.isInteger(section.startPathIndex)||!Number.isInteger(section.endPathIndex)||section.startPathIndex<0||section.endPathIndex<section.startPathIndex||section.endPathIndex>=legs.reduce((n,l)=>n+l.path.coordinates.length,0)){invalidSections++;continue;}const kind=trafficCategories.has(section.iconCategory)?section.iconCategory:'unknown';incidentCounts[kind]=(incidentCounts[kind]||0)+1;}
 return {mode:options.mode,departureRequest:options.departureDateTime,queriedAt,departureMs,arrivalMs,delaySeconds:options.mode==='live'?trafficNumber(summary.trafficDelayDurationInSeconds,driveSeconds):null,affectedMeters:options.mode==='live'?trafficNumber(summary.trafficLengthInMeters,summary.lengthInMeters):null,incidentCounts:sections?incidentCounts:null,invalidSections,requestedPauseSeconds:totalPause,serviceDurationSeconds:summary.travelDurationInSeconds,scheduleStatus:scheduleKnown?(scheduleMatches?'matched':'mismatch'):'unknown'};
}
// Orbis v3 returns ordered GeoJSON leg paths; no global nearest-point lookup.
function fromTomTom(raw,pointCount,index=0,request={},queriedAt=Date.now()){
 const r=raw?.routes?.[index],legs=r?.legs,summary=r?.summary;
 if(!Array.isArray(legs)||!legs.length||(pointCount!=null&&legs.length!==pointCount-1))throw Error('TomTom: sıralı etap bilgileri eksik.');
 const options=tomtomOptions(request,legs.length+1,queriedAt),coordinates=[],waypointIndices=[0],segments=[];
 for(const [i,l] of legs.entries()){
  const c=l?.path?.coordinates,m=l?.summary;
  if(l?.path?.type!=='LineString'||!Array.isArray(c)||c.length<2||!c.every(coord)||!positive(m?.lengthInMeters)||!positive(m?.travelDurationInSeconds))throw Error(`TomTom: etap ${i+1} geometrisi veya özeti geçersiz.`);
  if(m.originalWaypointIndexAtEndOfLeg!=null&&(i===legs.length-1||m.originalWaypointIndexAtEndOfLeg!==i))throw Error(`TomTom: etap ${i+1} durak sırası uyuşmuyor.`);
  if(i&&air(coordinates.at(-1),c[0])>2)throw Error(`TomTom: etap ${i+1} bağlantısı 2 m sınırını aşıyor.`);
  for(const p of c.slice(i?1:0)){if(!coordinates.length||p[0]!==coordinates.at(-1)[0]||p[1]!==coordinates.at(-1)[1])coordinates.push(p.slice(0,2));}
  if(coordinates.length-1<=waypointIndices.at(-1))throw Error(`TomTom: etap ${i+1} boş.`);
  waypointIndices.push(coordinates.length-1);segments.push({distance:m.lengthInMeters,duration:m.travelDurationInSeconds});
 }
 const drive=segments.reduce((n,l)=>n+l.duration,0),wait=options.pauseSeconds.reduce((n,v)=>n+v,0),reported=summary?.travelDurationInSeconds;
 // Route summary can be driving-only or elapsed including supplied pauses;
 // only accept a coherent sum. TOSUN always adds its own stop durations once.
 if(!positive(reported)||Math.min(Math.abs(reported-drive),Math.abs(reported-drive-wait))>Math.max(30,drive*.005))throw Error('TomTom etap süreleri rota özetiyle uyuşmuyor.');
 const traffic=trafficMetadata(r,options,queriedAt,drive);
 if(traffic.scheduleStatus==='mismatch'&&wait>0)throw Error('TomTom etap saatleri gönderilen mola süreleriyle uyuşmuyor.');
 return validate({schema:SCHEMA,routing:metadata(TOMTOM),coordinates,waypointIndices,segments,distanceMeters:summary?.lengthInMeters,durationSeconds:drive,traffic},pointCount);
}
function validElevation(v){return Number.isFinite(v)&&Math.abs(v)<10000;}
function hasElevation(r){return !!r?.coordinates?.length&&r.coordinates.every(a=>Array.isArray(a)&&validElevation(a[2]));}
function cacheKey(m,points){const coordinates=points.map(p=>p.coordinate||p);if(coordinates.length<2||!coordinates.every(coord))throw Error('Geçerli sıralı yol noktaları gerekli.');return JSON.stringify([providerIdentity(m),coordinates.map(p=>p.slice(0,2))]);}
function sameProvider(a,b){return providerIdentity(a)===providerIdentity(b);}
function assertPinned(base,result){if(base?.routing&&(!result?.routing||!sameProvider(base.routing,result.routing)))throw Error('Yol doğrulama sağlayıcısı ilk planla uyuşmuyor. Rotayı yeniden planlayın.');}
const heigitAdapter=Object.freeze({descriptor:ORS,needsKey:true,buildRequest(coordinates,key,alternatives=0,discovery={}){return {url:ORS.endpoint,options:{method:'POST',headers:{Authorization:key,'Content-Type':'application/json'},body:JSON.stringify({coordinates,instructions:true,elevation:true,...(discovery.avoidFeatures?.length?{options:{avoid_features:discovery.avoidFeatures}}:{}),...(alternatives?{alternative_routes:{target_count:Math.min(3,alternatives+1),share_factor:.6,weight_factor:1.4}}:{})})}};},normalize:fromORS,normalizeMany:(data,n)=>normalizeMany(data,n,fromORS,'features')});
const osrmAdapter=Object.freeze({descriptor:OSRM,needsKey:false,buildRequest(coordinates,key,alternatives=0,discovery={}){const query=new URLSearchParams({overview:'full',geometries:'geojson',steps:'true',alternatives:alternatives?String(alternatives):'false',generate_hints:'false',...(discovery.probe?{continue_straight:'true'}:{})});return {url:OSRM.endpoint+'/'+coordinates.map(p=>p.join(',')).join(';')+'?'+query,options:{method:'GET',referrerPolicy:'strict-origin-when-cross-origin'}};},normalize:fromOSRM,normalizeMany:(data,n)=>normalizeMany(data,n,fromOSRM,'routes')});
const tomtomAdapter=Object.freeze({descriptor:TOMTOM,needsKey:true,buildRequest(coordinates,key,alternatives=0,discovery={}){
 const point=coordinate=>({type:'Point',coordinates:coordinate});const routePlanningLocations={origin:point(coordinates[0]),destination:point(coordinates.at(-1)),...(coordinates.length>2?{waypoints:{type:'MultiPoint',coordinates:coordinates.slice(1,-1)}}:{})};
 const traffic=tomtomOptions(discovery.tomtom,coordinates.length,discovery.queriedAt??Date.now());const body={routePlanningLocations,vehicleEngineType:'electric',routeType:'fast',traffic:traffic.mode,departureDateTime:traffic.departureDateTime,...(traffic.pauseSeconds.some(Boolean)?{legs:traffic.pauseSeconds.map(p=>p?{routeStop:{pauseDurationInSeconds:p}}:{})}:{}),maxPathAlternativeRoutes:alternatives,...(discovery.avoidFeatures?.length?{avoids:discovery.avoidFeatures.map(x=>x==='tollways'?'tollRoads':'motorways')}:{})};
 return {url:TOMTOM.endpoint,options:{method:'POST',headers:{'TomTom-Api-Key':key,'TomTom-Api-Version':'3','Attributes':'routes.summary,routes.legs.summary,routes.legs.path,routes.sections.traffic','Content-Type':'application/json'},body:JSON.stringify(body),referrerPolicy:'strict-origin-when-cross-origin'}};
 },normalize:fromTomTom,normalizeMany:(data,n,opts,at)=>normalizeMany(data,n,(raw,count,index)=>fromTomTom(raw,count,index,opts,at),'routes')});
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
function collapseDiscoveryProbe(raw,coordinates,probe){const expanded=insertDiscoveryProbe(coordinates,probe),r=validate(raw,expanded.length),at=probe.leg+1,w=r.waypointIndices,k=w[at],actual=r.coordinates[k].slice(0,2),snap=air(probe.coordinate,actual);if(snap>(probe.manual?300:2000))throw Error('Keşif noktası uygun yola yeterince yakın eşlenmedi.');for(let i=0;i<expanded.length;i++)if(i!==at&&air(expanded[i],r.coordinates[w[i]])>300)throw Error('Zorunlu durak 300 metreden uzağa eşlendi.');const path=pathMeasure(r.coordinates),center=path.lengths[k];let reversals=0;for(const d of [300,600,1200,2400])if(center-path.lengths[w[at-1]]>=d&&path.lengths[w[at+1]]-center>=d&&air(atDistance(path,center-d),atDistance(path,center+d))<Math.max(90,d*.32))reversals++;if(reversals>=2)throw Error('Keşif noktasında belirgin geri dönüş/saplama oluştu.');const parts=r.segments.slice(),a=parts[at-1],b=parts[at];parts.splice(at-1,2,{distance:a.distance+b.distance,duration:a.duration+b.duration});const result={...r,waypointIndices:w.filter((_,i)=>i!==at),segments:parts};return {route:validate(result,coordinates.length),anchor:{leg:probe.leg,coordinate:actual,requested:probe.coordinate.slice(0,2),snapMeters:Math.round(snap),manual:!!probe.manual,alongFraction:(center-path.lengths[w[at-1]])/(path.lengths[w[at+1]]-path.lengths[w[at-1]])}};}
function discoveryRejection(candidate,base,existing,extra){validate(candidate,base.waypointIndices.length);if(candidate.distanceMeters>base.distanceMeters*(1+extra/100)+1) return 'İlave mesafe sınırı aşıldı.';if(candidate.durationSeconds>base.durationSeconds*1.5+1)return 'Sürüş süresi ana rotadan %50 fazla.';for(const r of existing){const sim=similarity(r,candidate);if(sim.duplicate)return 'Mevcut güzergâhla benzer.';const a=pathMeasure(r.coordinates).total,b=pathMeasure(candidate.coordinates).total,minimum=Math.min(1000,Math.min(a,b)*.15);if((1-sim.a)*a<Math.max(minimum,a*.03)||(1-sim.b)*b<Math.max(minimum,b*.03))return 'Her iki yönde anlamlı farklı yol kesimi bulunamadı.';}return null;}

// c4: route-lock controls use distance along the selected road, not global nearest snapping.
// The selected road is never replaced by a failed response. Synthetic controls are not stops.
const LOCK_MAX_POINTS=48,LOCK_ATTEMPTS=2;
function lockReference(base){
 const path=pathMeasure(base.coordinates);if(!(path.total>0)||!positive(base.distanceKm)||!base.legs?.length)throw Error('Sabitleme için geçerli etap geometrisi gerekli.');
 const atKm=km=>{if(!Number.isFinite(km)||km<-.001||km>base.distanceKm+.001)throw Error('Durak kilometresi seçili yol ile uyuşmuyor.');const l=base.legs.find(x=>km<=x.endKm+1e-7)||base.legs.at(-1);return path.lengths[l.from]+Math.max(0,Math.min(1,(km-l.startKm)/l.distanceKm))*(path.lengths[l.to]-path.lengths[l.from]);};
 return {path,atKm};
}
function lockNearest(path,coordinate,from,to){let best=Infinity,position=null;const cos=Math.max(.05,Math.cos(rad(coordinate[1])));for(let i=from+1;i<=to;i++){const a=path.coords[i-1],b=path.coords[i],dx=(b[0]-a[0])*cos,dy=b[1]-a[1],px=(coordinate[0]-a[0])*cos,py=coordinate[1]-a[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1))),q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],d=air(q,coordinate);if(d<best){best=d;position=path.lengths[i-1]+t*(path.lengths[i]-path.lengths[i-1]);}}return {position,distance:best};}
function makeLockRequest(base,events,discovery,attempt=1,failedRange=null){
 if(!Array.isArray(events)||events.length<2||events.length>LOCK_MAX_POINTS||!events.every(e=>coord(e.coordinate)))throw Error('Sabitleme için sıralı gerçek duraklar gerekli (en çok 48 nokta).');
 const {path,atKm}=lockReference(base),real=events.map((e,i)=>{const position=i===0?0:i===events.length-1?path.total:atKm(e.km);const automatic=e.kind==='auto-charge',offset=automatic?air(e.coordinate,atDistance(path,position)):0;return {coordinate:e.coordinate.slice(0,2),position,eventIndex:i,automatic,offset};});
 if(real.some((p,i)=>i&&p.position<real[i-1].position-1))throw Error('Sabitleme: gerçek durakların sırası seçili rota ile uyuşmuyor.');
 const pins=[],anchor=discovery?.anchor;
 if(anchor){const leg=base.legs[anchor.leg];if(!leg||!coord(anchor.coordinate))throw Error('Keşif noktası seçili etapla uyuşmuyor.');const a=Number.isFinite(anchor.alongFraction)&&anchor.alongFraction>0&&anchor.alongFraction<1?(()=>{const position=path.lengths[leg.from]+anchor.alongFraction*(path.lengths[leg.to]-path.lengths[leg.from]);return {position,distance:air(atDistance(path,position),anchor.coordinate)};})():lockNearest(path,anchor.coordinate,leg.from,leg.to);if(a.distance>30||a.position==null)throw Error('Keşif noktası seçili yol üzerinde bulunamadı.');const match=real.find(e=>Math.abs(e.position-a.position)<20&&air(e.coordinate,anchor.coordinate)<10);if(match)match.discovery=true;else pins.push({coordinate:anchor.coordinate.slice(0,2),position:a.position,discovery:true});}
 const cap=Math.min(attempt===0?0:attempt===1?12:24,LOCK_MAX_POINTS-real.length-pins.length);if(cap<0)throw Error('Zorunlu keşif noktası için yol servisi nokta sınırı aşıldı.');
 // Retain initial pins during the denser retry; midpoint sampling across each real user leg.
 const desired=Math.min(12,Math.max(1,Math.ceil(path.total/55000))),dense=Math.min(24,Math.max(desired*2+1,Math.ceil(path.total/22000)));
 const positions=[];for(let i=1;i<=desired;i++)positions.push(path.total*i/(desired+1));if(attempt>1){if(Array.isArray(failedRange)&&failedRange.length===2&&failedRange.every(Number.isFinite)&&failedRange[1]>failedRange[0])for(const f of [.5,.25,.75])positions.push(failedRange[0]+f*(failedRange[1]-failedRange[0]));for(let i=1;i<=dense;i++)positions.push(path.total*i/(dense+1));}
 for(const pos of positions){if(pins.length-(anchor&&!real.some(x=>x.discovery)?1:0)>=cap)break;const c=atDistance(path,pos);if(real.some(r=>Math.abs(r.position-pos)<(r.automatic?Math.min(5000,Math.max(1200,r.offset+700)):Math.min(500,path.total*.04))||air(c,r.coordinate)<100)||pins.some(p=>Math.abs(p.position-pos)<Math.min(1000,path.total*.05)||air(c,p.coordinate)<100))continue;pins.push({coordinate:c.map(x=>+x.toFixed(6)),position:pos,discovery:false});}
 const ordered=[...real,...pins].sort((a,b)=>a.position-b.position||(a.eventIndex??Infinity)-(b.eventIndex??Infinity));if(ordered.length>LOCK_MAX_POINTS||ordered[0]!==real[0]||ordered.at(-1)!==real.at(-1))throw Error('Sabitleme noktalarının sırası veya sayısı geçersiz.');
 return {ordered,coordinates:ordered.map(x=>x.coordinate),eventCount:events.length,avoidFeatures:discovery?.avoidFeatures||[],attempt};
}
// One controlled retry can remove only a non-discovery, non-event technical pin
// implicated in a server-confirmed collapsed leg. The same full lock checks follow.
function retryCollapsedLock(request,error){
 if(error?.code!=='OSRM_COLLAPSED_LEG'||error.collapsed!==true||!Number.isInteger(error.legIndex)||request.attempt>=LOCK_ATTEMPTS)return null;
 const i=error.legIndex,ordered=request.ordered;if(i<0||i+1>=ordered.length)return null;
 const optional=c=>c&&c.eventIndex==null&&!c.discovery&&!c.automatic;
 const remove=optional(ordered[i+1])?i+1:optional(ordered[i])?i:-1;if(remove<0)return null;
 const next=ordered.filter((_,j)=>j!==remove);
 return {...request,attempt:request.attempt+1,ordered:next,coordinates:next.map(x=>x.coordinate),removedOptional:remove+1};
}
function lockSlice(path,from,to){const out=[atDistance(path,from)];for(let i=1;i<path.lengths.length-1;i++)if(path.lengths[i]>from&&path.lengths[i]<to)out.push(path.coords[i]);out.push(atDistance(path,to));return out;}
function lockSamples(path){const step=Math.max(100,path.total/7999),out=[];for(let d=0;d<path.total;d+=step)out.push({d,p:atDistance(path,d)});out.push({d:path.total,p:path.coords.at(-1)});return {step,out};}
// Bidirectional coverage of each interval between ordered, non-charge controls.
// A local exemption is only available near an actual automatic DC event, in BOTH along-road and geographic distance.
function lockInterval(a,b,charges,direct=false){const A=pathMeasure(a),B=pathMeasure(b),as=lockSamples(A),bs=lockSamples(B),tol=Math.max(180,.8*Math.max(as.step,bs.step));const cos=Math.max(.05,Math.cos(rad(a[0][1]))),xy=p=>[rad(p[0])*RADIUS*cos,rad(p[1])*RADIUS];
 function stats(src,dst,side,withExemption=true){const grid=new Map(),key=(x,y)=>Math.floor(x/tol)+','+Math.floor(y/tol);for(const x of dst.out){const [i,j]=xy(x.p),k=key(i,j);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(x);}let count=0,hit=0,skip=0,run=0,maxRun=0,last=-Infinity;for(const x of src.out){const exempt=withExemption&&charges.some(c=>Math.abs(x.d-c[side])<=c[side+'Radius']&&air(x.p,c.center)<=c.geoRadius);if(exempt){skip++;run=0;continue;}count++;const [i,j]=xy(x.p);let best=Infinity;for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const q of grid.get(key(i+u*tol,j+v*tol))||[])if((!direct||q.d>=last-tol)&&air(x.p,q.p)<=tol)best=Math.min(best,q.d);if(Number.isFinite(best)){last=Math.max(last,best);hit++;run=0;}else{run+=src.step;maxRun=Math.max(maxRun,run);}}return {ratio:count?hit/count:0,count,skip,maxRun};}
 const strict=geometrySimilarity({coordinates:a},{coordinates:b});if(strict.duplicate&&!direct)return {ok:true,overlap:strict.overlap,local:false};let orderedOverlap=strict.overlap,unmatchedRun=null;if(direct&&strict.duplicate){const ab=stats(as,bs,'a',false),ba=stats(bs,as,'b',false);orderedOverlap=Math.min(ab.ratio,ba.ratio);unmatchedRun=Math.max(ab.maxRun,ba.maxRun);if(orderedOverlap>=.97&&unmatchedRun<=1000)return {ok:true,overlap:Math.min(strict.overlap,orderedOverlap),local:false};}if(!charges.length)return {ok:false,overlap:orderedOverlap,local:false,unmatchedRun};
 const ab=stats(as,bs,'a'),ba=stats(bs,as,'b'),overlap=Math.min(ab.ratio,ba.ratio),extra=charges.reduce((s,c)=>s+2*c.bRadius,0);const enough=ab.count>=Math.max(2,as.out.length*.55)&&ba.count>=Math.max(2,bs.out.length*.40);const ok=enough&&overlap>=.97&&Math.max(ab.maxRun,ba.maxRun)<=1000&&B.total<=A.total*1.03+extra&&A.total<=B.total*1.03+charges.reduce((s,c)=>s+2*c.aRadius,0);return {ok,overlap,local:ok,unmatchedRun:Math.max(ab.maxRun,ba.maxRun)};}
function checkLock(base,request,raw){
 validate(raw,request.ordered.length);assertPinned(base,raw);const {path}=lockReference(base),actual=pathMeasure(raw.coordinates),w=raw.waypointIndices;const controls=request.ordered;
 for(let i=0;i<controls.length;i++){const c=controls[i],snap=air(c.coordinate,raw.coordinates[w[i]]);if(snap>(c.eventIndex==null||c.discovery?180:300))return {ok:false,code:'snap',reason:`${c.discovery?'Keşif noktası':c.eventIndex==null?'Sabitleme noktası':'Gerçek durak'} ${i+1}: yola eşleme ${Math.round(snap)} m.`,overlap:0};}
 const fixed=controls.map((c,i)=>c.automatic?null:i).filter(i=>i!==null);let overlap=1,local=0;
 for(let k=1;k<fixed.length;k++){const i=fixed[k-1],j=fixed[k],a=controls[i].position,b=controls[j].position,aa=actual.lengths[w[i]],bb=actual.lengths[w[j]];if(b-a<1||bb-aa<1)return {ok:false,code:'degenerate',reason:'Ardışık sabitleme noktaları geçersiz.',overlap:0};const charges=[];for(let h=i+1;h<j;h++){const c=controls[h];if(!c.automatic)continue;const offset=c.offset; // Large deviations are not granted an exemption.
 if(offset>3500)continue;charges.push({a:c.position-a,b:actual.lengths[w[h]]-aa,aRadius:Math.min(4500,1500+offset),bRadius:Math.min(6000,2500+2*offset),center:atDistance(path,c.position),geoRadius:Math.min(6500,2500+2*offset)});}
 const r=lockInterval(lockSlice(path,a,b),raw.coordinates.slice(w[i],w[j]+1),charges,request.attempt===0||base.routing?.providerId==='tomtom');overlap=Math.min(overlap,r.overlap);if(!r.ok)return {ok:false,code:'geometry',reason:`${k}. ${request.attempt===0?'gerçek durak':'sabitleme'} aralığı ana yoldan farklı (eşleşme %${(r.overlap*100).toFixed(1)}${r.unmatchedRun>1000?`; kesintisiz eşleşmeyen bölüm yaklaşık ${(r.unmatchedRun/1000).toFixed(1)} km`:''}).`,overlap,range:[a,b]};if(r.local)local++;}
 return {ok:true,overlap,local};
}
// v0.26.1: report approximate geometry coverage independently of per-interval checks.
function verificationDifference(base,raw,check){
 const {path}=lockReference(base),actual=pathMeasure(raw.coordinates),sim=geometrySimilarity(base,raw);
 const toKm=pos=>{const leg=base.legs.find(l=>pos<=path.lengths[l.to]+1e-6)||base.legs.at(-1);const d=path.lengths[leg.to]-path.lengths[leg.from];return leg.startKm+(d>0?Math.max(0,Math.min(1,(pos-path.lengths[leg.from])/d))*leg.distanceKm:0);};
 return {globalOverlap:sim.overlap,referenceUnmatchedKm:(1-sim.a)*path.total/1000,returnedUnmatchedKm:(1-sim.b)*actual.total/1000,geometryLengthDeltaKm:(actual.total-path.total)/1000,distanceDeltaKm:raw.distanceMeters/1000-base.distanceKm,timeDeltaMin:raw.durationSeconds/60-base.durationMin,rangeKm:check?.range?.map(toKm)||null};
}
// A rejected direct road is never a verified plan. Rebase ONLY for an explicit new
// planning operation. Keep every user stop, collapse the auto-charge and technical
// legs, and preserve an explicit discovery/avoid constraint when it is still valid.
function rebaseDirectRoad(base,request,raw,events,discovery){
 if(request.attempt!==0||events.length!==request.eventCount)throw Error('Yalnız gerçek durak kontrolünden gelen yeni yol kullanılabilir.');
 validate(raw,request.ordered.length);assertPinned(base,raw);
 const path=pathMeasure(raw.coordinates),w=raw.waypointIndices,kept=[],segments=[];let d=0,t=0;
 for(let i=0;i<request.ordered.length;i++){
  const c=request.ordered[i],snap=air(c.coordinate,raw.coordinates[w[i]]);
  if(snap>(c.discovery?30:c.eventIndex!=null?300:180))throw Error('Yeni yol gerçek durak veya keşif noktasını korumuyor.');
  if(i){d+=raw.segments[i-1].distance;t+=raw.segments[i-1].duration;}
  if(c.eventIndex!=null&&events[c.eventIndex].kind!=='auto-charge'){if(kept.length)segments.push({distance:d,duration:t});kept.push(w[i]);d=0;t=0;}
 }
 if(kept.length!==base.waypoints.length)throw Error('Yeni yol özgün durak sırasını korumuyor.');
 let nextDiscovery=discovery;
 if(discovery?.anchor){const idx=request.ordered.findIndex(c=>c.discovery),leg=discovery.anchor.leg;if(idx<0||!Number.isInteger(leg)||!kept[leg+1]||w[idx]<kept[leg]||w[idx]>kept[leg+1])throw Error('Keşif noktası yeni etap ile uyuşmuyor.');const total=path.lengths[kept[leg+1]]-path.lengths[kept[leg]];if(!(total>0))throw Error('Keşif etabı geçersiz.');const fraction=(path.lengths[w[idx]]-path.lengths[kept[leg]])/total;nextDiscovery={...discovery,anchor:{...discovery.anchor,alongFraction:fraction}};}
 const {routeLock,...plain}=raw;if(plain.traffic)plain.traffic={...plain.traffic,scheduleStatus:'recovery'};
 return {road:validate({...plain,waypointIndices:kept,segments},base.waypoints.length),discovery:nextDiscovery};
}
// Flexible route preference: accept only the original real-stop request, never a failed pin request.
// This is a road candidate, NOT a successful geometry lock or an energy-verified plan.
function adaptiveDirectRoad(base,request,raw,events,discovery,check){
 if(request.attempt!==0||check?.code!=='geometry'||!events.some(e=>e.kind==='auto-charge'||e.kind==='charge'))throw Error('Adaptif yol yalnız gerçek şarj duraklı geometri farkında kullanılabilir.');
 rebaseDirectRoad(base,request,raw,events,discovery); // all snap, mandatory discovery and user-stop checks
 const road=collapseLock(raw,request,{ok:true,overlap:check.overlap,local:0});
 return validate({...road,routeLock:{...road.routeLock,adaptive:true,difference:verificationDifference(base,raw,check)}},request.eventCount);
}
function collapseLock(raw,request,check){if(!check?.ok)throw Error('Sabitleme doğrulanmadan etaplar birleştirilemez.');validate(raw,request.ordered.length);const indices=[],segments=[];let d=0,t=0;for(let i=0;i<request.ordered.length;i++){if(i){d+=raw.segments[i-1].distance;t+=raw.segments[i-1].duration;}const c=request.ordered[i];if(c.eventIndex!=null){if(indices.length)segments.push({distance:d,duration:t});indices.push(raw.waypointIndices[i]);d=0;t=0;}}const technical=request.ordered.flatMap((c,i)=>c.eventIndex==null?[{coordinate:raw.coordinates[raw.waypointIndices[i]].slice(0,2),kind:c.discovery?'discovery':'lock',afterEvent:request.ordered.slice(0,i).filter(x=>x.eventIndex!=null).length-1}]:[]);return validate({...raw,waypointIndices:indices,segments,routeLock:{attempt:request.attempt,overlap:check.overlap,localIntervals:check.local,technical,controls:request.ordered.map((c,i)=>({coordinate:raw.coordinates[raw.waypointIndices[i]].slice(0,2),kind:c.eventIndex==null?(c.discovery?'discovery':'lock'):'event',...(c.eventIndex!=null?{eventIndex:c.eventIndex}:{})})),avoidFeatures:request.avoidFeatures}},request.eventCount);}

function createRouter({adapters=[heigitAdapter,osrmAdapter,tomtomAdapter],fetcher,timeoutMs=TIMEOUT_MS}={}){
 const registry=new Map();for(const a of adapters){const m=metadata(a.descriptor);if(registry.has(m.providerId)||typeof a.buildRequest!=='function'||typeof a.normalize!=='function')throw Error('Geçersiz veya yinelenen rota adaptörü.');registry.set(m.providerId,a);}
 function adapter(id){const a=registry.get(id);if(!a)throw Error('Bu rota sağlayıcısı henüz etkin değil: '+id);return a;}
 function descriptor(id=DEFAULT){return metadata(adapter(id).descriptor);}
 async function requestRoute({providerId=DEFAULT,coordinates,apiKey='',signal,alternatives=0,many=false,avoidFeatures=[],probe=false,tomtom={}}={}){
  const a=adapter(providerId),expected=descriptor(providerId);if(!Array.isArray(coordinates)||coordinates.length<2||!coordinates.every(coord))throw Error('Geçerli sıralı yol noktaları gerekli.');if(a.needsKey&&!apiKey)throw Error('Missing key');if(!Array.isArray(avoidFeatures)||avoidFeatures.some(x=>!['tollways','highways'].includes(x))||avoidFeatures.length&&(!['heigit','tomtom'].includes(providerId)||alternatives))throw Error('Desteklenmeyen keşif yol tercihi.');if(signal?.aborted)throw abortError();
  const limited=providerId==='osrm'&&!fetcher;if(limited&&(osrmBusy||Date.now()-lastOSRM<1100))throw Error('OSRM demo hız sınırı: Önceki isteğin tamamlanmasını ve en az 1,1 saniye geçmesini bekleyip tekrar deneyin.');
  const queriedAt=Date.now(),trafficOptions=providerId==='tomtom'?tomtomOptions(tomtom,coordinates.length,queriedAt):undefined;const req=a.buildRequest(coordinates.map(c=>c.slice(0,2)),apiKey,alternatives,{avoidFeatures,probe:!!probe,tomtom:trafficOptions,queriedAt}),controller=new AbortController(),abort=()=>controller.abort();let rejectAbort;const aborted=new Promise((_,reject)=>{rejectAbort=()=>reject(abortError());controller.signal.addEventListener('abort',rejectAbort,{once:true});});
  signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,timeoutMs);if(limited){lastOSRM=Date.now();osrmBusy=true;}
  try{const task=(async()=>{const f=fetcher||globalThis.fetch;const opts={...req.options,signal:controller.signal,credentials:'omit',cache:'no-store'},budget=!fetcher&&globalThis.TOSUNApiBudget?.shared;if(providerId==='tomtom'&&!fetcher&&!budget)throw Error('TomTom yerel kota koruması hazır değil.');const response=await (budget?budget.request(providerId,req.url,opts):f(req.url,opts));if(!response.ok)throw Error('HTTP '+response.status);const data=JSON.parse(await response.text());const check=r=>{validate(r,coordinates.length);if(!sameProvider(expected,r.routing))throw Error('Rota yanıtı sağlayıcı kimliğiyle uyuşmuyor.');return r;};if(many){const group=a.normalizeMany?await a.normalizeMany(data,coordinates.length,trafficOptions,queriedAt):{routes:[{route:await a.normalize(data,coordinates.length,0,trafficOptions,queriedAt),rank:1}],rejected:[]};group.routes.forEach(x=>check(x.route));return group;}return check(await a.normalize(data,coordinates.length,0,trafficOptions,queriedAt));})();return await Promise.race([task,aborted]);}
  finally{if(limited)osrmBusy=false;clearTimeout(timer);signal?.removeEventListener('abort',abort);controller.signal.removeEventListener('abort',rejectAbort);}
 }
 return {descriptor,osrmWaitMs:()=>osrmBusy?1200:Math.max(0,lastOSRM+1100-Date.now()),needsKey:(id=DEFAULT)=>adapter(id).needsKey,route:args=>requestRoute({...args,alternatives:0,many:false}),routes:args=>requestRoute({...args,alternatives:Math.max(0,Math.min(2,Number.isInteger(args?.alternatives)?args.alternatives:0)),many:true}),list:()=>[...registry.keys()].map(descriptor)};
}
// Device/account-specific preferences. Only provider IDs are persisted, never keys or points.
const PREFERENCE_PREFIX='tosun_route_provider_b_v1_';
function preferences(raw){return {providerId:['osrm','tomtom'].includes(raw?.providerId)?raw.providerId:'heigit',osrmElevation:['none','open-meteo','offline-dem','hybrid-dem'].includes(raw?.osrmElevation)?raw.osrmElevation:'open-meteo',...(raw?.tomtomTraffic==='live'?{tomtomTraffic:'live'}:{})};}
function createPreferenceStore({storage,scope=()=>null}={}){const name=()=>{const id=scope();return typeof id==='string'&&id?PREFERENCE_PREFIX+encodeURIComponent(id):null;};return {load(){const k=name();try{return preferences(k&&storage?JSON.parse(storage.getItem(k)||'null'):null);}catch{return preferences(null);}},save(value){const k=name();if(!k||!storage)return false;try{storage.setItem(k,JSON.stringify(preferences(value)));return true;}catch{return false;}}};}
// Local advice, not a health check, not an automatic fallback. A road-only request stays road-only.
function recommend({selected='heigit',hasKey=false,hasTomTomKey=false,osrmElevation='open-meteo',budget=null,now=Date.now()}={}){
 const wantTerrain=selected==='heigit'||osrmElevation!=='none';
 const blocked=id=>Number(budget?.cooldowns?.[id]?.until)>now;
 const cap=budget?.limits||{},exhausted=['hour','day','month'].some(k=>Number.isFinite(cap[k])&&Number(budget?.[k])>=cap[k]);
 const meteoBlocked=blocked('open-meteo')||exhausted;
 const heigitReady=hasKey&&!blocked('heigit'),osrmRoadReady=!blocked('osrm'),osrmReady=osrmRoadReady&&(!wantTerrain||osrmElevation==='offline-dem'||!meteoBlocked);
 const tomtomReady=hasTomTomKey&&!blocked('tomtom')&&!budget?.tomtom?.exhausted&&(!wantTerrain||osrmElevation==='offline-dem'||!meteoBlocked);const activeReady=selected==='tomtom'?tomtomReady:selected==='osrm'?osrmReady:heigitReady;
 const suggested=activeReady?selected:selected==='heigit'?(osrmReady?'osrm':null):selected==='tomtom'?(heigitReady?'heigit':osrmReady?'osrm':null):(heigitReady?'heigit':null);
 const issues=[];if(selected==='tomtom'&&!tomtomReady)issues.push('TomTom pilot anahtarı veya yerel kota/rakım erişimi hazır değil');
 if(!hasKey)issues.push('HeiGIT anahtarı yok');else if(blocked('heigit'))issues.push('HeiGIT bekleme kilidi etkin');
 if(!osrmRoadReady)issues.push('OSRM bekleme kilidi etkin');
 if(meteoBlocked)issues.push('Open-Meteo ortak kota/bekleme engeli; rakım ve meteoroloji sınırlı');
 if(!meteoBlocked&&Number(budget?.minute)>=cap.minute)issues.push('Open-Meteo dakikalık bütçesi dolu; yeni rakım paketleri bekleyebilir');
 return {providerId:suggested,osrmElevation:wantTerrain?(osrmElevation==='none'?'open-meteo':preferences({osrmElevation}).osrmElevation):'none',wantTerrain,heigitReady,osrmRoadReady,meteoBlocked,issues};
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
const defaultRouter=createRouter();return {SCHEMA,DEFAULT,ORS,OSRM,TOMTOM,TIMEOUT_MS,tomtomOptions,trafficTTL,TOMTOM_TRAFFIC_TTL,metadata,providerIdentity,cacheKey,sameProvider,assertPinned,validElevation,hasElevation,validate,fromORS,fromOSRM,fromTomTom,createRouter,heigitAdapter,osrmAdapter,tomtomAdapter,defaultRouter,preferences,createPreferenceStore,recommend,comparisonMetrics,similarity,distinctCandidates,orsAlternativeEligible,DISCOVERY_MAX,DISCOVERY_MIN_LEG,discoverySettings,discoveryProbes,insertDiscoveryProbe,collapseDiscoveryProbe,discoveryRejection,LOCK_MAX_POINTS,LOCK_ATTEMPTS,makeLockRequest,checkLock,collapseLock,retryCollapsedLock,verificationDifference,rebaseDirectRoad,adaptiveDirectRoad,OSRM_BOUNDARY_TOL_M};});
