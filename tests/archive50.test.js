const test=require('node:test'),a=require('node:assert/strict'),A=require('../archive50'),D=require('../station-decision');
const now=Date.parse('2026-12-10T14:00Z'),p={departure:'2026-12-10T10:00Z',label:'A → B',points:[{coordinate:[32,39]},{coordinate:[33,39]}],metrics:{distanceKm:100,startSoc:80,arrivalSoc:20,totalMin:90,driveKwh:20}};
function trip(){return {state:'done',initial:p,actual:18,started:now-6000000,finished:now,measured:{km:100,energy:22,temp:16},offset:0,km:100,log:[{kind:'charge',km:40,kwh:44,min:32,cost:0,stationId:'S',now}]} }
test('Önceden kaydedilmiş planı tamamlar, tekrar eklemez',()=>{
 const d={journeys:{records:[{id:'x',plan:p,actual:null}]}};
 a.equal(A.archive(d,trip(),now),'x');a.equal(A.archive(d,trip(),now),'x');
 a.equal(d.journeys.records.length,1);const r=d.journeys.records[0];a.equal(r.actual.metrics.cost,0);a.equal(r.actual.metrics.totalMin,100);a.equal(A.sheets(r)[3][1][1][4],82.5);
});
test('Kullanıcı gerçekleşmesi ve pilot korunur',()=>{
 const d={journeys:{records:[{id:'x',plan:p,actual:{metrics:{driveKwh:19}}}]}},before=structuredClone(d);
 a.throws(()=>A.archive(d,trip(),now));a.deepEqual(d,before);
 a.throws(()=>A.archive({},{...trip(),pilot:true},now));
});
test('Eksik ölçüm sıfıra veya plan km değerine çevrilmez',()=>{
 const t=trip(),d={};t.measured={};delete t.log[0].cost;A.archive(d,t,now);
 const m=d.journeys.records[0].actual.metrics;a.equal(m.distanceKm,null);a.equal(m.driveKwh,null);a.equal(m.cost,null);
});
test('Yön ve sıcaklık ile eşleştirme, ortanca ve üç kayıt eşiği',()=>{
 const d={journeys:{records:[]}};
 for(const [i,v] of [20,22,60,12,12,12,12].entries()){
  d.journeys.records.push({id:String(i),plan:p,actual:{metrics:{distanceKm:100,driveKwh:v}},tracking50:{temp:i<3?16:1}});
 }
 a.equal(A.memory(d,p,16).predicted,22);a.equal(A.forecast(d,p,[{temp:18}]).n,3);a.equal(A.memory(d,p).predicted,12);
 a.equal(A.memory(d,{...p,points:p.points.slice().reverse()}).count,0);
 d.journeys.records[1].tracking50.replans=1;a.equal(A.memory(d,p,16).predicted,null);
});
test('Aynı gün aynı istasyonda defter önceliklidir',()=>{
 const d={};A.archive(d,trip(),now);
 a.equal(D.history(d,'S','DC','2026-12-11').kw,82.5);
 d.charges=[{stationId:'S',date:'2026-12-10',durationMin:30,energy:50,type:'DC'}];
 a.deepEqual(D.history(d,'S','DC','2026-12-11'),{n:1,kw:100});
});
