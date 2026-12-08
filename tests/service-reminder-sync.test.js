'use strict';
const A=require('node:assert/strict');
for(const m of ['service-model','maintenance-model','coverage-model','inspection-model','phase5-model','task-center-model','dashboard-v26-model'])require('../'+m+'.js');
const P=globalThis.T10XPhase5,T=globalThis.TOSUNTaskCenter;
const Dashboard=require('../dashboard-v26-model.js');
const today='2026-12-08';
const db={settings:{currentOdo:36906},service:{issues:[{id:'i',title:'Amortisor sesi',status:'resolved',stage:'closed',firstVisitId:'v'}],visits:[{id:'v',status:'closed',entryDate:'2026-11-13',center:'Servis'},{id:'v2',status:'closed',entryDate:'2026-12-02'}],interactions:[{id:'old',issueId:'i',date:'2026-11-01',appointmentDate:'2026-11-13'}],visitIssues:[{id:'l',visitId:'v',issueId:'i',outcome:'resolved',decidedDate:'2026-11-13'}],partOrders:[],followUps:[]},inspection:{config:{firstDueDate:'2026-12-18'},records:[]},tasks:T.defaultData()};
const sources=()=>P.reminders(db,{today}).filter(x=>x.source==='service');
const tasks=()=>T.allTasks(db,{today}).filter(x=>x.source==='service');
const dash=()=>Dashboard.tasks(db,36906,today);
const ids=()=>sources().map(x=>x.id).sort();
// User screenshot fixture: acknowledged expired legacy appointment must disappear, not just change status.
const before=JSON.stringify(db.service);db.tasks.decisions.push({id:'auto:service-appointment-old',signature:'service-appointment-old|2026-11-13|Servis randevusu · Amortisor sesi',status:'done'});
A.deepEqual(ids(),[]);A.equal(tasks().length,0);A.equal(dash().critical,0);A.equal(dash().items.filter(x=>x.source==='inspection').length,1);A.equal(JSON.stringify(db.service),before);
// Reopened issue still must not resurrect an already matched completed appointment.
db.service.issues[0].status='open';A.deepEqual(ids(),['service-issue-i']);
// Planned visit with multiple issues creates only one actual appointment task.
db.service.issues.push({id:'j',title:'Other',status:'open'});db.service.visits.push({id:'new',status:'planned',entryDate:'2026-12-10',center:'Servis'});db.service.visitIssues.push({id:'n1',visitId:'new',issueId:'i'},{id:'n2',visitId:'new',issueId:'j'});db.service.interactions.push({id:'newlegacy',issueId:'j',appointmentDate:'2026-12-10'});
A.deepEqual(ids(),['service-visit-new']);A.deepEqual(tasks()[0].target,{kind:'visit',id:'new'});A.equal(dash().items.filter(x=>x.source==='service').length,1);
// Cancellation closes reminder but does not close complaints.
db.service.visits.at(-1).status='cancelled';A.deepEqual(ids(),['service-issue-i','service-issue-j']);
// Explicit open dependencies remain actionable even on a resolved file.
db.service.issues[0].status='resolved';db.service.issues[1].status='resolved';db.service.partOrders.push({id:'p',issueId:'i',status:'waiting'});db.service.followUps.push({id:'f',issueId:'i',status:'open',dueDate:'2026-12-07'});A.deepEqual(ids(),['service-followup-f','service-part-p']);A.equal(dash().critical,1);
db.service.partOrders[0].status='installed';db.service.followUps[0].status='done';A.deepEqual(ids(),[]);
// An unlinked legacy appointment for a still-open issue must not be hidden.
db.service.issues[0].status='open';db.service.interactions.push({id:'unmatched',issueId:'i',appointmentDate:'2026-12-06'});A.deepEqual(ids(),['service-appointment-unmatched']);A.equal(tasks()[0].priority,'critical');
// A planned visit without an issue is independent and actionable.
db.service.visits.push({id:'standalone',status:'planned',entryDate:'2026-12-12'});A(ids().includes('service-visit-standalone'));db.service.visits.at(-1).status='active';A(ids().includes('service-visit-standalone'));db.service.visits.at(-1).status='closed';A(!ids().includes('service-visit-standalone'));
// A service visit must never close a periodic maintenance deadline. Explicit milestone does.
db.maintenance={config:{startDate:'2024-05-01',startOdo:0,intervalMonths:24,intervalKm:40000},records:[]};const m=()=>T.allTasks(db,{today}).find(x=>x.source==='maintenance');A.equal(m().sourceId,'maintenance-1');A.equal(m().priority,'critical');db.maintenance.records.push({id:'m',type:'periodic',milestone:1,date:'2026-12-02',odo:36500});A.equal(m().sourceId,'maintenance-2');A.equal(m().date,'2028-05-01');
console.log('PASS service reminder synchronization: screenshot regression, closed/cancelled/active visits, legacy fallback, explicit dependencies, dashboard/inspection parity, maintenance milestones and read-only history.');
