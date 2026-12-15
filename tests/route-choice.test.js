const test=require('node:test'),a=require('node:assert/strict'),{compare}=require('../route-choice-model'),memory=require('../station-memory-model');
function candidate(index,id,minutes,cost=100){
 const weather={status:'stable',coverage:1},plan={feasible:true,roadChecked:true,dynamicWeather:weather,totalKm:400,totalMin:minutes,cost,arrivalSoc:25,stops:[{station:{id,name:id},arrivalSoc:30,departureSoc:75,gridKwh:40,chargeMin:24}],legs:[{distanceKm:200,kwh:40,arrivalSoc:30},{distanceKm:200,kwh:40,arrivalSoc:25}]};
 return {index,plan,snapshot:{verified:true,capacity:80,reserve:15,destinationTarget:20,arrivalTolerance:5,metrics:{startSoc:80,arrivalSoc:25,chargeCount:1},dynamicWeather:weather,weatherCoverage:1}};
}
const rows=()=>[candidate(0,'A',270),candidate(1,'B',280)];
function history(){
 const db={charges:[],stationMemory:{visits:[]}};
 for(let i=1;i<=3;i++){db.charges.push({id:String(i),stationId:'A',type:'DC',date:'2026-11-0'+i+'T10:00',durationMin:40,energy:40});db.stationMemory.visits.push({id:'v'+i,stationId:'A',chargeId:String(i),wait:10});}
 db.stationMemory.visits.push({id:'f',stationId:'A',reason:'busy',at:'2026-11-04T10:00',wait:10});return memory.index(db,Date.parse('2026-12-09'));
}
test('same journey with and without personal experience',()=>{
 const xs=rows(),copy=structuredClone(xs),r=compare(xs,history());a.equal(compare(xs).best.index,0);a.equal(r.best.index,1);a.equal(r.best.alternative,0);
 const x=r.rows[1];a.equal(x.wait,10);a.equal(x.extra,16);a.equal(x.risk,5);a.equal(x.adjusted,296);a.deepEqual(xs,copy);
});
test('missing tariff forces uniform minute comparison, free price remains valid',()=>{
 const x=rows();x[1].plan.cost=0;a.equal(compare(x).best.index,1);x[0].plan.cost=null;const r=compare(x);a.equal(r.priced,false);a.equal(r.best.index,0);
});
test('reject failed SOC, stale tariff, partial weather, unverified stop',()=>{
 for(const mutate of [x=>x.plan.stops[0].arrivalSoc=14,x=>x.plan.legs[0].arrivalSoc=14,x=>x.snapshot.verified=false,x=>x.snapshot.weatherCoverage=.9,x=>x.snapshot.economic={tariffChanged:true},x=>x.plan.feasible=false,x=>x.plan.arrivalSoc=12,x=>x.plan.dynamicWeather.status='unstable']){
 const x=rows()[0];mutate(x);a.equal(compare([x]).best,null);}
});
test('target priority before price and time',()=>{
 const xs=rows();xs[0].plan.arrivalSoc=xs[0].snapshot.metrics.arrivalSoc=17;a.equal(compare(xs).best.index,1);
});
test('energy sensitivity uses higher consumption once, lower capacity and keeps reserve',()=>{
 const xs=rows(),profile={ready:true,rate:19,manual:true,capacity:80};
 a.equal(compare(xs,new Map(),profile).best.stressArrival,25);
 profile.rate=23;a.equal(compare(xs,new Map(),profile).best,null);
 profile.rate=19;profile.capacity=70;a.equal(compare(xs,new Map(),profile).best,null);
});
test('sparse histories leave duration untouched',()=>{
 const h=history(),g=h.get('A');g.waitCount=1;g.power.DC.count=2;g.total=2;
 a.equal(compare(rows(),h).best.score,775);
});
test('favorite only breaks ties and same stops do not create a backup',()=>{
 const xs=rows();xs[1].plan.totalMin=270;const h=new Map([['B',{favorite:true,total:0,power:{}}]]);
 a.equal(compare(xs,h).best.index,1);xs[1].plan.stops[0].station.id='A';a.equal(compare(xs).best.alternative,null);
});
test('direct routes without stops retain normal verification rules',()=>{
 const x=rows()[0];x.plan.stops=[];x.snapshot.metrics.chargeCount=0;x.snapshot.verified=false;x.plan.roadChecked=false;
 a.ok(compare([x]).best);x.requiresVerification=true;a.equal(compare([x]).best,null);
});
