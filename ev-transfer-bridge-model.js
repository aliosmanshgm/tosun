/* Independent transfer bridge. Never accepts a TomTom road as a source. */
(function(root,factory){const req=typeof module==='object'&&module.exports;const api=factory(req?require('./ev-route-model'):root.TOSUNEVRoute,req?require('./ev-navigation-export-engine'):root.TOSUNNavigationExport);if(req)module.exports=api;root.TOSUNTransferBridge=api;})(globalThis,function(G,N){'use strict';
const providers=['heigit','osrm'];
function checkProvider(id){if(!providers.includes(id))throw Error('Aktarım köprüsü yalnız HeiGIT veya OSRM kullanır.');return id;}
function points(rows,stations,minPower){if(!Array.isArray(rows)||rows.length<2||rows.length>22||rows[0].kind!=='start'||rows.at(-1).kind!=='end')throw Error('Başlangıç, varış ve en fazla 20 ara durak gerekli.');return rows.map((r,i)=>{const kind=r.kind;if(!['start','end','via','visit','charge'].includes(kind)||i>0&&i<rows.length-1&&['start','end'].includes(kind))throw Error('Geçersiz durak sırası.');let station,coordinate;if(kind==='charge'){station=stations.find(s=>String(s.id)===String(r.stationId));if(!station||!G.officialCCS(station,minPower))throw Error('EPDK istasyonu güncel ve uygun değil: '+r.stationId);coordinate=station.coordinate.slice(0,2);}else{coordinate=typeof r.coordinate==='string'?G.parseCoord(r.coordinate):r.coordinate;if(!G.validCoord(coordinate))throw Error(`${i+1}. nokta için bağımsız kaynaktan enlem, boylam girin.`);}return {kind,id:'bridge-'+i,label:kind==='charge'?station.name:String(r.label||`Nokta ${i+1}`).slice(0,250),coordinate:coordinate.slice(0,2),pauseMin:kind==='visit'?Number(r.pauseMin||0):0,stopPolicy:G.stopPolicy(kind,r.stopPolicy),...(station?{station,stationId:station.id}:{})};});}
function verifiedModel(snapshot,source){checkProvider(source?.baseRoute?.routing?.providerId);checkProvider(source?.plan?.route?.routing?.providerId);if(source.baseRoute.routing.providerId!==source.plan.route.routing.providerId||snapshot.routing?.providerId!==source.baseRoute.routing.providerId||!snapshot.verified||!source.plan.roadChecked||source.plan.dynamicWeather?.status!=='stable'||source.plan.dynamicWeather.coverage!==1)throw Error('Bağımsız aktarım rotası tam doğrulanmadı.');return N.build(snapshot,source);}
// Optional technical points sampled only from independently verified road legs.
function withAnchors(model,route){checkProvider(route?.routing?.providerId);return N.geometryAnchors(model,route);}
function stationCoordinates(stops, stations){
 const byId=new Map(stations.filter(s=>s&&G.officialCCS(s)).map(s=>[String(s.id),s]));
 return stops.map(({station:planned},index)=>{
  const id=planned?.id==null?'':String(planned.id), official=byId.get(id);
  return {index:index+1,id,name:official?.name||planned?.name||'Şarj durağı',
   required:planned?.requiredId!=null,
   coordinates:official?`${official.coordinate[1].toFixed(6)}, ${official.coordinate[0].toFixed(6)}`:null};
 });
}

function compareStations(original, independent){
 const bucket=rows=>{
  const counts=new Map();
  for(const row of rows)if(row.id)counts.set(row.id,(counts.get(row.id)||0)+1);
  return counts;
 };
 function exclude(rows, counts){
  return rows.filter(row=>{
   const left=row.id?counts.get(row.id)||0:0;
   if(left)counts.set(row.id,left-1);
   return !left;
  });
 }
 return {differentOrder:original.length===independent.length&&original.every(row=>row.id)&&
   original.some((r,i)=>r.id!==independent[i].id)&&exclude(original,bucket(independent)).length===0,
  removed:exclude(original,bucket(independent)),added:exclude(independent,bucket(original))};
}
return {providers,checkProvider,points,verifiedModel,withAnchors,stationCoordinates,compareStations};});
