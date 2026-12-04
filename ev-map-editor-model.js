/* Draft-only map itinerary edits. No network calls, no mutation of the current route. */
(function(root,factory){const m=factory(typeof module==='object'&&module.exports?require('./ev-route-model'):root.TOSUNEVRoute,typeof module==='object'&&module.exports?require('./charge-tariff-model'):root.TOSUNChargeTariffs);if(typeof module==='object'&&module.exports)module.exports=m;else root.TOSUNMapEditor=m;})(globalThis,function(R,T){'use strict';
const MAX_VIAS=10,FREE_RADIUS=2,EPS=.000001;
function allowed(s,mode,names){if(mode==='all')return true;if(!['only','exclude'].includes(mode)||!names?.length)return false;const key=T.key(T.providerOf(s)),match=names.some(x=>T.key(x)===key);return mode==='only'?match:!match;}
function copyPoint(p){const policy=R.stopPolicy(p.kind,p.stopPolicy);return {...(policy?{stopPolicy:policy}:{}),kind:p.kind,label:String(p.label||'').slice(0,500),coordinate:p.coordinate.slice(0,2),pauseMin:p.kind==='visit'?Number(p.pauseMin):0,...(p.kind==='charge'?{stationId:String(p.stationId||p.station?.id||'')}:{})};}
function create(route,points){if(!route?.legs?.length||route.waypoints?.length!==points?.length||points.length!==route.legs.length+1||points.length>MAX_VIAS+2)throw Error('Geçerli hesaplanmış güzergâh gerekli.');return {rows:points.map((p,i)=>({id:'base-'+i,point:copyPoint(p),km:route.waypoints[i].km,anchor:i,leg:Math.max(0,i-1)})),next:1};}
function project(route,legIndex,coordinate,radius=FREE_RADIUS){const l=route?.legs?.[legIndex];if(!l||!R.validCoord(coordinate)||!Number.isFinite(radius)||radius<=0)throw Error('Geçerli etap ve koordinat seçin.');const line=route.coordinates.slice(l.from,l.to+1);let len=0;for(let i=1;i<line.length;i++)len+=R.distance(line[i-1],line[i]);if(!(len>0))throw Error('Etap geometrisi geçersiz.');const p=R.corridor([{coordinate}],line,radius)[0];if(!p)throw Error('Seçilen nokta bu etabın arama koridoru dışında. Doğru etabı seçin.');if(p.alongKm<=EPS||p.alongKm>=len-EPS)throw Error('Etap başlangıcı/bitişi yakınındaki mevcut durağı düzenleyin veya etap içinden bir nokta seçin.');return {leg:legIndex,km:l.startKm+p.alongKm/len*l.distanceKm,offsetKm:p.offsetKm};}
function validPause(p){if(p===null||p===undefined||String(p).trim()===''||!Number.isInteger(Number(p))||Number(p)<0||Number(p)>1440)throw Error('Mola süresi 0–1440 tam dakika olmalı.');return Number(p);}
function insert(d,route,legIndex,point,radius=FREE_RADIUS){if(d.rows.length>=MAX_VIAS+2)throw Error('En fazla 10 manuel ara durak eklenebilir.');const p=copyPoint(point);if(!['via','visit','charge'].includes(p.kind)||!p.label||p.kind==='charge'&&!p.stationId)throw Error('Geçerli durak seçin.');if(p.kind==='visit')p.pauseMin=validPause(point.pauseMin);const at=project(route,legIndex,p.coordinate,radius);if(d.rows.some(r=>Math.abs(r.km-at.km)<.02&&R.distance(r.point.coordinate,p.coordinate)<.02))throw Error('Bu geçişte aynı konum zaten taslakta. Mevcut durağı düzenleyin.');const row={id:'new-'+d.next,point:p,...at,anchor:null};return {rows:[...d.rows,row].sort((a,b)=>a.km-b.km),next:d.next+1};}
function addStation(d,route,legIndex,station,{radius,minPower,mode='all',providers=[],stopPolicy}){if(!R.officialCCS(station,minPower)||!allowed(station,mode,providers))throw Error('İstasyon güncel EPDK, CCS gücü veya sağlayıcı tercihine uygun değil.');return insert(d,route,legIndex,{kind:'charge',label:station.name+' · '+station.id,coordinate:station.coordinate,stationId:station.id,pauseMin:0,stopPolicy},radius);}
function edit(d,id,changes){const r=d.rows.find(x=>x.id===id);if(!r||['start','end'].includes(r.point.kind))throw Error('Yalnız ara duraklar düzenlenebilir.');const kind=changes.kind;if(r.point.kind==='charge'?kind!=='charge':!['via','visit'].includes(kind))throw Error('Geçersiz durak türü.');const label=String(changes.label??r.point.label).trim().slice(0,500);if(!label)throw Error('Durak adı gerekli.');const p={...r.point,kind,label,pauseMin:kind==='visit'?validPause(changes.pauseMin):0};delete p.stopPolicy;const policy=R.stopPolicy(kind,changes.stopPolicy);if(policy)p.stopPolicy=policy;return {...d,rows:d.rows.map(x=>x.id===id?{...x,point:p}:x)};}
function remove(d,id){const r=d.rows.find(x=>x.id===id);if(!r||['start','end'].includes(r.point.kind))throw Error('Başlangıç ve varış silinemez.');return {...d,rows:d.rows.filter(x=>x.id!==id)};}
function points(d){return d.rows.map(r=>copyPoint(r.point));}
function same(a,b){return JSON.stringify(a.map(copyPoint))===JSON.stringify(b.map(copyPoint));}
// Free-map itinerary wizard: no route geometry or external services are required.
const wizardKinds=['start','end','via','visit','overnight','charge'];
function wizardPoint(raw){
 const kind=raw?.kind;
 if(!wizardKinds.includes(kind)||!R.validCoord(raw.coordinate))throw Error('Geçerli konum ve durak türü seçin.');
 const label=String(raw.label??'').trim().slice(0,500);if(!label)throw Error('Durak adı gerekli.');
 if(kind==='charge'){
  const stationId=String(raw.stationId??'').trim();if(!stationId)throw Error('Gerçek EPDK DC istasyonu seçin.');
  const stopPolicy=R.stopPolicy('charge',raw.stopPolicy);return {kind,label,coordinate:raw.coordinate.slice(0,2),pauseMin:0,stationId,...(stopPolicy?{stopPolicy}:{})};
 }
 const resolved=kind==='overnight'?'visit':kind;
 if(resolved==='visit'&&['boolean','object'].includes(typeof raw.pauseMin))throw Error('Geçersiz mola süresi.');
 const pauseMin=resolved==='visit'?validPause(raw.pauseMin):0;
 if(kind==='overnight'&&pauseMin===0)throw Error('Konaklama süresi sıfır olamaz.');
 const stopPolicy=R.stopPolicy(resolved,raw.stopPolicy);return {kind:resolved,label,coordinate:raw.coordinate.slice(0,2),pauseMin,...(stopPolicy?{stopPolicy}:{})};
}
function wizardCreate({start=null,end=null,vias=[]}={}){
 if(!Array.isArray(vias)||vias.length>MAX_VIAS)throw Error('En fazla 10 ara durak.');
 const d={start:start?wizardPoint({...start,kind:'start'}):null,end:end?wizardPoint({...end,kind:'end'}):null,rows:[],next:1};
 for(const p of vias){const point=wizardPoint(p);if(!['via','visit','charge'].includes(point.kind))throw Error('Geçersiz ara durak.');d.rows.push({id:'wiz-'+d.next++,point});}return d;
}
function wizardPut(d,raw,{id=null,index=d.rows.length}={}){
 const p=wizardPoint(raw);if(id==='start'||id==='end'){if(p.kind!==id)throw Error('Uç nokta türü değiştirilemez.');return {...d,[id]:p};}
 if(['start','end'].includes(p.kind)){if(id)throw Error('Ara durağı başlangıç/varışa dönüştüremezsiniz.');return {...d,[p.kind]:p};}
 if(id){if(!d.rows.some(r=>r.id===id))throw Error('Durak bulunamadı.');return {...d,rows:d.rows.map(r=>r.id===id?{...r,point:p}:r)};}
 if(d.rows.length>=MAX_VIAS)throw Error('En fazla 10 manuel ara durak eklenebilir.');
 if(!Number.isInteger(index)||index<0||index>d.rows.length)throw Error('Geçerli durak sırası seçin.');
 const rows=d.rows.slice();rows.splice(index,0,{id:'wiz-'+d.next,point:p});return {...d,rows,next:d.next+1};
}
function wizardRemove(d,id){if(id==='start'||id==='end')return {...d,[id]:null};if(!d.rows.some(r=>r.id===id))throw Error('Durak bulunamadı.');return {...d,rows:d.rows.filter(r=>r.id!==id)};}
function wizardMove(d,id,step){const i=d.rows.findIndex(r=>r.id===id),j=i+step;if(i<0||![-1,1].includes(step)||j<0||j>=d.rows.length)throw Error('Durak bu yönde taşınamaz.');const rows=d.rows.slice();[rows[i],rows[j]]=[rows[j],rows[i]];return {...d,rows};}
function wizardRows(d){return [...(d.start?[{id:'start',point:copyPoint(d.start)}]:[]),...d.rows.map(r=>({id:r.id,point:copyPoint(r.point)})),...(d.end?[{id:'end',point:copyPoint(d.end)}]:[])];}
function wizardFinish(d){if(!d.start||!d.end)throw Error('Başlangıç ve varış noktalarını belirleyin.');const points=wizardRows(d).map(r=>wizardPoint(r.point));for(let i=1;i<points.length;i++)if(R.distance(points[i-1].coordinate,points[i].coordinate)<.02)throw Error(`${i}. ve ${i+1}. noktalar aynı veya çok yakın (20 m). Ardışık durakları birleştirin.`);return points;}
function wizardStations(stations,coordinate,{minPower=1,mode='all',providers=[],radius=5}={}){if(!R.validCoord(coordinate)||!Number.isFinite(minPower)||minPower<=0||!Number.isFinite(radius)||radius<=0)return [];return (stations||[]).filter(s=>R.officialCCS(s,minPower)&&allowed(s,mode,providers)).map(s=>({station:s,offsetKm:R.distance(coordinate,s.coordinate)})).filter(x=>x.offsetKm<=radius).sort((a,b)=>a.offsetKm-b.offsetKm||String(a.station.id).localeCompare(String(b.station.id))).slice(0,20);}
const Wizard={create:wizardCreate,put:wizardPut,remove:wizardRemove,move:wizardMove,rows:wizardRows,finish:wizardFinish,stations:wizardStations,point:wizardPoint};
return {MAX_VIAS,FREE_RADIUS,allowed,create,project,insert,addStation,edit,remove,points,same,Wizard};});
