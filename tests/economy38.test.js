const test=require('node:test'),a=require('node:assert/strict'),E=require('../charge-economy'),C=require('../ownership-cost-model'),T=require('../charge-tariff-model');
const at=T.localTime().date;
const charges=[10,20,30].map((energy,i)=>({id:String(i),date:'2026-01-0'+(i+1),energy,cost:i*60,odo:1000+i*100,type:i?'DC':'AC'}));
function run(rows){const db={charges:rows};return E.build(db,C.report(db),at)}
test('weighted average, first payment excluded for distance, free and previous owner',()=>{
 const x=run([...charges,{...charges[2],id:'p',scope:'previous_owner'}]);a.equal(x.totals.price,3);a.equal(x.perKm,.9);a.equal(E.scenario(x.rows,2,'DC').difference,80);
 a.equal(run([{...charges[0],cost:90},...charges.slice(1)]).perKm,.9);
});
test('incomplete payment, missing energy and meter reversal',()=>{
 const x=run([charges[0],{...charges[1],cost:null},{...charges[2],energy:null}]);a.equal(x.missing,1);a.equal(x.totals.total,120);a.equal(x.totals.price,0);a.equal(x.perKm,null);
 a.equal(run([...charges.slice(0,2),{...charges[2],odo:1050}]).perKm,null);
});
test('home labeling and user rate',()=>{
 a.equal(E.area({type:'AC'}),'Belirsiz');a.equal(E.area({provider:'Ev'}),'Ev');a.equal(E.area({type:'DC'}),'Dışarı');
 const r=T.create({provider:'Test',type:'DC',price:10,from:at,checkedOn:at,source:'Test data',confirmed:true},[],at);
 a.equal(E.rates({records:[r]},at).length,1);a.equal(E.rates({records:[r,{...r,id:'p',minPower:100}]},at).length,0);
});
