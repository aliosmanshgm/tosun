const test=require('node:test'),a=require('node:assert/strict'),M=require('../trip-live');
const line=[[32,39],[34,39]],draft=[{kind:'start',coordinate:line[0]},{kind:'end',coordinate:line[1],label:'Son'}];
const snapshot={verified:true,points:draft,reserve:15,metrics:{startSoc:85}};
const plan={totalKm:200,totalMin:150,feasible:true,roadChecked:true,route:{coordinates:line},arrivalSoc:30,stops:[{station:{id:'A'},actualKm:120,arrivalSoc:25,departureSoc:65}]};
const trip=()=>({state:'active',plan:M.build(plan,snapshot,null,draft),index:0,actual:85,km:0,offset:0,log:[]});
test('Konumu yol üzerine yansıtma ve geri dönüş',()=>{
 const p=trip().plan;a.ok(Math.abs(M.locate(p,[32.8,39],0)-80)<.001);a.deepEqual(M.position(p,80),[32.8,39]);
 a.throws(()=>M.locate(p,[32.8,40],0));a.throws(()=>M.locate(p,[32.8,39],100));
});
test('Çakışan gidiş ve dönüşte GPS seçim yapmaz',()=>{
 const p=trip().plan;p.line.push(p.line[0]);p.dist.push(400);a.throws(()=>M.locate(p,[33,39],0));
});
test('Plan sapması rezerv altına düşer',()=>{
 const t=trip(),e=M.record(t,80,33,'measure');a.equal(e.diff,-12);a.equal(e.remaining,120);a.equal(e.arrival,13);a.equal(e.risk,true);
});
test('Durak atlanamaz, geçersiz girişte veri korunur',()=>{
 const t=trip(),copy=structuredClone(t);for(const args of [[130,25],[110,101],[0,NaN],[-1,20],[10,70,'charge'],[0,30,'finish']])a.throws(()=>M.record(t,...args));a.deepEqual(t,copy);
});
test('Şarj sonrası ve atlanan şarjda ölçüm esas',()=>{
 const t=trip();a.equal(M.record(t,120,70,'charge').arrival,35);a.equal(M.record(trip(),120,25,'skip').risk,true);
 M.record(t,200,34,'finish');a.equal(t.state,'done');a.throws(()=>M.record(t,200,34,'measure'));
});
test('Duraklatılmış takip ve geriye giriş engellenir',()=>{
 const t=trip();M.record(t,50,60,'measure');a.throws(()=>M.record(t,45,65,'measure'));t.state='paused';a.throws(()=>M.record(t,60,55,'measure'));
});
test('Kalan rotada tamamlanan ara nokta çıkar, gelecek ziyaret korunur',()=>{
 const t=trip();t.km=50;t.plan.via=[{km:20,point:{kind:'via'}},{km:180,point:{kind:'visit'}}];
 a.deepEqual(M.remaining(t).map(x=>x.kind),['start','visit','end']);
});
test('Onaysız yol ve rezerv altı durak reddedilir',()=>{
 a.throws(()=>M.build({...plan,roadChecked:false},snapshot,null,draft));a.throws(()=>M.build(plan,{...snapshot,reserve:30},null,draft));
});
