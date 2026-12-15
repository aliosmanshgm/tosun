const test=require('node:test'),assert=require('node:assert/strict'),L=require('../learning52'),M=require('../ev-charge-opt-model');
const now=Date.parse('2026-12-15T10:00Z'),points=[{coordinate:[32,39]},{coordinate:[33,39]}],metrics={distanceKm:100,driveKwh:20},plan={points,metrics};
const db=values=>({charges:[],journeys:{records:values.map((v,i)=>({id:'j'+i,plan:structuredClone(plan),actual:{to:'2026-01-01',metrics:{distanceKm:100,driveKwh:20*v}},tracking50:{temp:20}}))}});
const run=d=>L.model(d,plan,now,[{temp:20}],now);
test('sample and dispersion gates',()=>{
 for(const a of [[],[1.2,1.2],[.7,1,1.4],[.8,.8,.8]])assert.equal(run(db(a)).factor,1);
 assert.equal(run(db(Array(8).fill(.8))).factor,.95);
 assert.equal(run(db(Array(8).fill(1.25))).factor,1.1);
});
test('temperature before season',()=>{
 const d=db([1.1,1.1,1.1,.8,.8,.8,.8]);d.journeys.records.slice(3).forEach(r=>r.tracking50.temp=1);
 assert.equal(run(d).factor,1.05);assert.equal(L.model(d,plan,now,[],now).basis,'Kış dönemi');
});
test('exclude duplicates, reverse, future, replans',()=>{
 const d=db(Array(5).fill(1.1)),a=d.journeys.records;
 a[0].plan.departure=a[1].plan.departure=123;a[2].plan.points.reverse();a[3].actual.to='2027-01-01';a[4].tracking50.replans=1;
 assert.equal(run(d).n,1);
});
test('remove previous correction',()=>{
 const d=db(Array(8).fill(1.1));for(const r of d.journeys.records){r.plan.learning52={energyRatio:1.1};r.plan.metrics.driveKwh=22}
 assert.equal(run(d).factor,1.1);
});
test('reserve and inputs preserved',()=>{
 const o=Object.freeze({rate:20,reserve:15}),a=L.apply(db([1.1,1.1,1.1]),{coordinates:points.map(p=>p.coordinate),distanceKm:100},[{temp:20}],now,o,x=>({normal:{rate:x.rate}}),now);
 assert.deepEqual(a.options,{rate:21,reserve:15});assert.deepEqual(a.powers,{});
});
test('DC affects time only',()=>{
 const s={id:1,power:180},sample={kw:40,n:3},o={station52:{'s:1':sample},powerFactor:80,efficiency:90,maxPower:150,capacity:80};
 const power=M.timingPower(s,o);assert.equal(power,50);assert.equal(s.power,180);
 assert.ok(M.charge(20,60,power,o).minutes>M.charge(20,60,s.power,o).minutes);
 sample.n=2;assert.equal(M.timingPower(s,o),180);
});
