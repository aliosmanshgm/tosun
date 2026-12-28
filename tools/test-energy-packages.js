'use strict';
const assert=require('node:assert/strict');
const T=require('../charge-tariff-model');
const M=require('../ev-charge-opt-model');
const date='2026-12-28', departure=Date.parse(date+'T10:00:00+03:00');
const data={name:'EnWin test',provider:'En Yakıt',boughtOn:date,kwh:40,paid:400,kind:'DC',scope:'stations',stationIds:['EN-1'],split:true};
const p=T.savePackage(data,null,date);
const use=T.recordPackageUse(p,{date,kwh:10,chargeId:'charge-1'},date);
assert.deepEqual(T.packageBalance(use),{used:10,remaining:30,unit:10});
assert.throws(()=>T.recordPackageUse(use,{date,kwh:31},date),/bakiye/);
assert.throws(()=>T.recordPackageUse(use,{date,kwh:2,chargeId:'charge-1'},date),/zaten/);
assert.throws(()=>T.savePackage({...data,kwh:9},use,date),/uyuşmuyor/);
assert.equal(T.normalize(JSON.parse(JSON.stringify({energyPackages:[use]}))).energyPackages[0].uses[0].kwh,10);
const stop=(id,gridKwh,arrivalMinute=0)=>({station:{id,brand:'En Yakıt',power:150},gridKwh,arrivalMinute,chargeMin:20});
const plan={feasible:true,stops:[stop('EN-1',20),stop('EN-1',20,40),stop('EN-2',10,60)]};
const tariff=(provider,price)=>T.create({provider,type:'DC',from:date,checkedOn:date,source:'Test',confirmed:true,price},[],date);
const normal=tariff('En Yakıt',15), book={records:[normal],energyPackages:[use]};
const estimate=T.estimate(plan,book,departure);
assert.equal(estimate.packageKwh,30);
assert.equal(estimate.packageCost,300);
assert.equal(estimate.cashKnownCost,300);
assert.equal(estimate.total,600);
assert.equal(estimate.stops[1].packageUses[0].remaining,0);
assert.equal(T.packageBalance(use).remaining,30);
assert.equal(T.estimate(plan,book,departure,{mode:'manual',manual:12}).packageKwh,undefined);
assert.equal(T.estimate({feasible:true,stops:[stop('EN-1',12)]},{energyPackages:[p]},departure).total,120);
const partial=T.estimate({feasible:true,stops:[stop('EN-1',45)]},{energyPackages:[p]},departure);
assert.equal(partial.total,null);assert.equal(partial.missingKwh,5);
const whole=T.savePackage({...data,split:false},null,date);
assert.equal(T.estimate({feasible:true,stops:[stop('EN-1',45)]},{records:[normal],energyPackages:[whole]},departure).total,675);
const expiry=T.savePackage({...data,lastDay:date},null,date);
assert.equal(T.estimate({feasible:true,stops:[stop('EN-1',10,829)]},{records:[normal],energyPackages:[expiry]},departure).total,150);
const unsure=T.savePackage({...data,scope:'unknown',kind:''},null,date);
assert.equal(T.estimate(plan,{records:[normal],energyPackages:[unsure]},departure).total,750);
const route={distanceKm:200,durationMin:140,coordinates:[[30,39],[32,39]]};
const visible=[
  {id:'EN-1',brand:'En Yakıt',coordinate:[31,39],routeKm:100,offsetKm:0.1},
  {id:'OTHER',brand:'Başka ağ',coordinate:[31.01,39],routeKm:101,offsetKm:0.05}
].map(x=>({...x,source:'epvys',registrySource:'epdk-rest',planningEligible:true,locationSource:'epdk-rest',
  connections:[{currentType:'DC',type:'DC_CCS',powerKw:150}]}));
const trip=[{km:200,normalKwh:60,pessimisticKwh:60}];
const options={capacity:80,startSoc:50,reserve:10,destinationSoc:20,maxSoc:80,maxPower:180,minPower:50,powerFactor:90,
  efficiency:95,overhead:6,detourFactor:1,detourSpeed:35,detourRate:22,price:null,scenario:'normal'};
const records=[normal,tariff('Başka ağ',14)];
const rank=tariffs=>M.optimizeCorridor(route,trip,[],options,{visible,corridorMode:1,
  economic:{tariffs,pricing:{mode:'tariffs'},timeValue:150,departure}}).plans.find(p=>p.mode==='cheapest');
assert.equal(rank({records}).stops[0].station.id,'OTHER');
const packagePlan=rank({records,energyPackages:[use]});
assert.equal(packagePlan.stops[0].station.id,'EN-1');
assert.equal(packagePlan.cost,T.estimate(packagePlan,{records,energyPackages:[use]},departure).total);
console.log('PASS: ledger, scope, date, remaining balance, and finite-balance route ranking.');
