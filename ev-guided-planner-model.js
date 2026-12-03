/* Sequential orchestration; no network, storage or UI dependencies. */
(function(root,factory){const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.TOSUNGuidedPlanner=m;})(globalThis,function(){'use strict';
const stages=['route','weather','energy','optimize'];
function check(signal){if(signal?.aborted){const e=new Error('Hesaplama iptal edildi.');e.name='AbortError';throw e;}}
function nowTR(now=Date.now()){return new Date(now+3*3600000).toISOString().slice(0,16);}
function departure(mode,value,now=Date.now()){if(mode==='now')return nowTR(now);if(mode!=='later'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value||''))throw Error('Geçerli hareket tarihi ve saati girin.');const d=Date.parse(value+'+03:00');if(!Number.isFinite(d)||nowTR(d)!==value||d<Math.floor(now/60000)*60000||d>now+15*86400000)throw Error('Hareket zamanı bugün ile önümüzdeki 15 gün arasında olmalı.');return value;}
function choose(choices,requested){const i=choices.findIndex(c=>c.mode===requested&&c.feasible);if(i>=0)return {index:i,fallback:false};const j=choices.findIndex(c=>c.feasible);return {index:j,fallback:j>=0};}
async function run({actions,from=0,signal,onStage=()=>{}}){if(!Number.isInteger(from)||from<0||from>=stages.length)throw Error('Geçersiz başlangıç aşaması.');for(let i=from;i<stages.length;i++){check(signal);const id=stages[i];onStage(id,'running');try{const detail=await actions[id](signal);check(signal);onStage(id,'done',detail);}catch(e){if(signal?.aborted)check(signal);onStage(id,'failed');const error=new Error(e?.message||String(e));error.stage=id;error.cause=e;throw error;}}return true;}
return {stages,check,nowTR,departure,choose,run};});
