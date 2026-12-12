/* Read-only evaluation of the current optimizer's validated candidates. */
(function(root){
'use strict';
const finite=Number.isFinite,soc=x=>finite(x)&&x>=0&&x<=100;
function assess(row,memory,profile,options){
 const {plan:p,snapshot:s}=row;
 if(!p?.feasible||!s||s.economic?.tariffChanged||!Array.isArray(p.stops))return null;
 const strict=row.requiresVerification||p.stops.length>0;
 if(strict&&(!p.roadChecked||!s.verified||p.dynamicWeather?.status!=='stable'||s.dynamicWeather?.status!=='stable'))return null;
 if(s.allowMissingWeather||s.weatherCoverage!==1||!soc(s.reserve)||!soc(s.destinationTarget)||s.destinationTarget<s.reserve||!soc(s.metrics?.startSoc)||s.metrics.startSoc<s.reserve||!finite(s.capacity)||s.capacity<=0)return null;
 const tolerance=s.arrivalTolerance??0;
 if(!finite(tolerance)||tolerance<0||tolerance>10||!soc(p.arrivalSoc)||p.arrivalSoc+1e-6<Math.max(s.reserve,s.destinationTarget-tolerance)||!finite(p.totalMin)||p.totalMin<0||!(p.totalKm>0))return null;
 if(s.metrics.chargeCount!==p.stops.length||!soc(s.metrics.arrivalSoc)||Math.abs(s.metrics.arrivalSoc-p.arrivalSoc)>1e-5)return null;
 const legs=p.legs||[];
 if(legs.some(l=>!soc(l.arrivalSoc)||l.arrivalSoc+1e-6<s.reserve)||p.stops.some(t=>!t.station?.id||!soc(t.arrivalSoc)||!soc(t.departureSoc)||Math.min(t.arrivalSoc,t.departureSoc)+1e-6<s.reserve))return null;
 const stops=p.stops.map(t=>{
  const id=String(t.station.id).trim().normalize('NFC').toLocaleUpperCase('tr-TR'),g=memory.get(id);
  const wait=g?.waitCount>=2?g.wait:0,dc=g?.power?.DC;
  const extra=dc?.count>=3&&dc.kw>0&&t.gridKwh>0&&finite(t.chargeMin)?Math.max(0,t.gridKwh*60/dc.kw-t.chargeMin-Math.max(0,t.extraPauseMin||0)):0;
  const risk=g?.total>=3?options.failureMinutes*g.failed/g.total:0;
  return {id,name:t.station.name||id,wait,extra,risk,history:g,arrival:t.arrivalSoc};
 });
 const sum=k=>stops.reduce((a,t)=>a+t[k],0);
 const wait=sum('wait'),extra=sum('extra'),risk=sum('risk');
 const rate=profile?.ready&&profile.rate>0?profile.rate:null;
 const capacity=profile?.manual?Math.min(s.capacity,profile.capacity):s.capacity;
 let minBuffer=null,stressArrival=null;
 // Independent sensitivity check. Hold battery energy added fixed. Do not add weather twice.
 if(rate&&legs.length&&legs.every(l=>finite(l.kwh)&&finite(l.distanceKm)&&l.distanceKm>=0)&&Math.abs(legs.reduce((a,l)=>a+l.distanceKm,0)-p.totalKm)<1){
  let excess=0;
  for(const [i,l] of legs.entries()){
   const modeled=l.kwh/s.capacity,personal=Math.max(l.kwh,l.distanceKm*rate/100)/capacity;
   excess+=100*Math.max(0,personal-modeled);
   const end=i===legs.length-1,floor=end?Math.max(s.reserve,s.destinationTarget-tolerance):s.reserve;
   stressArrival=(end?p.arrivalSoc:l.arrivalSoc)-excess;
   minBuffer=Math.min(minBuffer??Infinity,stressArrival-floor);
  }
 }
 const cost=finite(p.cost)&&p.cost>=0?p.cost:null;
 return {...row,stops,cost,wait,extra,risk,rate,capacity,minBuffer,stressArrival,
  adjusted:p.totalMin+wait+extra,belowTarget:p.arrivalSoc+.1<s.destinationTarget,
  caution:minBuffer!=null&&minBuffer< -1e-6};
}
function compare(candidates,memory=new Map(),profile=null,{timeValue=150,failureMinutes=20,preferFavorite=true}={}){
 if(!finite(timeValue)||timeValue<0||timeValue>10000||!finite(failureMinutes)||failureMinutes<0||failureMinutes>120)throw Error('Zaman ve aksama ayarlarını kontrol edin.');
 const rows=candidates.map(x=>assess(x,memory,profile,{failureMinutes})).filter(Boolean);
 const priced=rows.length>0&&rows.every(x=>x.cost!==null);
 for(const r of rows){
  r.score=priced?r.cost+(r.adjusted+r.risk)*timeValue/60:r.adjusted+r.risk;
  r.favorite=preferFavorite&&r.stops.some(t=>t.history?.favorite);
  r.sequence=JSON.stringify(r.stops.map(t=>t.id));
 }
 rows.sort((a,b)=>Number(a.caution)-Number(b.caution)||Number(a.belowTarget)-Number(b.belowTarget)||a.score-b.score||Number(b.favorite)-Number(a.favorite)||a.plan.totalMin-b.plan.totalMin||a.index-b.index);
 for(const r of rows)r.alternative=rows.find(x=>x!==r&&!x.caution&&x.sequence!==r.sequence&&r.stops.some(t=>!x.stops.some(z=>z.id===t.id)))?.index??null;
 return {rows,priced,best:rows.find(x=>!x.caution)??null};
}
const api={compare};root.TOSUNRouteChoice=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
