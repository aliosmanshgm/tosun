const test=require('node:test'),a=require('node:assert/strict'),{review}=require('../battery-review');
const at='2026-12-12',b=(date,measuredSoh,odo)=>({date,measuredSoh,odo,method:'bms'}),first=b('2025-12-12',99,0),last=b(at,97,20000);
test('reported values only, distinct days and no writes',()=>{
 const db={sohTests:[last,first,first,{method:'net',date:at,soh:88,referenceCapacity:85},b('2027-02-01',89,34000)]},copy=structuredClone(db);
 const x=review(db,at);a.equal(x.annual,-2);a.equal(x.per10k,-1);a.equal(x.net.value,88);a.equal(x.points.length,2);a.deepEqual(db,copy);
});
test('conflicts, invalid mileage and short spans',()=>{
 a.equal(review({sohTests:[first,last,b(at,90,20000)]},at).delta,null);
 a.equal(review({sohTests:[first,b('2026-01-01',98,30000),last]},at).per10k,null);
 a.equal(review({sohTests:[last,b('2026-12-01',96,null)]},at).annual,null);
 a.equal(review({},at).per10k,null);
});
test('personal sessions and SOC boundaries',()=>{
 const c={date:at,type:'AC',startSoc:20,endSoc:80};
 const r=review({charges:[c,{...c,type:'DC',endSoc:null},{...c,scope:'previous_owner'},{...c,date:'2025-12-12'}]},at,90);
 a.deepEqual(r.mix,{AC:1,DC:1});a.equal(r.pairs,1);a.deepEqual(r.bins,[[1,0],[0,0],[0,1],[0,0]]);
});
