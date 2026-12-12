const test=require('node:test'),a=require('node:assert/strict'),S=require('../data-safety');
const base=()=>({settings:{},charges:[],trips:[],sohTests:[]});
test('late errors remain visible',()=>{
 const x=base();x.charges=Array.from({length:260},(_,id)=>({id}));x.settings={currentOdo:2,ownershipStartOdo:3};
 const r=S.inspect(x);a.equal(r.warnings,260);a.equal(r.errors,1);a.equal(r.issues[0].code,'ODO_REGRESSION');a.equal(r.truncated,true);
});
test('duplicate warning only for matching timed sessions',()=>{
 const x=base(),c={date:'2026-01-01T10:00',odo:123,startSoc:20,endSoc:70,energy:45};
 x.charges=[{id:1,...c},{id:2,...c},{id:3,...c,odo:124}];const copy=structuredClone(x);
 a.deepEqual(S.inspect(x).issues.map(i=>i.code),['CHARGE_REPEAT']);a.deepEqual(x,copy);
});
test('reject damaged backups and unsupported versions',()=>{
 for(const extra of [{settings:[]},{meta:{schemaVersion:26}},{service:{issues:{}}},{charges:[null]},{tires:[]}])
 a.throws(()=>S.previewRestore(base(),{...base(),...extra},structuredClone));
});
test('preview preserves source and detects lost records',()=>{
 const x=base();x.charges=[{id:1,energy:2}];
 a.deepEqual(S.previewRestore(x,base(),structuredClone).changes,[{label:'Şarj',before:1,after:0}]);
 a.throws(()=>S.previewRestore(base(),x,raw=>{raw.charges=[];return raw;}));a.equal(x.charges.length,1);
});
test('restore cancellation, recovery failure, quota and successful commit',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),src=fs.readFileSync(require.resolve('../app.js'),'utf8');
 const original=base(),next={...base(),meta:{},settings:{currentOdo:44000}},events=[];
 const ctx={db:original,window:{TOSUNDataSafety:{...S,captureLocal:()=>false},dispatchEvent:e=>events.push(e.type)},
 migrate:structuredClone,structuredClone,confirm:()=>false,download(){},alert(){},renderAll(){},refreshLocalHistory(){},
 STORAGE_KEY:'db',localStorage:{setItem(){throw Error('quota');}},CustomEvent:class{constructor(type){this.type=type;}},Event};
 vm.runInNewContext(src.slice(src.indexOf('function restoreReviewed'),src.indexOf("byId('localHistoryRestore')?.addEventListener")),ctx);
 ctx.restoreReviewed(next);a.equal(ctx.db,original);
 ctx.confirm=()=>true;a.throws(()=>ctx.restoreReviewed(next),/kurtarma/);
 ctx.window.TOSUNDataSafety.captureLocal=()=>true;a.throws(()=>ctx.restoreReviewed(next),/kaydedilemedi/);
 a.equal(ctx.db,original);a.equal(events.length,0);
 let saved;ctx.localStorage.setItem=(k,v)=>saved=JSON.parse(v);ctx.restoreReviewed(next);
 a.equal(saved.settings.currentOdo,44000);a.deepEqual(saved,ctx.db);a.equal(events[0],'t10x:data-changed');
});
