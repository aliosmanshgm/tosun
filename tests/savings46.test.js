const test=require('node:test'),a=require('node:assert/strict'),{analyze,shift,forecast}=require('../savings');
const row=(type,cost,energy=10,durationMin=null)=>({type,cost,energy,durationMin,provider:'Test',stationId:'A'});
test('Ağırlıklı birim bedel, ücretsiz şarj ve süre kapsamı',()=>{
 const rows=[row('DC',0,10,10),row('DC',300,30,20),row('DC',100),row('DC',null),row('AC',12,0)],copy=structuredClone(rows);
 const x=analyze(rows);a.equal(x.DC.providers[0].price,8);a.equal(x.DC.sites[0].power,80);a.equal(x.skipped,2);a.deepEqual(rows,copy);
});
test('Geçiş sadece DC enerjisini taşır',()=>{
 const x=analyze([row('AC',30),row('DC',100)]);
 a.deepEqual(shift(x,50),{energy:5,delta:35,cost:95,share:75});
 a.equal(shift(x,0).cost,130);a.equal(shift(x,100).share,100);
});
test('Pahalı AC ve eksik veri',()=>{
 a.equal(shift(analyze([row('DC',0),row('AC',50)]),100).delta,-50);
 a.equal(shift(analyze([row('DC',120)]),25),null);
});
const db={charges:['2025-10','2025-11','2025-12','2026-01'].map((m,i)=>({...row('AC',i*50),id:m,date:m+'-10'}))};
test('Tahmin takvim yılı geçişinde açık ayı dışlar',()=>{
 const f=forecast(db,'2026-01-14');a.equal(f.mean,50);a.equal(f.next,'2026-02');
});
test('Eksik ay veya eksik tutarda tahmin üretilmez',()=>{
 const q=structuredClone(db);q.charges.push({...q.charges[0],cost:null,id:'unknown'});
 a.equal(forecast(q,'2026-01-14').mean,null);a.equal(forecast(db,'2025-12-14').mean,null);
});
