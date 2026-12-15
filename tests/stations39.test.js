const test=require('node:test'),a=require('node:assert/strict'),M=require('../station-memory-model');
const c={date:'2026-01-01T10:00',type:'DC',stationId:'a',id:'c',energy:10,durationMin:10,cost:0};
test('actual price is energy weighted, unknown payment not free',()=>{
 const db={charges:[c,{...c,id:'d',energy:30,cost:300},{...c,id:'e',energy:40,cost:null},{...c,id:'f',scope:'previous_owner',energy:60},{...c,id:'g',date:'2026-13-32T12:00'}]};
 const before=structuredClone(db),g=M.index(db).get('A');
 a.equal(g.spend.DC.price,7.5);a.equal(g.spend.DC.count,2);a.equal(g.success,3);a.deepEqual(db,before);
});
test('navigation restricted to confirmed public registry entries',()=>{
 const s={registrySource:'epdk-rest',location:{coordinate:[32,39]}},e={s,public:true,quality:'official'};
 a.match(M.directions(e,()=>true),/39%2C32$/);
 for(const p of [{quality:'review'},{public:false},{s:{...s,missing:true}}])a.equal(M.directions({...e,...p},()=>true),null);
 a.equal(M.directions(e,()=>false),null);
});
test('ranked visits and favorite without visits',()=>{
 const m=M.index({charges:[c],stationMemory:{favorites:[{stationId:'b',name:'B'}]}});
 a.equal(M.ranked(m)[0].id,'A');a.equal(M.ranked(m,'favorite')[0].id,'B');a.equal(M.ranked(m,'failed').length,0);
});
