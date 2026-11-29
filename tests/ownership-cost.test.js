const assert=require('node:assert/strict');
const M=require('../ownership-cost-model.js');
let done=0;
function test(label,fn){fn();done++;console.log('OK',label);}
const base=()=>({
 settings:{ownershipStartOdo:32000,currentOdo:34000,ownershipStartDate:'2026-01-01'},
 charges:[{id:'a',date:'2026-01-10T11:00',scope:'owner_current',cost:100,odo:32200},{id:'b',date:'2026-02-11T10:00',scope:'previous_owner',cost:200,odo:30000},{id:'c',date:'2026-02-11',scope:'owner_current',cost:null}],
 maintenance:{records:[{id:'m',date:'2026-03-01',type:'periodic',cost:500}]},
 service:{visits:[{id:'v',entryDate:'2026-03-01',exitDate:'2026-03-02',maintenanceId:'m',totalCost:2000,paidCost:300}],actions:[{id:'act',visitId:'v',date:'2026-03-01',cost:1000,paid:0}]},
 coverage:{policies:[{id:'p',type:'casco',company:'X',startDate:'2026-05-01',premium:8000,paidAmount:2500,paymentDate:'2026-05-04'},{id:'q',type:'traffic',company:'Y',startDate:'2026-04-01',premium:4000}]},
 tires:{sets:[{id:'s',brand:'A',model:'B',purchaseDate:'2026-06-01',price:6000}],units:[{id:'u1',setId:'s',purchaseDate:'2026-06-01',price:1500},{id:'u2',setId:'s',purchaseDate:'2026-09-15',price:1800}],hotels:[{id:'h',hotel:'T',dropDate:'2026-07-01',fee:1000}],services:[{id:'ts',date:'2026-08-01',cost:300}]},
 inspection:{records:[{id:'i',date:'2026-10-01',fee:2500}]},
 costs:M.defaultData()
});
test('category totals and duplicate suppression',()=>{
 const r=M.report(base());
 // 100+300+2500+4000+6000+1800+1000+300+2500=18500
 assert.equal(r.total,18500);
 assert.equal(r.costPerKm,9.25);
 assert.equal(r.capitalTotal,0);
 assert.equal(r.missing.length,1);
 assert.ok(r.rows.find(x=>x.key==='service_action:act').excluded);
 assert.ok(r.rows.find(x=>x.key==='maintenance:m').excluded);
 assert.ok(r.rows.find(x=>x.key==='tire_unit:u1').excluded);
 assert.equal(r.rows.find(x=>x.key==='tire_unit:u2').excluded,false);
 assert.ok(r.omitted.some(x=>x.key==='charge:b'));
 assert.equal(r.categories.casco.amount,2500);
 assert.equal(r.categories.traffic.amount,4000);
 assert.equal(r.paidKnown,100+300+2500);
});
test('vehicle acquisition tracked as capital, not cost/km',()=>{
 const x=base();x.costs.manual=[{id:'mv',date:'2026-01-01',category:'vehicle_purchase',amount:2000000,title:'Alım'},{id:'parking',date:'2026-01-15',category:'parking',amount:75,title:'Otopark'}];
 const r=M.report(x);assert.equal(r.capitalTotal,2000000);assert.equal(r.total,18575);assert.equal(r.costPerKm,18575/2000);
});
test('manual linked source suppresses original',()=>{
 const x=base();x.costs.manual=[{id:'fix',date:'2026-01-10',category:'energy',amount:120,title:'Düzeltilmiş enerji',linkedSource:'charge:a'}];const r=M.report(x);assert.equal(r.total,18520);assert.ok(r.rows.find(x=>x.key==='charge:a').excluded);
});
test('exclusion and explicit auto inclusion persist',()=>{
 const x=base();x.costs.excluded=['charge:a'];x.costs.includedAuto=['service_action:act'];let r=M.report(x);assert.equal(r.total,18400);assert.equal(r.rows.find(x=>x.key==='service_action:act').excluded,false);assert.equal(r.rows.find(x=>x.key==='service_action:act').amount,0);
});
test('non-negative 0 paid is known zero and invoice is not charged',()=>{
 const x=base();x.service.visits[0].paidCost=0;x.service.visits[0].totalCost=2000;const r=M.report(x);assert.equal(r.total,18200);
});
test('valid date bounds and owner cutoff',()=>{
 const x=base();x.charges.push({id:'old',date:'2025-12-31',cost:900,scope:'owner_history'});
 const r=M.report(x,{from:'2026-01-01',to:'2026-01-31',mode:'range'});assert.equal(r.total,100);
 assert.equal(r.omitted.find(x=>x.key==='charge:old').reason,'Sahiplik başlangıcından önce');
 assert.equal(r.km,null);
});
test('partial date range uses only cost within observed km window for TL/km',()=>{
 const x=base();x.socSnapshots=[{date:'2026-01-05',odo:32040},{date:'2026-01-10',odo:32200}];
 x.costs.manual=[{id:'late',date:'2026-01-20',category:'parking',amount:500,title:'Later parking'}];
 const r=M.report(x,{from:'2026-01-01',to:'2026-01-31',mode:'range'});
 assert.equal(r.total,600);assert.equal(r.km,160);assert.equal(r.kmCostAmount,100);assert.equal(r.costPerKm,100/160);
});
test('zero recorded expenses is not presented as zero TL per kilometre',()=>{
 const x=base();x.charges=[];x.maintenance.records=[];x.service.visits=[];x.service.actions=[];x.coverage.policies=[];x.tires.sets=[];x.tires.units=[];x.tires.hotels=[];x.tires.services=[];x.inspection.records=[];
 const r=M.report(x);assert.equal(r.total,0);assert.equal(r.costPerKm,null);
});
test('no fictional monthly kilometres',()=>{
 const x=base();x.socSnapshots=[{date:'2026-01-05',odo:32040},{date:'2026-01-10',odo:32200},{date:'2026-01-27',odo:32300}];
 const r=M.report(x,{from:'2026-01-01',to:'2026-01-31',mode:'range'});
 assert.equal(r.km,260);assert.equal(r.costPerKm,100/260);assert.equal(r.kmMeta.kind,'observed');
});
test('date missing never contributes silently',()=>{
 const x=base();x.tires.hotels.push({id:'no-date',hotel:'Z',fee:1400});const r=M.report(x);
 assert.equal(r.total,18500);assert.ok(r.omitted.some(x=>x.key==='tire_hotel:no-date'&&x.reason==='Tarih bilinmiyor'));
});
test('invalid manual expense validation',()=>{assert.equal(M.validManual({category:'parking',date:'2026-01-15',title:'A',amount:0}).length,0);assert.ok(M.validManual({category:'parking',date:'2026-02-31',title:'A',amount:-5}).length>=2);});
test('category and annual/month bucket totals',()=>{const r=M.report(base());assert.equal(r.months['2026-01'].amount,100);assert.equal(r.months['2026-03'].amount,300);assert.equal(r.years['2026'].amount,18500);});
test('missing ownership date is signalled, without invented cutoff',()=>{const x=base();x.settings.ownershipStartDate='';const r=M.report(x);assert.equal(r.ownerStartKnown,false);});
test('date range rejects invalid order',()=>{assert.ok(M.report(base(),{from:'2026-11-01',to:'2026-10-01',mode:'range'}).error);});
console.log(`${done} ownership cost tests passed`);
