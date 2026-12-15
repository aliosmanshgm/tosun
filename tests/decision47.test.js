'use strict';const test=require('node:test'),A=require('node:assert/strict'),T=require('../charge-tariff-model'),W=require('../tariff-workbook'),L=require('../brand-logo');const today='2026-12-10',base={provider:'Trugo',type:'DC',price:14.98,from:'2026-11-01',checkedOn:today,source:'Teyit',confirmed:true},campaign={provider:'Trugo',type:'DC',name:'T10X Aralık',method:'percent',value:20,from:'2026-12-01',until:'2027-01-01',vehicleBrand:'Togg',vehicleModel:'T10X',right:'T10X hak',checkedOn:today,source:'Teyit',confirmed:true},right={provider:'Trugo',name:'T10X hak',from:'2026-12-01',until:'2027-02-01',checkedOn:today,source:'Teyit',confirmed:true};const price=T.create(base,[],today),c=T.createBenefit(campaign,'campaign',[],today),r=T.createBenefit(right,'right',[],today);const book={records:[price],campaigns:[c],entitlements:[r]},q={provider:'Trugo',type:'DC',power:180,date:today,time:'12:00',vehicleBrand:'Togg',vehicleModel:'T10X'};const rate=(d,change={})=>T.effective(d.records,{...q,...change},null,T.benefits(d));
const {evaluate,rank,history}=require('../station-decision'),P=require('../station-price-view');
const params={net:40,consumption:20,speed:40,value:120};
const station={price:10,km:10,wait:0,limit:180,observed:60,fallback:80};
test('Sapma, enerji ve zaman',()=>{
 const x=evaluate(station,params);A.equal(x.energy,42);A.equal(x.drive,15);A.equal(x.charge,42);A.equal(x.cost,420);A.equal(x.score,534);
});
test('En hızlı, dengeli ve en ekonomik sıralaması',()=>{
 const x=evaluate(station,params),y=evaluate({...station,km:0,observed:null,price:11},params);
 A.deepEqual(rank([y,x]),[x,y,y]);A.equal(rank([x,evaluate({...station,km:0,price:11,wait:45},params)])[2],x);
});
test('Ücretsiz şarj, soket sınırı ve geçersiz parametreler',()=>{
 const x=evaluate({...station,price:0,limit:11},params);A.equal(x.kw,11);A.equal(x.cost,0);
 for(const bad of [{km:NaN},{price:null},{km:-1},{wait:-1}])A.equal(evaluate({...station,...bad},params),null);
});
test('Sadece aynı istasyon, sahiplik, tip ve geçerli geçmiş',()=>{
 const a={date:today,stationId:'S',type:'DC',durationMin:30,energy:40};
 const db={charges:[a,{...a,durationMin:60,energy:50},{...a,scope:'previous_owner'},{...a,date:'2027-01-01'},{...a,type:'AC'},{...a,stationId:'X'}]};
 A.deepEqual(history(db,'S','DC',today),{kw:60,n:2});
});
test('Kişisel hak ile indirimli soket teklifi',()=>{
 const ctx=P.context({tariffs:book,vehicleIdentity:{profile:{brand:'Togg',model:'T10X'}}},{date:today,time:'12:00'});
 const [offer]=ctx.station({id:'S',brand:'Trugo',registrySource:'epdk-rest',sockets:[{type:'DC',id:'1',connector:'DC_CCS',powerKw:180}]}).rows;
 A.equal(offer.discount,true);A.equal(evaluate({...station,price:offer.rate.price,km:0},params).cost.toFixed(2),'479.36');
});
