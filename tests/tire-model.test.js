'use strict';
const assert=require('node:assert/strict');
const M=require('../tire-model.js');
const db=M.defaultData();
const base={id:'a',brand:'Michelin',model:'Pilot Sport',size:'235/45 R19',season:'summer',quantity:4,status:'stored',dotWeek:10,dotYear:2024,rimType:'aluminium',purchaseDate:'2024-04-03',price:42000};
assert.deepEqual(M.setErrors(base),[]);
assert.deepEqual(M.setErrors({...base,dotWeek:53,dotYear:null}).some(Boolean),true);
assert.deepEqual(M.setErrors({...base,quantity:0}).some(Boolean),true);
assert.equal(M.dotStart(10,2024),'2024-03-04');
db.sets.push(base);
assert.equal(M.mileageForSet('a',db,36000).hasHistory,false,'do not invent past mileage');
db.events=[
 {id:'e1',setId:'a',type:'install',date:'2025-04-01',odo:20000,createdAt:'2025-04-01T12:00:00Z'},
 {id:'e2',setId:'a',type:'remove',date:'2025-10-01',odo:28000,createdAt:'2025-10-01T12:00:00Z'},
 {id:'e3',setId:'a',type:'install',date:'2026-04-01',odo:32000,createdAt:'2026-04-01T12:00:00Z'},
 ];
assert.equal(M.mileageForSet('a',db,36000).totalKm,8000,'do not accumulate current odo for stored set');
db.sets[0].status='mounted';
let r=M.mileageForSet('a',db,36000);
assert.equal(r.totalKm,12000);assert.equal(r.active,true);assert.equal(r.unknownIntervals,0);
assert.equal(M.mileageForSet('a',db,31000).unknownIntervals,1);
db.events.push({id:'e4',setId:'a',type:'remove',date:'2026-10-01',odo:35000});
assert.equal(M.mileageForSet('a',db,36000).totalKm,11000,'closed intervals only');
db.measurements.push({id:'m',setId:'a',date:'2026-10-02',tread:{fl:3.1,fr:2.8,rl:null,rr:3.5},pressure:{fl:2.5,fr:2.6,rl:null,rr:null}});
assert.equal(M.depthForSet(base,db).minMm,2.8);
const alerts=M.tireAlerts(db,{today:'2026-11-29'});
assert.ok(alerts.some(x=>x.id==='tires-tread-a'));
const data=M.normalize({...db,config:{winterReminder:'11-01',summerReminder:'04-15',dotReviewYears:6}});
assert.equal(data.sets.length,1);assert.equal(data.events.length,4);
const winter={...base,season:'winter',status:'mounted'};
assert.ok(M.seasonAlerts({sets:[{...base,status:'mounted'}],config:M.DEFAULT_CONFIG},{today:'2026-11-29'}).some(x=>x.date==='2026-11-01'),'active season alert must not roll to next year');
assert.ok(M.seasonAlerts({sets:[winter],config:M.DEFAULT_CONFIG},{today:'2026-11-29'}).some(x=>x.date==='2027-04-15'),'next summer reminder should be available for ICS');
assert.ok(M.seasonAlerts({sets:[winter],config:M.DEFAULT_CONFIG},{today:'2027-05-01'}).some(x=>x.date==='2027-04-15'));
assert.ok(M.seasonAlerts({sets:[{...base,status:'mounted'}],config:M.DEFAULT_CONFIG},{today:'2026-10-15'}).some(x=>x.date==='2026-11-01'),'upcoming winter reminder should export to ICS');
assert.deepEqual(M.measurementErrors({setId:'a',date:'2026-10-02',tread:{fl:3},pressure:{}},db),[]);
assert.ok(M.measurementErrors({setId:'a',date:'2026-10-02',tread:{},pressure:{}},db).length>0);
console.log('tire-model: 19 temel doğrulama başarılı');
