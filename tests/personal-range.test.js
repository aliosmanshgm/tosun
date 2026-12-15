const test=require('node:test'),a=require('node:assert/strict'),P=require('../ev-personal-model'),M=require('../personal-range-model');
const now=Date.parse('2026-12-12T10:00:00Z'),s={referenceCapacity:88.5,batteryUsableCapacity:84,currentSoc:80,plannerReserveSoc:15};
const trip=(i,c=20,d=70,t=15)=>({id:'t'+i,date:'2026-11-'+String(i).padStart(2,'0'),consumption:c,distance:d,temp:t});
const list=Array.from({length:10},(_,i)=>trip(i+1));
const input=trips=>M.observations(P.evidence({trips},now),now);
const forecast=(trips,opts)=>M.forecast(input(trips),s,opts);
test('reserve, optional usable, reference, no mutation',()=>{
 const copy=structuredClone(list),r=forecast(list);
 a.ok(r.ready);a.equal(r.count,10);a.ok(Math.abs(r.range-273)<.001);a.ok(r.cautious<r.range);a.equal(r.tests,5);a.deepEqual(list,copy);
 const ref=M.forecast(input(list),{...s,batteryUsableCapacity:null});a.ok(!ref.manual&&ref.range>r.range);
});
test('missing inputs, low SOC and thresholds',()=>{
 a.ok(!forecast(list.slice(0,4)).ready);a.ok(!forecast(list.map(t=>({...t,distance:20}))).ready);
 for(const k of ['currentSoc','plannerReserveSoc','referenceCapacity'])a.ok(!M.forecast(input(list),{...s,batteryUsableCapacity:null,[k]:null}).ready);
 a.equal(M.forecast(input(list),{...s,currentSoc:10}).range,0);
});
test('filters use measured temperatures, boundary and short trips',()=>{
 const trips=[...list,...list.map((_,i)=>trip(i+11,25,35,0)),trip(22,16,50,null)];
 a.equal(forecast(trips,{mode:'short'}).count,10);a.equal(forecast(trips,{mode:'long'}).count,11);
 a.equal(forecast(trips,{temp:'5'}).count,10);a.equal(forecast(trips,{temp:'0'}).count,10);a.equal(forecast(trips,{temp:35}).ready,false);
 a.throws(()=>forecast(trips,{temp:-42}));
});
test('older records receive less weight, distance capped at 200 km',()=>{
 const r=forecast([...list,trip(11,30,200)]),old=forecast([...list,{...trip(11,30,200),date:'2026-01-01'}]);
 a.ok(r.rate>old.rate);a.equal(r.rate,forecast([...list,trip(11,30,900)]).rate);
});
test('validation excludes same day and future observations',()=>{
 const r=forecast([...list.slice(0,5),trip(6,22),{...trip(7,24),date:trip(6).date},{...trip(8,26),date:trip(6).date}]);
 a.equal(r.tests,3);a.ok(Math.abs(r.mae-4)<1e-6);
});
test('existing evidence filters owner, repeated, invalid and stale observations',()=>{
 const r=forecast([...list,list[0],{...trip(15),scope:'previous_owner'},trip(14,0),{...trip(16),date:'2025-12-12'},{...trip(17),date:'2026-12-13'}]);
 a.equal(r.count,10);
});
test('volatile group suppresses range',()=>{
 const r=forecast(list.map((t,i)=>({...t,consumption:i%2?10:40})));a.ok(!r.ready&&r.range===undefined);
});
test('counter snapshots count as a single closed cycle only after confirmation',()=>{
 const d={settings:{consumptionCounterConfirmed:true},charges:[{id:'a',type:'DC',date:'2026-11-01T08:00',durationMin:30,odo:36000},{id:'b',type:'AC',date:'2026-11-02T10:00',durationMin:30,odo:36200,preChargeConsumption:21}],consumptionSnapshots:[{date:'2026-11-01T09:00',odo:36050,sinceCharge:18}]};
 const run=()=>M.observations(P.evidence(d,now),now);const obs=run();a.equal(obs.list.length,1);a.equal(obs.list[0].rate,21);
 a.equal(M.forecast(obs,s,{mode:'long'}).count,0);
 delete d.charges[0].type;a.equal(run().list.length,0);d.charges[0].type='DC';
 d.settings.consumptionCounterConfirmed=false;a.equal(run().list.length,0);
 d.settings.consumptionCounterConfirmed=true;delete d.charges[1].preChargeConsumption;a.equal(run().list.length,0);
});
