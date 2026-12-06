'use strict';
const assert=require('node:assert/strict');
for(const f of ['maintenance-model','coverage-model','inspection-model','tire-model','tire-units-model','phase5-model','vehicle-file-model','task-center-model','dashboard-v26-model'])require('../'+f+'.js');
const T=globalThis.TOSUNTaskCenter,D=globalThis.TOSUNDashboard26Model,today='2026-12-06';
const db={settings:{currentOdo:34000,trackingStartOdo:30000},charges:[{odo:35500}],maintenance:{config:{startDate:'2025-01-01',startOdo:0,intervalMonths:24,intervalKm:40000},records:[]},inspection:{config:{firstDueDate:'2026-12-25',intervalMonths:24},records:[]},coverage:{warranties:{vehicle:{startDate:'2024-01-01',durationMonths:36,maxOdo:100000},battery:{startDate:'2024-01-01',durationMonths:96,maxOdo:160000}},policies:[{id:'traffic1',type:'traffic',startDate:'2026-01-01',endDate:'2026-12-20'},{id:'casco1',type:'casco',startDate:'2026-01-01',endDate:'2027-04-01'}]},tasks:{manual:[{id:'my-km',title:'Kontrol',dueOdo:36500,status:'open'},{id:'my-far',title:'Daha sonra',dueOdo:90000,status:'open'},{id:'my-unknown',title:'Tarihsiz görev',status:'open'}],decisions:[],preferences:{horizonDays:30,warnKm:2000}}};
const tasks=()=>T.allTasks(db,{today});const find=id=>tasks().find(t=>t.id===id);
assert.equal(T.latestOdo(db),35500);
assert.equal(find('auto:maintenance-1').kmRemaining,4500);assert.equal(find('auto:maintenance-1').priority,'soon');assert.equal(find('auto:maintenance-1').dueOdo,40000);assert.equal(find('auto:inspection-first').priority,'soon');
assert.equal(find('auto:policy-traffic1').priority,'soon');assert.equal(find('auto:policy-casco1').priority,'normal');assert.equal(find('my-km').priority,'critical');
assert.equal(T.visible(tasks(),{...db.tasks.preferences}).some(x=>x.id==='my-far'),false);assert.equal(T.visible(tasks(),{...db.tasks.preferences}).some(x=>x.id==='my-unknown'),true);
const oldManual=JSON.stringify(db.tasks.manual),old=JSON.stringify(db.maintenance);
assert.throws(()=>T.updateRule(db.tasks,'maintenance',{warnDays:5,priorityDays:6,warnKm:100,priorityKm:0}));assert.throws(()=>T.updateRule(db.tasks,'maintenance',{warnDays:'',priorityDays:0,warnKm:100,priorityKm:0}));
db.tasks=T.updateRule(db.tasks,'maintenance',{warnDays:10,priorityDays:5,warnKm:6000,priorityKm:5000});assert.equal(find('auto:maintenance-1').priority,'critical');assert.equal(find('auto:maintenance-1').reason,'Kilometre öncelikli eşiği');
const before=JSON.stringify(db);const task=find('auto:maintenance-1');assert.equal(JSON.stringify(db),before);db.tasks=T.changeTask(db.tasks,task,'done',{today});assert.equal(find(task.id).status,'done');assert.equal(T.attention(find(task.id)),true);assert(T.visible(tasks(),{status:'urgent'}).some(t=>t.id===task.id));assert(D.tasks(db,35500,today).items.some(t=>t.id===task.id));
db.tasks=T.changeTask(db.tasks,find(task.id),'snooze',{today,until:'2026-12-10'});assert(T.visible(tasks(),{status:'open'}).some(t=>t.id===task.id));assert(T.visible(tasks(),{status:'snoozed'}).some(t=>t.id===task.id));
assert.equal(T.normalize(JSON.parse(JSON.stringify(db.tasks))).preferences.rules.maintenance.priorityKm,5000);assert.equal(JSON.stringify(db.tasks.manual),oldManual);assert.equal(JSON.stringify(db.maintenance),old);
// Source limit changes even on the same due date; new decision must not mask it.
db.maintenance.config.intervalKm=41000;assert.equal(find(task.id).status,'open');
db.tasks=T.updateRule(db.tasks,'maintenance',null);assert.equal(T.ruleFor('maintenance',db.tasks.preferences).warnKm,5000);assert.equal(T.normalize(db.tasks).preferences.horizonDays,30);assert.equal(T.normalize(db.tasks).preferences.warnKm,2000);
// Future policy does not imply currently covered; no source claims are made when no policies exist.
db.coverage.policies=[{id:'old',type:'traffic',startDate:'2025-01-01',endDate:'2026-12-01'},{id:'future',type:'traffic',startDate:'2026-12-20',endDate:'2027-12-20'}];assert.equal(find('auto:policy-future').priority,'critical');assert.match(find('auto:policy-future').title,/bugün geçerli poliçe yok/);
// Missing odometer stays unknown, not zero. Known absolute limit still visible.
const noKm={...db,settings:{},charges:[],tasks:{manual:[{id:'my-lim',title:'Limit',dueOdo:40000}]}},unknown=T.allTasks(noKm,{today});assert.equal(unknown.find(x=>x.id==='my-lim').dueOdo,40000);assert.equal(unknown.find(x=>x.id==='my-lim').kmRemaining,null);assert.equal(unknown.find(x=>x.id==='auto:maintenance-1').dueOdo,41000);
assert.deepEqual(D.normalizeDisplay({density:'bad',taskLimit:100,period:'bad',extraHealth:false}),{density:'balanced',taskLimit:3,period:'month',extraHealth:false});assert.equal(D.normalizeDisplay({density:'compact',taskLimit:5,period:'all'}).period,'all');
console.log('PASS: category thresholds, km-only tasks, legacy rules, source critical protection, source changes, policy gap, unknown km, display normalization.');
