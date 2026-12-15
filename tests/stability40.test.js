const test=require('node:test'),a=require('node:assert/strict'),C=require('../ownership-cost-model'),S=require('../soh-model'),B=require('../battery-review');
const day='2026-12-12';
test('dashboard and battery exclude conflicting and future reports',()=>{
 const tests=['2026-01-01',day,day,'2027-01-01'].map((date,i)=>({date,method:'bms',measuredSoh:99-i}));
 const x=B.review({sohTests:tests},day);
 a.equal(x.conflicts,1);a.equal(S.reference(tests,day).soh,x.last.value);a.equal(x.last.value,99);
});
test('mileage ignores earlier owners and future observations and includes drives',()=>{
 const db={settings:{currentOdo:31000,ownershipStartDate:'2024-05-01'},charges:[{date:day,odo:99000,scope:'previous_owner'},{date:'2027-01-01',odo:98000},{date:'2024-01-01',odo:97000}],driveSessions:[{endAt:day,endOdo:33000}]};
 a.equal(C.currentKm(db,day),33000);a(!C.readings(db).some(r=>r.odo===99000));a.equal(C.currentKm({},day),null);
});
