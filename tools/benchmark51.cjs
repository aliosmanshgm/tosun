const {performance}=require('node:perf_hooks'),assert=require('node:assert/strict'),path=require('node:path');
const prev=require(path.resolve(process.argv[2],'station-decision.js')),next=require('../station-decision.js');
const at='2026-12-15',ids=Array.from({length:20},(_,i)=>'S'+i);
const data={charges:Array.from({length:1500},(_,i)=>({stationId:ids[i%20],date:'2026-01-03',type:'DC',durationMin:20,energy:30})),journeys:{records:Array.from({length:400},(_,i)=>({id:'r'+i,plan:{metrics:{}},actual:{metrics:{}},tracking50:{log:[{stationId:ids[i%20],kind:'charge',now:Date.parse('2026-03-20')+i*60000,kwh:32,min:30}]}}))}};
const before=()=>ids.map(id=>prev.history(data,id,'DC',at)),after=()=>{const get=next.indexHistory(data,at);return ids.map(id=>get(id,'DC'))};
assert.deepEqual(before(),after());
function median(fn){return Array.from({length:9},()=>{const t=performance.now();fn();return performance.now()-t}).sort((a,b)=>a-b)[4].toFixed(2)}
console.log(median(before),median(after));
