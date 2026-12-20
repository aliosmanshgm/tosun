const test=require('node:test'),a=require('node:assert/strict'),{analyze}=require('../capacity53');
const now=Date.parse('2026-12-15T14:00Z');
function quick(){
 const d={settings:{referenceCapacity:88,consumptionCounterConfirmed:true},charges:[{id:'c',date:'2026-12-01T08:00',durationMin:60,type:'DC',odo:10000,endSoc:90,startSoc:30}],socSnapshots:[],consumptionSnapshots:[]};
 for(const [i,km] of [50,140,200].entries()){
  const p={date:'2026-12-0'+(i+1)+'T13:00',odo:10000+km};
  d.socSnapshots.push({...p,kind:'observation',soc:90-km/4});
  d.consumptionSnapshots.push({...p,sinceCharge:20});
 }
 return d;
}
test('quick only, three observations, one interval',()=>{
 const d=quick(),before=structuredClone(d),r=analyze(d,now);
 a.equal(r.observations.length,3);a.equal(r.rows.length,1);a.equal(r.value,80);a.equal(r.history[0].estimates.length,2);a.equal(r.observations[2].step,80);a.deepEqual(d,before);
});
test('missing last SOC falls back to valid earlier pair',()=>{
 const d=quick();d.socSnapshots.pop();a.equal(analyze(d,now).rows[0].hi,10140);
});
test('mismatched times do not join',()=>{
 const d=quick();for(const x of d.socSnapshots)x.date=x.date.replace('13:00','13:10');
 a.equal(analyze(d,now).value,null);
});
test('inconsistent intermediate values flag cycle',()=>{
 const d=quick();d.socSnapshots[1].soc=49;a.equal(analyze(d,now).unstable,1);
});
test('confirmation and missing energy',()=>{
 const d=quick();d.settings.consumptionCounterConfirmed=false;a.equal(analyze(d,now).value,null);
 d.settings.consumptionCounterConfirmed=true;d.consumptionSnapshots=[];a.equal(analyze(d,now).value,null);
});
test('charge comparison uses own anchor only',()=>{
 const d=quick();d.settings.dcChargeEfficiency=90;d.charges[0].energy=54;
 a.equal(analyze(d,now).rows[0].h.charge,81);
});
