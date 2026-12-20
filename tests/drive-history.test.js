const {test} = require('node:test');
const assert = require('node:assert/strict');
const {update} = require('../drive-history');
function example() {
  const startAt = '2026-11-14T10:00:10+03:00';
  const endAt = '2026-11-14T11:15:11+03:00';
  return {
    settings:{currentOdo:120,currentSoc:45,currentSocUpdatedAt:endAt},
    driveSessions:[{id:'drive',startAt,endAt,startOdo:100,endOdo:120,startSoc:50,endSoc:45,complete:true,distance:20,consumption:18}],
    socSnapshots:[
      {id:'st',date:startAt,odo:100,soc:50,kind:'drive_start',sessionId:'drive'},
      {id:'end',date:endAt,odo:120,soc:45,kind:'drive_end',sessionId:'drive'}
    ],
    trips:[{id:'t',linkedDriveId:'drive',route:'Ankara'}],
    consumptionSnapshots:[
      {id:'stc',date:startAt,odo:100,source:'dashboard-quick',sinceCharge:18},
      {id:'endc',date:endAt,odo:120,source:'dashboard-quick',sinceCharge:19}
    ],
  };
}
test('shifting both boundaries preserves their respective counter readings', () => {
  const d = example();
  const oldEnd = d.driveSessions[0].endAt;
  update(d,'session','drive',{startAt:oldEnd,startOdo:120,endAt:'2026-11-14T12:10:00+03:00',endOdo:135,startSoc:46,endSoc:42,consumption:20});
  assert.equal(d.consumptionSnapshots[0].odo,120);
  assert.equal(d.consumptionSnapshots[1].odo,135);
  assert.equal(d.consumptionSnapshots[1].sinceCharge,19);
  assert.equal(d.socSnapshots[1].soc,42);
  assert.equal(d.settings.currentSoc,42);
  assert.equal(d.trips[0].distance,15);
  assert.equal(d.trips[0].route,'Ankara');
});
test('rejects stale data and reversed mileage without mutating records', () => {
  const d = example();
  const before = structuredClone(d);
  assert.throws(() => update(d,'session','drive',{},'{}'),/Kayıt değişti/);
  const drive = d.driveSessions[0];
  assert.throws(() => update(d,'session','drive',{...drive,endOdo:90}),/kilometresi/);
  assert.deepEqual(d,before);
});
