/* TOSUN v0.22.0: pure geometry and station normalization. Coordinates are [lon,lat]. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNEVRoute=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const n=v=>v===null||v===undefined||String(v).trim()===''?NaN:Number(String(v).trim().replace(',','.'));
function validCoord(p){return Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;}
function parseCoord(s){const a=String(s||'').trim().split(/\s*[,;]\s*/);if(a.length!==2)return null;const p=[n(a[1]),n(a[0])];return validCoord(p)?p:null;}
const rad=d=>d*Math.PI/180;
function distance(a,b){const h=Math.sin(rad(b[1]-a[1])/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(rad(b[0]-a[0])/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));}
function routeFromGeoJSON(data){const f=data?.features?.[0],p=f?.geometry?.coordinates,s=f?.properties?.summary;if(f?.geometry?.type!=='LineString'||!Array.isArray(p)||p.length<2||!p.every(validCoord)||!s||!Number.isFinite(s.distance)||s.distance<=0||!Number.isFinite(s.duration)||s.duration<0)throw Error('Rota yanıtında geçerli yol geometrisi veya özet bulunamadı.');return {coordinates:p,distanceKm:s.distance/1000,durationMin:s.duration/60,source:'OpenRouteService'};}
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
return {validCoord,parseCoord,distance,routeFromGeoJSON,normalizeStations,corridor};});
