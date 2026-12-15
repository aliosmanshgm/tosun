const {test}=require('node:test'),a=require('node:assert/strict'),M=require('../station-memory-model'),S=require('../data-safety');
const now=Date.parse('2026-12-12T12:00:00+03:00'),station={id:'ŞRJ/1',name:'Test'};
const c={id:'a',stationId:station.id,date:'2026-11-01T12:00',type:'DC',energy:45,durationMin:30};
const make=()=>({settings:{},trips:[],sohTests:[],charges:[{...c},{...c,id:'b',date:'2026-11-02T11:00',energy:36,durationMin:20}]});
const visit={kind:'visit',id:'v',chargeId:'a',wait:0,features:['wc','food'],access:'easy'};
const fail={kind:'visit',id:'f',reason:'busy',at:'2026-11-03T11:10',wait:12};
const save=(d,v)=>{d.stationMemory=M.update(d,station,v,now);};
const g=d=>M.index(d,now).get(station.id);
test('rate, duration-weighted power, zero vs unknown, observations',()=>{
 const d=make();save(d,visit);save(d,fail);save(d,{...visit,id:'v2',chargeId:'b',wait:''});
 const r=g(d);a.equal(r.power.DC.kw,97.2);a.equal(r.wait,6);a.equal(r.waitCount,2);a.equal(r.total,3);a.equal(r.success,2);a.equal(r.failed,1);a.equal(r.access,'easy');a.ok(r.features.includes('wc'));a.deepEqual(d.charges,make().charges);
});
test('duplicate sessions and attempts guarded',()=>{
 const d=make();d.charges.push({...c,id:'copy'});save(d,visit);save(d,fail);a.equal(g(d).duplicates,1);a.equal(g(d).total,3);
 for(const v of [{...visit,id:'x'},{...fail,id:'y'},{...fail,id:'z',at:c.date}])a.throws(()=>save(d,v));
});
test('AC and DC separate, missing energy, private, previous owner and no station ignored',()=>{
 const d=make();d.charges.push({...c,id:'ac',date:'2026-11-04T07:00',type:'AC',energy:5},{...c,id:'private',providerSource:'private'},{...c,id:'previous',scope:'previous_owner'},{...c,id:'none',stationId:''},{...c,id:'soc',date:'2026-11-04T18:00',energy:null,startSoc:20,endSoc:55});
 const r=g(d);a.equal(r.power.AC.kw,10);a.equal(r.power.DC.count,2);a.equal(r.success,4);a.equal(r.duplicates,0);
});
test('edit or delete notes never edits a charge',()=>{
 const d=make();save(d,visit);save(d,{...visit,wait:9});a.equal(g(d).wait,9);save(d,{kind:'remove',id:'v'});a.equal(g(d).wait,null);a.deepEqual(d.charges,make().charges);
});
test('broken links retained, excluded and reported',()=>{
 const d=make();save(d,visit);d.charges.shift();a.equal(g(d).wait,null);a.equal(g(d).visits[0].invalid,true);a.ok(S.inspect(d).issues.some(x=>x.code==='STATION_VISIT_LINK'));
});
test('favorites independent of visits and cross-station binding rejected',()=>{
 const d=make(),f={kind:'favorite',id:'f',value:true};save(d,f);a.ok(g(d).favorite);save(d,{...f,value:false});a.ok(!g(d).favorite);a.throws(()=>M.update(d,{id:'other'},visit,now));
});
test('invalid dates, future, wait and reason rejected',()=>{
 for(const extra of [{at:'2026-02-30T12:00'},{at:'2027-02-01T12:00'},{wait:-1},{wait:1441},{reason:'unknown'}])a.throws(()=>save(make(),{...fail,...extra}));
});
test('legacy restore, additive JSON and malformed arrays',()=>{
 const d=make(),old=structuredClone(d);save(d,visit);save(d,{kind:'favorite',value:true,id:'star'});
 const x=S.previewRestore(old,JSON.parse(JSON.stringify(d)),structuredClone);a.deepEqual(x.candidate,d);a.equal(x.changes.length,2);
 a.deepEqual(S.previewRestore(d,old,structuredClone).candidate,old);d.stationMemory.visits={};a.throws(()=>S.previewRestore(old,d,structuredClone));
});
test('failure without any energy never creates cost or kWh',()=>{
 const d=make();d.charges=[];save(d,fail);a.equal(g(d).rate,0);a.equal(g(d).power.AC,undefined);a.equal(d.charges.length,0);
});
