const {analyze}=require('../capacity53'),assert=require('node:assert/strict'),test=require('node:test');
const now=Date.parse('2026-12-15T17:00Z');
function sample(){
 const d={settings:{consumptionCounterConfirmed:true,chargingLedgerComplete:true,referenceCapacity:88,acChargeEfficiency:90,dcChargeEfficiency:95},charges:[],driveSessions:[],trips:[],consumptionSnapshots:[],socSnapshots:[]};
 for(let i=0;i<8;i++){
  const date='2026-12-'+(10+i-3+'').padStart(2,'0')+'T',odo=30000+i*200,id='d'+i;
  d.charges.push({id:'c'+i,date:date+'08:00',odo,type:'AC',durationMin:60,startSoc:30,endSoc:80,energy:40/.9});
  const endAt=date+'13:00';
  d.driveSessions.push({id,complete:true,startAt:date+'10:00',endAt,startOdo:odo,endOdo:odo+200,startSoc:80,endSoc:30,distance:200,consumption:20});
  d.trips.push({id:'t'+i,linkedDriveId:id,distance:200,consumption:20});
  d.consumptionSnapshots.push({date:date+'11:00',odo:odo+50,sinceCharge:20},{date:endAt,odo:odo+200,sinceCharge:20});
 }
 return d;
}
test('counter, linked trips and drives give one result per interval',()=>{
 const d=sample(),before=structuredClone(d),a=analyze(d,now);
 assert.equal(a.rows.length,8);assert.ok(a.rows.every(r=>r.kind==='Sayaç + sürüş'));assert.equal(a.value,80);assert.equal(a.check,80);assert.ok(a.ready);assert.deepEqual(d,before);
});
test('standalone drive and ledger gate',()=>{
 const d=sample();d.settings.consumptionCounterConfirmed=false;d.settings.chargingLedgerComplete=false;
 const a=analyze(d,now);assert.equal(a.value,80);assert.ok(a.rows.every(r=>r.kind==='Sürüş'));assert.ok(!a.ready);
});
test('snapshot SOC only and missing SOC',()=>{
 const d=sample();d.socSnapshots=d.driveSessions.map(x=>({date:x.endAt,odo:x.endOdo,soc:x.endSoc}));d.driveSessions=[];d.trips=[];
 assert.equal(analyze(d,now).value,80);d.socSnapshots=[];assert.equal(analyze(d,now).value,null);
});
test('pre-charge reading closes previous cycle',()=>{
 const d=sample();d.driveSessions=[];d.trips=[];d.consumptionSnapshots=[];d.charges.forEach(c=>c.preChargeConsumption=20);
 assert.equal(analyze(d,now).rows.length,7);
});
test('disagreement excluded and no double counting',()=>{
 const d=sample();d.trips.forEach(t=>t.consumption=25);assert.equal(analyze(d,now).value,null);
});
test('grid alone cannot calibrate, previous owner and future excluded',()=>{
 const d=sample();d.trips=[];d.driveSessions=[];d.charges[0].scope='previous_owner';
 const a=analyze(d,Date.parse('2026-12-10T18:00Z'));assert.equal(a.grid.length,3);assert.equal(a.value,null);assert.ok(!a.ready);
});
test('stale or conflicting charge control blocks route',()=>{
 const d=sample();d.charges.forEach(c=>c.energy=37);assert.ok(!analyze(d,now).ready);assert.equal(analyze(d,now+190*86400000).value,null);
});
test('short drives combine only over continuous SOC and odometer',()=>{
 const d=sample();d.trips=[];d.consumptionSnapshots=[];d.charges=[];
 d.driveSessions=Array.from({length:4},(_,i)=>({id:'s'+i,complete:true,startAt:'2026-12-10T1'+i+':00',endAt:'2026-12-10T1'+i+':45',startSoc:80-i*10,endSoc:70-i*10,startOdo:100+i*40,endOdo:140+i*40,distance:40,consumption:20}));
 assert.equal(analyze(d,now).value,80);
 d.driveSessions[2].startSoc=65;assert.equal(analyze(d,now).value,null);
});
