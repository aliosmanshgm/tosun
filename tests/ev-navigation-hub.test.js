'use strict';
const test=require('node:test'),A=require('node:assert/strict'),M=require('../ev-navigation-hub-model.js');
const p={feasible:true,roadChecked:true,dynamicWeather:{status:'stable'},arrivalSoc:43};
const x={plan:p,target:45,reserve:15,tolerance:5,exportAllowed:true};
test('consolidated overview separates verified, road only, preliminary and unavailable states',()=>{
 A.equal(M.summary(x).state,'verified');A.equal(M.summary({...x,plan:{...p,dynamicWeather:null}}).state,'road');A.equal(M.summary({...x,plan:{...p,roadChecked:false}}).state,'estimate');A.equal(M.summary({...x,plan:null}).state,'empty');
 for(const y of [{locked:true},{assistant:{failed:true}},{assistant:{economicStale:true}},{assistant:{roadBusy:true}},{browsing:true}])A.notEqual(M.summary({...x,...y}).transfer,'Aktarım uygun');
 A.equal(M.summary({...x,exportAllowed:false}).transfer,'Kapalı · mevcut doğrulama ve pilot kuralları');
});
test('SOC overview preserves reserve and does not reject excess arrival energy',()=>{
 A.equal(M.summary(x).soc.floor,40);A.equal(M.summary(x).soc.classification,'tolerance');A.equal(M.summary({...x,reserve:44}).soc.floor,44);A.equal(M.summary({...x,reserve:44}).soc.classification,'below');A.equal(M.summary({...x,plan:{...p,arrivalSoc:55}}).soc.classification,'above');A.equal(M.summary({...x,assistant:{roadBusy:true}}).soc.arrival,null);A.equal(M.summary({...x,target:null}).soc,null);
});
test('external EV adoption needs fresh matching inputs, geometry and unique matched nonempty stops',()=>{
 const result={meetsReserve:true,coordinates:[[32,39],[31,39]],stops:[{}]},a={fresh:true,inputsMatch:true,pointCount:2,result,matches:[{station:{id:'1'}}]};A.equal(M.canAdopt(a),true);
 for(const patch of [{locked:true},{busy:true},{fresh:false},{inputsMatch:false},{pointCount:3},{result:{...result,meetsReserve:false}},{result:{...result,coordinates:[]}},{result:{...result,stops:[]},matches:[]},{matches:[]},{matches:[{station:null}]},{result:{...result,stops:[{},{}]},matches:[{station:{id:1}},{station:{id:'1'}}]}])A.equal(M.canAdopt({...a,...patch}),false);
});
