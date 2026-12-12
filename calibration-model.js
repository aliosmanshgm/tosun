/* Read-only comparison. Station energy and assumed efficiency cannot identify SOH. */
(function(root){
'use strict';
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:typeof x==='string'&&x.trim()&&Number.isFinite(+x)?+x:null;
const between=(x,a,b)=>x!==null&&x>=a&&x<=b;
const preset={brand:'TOGG',model:'T10X',variant:'RWD Uzun Menzil',modelYear:'2023',equipment:'V2',color:'Kula (Gri)'};
function fill(profile){
 const conflict=['brand','model','modelYear'].some(k=>String(profile[k]??'').trim()&&String(profile[k]).trim().toUpperCase()!==preset[k].toUpperCase());
 if(conflict)return null;
 return Object.fromEntries(Object.entries(preset).filter(([k])=>!String(profile[k]??'').trim()));
}
function capacity(s){
 const ref=num(s.referenceCapacity),usable=num(s.batteryUsableCapacity);
 return {ref:between(ref,20,150)?ref:null,usable:between(usable,20,150)?usable:null};
}
function summary(rows){
 const v=rows.map(x=>x.cap).sort((a,b)=>a-b);
 const q=p=>{const i=p*(v.length-1),j=Math.floor(i);return v[j]+(v[Math.ceil(i)]-v[j])*(i-j);};
 const total=k=>rows.reduce((a,x)=>a+x[k],0);
 return {count:v.length,grid:total('grid'),battery:total('battery'),median:v.length>=5?q(.5):null,
   low:v.length>=5?q(.25):null,high:v.length>=5?q(.75):null};
}
function analyze(db,now=Date.now()){
 const s=db.settings||{},groups={AC:[],DC:[]},seen=new Set(),ids=new Set();
 const skipped={scope:0,date:0,missing:0,span:0,repeat:0,range:0};
 for(const x of db.charges||[]){
   if(!x||!['owner_current','owner_history',undefined,null,''].includes(x.scope)){skipped.scope++;continue;}
   const date=String(x.date||''),day=date.slice(0,10);
   const t=/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)?)?$/.test(date)?
    Date.parse(date.length===10?day+'T00:00:00+03:00':/(Z|[+-]\d\d:\d\d)$/.test(date)?date:date+'+03:00'):NaN;
   if(!Number.isFinite(t)||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day||t>now||now-t>365*86400000){skipped.date++;continue;}
   const type=x.type,a=num(x.startSoc),b=num(x.endSoc),grid=num(x.energy),eff=num(type==='AC'?s.acChargeEfficiency:s.dcChargeEfficiency);
   if(!['AC','DC'].includes(type)||!between(a,0,100)||!between(b,0,100)||!(grid>0)||!between(eff,75,100)){skipped.missing++;continue;}
   if(b-a<30){skipped.span++;continue;}
   const battery=grid*eff/100,cap=battery*100/(b-a);
   if(!between(cap,20,150)){skipped.range++;continue;}
   const key=JSON.stringify([t,num(x.odo),grid,a,b]),id=String(x.id??'');
   if((id&&ids.has(id))||seen.has(key)){skipped.repeat++;continue;}
   seen.add(key);if(id)ids.add(id);
   groups[type].push({grid,battery,cap});
 }
 return {...capacity(s),AC:summary(groups.AC),DC:summary(groups.DC),skipped};
}
function scenario(cap,soc,reserve,km,rate){
 const vals=[cap,soc,reserve,km,rate].map(num);
 if(!vals.every((x,i)=>between(x,[20,0,0,1,5][i],[150,100,100,3000,60][i])))return null;
 const [c,start,floor,d,r]=vals,available=Math.max(0,c*(start-floor)/100),energy=d*r/100;
 return {available,energy,range:available*100/r,arrival:start-d*r/c,shortfall:Math.max(0,energy-c*(start-floor)/100)};
}
const api={analyze,scenario,fill,capacity};
if(typeof module==='object'&&module.exports)module.exports=api;
root.TOSUNCalibration=api;
})(globalThis);
