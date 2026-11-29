const assert=require('node:assert/strict');
const M=require('../monthly-energy-model.js');
const Range=require('../range-model.js');
const from='2026-01-01',to='2026-03-31';
function report(data){return M.report({from,to,rangeApi:Range,...data});}
let n=0;function check(name,fn){fn();n++;console.log('OK',name);}
check('aylar ve boş dönemler gerçek sıfır olarak sunulmaz',()=>{const r=report({});assert.equal(r.rows.length,3);assert.equal(r.rows[0].displayKwh,null);assert.equal(r.rows[0].chargeCount,0);});
check('20km 24 + 180km 16 = 16.8 weighted',()=>{const r=report({trips:[{date:'2026-01-05',distance:20,consumption:24},{date:'2026-01-08',distance:180,consumption:16}]});assert.equal(r.rows[0].reportedKwh,33.6);assert.equal(r.rows[0].consumptionPer100,16.8);assert.equal(M.tripWeightedMonthly([{date:'2026-01-01',distance:20,consumption:24},{date:'2026-01-20',distance:180,consumption:16}])['2026-01'],16.8);});
check('şarj kWh ile sürüş enerjisi toplanmaz',()=>{const r=report({trips:[{date:'2026-01-08',distance:100,consumption:18}],charges:[{date:'2026-01-08',energy:50,cost:350,type:'DC'}]});assert.equal(r.rows[0].displayKwh,18);assert.equal(r.rows[0].chargeKwh,50);assert.equal(r.rows[0].chargeCost,350);});
check('eksik kWh sıfır tüketim gibi sayılmaz',()=>{const r=report({charges:[{date:'2026-01-01',energy:null},{date:'2026-01-02',energy:20}]});assert.equal(r.rows[0].chargeMissingKwh,1);assert.equal(r.rows[0].chargeKwh,20);});
check('önceki sahip şarjı hariç',()=>{const r=report({charges:[{date:'2026-01-01',energy:200,scope:'previous_owner'},{date:'2026-01-02',energy:20,scope:'owner_history'}]});assert.equal(r.rows[0].chargeKwh,20);});
check('linkedDriveId varsa iki kez hesaplanmaz',()=>{const r=report({trips:[{date:'2026-01-10',distance:100,consumption:20,linkedDriveId:'d1'}],driveSessions:[{id:'d1',complete:true,startAt:'2026-01-10T09:00',endAt:'2026-01-10T10:00',distance:100,consumption:20}]});assert.equal(r.rows[0].reportedKm,100);assert.equal(r.rows[0].reportedCount,1);});
check('bağımsız drive session sayılır',()=>{const r=report({driveSessions:[{id:'d2',complete:true,startAt:'2026-01-10T09:00',endAt:'2026-01-10T10:00',distance:150,consumption:20}]});assert.equal(r.rows[0].reportedKwh,30);});
check('aylar arasında geçen sürüş keyfi paylaşılmaz',()=>{const r=report({driveSessions:[{id:'d3',complete:true,startAt:'2026-01-31T23:00',endAt:'2026-02-01T03:00',distance:150,consumption:20}]});assert.equal(r.rows[1].reportedKm,0);assert.equal(r.rows[1].excludedTrips,1);});
check('seçilen dönemin dışı hariç',()=>{const r=M.report({from:'2026-01-10',to:'2026-01-20',trips:[{date:'2026-01-05',distance:80,consumption:17},{date:'2026-01-15',distance:20,consumption:20},{date:'2026-01-25',distance:30,consumption:25}]});assert.equal(r.rows[0].reportedKm,20);assert.equal(r.rows[0].partial,true);});
check('SOC tahmini sadece alternatif ve şarjsız gözlem',()=>{
const obs=[{id:'a',kind:'observation',date:'2026-01-10T08:00:00+03:00',odo:35000,soc:80},{id:'b',kind:'observation',date:'2026-01-11T09:00:00+03:00',odo:35120,soc:60}];
const r=report({socSnapshots:obs,capacity:88.5});assert.equal(r.rows[0].method,'soc-estimate');assert.equal(r.rows[0].socKm,120);assert.equal(r.rows[0].socKwh,17.7);
const blocked=report({socSnapshots:obs,charges:[{date:'2026-01-10T14:00:00+03:00',energy:15}]});assert.equal(blocked.rows[0].socCount,0);});
check('tüketimi girilmiş yolculuk öncelikli ve SOC ile toplanmaz',()=>{
const obs=[{id:'a',kind:'observation',date:'2026-01-10T08:00:00+03:00',odo:35000,soc:80},{id:'b',kind:'observation',date:'2026-01-11T09:00:00+03:00',odo:35120,soc:60}];
const r=report({socSnapshots:obs,trips:[{date:'2026-01-11',distance:100,consumption:18}]});assert.equal(r.rows[0].method,'reported');assert.equal(r.rows[0].displayKwh,18);assert.equal(r.rows[0].socKwh,17.7);});
check('ay sınırını aşan SOC aralığı hesaba girmez',()=>{const r=report({socSnapshots:[{id:'a',kind:'observation',date:'2026-01-31T14:00:00+03:00',odo:35000,soc:80},{id:'b',kind:'observation',date:'2026-02-01T13:00:00+03:00',odo:35100,soc:60}]});assert.equal(r.rows[1].socCount,0);});
check('ISO UTC timestamps Ankara local günü',()=>{assert.equal(M.localDate('2026-01-31T22:30:00Z'),'2026-02-01');});
check('bozuk tarihler engellenir',()=>{assert.equal(M.localDate('2026-02-31'),null);assert.equal(M.report({from:'2026-03-01',to:'2026-02-01'}).error!==null,true);});
check('geçmiş aylar 120 limit',()=>{assert.equal(M.report({from:'2010-01-01',to:'2026-11-01'}).error!==null,true);});
console.log(`Aylık analiz: ${n} senaryo başarılı`);
