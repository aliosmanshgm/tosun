/* v0.22.6: Re-evaluate hourly forecasts on the actual routed itinerary. Pure calculations. */
(function(root,factory){const req=typeof module==='object'&&module.exports;const api=factory(req?require('./ev-route-model'):root.TOSUNEVRoute,req?require('./ev-energy-model'):root.TOSUNRouteEnergy,req?require('./ev-charge-opt-model'):root.TOSUNChargeOpt);if(req)module.exports=api;root.TOSUNDynamicWeather=api;})(globalThis,function(G,E,M){'use strict';
const EPS=1e-7,MAX_PASSES=5,HOUR=3600000,MIN=60000,finite=Number.isFinite;
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
// Keep waypoint order, exact leg geometry, mandatory visits and their pauses.
function prepare(raw,events,plan,baseRoute,energy,o){
 if(!plan?.feasible||!Array.isArray(events)||events.length<2||!finite(energy.departure))throw Error('Uygun ön plan ve hareket saati gerekli.');
 const indexed=events.filter(e=>e.stopIndex!=null).map(e=>e.stopIndex);if(indexed.length!==plan.stops.length||!indexed.every((x,i)=>x===i))throw Error('Şarj noktalarının sırası uyuşmuyor.');
 const route=G.routeWithWaypoints(raw,events.map(e=>({...e,kind:e.kind==='auto-charge'?'via':e.kind,station:e.kind==='charge'?plan.stops[e.stopIndex]?.station:e.station})));
 G.assertPinnedRoute(baseRoute,route);
 const profile=E.profile(route);if(!profile.elevation)throw Error('Duraklı rota rakımı eksik; dinamik SOC hesabı yapılamaz.');
 const detourKm=route.distanceKm-baseRoute.distanceKm,deltaMin=route.durationMin-baseRoute.durationMin;
 if(o.maxDetourKm!=null&&detourKm>o.maxDetourKm+EPS)throw Error(`Yol servisinin hesapladığı net ilave mesafe ${detourKm.toFixed(2)} km; seçilen ${o.maxDetourKm} km sınırı aşıldı.`);
 // Upper bound on all charging durations, including overhead, at the chosen power.
 const maxElapsed=route.elapsedMin+sum(plan.stops,s=>Math.max(M.charge(0,o.maxSoc,(s.station.timing52??s.station.power),o).minutes,s.station.stopPolicy?.minutes||0)+o.overhead+(s.station.stopPolicy?.mealMin||0));
 return {route,profile,events,plan,energy,o,detourKm,deltaMin,maxElapsed};
}
function forecastUrl(c,now=Date.now()){
 const end=c.energy.departure+c.maxElapsed*MIN;if(c.energy.departure<now-HOUR||end>now+15*24*HOUR)throw Error('Dinamik tahmin için hareket ve olası varış bugünden sonraki 15 gün içinde olmalı.');
 return E.weatherUrl({...c.profile,elapsedMin:c.maxElapsed},c.energy.departure);
}
// Timeline is keyed by event index, not by coordinates (round trips may repeat coordinates).
function timing(c,delays){
 const offsets=[],legMinutes=[];let extra=0;for(let i=0;i<c.route.legs.length;i++){if(i>0)extra+=delays[i]||0;offsets.push(extra);legMinutes.push(c.route.legs[i].startMinute+c.route.legs[i].pauseBefore+extra);}
 function at(km){let i=c.route.legs.findIndex(l=>km<l.endKm-EPS);if(i<0)i=c.route.legs.length-1;const l=c.route.legs[i];return legMinutes[i]+l.durationMin*Math.max(0,Math.min(1,(km-l.startKm)/l.distanceKm));}
 return {at,offsets};
}
function initialDelays(c){return c.events.map(e=>e.stopIndex==null?0:c.plan.stops[e.stopIndex].chargeMin+c.o.overhead+(c.plan.stops[e.stopIndex].extraPauseMin||0));}
function weatherReader(c,raw){
 const rows=Array.isArray(raw)?raw:[raw];if(rows.length!==c.profile.samples.length)throw Error('Meteoroloji konum sayısı uyuşmuyor.');
 const caches=rows.map(()=>new Map());return (km,ms)=>{const i=Math.min(rows.length-1,Math.max(0,Math.floor(km/c.route.distanceKm*rows.length))),hour=Math.floor(ms/HOUR);if(!caches[i].has(hour))caches[i].set(hour,E.weatherAt(rows[i],ms));return caches[i].get(hour);};
}
function evaluate(c,read,delays){
 const timeline=timing(c,delays),o=c.o,coverage={missing:0};
 const estimate=E.estimate(c.profile,c.energy.options,s=>{const w=read(s.midKm,c.energy.departure+timeline.at(s.midKm)*MIN);if(!w)coverage.missing++;return w;});
 if(coverage.missing&&!c.energy.allowMissingWeather)throw Error('Dinamik saatlik hava tahmini eksik. Tahmini yenileyin veya eksik hava etkilerini açıkça kabul edin.');
 const legEnergy=c.route.legs.map(()=>0);let leg=0;for(const s of estimate.segments){while(leg<c.route.legs.length-1&&s.km>c.route.legs[leg].endKm+EPS)leg++;legEnergy[leg]+=Math.max(0,s[o.scenario+'Kwh']);}
 // Every charging target must cover all following legs up to the next charger or destination.
 // Preserve the original target when possible; raise in 5-point increments if necessary.
 const adaptiveNeeds=M.chargeNeeds(c.events,legEnergy,o),need=new Map();let energyToNext=0,endTarget=o.destinationSoc;
 for(let i=c.events.length-1;i>0;i--){if(c.events[i].stopIndex!=null){need.set(i,endTarget+100*energyToNext/o.capacity);energyToNext=0;endTarget=o.reserve;}energyToNext+=legEnergy[i-1]+G.visitAux(c.events[i]);}
 let soc=o.startSoc,clock=0,gridKwh=0,chargeMin=0,overheadMin=0,extraPauseMin=0,auxiliaryKwh=0;const stops=[],visits=[],legs=[],nextDelays=c.events.map(()=>0);
 const fail=reason=>({feasible:false,reason,legs,roadChecked:true,route:c.route,totalKm:c.route.distanceKm,detourKm:c.detourKm,deltaMin:c.deltaMin,weatherMissing:coverage.missing});
 if(soc<o.reserve-EPS)return fail('Hareket SOC rezerv altında.');
 for(let i=0;i<c.route.legs.length;i++){
  const l=c.route.legs[i],e=c.events[i+1],en=legEnergy[i];soc-=en/o.capacity*100;clock+=l.durationMin;const arrivalSoc=soc,arrivalMinute=clock;
  legs.push({km:l.endKm,toLabel:e.label,distanceKm:l.distanceKm,durationMin:l.durationMin,arrivalSoc,kwh:en,arrivalMinute});
  const required=i===c.route.legs.length-1?M.destinationFloor(o):o.reserve;
  if(soc+EPS<required)return fail(`${i+1}. yol bölümünde güncel meteorolojiyle SOC hedefi sağlanmıyor. Başka şarj noktası/plan seçin; rezervi koruyun.`);
  const wait=e.pauseMin||0,aux=G.visitAux(e);clock+=wait;auxiliaryKwh+=aux;soc-=aux/o.capacity*100;if(soc+EPS<o.reserve)return fail('Mola tüketimi nedeniyle rezerv SOC sağlanmıyor.');
  if(e.stopIndex!=null){const s=c.plan.stops[e.stopIndex],n=need.get(i+1),policy=s.station.stopPolicy,original=s.chargeTargetSoc??s.departureSoc;let ch=null;
   if(o.adaptiveRoad){ch=M.adaptiveAction(soc,s,o,adaptiveNeeds.get(i+1));if(!ch)return fail(`${s.station.name||s.station.id}: gerçek etap enerjisi ve şarj koşulları ile güvenli hedef sağlanamıyor. Yeni durak planı gerekli.`);}
   else if(policy&&policy.mode!=='auto'){ch=M.stopAction(soc,original,(s.station.timing52??s.station.power),o,policy,true);if(!ch||ch.departureSoc+EPS<n)return fail(`${s.station.name||s.station.id}: seçilen sabit şarj süresi/SOC hedefi güncel enerji ihtiyacına yetmiyor. Süreyi/hedefi değiştirin veya ilave durak seçin.`);}
   else{let target=Math.max(original,soc);if(n>target+EPS)target=Math.max(target,Math.min(o.maxSoc,Math.ceil((n-EPS)/5)*5));if(s.station.requiredId!=null&&target-soc<.01)target=Math.min(o.maxSoc,Math.ceil((soc+.01)/5)*5);if(target>Math.max(soc,o.maxSoc)+EPS)return fail('Güncel şarj hedefi üst sınırı aşıyor.');for(let t=target;t<=Math.max(soc,o.maxSoc)+EPS;){const a=M.stopAction(soc,t,(s.station.timing52??s.station.power),o,policy,s.station.requiredId!=null);if(a&&a.departureSoc+EPS>=n){ch=a;break;}if(t>=o.maxSoc-EPS)break;t=Math.min(o.maxSoc,Math.max(t+EPS,Math.ceil((t+.01)/5)*5));}if(!ch)return fail(`${s.station.name||s.station.id}: sonraki şarj/varış için gereken SOC, şarj üst sınırını aşıyor veya mola koşulları sağlanamıyor. Yeni durak planı gerekli.`);}
   const arrive=clock;clock+=ch.totalStopMin;nextDelays[i+1]=ch.totalStopMin;gridKwh+=ch.gridKwh;chargeMin+=ch.minutes;overheadMin+=o.overhead;extraPauseMin+=ch.extraPauseMin;auxiliaryKwh+=ch.auxiliaryKwh;stops.push({...s,arrivalSoc:soc,departureSoc:ch.departureSoc,chargeTargetSoc:ch.chargeTargetSoc,arrivalMinute:arrive,departureMinute:clock,chargeMin:ch.minutes,gridKwh:ch.gridKwh,batteryKwh:ch.batteryKwh,extraPauseMin:ch.extraPauseMin,auxiliaryKwh:ch.auxiliaryKwh,legKm:l.distanceKm,actualKm:l.endKm});soc=ch.departureSoc;
  }
  if(['visit','via','charge'].includes(e.kind))visits.push({id:e.id,label:e.label,kind:e.kind,arrivalMinute,departureMinute:clock,arrivalSoc,departureSoc:soc,pauseMin:wait+(e.stopIndex!=null?(stops.at(-1).extraPauseMin||0):0),km:l.endKm});
 }
 return {feasible:true,route:c.route,roadChecked:true,legs,stops,visits,pauseMin:c.route.pauseMin+extraPauseMin,auxiliaryKwh,arrivalSoc:soc,totalKm:c.route.distanceKm,detourKm:c.detourKm,deltaMin:c.deltaMin,driveMin:c.route.durationMin,chargeMin,overheadMin,totalMin:clock,gridKwh,cost:o.price==null?null:gridKwh*o.price,weatherMissing:coverage.missing,weatherCoverage:estimate.weatherCoverage,driveKwh:sum(legs,x=>x.kwh),nextDelays};
}
function recalculate(c,raw,{fetchedAt=Date.now(),onPass=()=>{}}={}){
 const read=weatherReader(c,raw),first=timing(c,c.events.map(()=>0)),d=c.energy.departure;let delays=initialDelays(c),last;
 for(let pass=1;pass<=MAX_PASSES;pass++){
  onPass(pass);const old=timing(c,delays);last=evaluate(c,read,delays);if(!last.feasible)return {...last,dynamicWeather:{status:'failed',passes:pass,fetchedAt}};
  const next=timing(c,last.nextDelays),stable=c.profile.segments.every(s=>Math.floor((d+old.at(s.midKm)*MIN)/HOUR)===Math.floor((d+next.at(s.midKm)*MIN)/HOUR));
  const samples=c.profile.samples.map(s=>({km:s.km,initialMinute:first.at(s.km),minute:next.at(s.km),initial:read(s.km,d+first.at(s.km)*MIN),weather:read(s.km,d+next.at(s.km)*MIN)}));
  const metadata={status:stable?'stable':'unstable',passes:pass,fetchedAt,coverage:last.weatherCoverage,samples,initialTotalMin:c.plan.totalMin,initialChargeMin:c.plan.chargeMin,initialGridKwh:c.plan.gridKwh,initialArrivalSoc:c.plan.arrivalSoc,adjustedTargets:last.stops.filter((s,i)=>(s.chargeTargetSoc??s.departureSoc)>(c.plan.stops[i].chargeTargetSoc??c.plan.stops[i].departureSoc)+EPS).length,shiftedSamples:samples.filter(s=>Math.floor((d+s.initialMinute*MIN)/HOUR)!==Math.floor((d+s.minute*MIN)/HOUR)).length};
  last={...last,dynamicWeather:metadata};delete last.nextDelays;
  if(stable)return last;
  // Use the new timeline for the next pass. Keep original plan targets, not earlier raised targets.
  delays=c.events.map(e=>e.stopIndex==null?0:last.stops[e.stopIndex].chargeMin+c.o.overhead+(last.stops[e.stopIndex].extraPauseMin||0));
 }
 return {...last,feasible:false,reason:'Dinamik meteoroloji ve şarj zamanları 5 turda aynı saatlik tahmin dilimlerinde kararlı hale gelmedi. Yeni plan deneyin; navigasyon açılmaz.'};
}
return {prepare,forecastUrl,timing,recalculate,MAX_PASSES};});
