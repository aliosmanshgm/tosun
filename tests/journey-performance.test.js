const test=require('node:test'),assert=require('node:assert/strict'),{summarize}=require('../journey-performance');
const day='2026-12-12';
const trip=(id,metrics,date=day)=>({id,plan:{verified:id===1,metrics:{arrivalSoc:20,driveKwh:20,distanceKm:100,cost:0,totalMin:100}},actual:{from:date,to:date,metrics}});
const a=trip(1,{arrivalSoc:17,driveKwh:42.8,distanceKm:200,cost:15,totalMin:110}),b=trip(2,{arrivalSoc:25});
test('inclusive limits, signed bias and independent denominators',()=>{
 const {rows:r}=summarize([a,b,a],0,false,day);
 assert.deepEqual([r[0].n,r[0].hits,r[0].bias,r[0].mae],[2,1,1,4]);
 assert.deepEqual([r[1].hits,r[1].count,r[2].hits,r[3].mae,r[4].count,r[4].mae],[1,1,1,null,0,15]);
});
test('calendar, invalid dates, verification, pending plans',()=>{
 const x=summarize([a,b,trip(3,{},'2026-12-13'),trip(4,{},'2026-02-30'),trip(5,{},'2026-12-11'),{...a,id:6,actual:null}],1,false,day);
 assert.deepEqual([x.trips.length,x.invalid,x.pending],[2,2,1]);
 assert.equal(summarize([a,b],0,true,day).trips.length,1);
});
test('reserve uses observed arrival, no mutation',()=>{
 const t=structuredClone(a);t.plan.reserve=18;const before=JSON.stringify(t);
 assert.equal(summarize([t],0,false,day).trips[0].reserve,true);
 assert.equal(JSON.stringify(t),before);
});
