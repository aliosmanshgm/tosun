const test=require('node:test'),a=require('node:assert/strict'),M=require('../personal-range-model'),P=require('../ev-personal-model');
const now=Date.parse('2026-12-13T12:00:00Z'),s={referenceCapacity:88,currentSoc:75,plannerReserveSoc:15};
const trip=i=>({id:String(i),date:new Date(now-i*86400000).toISOString().slice(0,10),distance:80,consumption:i%2?17:22,roadClass:i%2?'urban':'intercity',averageSpeedKmh:i%2?30:90,temp:i%2?8:19});
const data=trips=>M.observations(P.evidence({trips},now),now);
test('personal road and speed filters, same test subjects, no future data',()=>{
 const rows=Array.from({length:24},(_,i)=>trip(i)),copy=structuredClone(rows),r=M.forecast(data(rows),s,{road:'urban',speed:40,days:30});
 a.equal(r.count,12);a.equal(r.tests,7);a.ok(r.mae<.001&&r.baselineMae>1);a.deepEqual(rows,copy);
 a.equal(M.forecast(data(rows),s,{road:'urban',speed:41}).count,0);
 a.equal(M.forecast(data(rows),s,{season:'Kış'}).count,13);
 a.throws(()=>M.forecast(data(rows),s,{speed:0}));
});
test('windows include today, old untagged trips stay usable and averages are weighted',()=>{
 const rows=[trip(29),{...trip(0),distance:40,roadClass:null,averageSpeedKmh:null},trip(30),trip(89),trip(90),trip(364),trip(365),trip(-1)];
 const x=M.profiles(data(rows));a.deepEqual(x.windows.map(w=>w.count),[2,4,6]);a.equal(x.tagged,5);a.equal(x.measured,5);
 a.equal(x.windows[0].rate,(17*80+22*40)/120);
});
test('short distance is independent of road type',()=>{
 const x=data([{...trip(2),distance:25}]);
 a.equal(M.forecast(x,s,{mode:'short',road:'intercity'}).count,1);
 a.equal(M.forecast(x,s,{road:'urban'}).count,0);
});
