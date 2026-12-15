const test=require('node:test'),assert=require('node:assert/strict'),H=require('../maintenance-hub-model');
const today='2026-12-12',data={maintenance:{config:{startDate:'2025-01-01',startOdo:0,intervalKm:40000,intervalMonths:24}},service:{issues:[{id:'a',status:'resolved',title:'Kapı'}],followUps:[{id:'f',issueId:'a',status:'open',dueDate:'2026-12-13',description:'Sonuç'}]}};
const build=odo=>H.build(data,{today,currentOdo:odo});
test('closed issue, separate pending work and mileage cutoff',()=>{
 const copy=structuredClone(data),x=build(40000),rows=H.agenda(x);
 assert.equal(x.stats.openIssues,0);assert.equal(rows[0].date,'');assert.match(rows[1].title,/Arıza çözüldü/);
 assert.deepEqual(data,copy);assert.equal(H.agenda(build(39999))[1].date,'2027-01-01');
});
test('forecast vs calendar, no duplicate date, horizon',()=>{
 const x=build(20000);x.upcoming[0].kmDate=x.upcoming[0].firstEstimated='2026-12-18';x.upcoming[0].firstBy='km';
 x.serviceTasks.push({id:'far',date:'2027-03-01',title:'Later'});
 assert.equal(H.agenda(x,30).length,2);assert.equal(H.agenda(x,90).length,3);
 assert.equal(H.agenda(x)[1].estimate,true);
});
test('ICS excludes past, escapes text and folds UTF8',()=>{
 const s=H.calendar([{id:'1',title:'Ö'.repeat(90)+';\nBEGIN:VEVENT',date:today,detail:'x'},{date:'2026-12-10'},{date:''}],today);
 assert.equal(s.split('\r\nBEGIN:VEVENT').length,2);assert(s.includes('DTSTART;VALUE=DATE:20261212'));assert(s.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
});
