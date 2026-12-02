/* TOSUN v0.22.0: pure geometry and station normalization. Coordinates are [lon,lat]. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNEVRoute=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const n=v=>v===null||v===undefined||String(v).trim()===''?NaN:Number(String(v).trim().replace(',','.'));
function validCoord(p){return Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;}
function parseCoord(s){const a=String(s||'').trim().split(/\s*[,;]\s*/);if(a.length!==2)return null;const p=[n(a[1]),n(a[0])];return validCoord(p)?p:null;}
const rad=d=>d*Math.PI/180;
function distance(a,b){const h=Math.sin(rad(b[1]-a[1])/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(rad(b[0]-a[0])/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));}
function routeFromGeoJSON(data){const f=data?.features?.[0],p=f?.geometry?.coordinates,s=f?.properties?.summary;if(f?.geometry?.type!=='LineString'||!Array.isArray(p)||p.length<2||!p.every(validCoord)||!s||!Number.isFinite(s.distance)||s.distance<=0||!Number.isFinite(s.duration)||s.duration<0)throw Error('Rota yanıtında geçerli yol geometrisi veya özet bulunamadı.');return {coordinates:p,distanceKm:s.distance/1000,durationMin:s.duration/60,source:'OpenRouteService'};}
// Multi-point routes retain ORS waypoint indices and true per-leg distances/times.
function routeWithWaypoints(data,points){
 const full=routeFromGeoJSON(data),props=data.features[0].properties,w=props.way_points,parts=props.segments;
 if(!Array.isArray(points)||points.length<2||!points.every(p=>validCoord(p.coordinate)))throw Error('Geçerli yol noktaları gerekli.');
 if(!Array.isArray(w)||w.length!==points.length||!Array.isArray(parts)||parts.length!==points.length-1||w[0]!==0||w.at(-1)!==full.coordinates.length-1||!w.every((x,i)=>Number.isInteger(x)&&x>=0&&x<full.coordinates.length&&(!i||x>w[i-1])))throw Error('Yol servisi her durağa ayrı bir etap döndürmedi. Ardışık aynı/yakın noktaları kontrol edin.');
 let km=0,minute=0,pause=0;const legs=[],waypoints=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],snap=distance(p.coordinate,full.coordinates[w[i]]);if(snap>.3)throw Error(`${i+1}. nokta (${p.label||''}) yola 300 metreden uzağa eşlendi. Girişi kontrol edin.`);
  const kind=i===0?'start':i===points.length-1?'end':p.kind||'via',pauseMin=kind==='visit'?Number(p.pauseMin):0;
  if(!['start','end','via','visit','charge'].includes(kind)||!Number.isFinite(pauseMin)||pauseMin<0||pauseMin>1440||kind==='charge'&&!p.station)throw Error('Geçersiz ara durak.');
  waypoints.push({...p,kind,pauseMin,km,minute,elapsedMin:minute+pause,snapKm:snap});pause+=pauseMin;
  if(i===parts.length)break;const part=parts[i];if(!Number.isFinite(part.distance)||!Number.isFinite(part.duration)||part.distance<=0||part.duration<=0)throw Error('Geçersiz yol etabı.');
  const d=part.distance/1000,t=part.duration/60;legs.push({index:i,from:w[i],to:w[i+1],startKm:km,endKm:km+d,startMinute:minute,endMinute:minute+t,pauseBefore:pause,distanceKm:d,durationMin:t});km+=d;minute+=t;
 }
 if(Math.abs(km-full.distanceKm)>Math.max(.1,full.distanceKm*.005)||Math.abs(minute-full.durationMin)>Math.max(.5,full.durationMin*.005))throw Error('Etap toplamları rota özetiyle uyuşmuyor.');
 return {...full,distanceKm:km,durationMin:minute,legs,waypoints,pauseMin:pause,elapsedMin:minute+pause};
}
function driveMinuteAt(route,km){if(!route.legs?.length)return route.durationMin*km/route.distanceKm;const l=route.legs.find(x=>km<=x.endKm+1e-7)||route.legs.at(-1);return l.startMinute+l.durationMin*Math.max(0,Math.min(1,(km-l.startKm)/l.distanceKm));}
function pauseBefore(route,km){return (route.waypoints||[]).reduce((sum,w)=>sum+(w.km<=km+1e-7?w.pauseMin||0:0),0);}
function routeCorridor(stations,route,radius){if(!route.legs?.length||route.legs.length===1)return corridor(stations,route.coordinates,radius);const rows=[];for(const l of route.legs){const coords=route.coordinates.slice(l.from,l.to+1);let raw=0;for(let i=1;i<coords.length;i++)raw+=distance(coords[i-1],coords[i]);if(raw<=0)throw Error('Etap geometrisi geçersiz.');for(const s of corridor(stations,coords,radius))rows.push({...s,routeKm:l.startKm+s.alongKm/raw*l.distanceKm,occurrenceKey:String(s.id)+'@'+l.index,legIndex:l.index});}const sorted=rows.sort((a,b)=>a.routeKm-b.routeKm||a.offsetKm-b.offsetKm),last=new Map(),out=[];for(const s of sorted){const old=last.get(s.id);if(old&&Math.abs(old.routeKm-s.routeKm)<.005)continue;out.push(s);last.set(s.id,s);}return out;}
// Merge all user waypoints and optimizer stops into a single ordered itinerary.
// Mandatory charge is represented only once; visits at identical coordinates can share a point.
function orderedEvents(route,plan){const user=route.waypoints;if(!user?.length)return null;const events=user.map(w=>({...w,stopIndex:null}));for(const [i,s] of (plan?.stops||[]).entries()){const st=s.station;let match=st.requiredId!=null?events.find(w=>w.id===st.requiredId&&w.kind==='charge'):events.find(w=>w.kind!=='charge'&&w.kind!=='start'&&w.kind!=='end'&&Math.abs(w.km-st.km)<.01&&distance(w.coordinate,st.coordinate)<.005&&w.stopIndex===null);if(st.requiredId!=null&&!match)throw Error('Zorunlu şarj durağı rota ile uyuşmuyor.');if(match){if(match.stopIndex!==null)throw Error('Mükerrer zorunlu şarj durağı.');match.stopIndex=i;}else events.push({kind:'auto-charge',coordinate:st.coordinate,km:st.km,label:st.name||st.id,pauseMin:0,stopIndex:i});}if(plan&&events.some(w=>w.kind==='charge'&&w.stopIndex===null))throw Error('Zorunlu şarj durağı planda bulunmuyor.');const start=events.shift(),end=events.splice(user.length-2,1)[0];events.sort((a,b)=>a.km-b.km||(a.stopIndex===null?-1:1)-(b.stopIndex===null?-1:1));return [start,...events,end];}
// Google Maps URLs support 9 waypoints outside mobile browsers (3 in mobile browsers).
function googleUrl(points,maxVia=9){if(!Array.isArray(points)||!Number.isInteger(maxVia)||maxVia<0||maxVia>9||points.length<2||points.length>maxVia+2||!points.every(validCoord))return null;const ll=p=>`${p[1]},${p[0]}`,q={api:'1',origin:ll(points[0]),destination:ll(points.at(-1)),travelmode:'driving'};if(points.length>2)q.waypoints=points.slice(1,-1).map(ll).join('|');const url='https://www.google.com/maps/dir/?'+new URLSearchParams(q);return url.length<=2048?url:null;}
function googleSections(points,maxVia=3){if(!Array.isArray(points)||points.length<2||!points.every(validCoord)||!Number.isInteger(maxVia)||maxVia<0||maxVia>9)return [];const result=[];for(let from=0;from<points.length-1;){let to=Math.min(points.length-1,from+maxVia+1),url;while(to>from&&!(url=googleUrl(points.slice(from,to+1),maxVia)))to--;if(!url||to===from)throw Error('Google Maps bağlantısı oluşturulamadı.');result.push({from,to,url});from=to;}return result;}
// Only the selected leg is searched; projected endpoint hits are not interior stops.
function ccsPower(s){return Math.max(0,...(s.connections||[]).filter(c=>c.currentType==='DC'&&['DC_CCS','DC_CCS2'].includes(c.type)&&Number.isFinite(c.powerKw)).map(c=>c.powerKw));}
function officialCCS(s,minPower=1){return s.source==='epvys'&&s.registrySource==='epdk-rest'&&s.planningEligible===true&&['epdk-rest','manual'].includes(s.locationSource)&&s.locationQuality!=='EPDK_REVIEW'&&validCoord(s.coordinate)&&ccsPower(s)>=minPower;}
function legChargeCandidates(stations,route,legIndex,radiusKm,minPower){const leg=route?.legs?.[legIndex],start=route?.waypoints?.[legIndex],end=route?.waypoints?.[legIndex+1];if(!leg||!start||!end||!Number.isFinite(radiusKm)||radiusKm<=0||!Number.isFinite(minPower)||minPower<1||minPower>500)return [];const coords=route.coordinates.slice(leg.from,leg.to+1);let raw=0;for(let i=1;i<coords.length;i++)raw+=distance(coords[i-1],coords[i]);if(raw<=0)return [];const existing=new Set([start.station?.id,end.station?.id].filter(Boolean)),seen=new Set();return corridor(stations.filter(s=>officialCCS(s,minPower)&&!existing.has(s.id)),coords,radiusKm).filter(s=>s.alongKm>1e-6&&s.alongKm<raw-1e-6&&distance(s.coordinate,start.coordinate)>.005&&distance(s.coordinate,end.coordinate)>.005).map(s=>({...s,ccsPower:ccsPower(s),legIndex,legKm:s.alongKm/raw*leg.distanceKm,routeKm:leg.startKm+s.alongKm/raw*leg.distanceKm})).filter(s=>{if(seen.has(s.id))return false;seen.add(s.id);return true;}).sort((a,b)=>a.legKm-b.legKm||a.offsetKm-b.offsetKm);}
function key(s){return String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');}
function normalizeStations(raw){const found=[],seen=new Set();let visited=0;function walk(x,depth=0){if(!x||typeof x!=='object'||depth>16||++visited>500000)return;if(Array.isArray(x)){x.forEach(v=>walk(v,depth+1));return;}
 const m={};for(const [k,v] of Object.entries(x))m[key(k)]=v;const pick=(...ks)=>ks.map(k=>m[k]).find(v=>v!==undefined&&v!==null&&String(v).trim()!=='');
 const geo=x.type==='Feature'&&x.geometry?.type==='Point'?x.geometry.coordinates:null;
 const lat=n(pick('latitude','lat','enlem','istasyonenlem','sarjistasyonuenlem','koordinatenlem')),lon=n(pick('longitude','lon','lng','boylam','istasyonboylam','sarjistasyonuboylam','koordinatboylam'));
 const coord=geo?[n(geo[0]),n(geo[1])]:[lon,lat];
 if(validCoord(coord)&&!(coord[0]===0&&coord[1]===0)){
 const props=geo?{...x.properties}:x,pm={};for(const [k,v] of Object.entries(props))pm[key(k)]=v;
 const get=(...ks)=>ks.map(k=>pm[k]).find(v=>typeof v==='string'||typeof v==='number');
 const name=String(get('name','title','istasyonadi','sarjistasyonuadi','adi','istasyonunadi','tesisadi')||'Adsız istasyon');
 const operator=String(get('operator','operatorname','isletmeci','isletmeciunvani','sarjagiisletmecisi','sarjagiisletmeciunvani','sarjagiisletmecisiunvan','sarjagiisletmecisiunvani','marka','lisanssahibi')||'');
 const address=String(get('address','adres','istasyonadresi','acikadres')||'');
 const id=String(get('id','istasyonid','istasyonkodu','sarjistasyonuid','sarjistasyonukodu','sarjistasyonuno')||`${coord.join(',')}:${name}:${operator}`);
 const kw=n(get('powerkw','maxpowerkw','guc','maksimumguc','kw','soketgucu'));const connector=String(get('connector','connectortype','sokettipi','soketturu')||'');
 const dedup=id+'|'+coord.join(',');if(!seen.has(dedup)){seen.add(dedup);found.push({id,name,operator,address,coordinate:coord,powerKw:Number.isFinite(kw)&&kw>0?kw:null,connector,availability:'unknown'});}return;
 }for(const v of Object.values(x))if(v&&typeof v==='object')walk(v,depth+1);
 }walk(raw);return found;}
// Distance to the nearest polyline segment; local tangent approximation (km), not driving detour.
function corridor(stations,coordinates,radiusKm=5){if(!Array.isArray(coordinates)||coordinates.length<2)return [];const out=[];const cum=[0];for(let i=1;i<coordinates.length;i++)cum.push(cum[i-1]+distance(coordinates[i-1],coordinates[i]));
 let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;for(const p of coordinates){west=Math.min(west,p[0]);east=Math.max(east,p[0]);south=Math.min(south,p[1]);north=Math.max(north,p[1]);}const padLat=radiusKm/110,padLon=radiusKm/(110*Math.max(.1,Math.cos(rad(Math.max(Math.abs(south),Math.abs(north))+padLat))));
 for(const s of stations){const p=s.coordinate;if(!validCoord(p)||p[0]<west-padLon||p[0]>east+padLon||p[1]<south-padLat||p[1]>north+padLat)continue;let best=Infinity,progress=0;const kx=111.195*Math.cos(rad(p[1])),ky=111.195;
 for(let i=1;i<coordinates.length;i++){const a=coordinates[i-1],b=coordinates[i];const ax=(a[0]-p[0])*kx,ay=(a[1]-p[1])*ky,bx=(b[0]-p[0])*kx,by=(b[1]-p[1])*ky,dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;const t=den?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/den)):0;const d=Math.hypot(ax+t*dx,ay+t*dy);if(d<best){best=d;progress=cum[i-1]+t*(cum[i]-cum[i-1]);}}
 if(best<=radiusKm)out.push({...s,offsetKm:best,alongKm:progress});}return out.sort((a,b)=>a.alongKm-b.alongKm||a.offsetKm-b.offsetKm);}
return {validCoord,parseCoord,distance,routeFromGeoJSON,routeWithWaypoints,driveMinuteAt,pauseBefore,routeCorridor,orderedEvents,googleUrl,googleSections,ccsPower,officialCCS,legChargeCandidates,normalizeStations,corridor};});
