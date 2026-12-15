const test=require('node:test'),a=require('node:assert/strict'),{compare}=require('../route-choice-model'),memory=require('../station-memory-model');
function candidate(index,id,minutes,cost=100){
 const weather={status:'stable',coverage:1},plan={feasible:true,roadChecked:true,dynamicWeather:weather,totalKm:400,totalMin:minutes,cost,arrivalSoc:25,stops:[{station:{id,name:id},arrivalSoc:30,departureSoc:75,gridKwh:40,chargeMin:24}],legs:[{distanceKm:200,kwh:40,arrivalSoc:30},{distanceKm:200,kwh:40,arrivalSoc:25}]};
 return {index,plan,snapshot:{verified:true,capacity:80,reserve:15,destinationTarget:20,arrivalTolerance:5,metrics:{startSoc:80,arrivalSoc:25,chargeCount:1},dynamicWeather:weather,weatherCoverage:1}};
}
const select=(xs,strategy,p)=>compare(xs,new Map(),p,{strategy});
test('time, cost and reserve choose different verified plans without writes',()=>{
 const xs=[candidate(0,'A',240,750),candidate(1,'B',300,400),candidate(2,'C',280,610)];
 xs[2].plan.arrivalSoc=xs[2].plan.legs[1].arrivalSoc=xs[2].snapshot.metrics.arrivalSoc=29;
 const before=structuredClone(xs);
 a.equal(select(xs,'fast').best.index,0);a.equal(select(xs,'economy').best.index,1);
 a.equal(select(xs,'cautious').best.index,2);a.deepEqual(before,xs);
 xs[1].plan.cost=null;a.equal(select(xs,'economy').best,null);
 xs[1].plan.cost=0;a.equal(select(xs,'economy').best.index,1);
});
test('personal margin only in cautious mode, complete legs required',()=>{
 const xs=[candidate(0,'A',250)],p={ready:true,rate:20,margin:.15};
 a.equal(select(xs,'fast',p).best.minBuffer,10);
 a.equal(select(xs,'cautious',p).best,null);
 xs[0].plan.legs=[];a.equal(select(xs,'fast',p).best,null);
});
test('reserve independent of tolerance and post-pause station SOC',()=>{
 const x=candidate(0,'A',280);
 x.snapshot.destinationTarget=17;
 x.plan.stops[0].actualKm=200;x.plan.stops[0].arrivalSoc=16;
 const result=select([x],'balanced',{ready:true,rate:21});
 a.equal(result.best,null);a.equal(result.rows[0].floor,15);a.ok(result.rows[0].checks[0].buffer<0);
});
test('above-target arrival retained, alternatives never share the avoided stop',()=>{
 const x=candidate(0,'A',250),y=candidate(1,'B',260);
 x.snapshot.destinationTarget=16;
 const r=select([x,y],'fast');a.equal(r.best.index,0);a.equal(r.best.alternative,1);
 y.plan.legs[0].arrivalSoc=9;a.equal(select([x,y],'fast').best.alternative,null);
});
