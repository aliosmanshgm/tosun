const assert=require('node:assert/strict');
const P=require('../phase5-model.js');const Tire=require('../tire-model.js');const Maint=require('../maintenance-model.js');const Cover=require('../coverage-model.js');const Insp=require('../inspection-model.js');
globalThis.T10XPhase5=P;globalThis.T10XTire=Tire;globalThis.T10XMaintenance=Maint;globalThis.T10XCoverage=Cover;globalThis.T10XInspection=Insp;
const T=require('../task-center-model.js');
const today='2026-11-29';
const fixture=()=>({
 settings:{currentOdo:40000},
 coverage:{warranties:{vehicle:{startDate:'2024-06-01',durationMonths:36,maxOdo:100000},battery:{startDate:'2024-06-01',durationMonths:96,maxOdo:160000}},policies:[{id:'p1',type:'traffic',company:'Deneme',startDate:'2026-01-01',endDate:'2026-12-04'}],extensions:[]},
 inspection:{config:{firstDueDate:'2026-12-18',intervalMonths:24},records:[]},
 maintenance:{config:{startDate:'2024-06-01',startOdo:0,intervalMonths:24,intervalKm:40000,warnDays:90,warnKm:3000},records:[]},
 service:{issues:[{id:'issue1',title:'Arka amortisör sesi',status:'open'}],interactions:[],partOrders:[{id:'part1',issueId:'issue1',status:'ordered',expectedDate:'2026-12-01'}],followUps:[{id:'follow1',issueId:'issue1',status:'open',dueDate:'2026-11-29',description:'Parça teminini sor'}]},
 tires:Tire.defaultData(),tasks:T.defaultData()
});
let db=fixture();
const all=T.allTasks(db,{today});
assert.ok(all.some(x=>x.id==='auto:policy-p1'));
assert.ok(all.some(x=>x.id==='auto:service-followup-follow1'));
assert.ok(all.some(x=>x.id==='auto:inspection-first'));
const item=all.find(x=>x.id==='auto:service-followup-follow1');
assert.deepEqual(item.target,{kind:'issue',id:'issue1'});
assert.equal(item.status,'open');
assert.equal(item.daysLeft,0);
const expire=all.find(x=>x.id==='auto:maintenance-1');
assert.ok(expire, 'mileage-based maintenance record exists');
assert.equal(expire.priority,'critical');
let next=T.changeTask(db.tasks,item,'done',{today});
db.tasks=next;
assert.equal(T.allTasks(db,{today}).find(x=>x.id===item.id).status,'done');
assert.equal(db.service.followUps[0].status,'open','closing alert does NOT fake service completion');
assert.equal(db.service.followUps[0].dueDate,today);
// Revising the source date creates a fresh task, not an incorrectly suppressed alert.
db.service.followUps[0].dueDate='2026-12-05';
assert.equal(T.allTasks(db,{today}).find(x=>x.id===item.id).status,'open');
const changed=T.allTasks(db,{today}).find(x=>x.id===item.id);
next=T.changeTask(db.tasks,changed,'snooze',{today,until:'2026-12-06'}); db.tasks=next;
assert.equal(T.allTasks(db,{today}).find(x=>x.id===item.id).status,'snoozed');
assert.equal(T.allTasks(db,{today:'2026-12-07'}).find(x=>x.id===item.id).status,'open');
next=T.changeTask(db.tasks,T.allTasks(db,{today}) .find(x=>x.id===item.id),'reopen',{today}); db.tasks=next;
assert.equal(T.allTasks(db,{today}).find(x=>x.id===item.id).status,'open');
const manual={id:'my-01',title:'Servise tekrar ulaş',dueDate:'2026-12-06',notes:'Telefon et',source:'service',createdAt:new Date().toISOString(),status:'open'};
assert.deepEqual(T.validateManual(manual),[]);assert.ok(T.validateManual({...manual,title:''}).length);
db.tasks.manual.push(manual);const m=T.allTasks(db,{today}).find(x=>x.id==='my-01');
assert.equal(m.source,'service');
db.tasks=T.changeTask(db.tasks,m,'done',{today});
assert.equal(T.allTasks(db,{today}).find(x=>x.id==='my-01').status,'done');
assert.equal(T.visible(T.allTasks(db,{today}),{status:'done'}).filter(x=>x.id==='my-01').length,1);
assert.equal(T.visible(T.allTasks(db,{today}),{status:'open',query:'amortisör'}).every(x=>x.title.toLocaleLowerCase('tr-TR').includes('amortisör')),true);
const old=T.normalize(undefined);assert.deepEqual(old.manual,[]);assert.deepEqual(old.decisions,[]);
const anon=T.allTasks({...db,tasks:undefined},{today});assert.ok(anon.length>=4);
// A DOT/tread issue is stable across day boundaries unless a fresh measurement changes.
const tires=Tire.defaultData();tires.sets.push({id:'ti-1',brand:'Test',model:'Winter',size:'235/45R19',season:'winter',status:'mounted',dotWeek:1,dotYear:2024});tires.measurements.push({id:'d1',setId:'ti-1',date:'2026-11-20',tread:{frontLeft:3}});db.tires=tires;
const tire1=T.allTasks(db,{today}).find(x=>x.id==='auto:tires-tread-ti-1');
assert.ok(tire1);const tire2=T.allTasks(db,{today:'2026-11-30'}).find(x=>x.id===tire1.id);
assert.equal(tire1.signature,tire2.signature,'same measurement must not reopen daily');
// A service waiting for parts with unknown ETA remains actionable.
const waiting=fixture();waiting.service.partOrders=[{id:'p-undated',issueId:'issue1',status:'waiting',description:'2 amortisör'}];waiting.service.followUps=[];
const waitingTasks=T.allTasks(waiting,{today});
assert.equal(waitingTasks.filter(t=>t.id==='auto:service-part-p-undated').length,1);
assert.equal(waitingTasks.filter(t=>t.id==='auto:service-issue-issue1').length,0,'do not double count a pending part and the same open case');
waiting.service.partOrders=[];
assert.equal(T.allTasks(waiting,{today}).some(t=>t.id==='auto:service-issue-issue1'),true,'unassigned open case is actionable even without appointment');
const linked={...manual,id:'my-link',linkType:'issue',linkId:'issue1'};
waiting.tasks.manual.push(linked);
assert.deepEqual(T.allTasks(waiting,{today}).find(t=>t.id==='my-link').target,{kind:'issue',id:'issue1'});
console.log('task-center: creation, source parity, derived due dates, deadline refresh, snooze, manual tasks, and tire version tests passed');
