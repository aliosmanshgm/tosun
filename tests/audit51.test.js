const test=require('node:test'),a=require('node:assert/strict'),D=require('../station-decision'),A=require('../archive50'),S=require('../data-safety');
const now=Date.parse('2026-12-01T12:00Z'),at='2026-12-01';
const c={type:'DC',stationId:'S',date:at,energy:20,durationMin:30,cost:0};
const l={kind:'charge',now,actual:60,km:20,stationId:'S',kwh:20,min:30};
const j={id:'j',plan:{metrics:{}},actual:{from:at,to:at,metrics:{}},tracking50:{started:now-1,finished:now+5,log:[{...l,kwh:50,now:now-1},l]}};
test('İki şarj bir fiş, tek eşleşme',()=>{
 const d={charges:[c],journeys:{records:[j]}},copy=structuredClone(d);
 a.deepEqual(D.indexHistory(d,at)('S','DC'),{n:2,kw:70});a.deepEqual(d,copy);
});
test('Eski sahibin fişi ve gelecek oturumlar',()=>{
 const d={charges:[{...c,scope:'previous_owner'}],journeys:{records:[j]}};
 a.equal(A.station(d,'S','DC',at).length,2);a.equal(A.station(d,'S','DC','2026-11-30').length,0);
});
test('Bozuk ölçüm, eksik ücret ve sıfır TL ayrımı',()=>{
 const d={charges:[c,{...c,cost:null}],journeys:{records:[{...j,tracking50:{...j.tracking50,log:[l,{...l,actual:-5}]}}]}};
 const copy=structuredClone(d),r=S.inspect(d);
 a.equal(r.audit.missing,1);a.equal(r.audit.repeatDays,1);a.ok(r.issues.some(x=>x.code==='J_ORDER'));a.deepEqual(d,copy);
});
test('Bozuk kayıtlar arşiv güncellemesinde kaybolmaz',()=>{
 const d={journeys:{records:[{},j]}},copy=structuredClone(d);
 a.throws(()=>A.archive(d,{initial:{metrics:{},points:[{}]},state:'done'}),/Okunamayan/);a.deepEqual(d,copy);
});
test('Kimlik çakışması başarı gibi görünmez',()=>{
 const d={journeys:{records:[j]}};
 a.throws(()=>A.archive(d,{initial:{metrics:{},points:[{}]},started:now-1,finished:now+99,state:'done'}),/çakışıyor/);
});
