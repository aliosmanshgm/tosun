const A=require('node:assert/strict'),H=require('../ev-elevation-provider-model');
const points=Array.from({length:1233},(_,i)=>[32+i/10000,39]);
const count=url=>new URL(url).searchParams.get('latitude').split(',').length;
const ok=url=>({ok:true,status:200,json:async()=>({elevation:Array(count(url)).fill(850)})});
(async()=>{
 let t=0,calls=[],progress=[],fail=true;
 const svc=H.createService({now:()=>t,sleep:async ms=>{t+=ms;},fetcher:async url=>{calls.push({at:t,n:count(url)});if(fail&&calls.length===4)return {ok:false,status:429,headers:{get:()=> '120'},json:async()=>({reason:'Minutely API request limit exceeded'})};return ok(url);}});
 await A.rejects(svc.lookup(points,{onProgress:x=>progress.push(x)}),e=>e.status===429&&e.retryAt===120000&&e.message.includes('Minutely'));
 A.equal(progress.at(-1).completed,300);A.equal(calls.length,4);
 await A.rejects(svc.lookup(points),e=>e.status===429&&e.retryAt===120000);A.equal(calls.length,4);
 t=120000;fail=false;const resumed=await svc.lookup(points,{onProgress:x=>progress.push(x)});A.equal(resumed.cachedPoints,300);A.equal(resumed.requests,10);A.equal(resumed.values.length,1233);A(resumed.values.every(x=>x===850));A(progress.some(x=>x.waitMs>0));
 for(const call of calls)A(calls.filter(x=>x.at>call.at-61000&&x.at<=call.at).reduce((s,x)=>s+x.n,0)<=500);
 const n=calls.length;A.equal((await svc.lookup(points)).requests,0);A.equal(calls.length,n);
 const fresh=await svc.lookup(points.slice(0,2),{fresh:true});A.equal(fresh.requests,1);A.equal(fresh.cachedPoints,0);
 svc.clearCache();A.equal((await svc.lookup(points.slice(0,2))).requests,1);
 // A failed hourly/day cap never fires a network request; do not wait for hours inside a plan.
 let clock=0,network=0;const limited=H.createService({now:()=>clock,sleep:async ms=>{clock+=ms;},limits:{...H.QUOTA,hour:200,day:400},fetcher:async url=>{network++;return ok(url);}});await A.rejects(limited.lookup(points.slice(0,201)),e=>e.code==='LOCAL_QUOTA'&&!e.status&&e.message.includes('saatlik'));A.equal(network,2);
 let release;const interrupted=H.createService({fetcher:()=>new Promise(r=>{release=r;})});const pending=interrupted.lookup(points.slice(0,1));await new Promise(r=>setImmediate(r));interrupted.clearCache();release(ok('https://x/?latitude=39'));await A.rejects(pending,{name:'AbortError'});
 // During a quota pause, cancellation must stop further requests.
 let entered=0;const ctrl=new AbortController(),paused=H.createService({now:()=>0,limits:{...H.QUOTA,minute:100},fetcher:async url=>{entered++;return ok(url);}});const cancel=paused.lookup(points.slice(0,201),{signal:ctrl.signal,onProgress:x=>{if(x.waitMs)ctrl.abort();}});await A.rejects(cancel,{name:'AbortError'});A.equal(entered,1);
 console.log('OK: weighted rolling quota, Retry-After, partial resume, exact cache, explicit refresh, logout epoch, hourly cap and cancellable pacing');
})().catch(e=>{console.error(e);process.exitCode=1;});
