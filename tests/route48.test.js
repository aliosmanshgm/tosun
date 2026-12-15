const test=require('node:test'),a=require('node:assert/strict'),{compare}=require('../route-stations');
const row=(cost,totalMin,changes={})=>({plan:{feasible:true,roadChecked:true,detourKm:5,totalKm:405,arrivalSoc:20,cost,totalMin,stops:[{arrivalSoc:15,station:{id:'A'}}],...changes}});
test('Sınırda varış geçerli, ikinci durak da denetlenir',()=>{
 const r=row(20,40),x=structuredClone(r);x.plan.stops.push({arrivalSoc:14.9,station:{}});
 a.equal(compare([r,x],15,100).length,1);a.equal(compare([r],NaN,100).length,0);
});
test('Doğrulama, mesafe ve SOC eksikse seçim sunulmaz',()=>{
 for(const change of [{roadChecked:false},{detourKm:null},{arrivalSoc:NaN},{feasible:false},{stops:[{station:{}}]}])a.equal(compare([row(1,2,change)],15,0).length,0);
});
test('Fiyatı olmayan plan sürede yarışır',()=>{
 const rows=compare([row(null,20),row(100,30)],15,60);
 a.deepEqual(rows.map(r=>r.badges),[['En hızlı'],[]]);
});
test('Zaman değeri ve ücretsiz şarj',()=>{
 const rows=[row(0,100),row(20,40)],copy=structuredClone(rows);
 a.deepEqual(compare(rows,15,60).map(r=>r.badges),[['En ekonomik'],['En hızlı','Dengeli']]);a.deepEqual(copy,rows);
});
test('Duraksız yol için yapay şarj durağı oluşturulmaz',()=>{
 const [r]=compare([row(null,60,{stops:[],roadChecked:false,detourKm:undefined})],15,60);a.equal(r.cost,0);a.equal(r.plan.stops.length,0);
});
