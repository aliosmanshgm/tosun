const test=require('node:test');
const assert=require('node:assert/strict');
const park=require('../park-soc-model');
const {analyze}=require('../capacity53');
const now=Date.parse('2026-12-15T18:00Z');
const date=(clock)=>'2026-12-15T'+clock+'+03:00';
const snapshot=(id,time,odo,soc)=>({id,date:date(time),odo,soc,kind:'observation'});
const fixture=()=>({settings:{},socSnapshots:[snapshot('a','08:00',37000,66),snapshot('b','08:40',37000,63)],charges:[],driveSessions:[]});

test('same mileage drop preserves observed percentage points and supports optional attribution',()=>{
 const data=fixture();
 const [interval]=park.observations(data,now);
 assert.equal(interval.drop,3);
 assert.equal(interval.to-interval.from,40*60000);
 assert.equal(interval.label,'Nedeni bilinmiyor');
 assert.equal(interval.review,true);
 park.annotate(data,interval,'climate');
 assert.equal(park.observations(data,now)[0].label,'Kabin iklimlendirmesi');
 assert.equal(data.socSnapshots[1].soc,63);
 assert.throws(()=>park.annotate(data,interval,'update'),/değişti/);
 data.socSnapshots.unshift(snapshot('new','08:15',37000,65));
 assert.equal(park.observations(data,now).at(-1).label,'Nedeni bilinmiyor');
});
test('charge, uncertain charge date, movement and overlapping drive block inference',()=>{
 for(const blocker of [
  {charges:[{date:date('08:10'),durationMin:10}]},
  {charges:[{date:'2026-12-15'}]},
  {charges:[{date:date('08:10')}]},
  {driveSessions:[{startAt:date('08:02'),endAt:date('08:25'),complete:true}]},
  {activeDrive:{startAt:date('08:02')}},
 ]){
  assert.deepEqual(park.observations({...fixture(),...blocker},now),[]);
 }
 const d=fixture();d.socSnapshots.splice(1,0,snapshot('move','08:15',37010,65));
 assert.deepEqual(park.observations(d,now),[]);
});
test('simultaneous conflicting or missing readings break the interval',()=>{
 const d=fixture();d.socSnapshots.push(snapshot('same-time','08:00',37000,64));
 assert.deepEqual(park.observations(d,now),[]);
 const e=fixture();e.socSnapshots.splice(1,0,snapshot('missing','08:20',37000,null));
 assert.deepEqual(park.observations(e,now),[]);
});
test('annotated small drop is flagged for capacity without modifying the measured energy',()=>{
 const data=fixture();
 data.settings={consumptionCounterConfirmed:true,referenceCapacity:88,currentSoc:41,currentSocUpdatedAt:date('12:00')};
 data.charges=[{id:'ch',date:date('07:00'),durationMin:30,odo:36900,type:'AC',startSoc:20,endSoc:80}];
 data.socSnapshots[1].soc=65;
 data.socSnapshots.push(snapshot('end','12:00',37160,41));
 data.consumptionSnapshots=[{date:date('08:00'),odo:37000,sinceCharge:13},{date:date('12:00'),odo:37160,sinceCharge:12}];
 const before=analyze(data,now);
 assert.equal(before.blocking,0);
 park.annotate(data,park.observations(data,now)[0],'update');
 const after=analyze(data,now);
 assert.equal(after.blocking,1);
 assert.equal(after.value,before.value);
 assert.equal(after.rows[0].energy,before.rows[0].energy);
 assert.deepEqual(park.latestSaved(data),{soc:41,time:Date.parse(date('12:00'))});
});
