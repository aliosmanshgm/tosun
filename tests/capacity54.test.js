const test=require('node:test');
const assert=require('node:assert/strict');
const {analyze}=require('../capacity53');
const now=Date.parse('2026-12-15T14:00Z');
function december(){
 const d={
  settings:{referenceCapacity:88,consumptionCounterConfirmed:true,acChargeEfficiency:90,dcChargeEfficiency:96},
  charges:[
   {id:'gidiş',date:'2026-12-09T20:00',type:'DC',durationMin:60,odo:37003,startSoc:22,endSoc:72,energy:41.72},
   {id:'dönüş',date:'2026-12-12T12:05',type:'AC',durationMin:60,odo:37116,startSoc:37,endSoc:72,energy:31,preChargeConsumption:22}
  ],socSnapshots:[],consumptionSnapshots:[]
 };
 for(const [date,odo,soc,sinceCharge] of [
  ['2026-12-10T07:00',37005,70,43],
  ['2026-12-10T08:00',37031,61,25],
  ['2026-12-11T08:00',37058,58,22],
  ['2026-12-11T20:00',37074,48,23],
  ['2026-12-12T11:05',37079,47,23],
  ['2026-12-12T12:00',37116,37,22],
  ['2026-12-12T14:10',37154,62,21]
 ]){
  d.socSnapshots.push({date,odo,soc,kind:'observation'});
  d.consumptionSnapshots.push({date,odo,sinceCharge});
 }
 return d;
}

test('December trip reaches the charging boundary, return goes into next cycle',()=>{
 const data=december(),before=structuredClone(data),x=analyze(data,now);
 const [first,second]=x.history;
 assert.equal(first.next.odo,37116);
 assert.deepEqual(first.items.map(o=>o.odo),[37005,37031,37058,37074,37079,37116]);
 assert.deepEqual(second.items.map(o=>o.odo),[37154]);
 assert.equal(x.rows.length,1);
 assert.equal(x.value.toFixed(1),'71.0');
 assert.equal(first.steps.find(s=>s.hi===37074).value.toFixed(1),'42.3');
 assert.equal(first.steps.find(s=>s.hi===37116).value.toFixed(1),'77.5');
 assert.equal(x.blocking,1);
 assert.ok(first.issues.some(i=>i.kind==='step'));
 assert.ok(first.issues.some(i=>i.kind==='charge'));
 assert.equal(x.review.efficiency[1].pairs[0].eligible,false);
 assert.deepEqual(data,before);
});

test('same km jump and date-only charge are visible without reassigning past observations',()=>{
 const data=december();
 data.socSnapshots.push({date:'2026-12-11T12:00',odo:37058,soc:53});
 assert.ok(analyze(data,now).history[0].issues.some(i=>i.kind==='park'&&i.value===-5));
 data.charges[1].date='2026-12-12';
 const x=analyze(data,now);
 assert.ok(x.history[0].items.every(o=>o.odo<37079));
 assert.equal(x.history[0].next.start,null);
});

test('partial estimate is a single auxiliary sample and reference is opt-in',()=>{
 const d=december();
 d.socSnapshots[6].soc=50;
 d.consumptionSnapshots[6].sinceCharge=45;
 const x=analyze(d,now);
 assert.equal(x.review.partial.length,1);
 assert.equal(x.review.partial[0].weight,.5);
 assert.equal(x.rows.length,1);
 assert.equal(x.review.retention,null);
 d.settings.factoryUsableCapacity54=85;
 assert.equal(analyze(d,now).review.retention,100*x.value/85);
});
