/* TOSUN v0.22.3a. Read-only calibration from the authenticated user's own records.
   No network/storage; observational data are not an instrumented vehicle test. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNPersonalModel=api;})(globalThis,function(){'use strict';
const n=x=>x===null||x===undefined||x===''||typeof x==='boolean'||!Number.isFinite(Number(x))?null:Number(x);
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
// Exactly the same assumed ambient-temperature correction as the route-energy model.
const temperatureFactor=t=>clamp(Math.max(0,18-t)*.005+Math.max(0,t-25)*.004,0,.35);
const tempValid=x=>x!==null&&x>=-40&&x<=55;
const band=t=>!tempValid(t)?'unknown':t<10?'cold':t>30?'hot':'mild';
function dateKey(value){if(typeof value!=='string')return null;const m=value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T| )/);if(!m)return null;const date=m[1]+'-'+m[2]+'-'+m[3],time=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)return null;if(value.includes('T')&&/[zZ]$|[+-]\d\d:\d\d$/.test(value)){const ts=Date.parse(value);if(!Number.isFinite(ts))return null;return new Date(ts+3*3600000).toISOString().slice(0,10);}return date;}
function windowDates(asOf){const now=new Date(asOf);if(!Number.isFinite(+now))throw Error('Geçersiz analiz tarihi.');const end=new Date(+now+3*3600000).toISOString().slice(0,10);const start=new Date(Date.parse(end+'T00:00:00Z')-365*86400000).toISOString().slice(0,10);return {start,end};}
function sum(xs,fn){return xs.reduce((s,x)=>s+fn(x),0);}
function quantile(xs,q){const ys=xs.filter(Number.isFinite).sort((a,b)=>a-b);if(!ys.length)return null;const i=(ys.length-1)*q,j=Math.floor(i);return ys[j]+(ys[Math.min(j+1,ys.length-1)]-ys[j])*(i-j);}
const round=(x,d=2)=>Number.isFinite(x)?Math.round(x*10**d)/10**d:null;
// Dates without a clock are deliberately not treated as midnight observations.
function exactTime(v){if(!dateKey(v)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T\d\d:\d\d/.test(v))return null;const t=Date.parse(/[zZ]$|[+-]\d\d:\d\d$/.test(v)?v:v+'+03:00');return Number.isFinite(t)?t:null;}
const dayAt=t=>new Date(t+3*3600000).toISOString().slice(0,10);
const validRate=x=>x!==null&&x>=5&&x<=60;
const own=x=>!!x&&typeof x==='object'&&x.scope!=='previous_owner';
function owned(db,day,odo){const s=db?.settings||{},start=dateKey(s.ownershipStartDate),o=n(s.ownershipStartOdo);return (!start||day>=start)&&(!(o>0)||odo===null||odo>=o);}
const overlap=(a,b,c,d)=>a!==null&&b!==null&&c!==null&&d!==null&&a<d&&c<b;
function overlaps(a,b){if(overlap(a.lo,a.hi,b.lo,b.hi))return true;if(a.start!==null&&a.end!==null&&b.start!==null&&b.end!==null)return overlap(a.start,a.end,b.start,b.end);return a.startDay<=b.day&&b.startDay<=a.day;}
function driveRows(db,asOf,{dates=windowDates(asOf)}={}){const seen=new Set(),linked=new Set(),rows=[];let invalid=0,outside=0,duplicates=0,ambiguous=0;
 const sessions=new Map((db?.driveSessions||[]).filter(x=>own(x)&&x.complete&&x.id!=null).map(x=>[String(x.id),x]));
 function add(x,kind,date,session){const day=dateKey(date),id=x.id==null?'':String(x.id),km=n(x.distance),rate=n(x.consumption),temp=n(x.temp);const st=exactTime(session?.startAt),en=exactTime(session?.endAt),lo=n(session?.startOdo),hi=n(session?.endOdo);const start=st!==null&&en!==null&&st<en?st:null,end=start!==null?en:null,startDay=start!==null?dayAt(start):day;
 if(!day||day<dates.start||day>dates.end||startDay<dates.start||(end!==null&&end>+new Date(asOf))||(!owned(db,startDay,lo))){outside++;return false;}
 if(!own(x)||!(km>0&&km<=2000&&validRate(rate))||(lo!==null&&hi!==null&&Math.abs(hi-lo-km)>Math.max(2,km*.03))){invalid++;return false;}
 const key=id?kind+':'+id:null;if(key&&seen.has(key)){duplicates++;return false;}if(key)seen.add(key);
 const speed=n(x.averageSpeedKmh);
 const r={road:['urban','intercity','mixed'].includes(x.roadClass)?x.roadClass:null,speed:speed>0&&speed<=250?speed:null,day,startDay,start,end,lo:lo!==null&&hi>lo?lo:null,hi:lo!==null&&hi>lo?hi:null,km,rate,temp:tempValid(temp)?temp:null,source:kind==='t'?'trip':'drive',unit:key||kind+':'+rows.length};
 // Odometer/time overlaps are not independent. Date-only manual records are
 // not merged with a tracked interval on the same day without a known boundary.
 if(rows.some(y=>(r.source==='trip'&&y.source==='trip'&&r.start===null&&y.start===null&&r.day===y.day&&r.km===y.km&&r.rate===y.rate)||(r.lo!==null&&y.lo!==null&&overlap(r.lo,r.hi,y.lo,y.hi))||(r.start!==null&&y.start!==null&&overlap(r.start,r.end,y.start,y.end))||((r.start===null||y.start===null)&&r.source!==y.source&&overlaps(r,y)))){ambiguous++;return false;}
 rows.push(r);return true;}
 for(const t of (db?.trips||[]).filter(own)){const session=t.linkedDriveId?sessions.get(String(t.linkedDriveId)):null;if(t.linkedDriveId&&linked.has(String(t.linkedDriveId))){duplicates++;continue;}const ok=add(t,'t',session?.endAt||t.date,session);if(ok&&t.linkedDriveId)linked.add(String(t.linkedDriveId));}
 for(const t of (db?.driveSessions||[]).filter(own)){if(!t.complete){invalid++;continue;}if(linked.has(String(t.id))){duplicates++;continue;}add(t,'d',t.endAt,t);}
 return {rows:rows.sort((a,b)=>a.day.localeCompare(b.day)),dates,invalid,outside,duplicates,ambiguous};}
function chargeEvents(db){return (db?.charges||[]).filter(own).map((c,i)=>{const start=exactTime(c.date),duration=n(c.durationMin);return {key:String(c.id??'')+':'+i,start,day:dateKey(c.date),end:start!==null&&duration>0&&duration<=7*1440?start+duration*60000:null,odo:n(c.odo),startSoc:n(c.startSoc),endSoc:n(c.endSoc),preRate:n(c.preChargeConsumption),energy:n(c.energy),type:c.type};}).sort((a,b)=>(a.start??(a.day?Date.parse(a.day+'T00:00:00+03:00'):-Infinity))-(b.start??(b.day?Date.parse(b.day+'T00:00:00+03:00'):-Infinity)));}
// Counter evidence is derived, never written as trips. A charge-start reading
// belongs to the preceding cycle, not to the charge starting at that instant.
function counterRows(db,asOf,direct,{confirmed=false,dates=windowDates(asOf)}={}){
 const events=chargeEvents(db),cutoff=+new Date(asOf),fromRaw=db?.settings?.consumptionCounterFrom,confirmedFrom=dateKey(fromRaw),raw=(db?.consumptionSnapshots||[]).filter(own),rows=[],cycles=[],reasons={unconfirmed:0,invalid:0,outside:0,anchor:0,duplicate:0,conflict:0,overlap:0,short:0};
 const endpoint=events.filter(c=>c.preRate!==null),report={total:raw.length+endpoint.length,confirmed:confirmed&&(!fromRaw||!!confirmedFrom),confirmedFrom,rows,reasons,cycles:0,km:0,cycleDetails:cycles};if(!report.confirmed){reasons.unconfirmed=report.total;return report;}
 const seen=new Map(),conflictingIds=new Set(),groups=new Map(),tempIndex=new Map();
 // Exact contemporaneous observation only; conflicting temperatures are unknown.
 for(const r of (db?.socSnapshots||[]).filter(own)){const t=exactTime(r.date),o=n(r.odo),v=n(r.temp);if(t===null||o===null||!tempValid(v))continue;const k=`${t}:${o}`;tempIndex.set(k,tempIndex.has(k)&&tempIndex.get(k)!==v?null:v);}
 const inputs=[...raw.map(s=>({id:s.id,t:exactTime(s.date),day:dateKey(s.date),odo:n(s.odo),rate:n(s.sinceCharge),terminal:null})),...endpoint.map(c=>({id:null,t:c.start,day:c.day,odo:c.odo,rate:c.preRate,terminal:c}))];
 for(const p of inputs){if(p.id==null||String(p.id)==='')continue;const id=String(p.id),sig=`${p.t}:${p.odo}:${p.rate}`;if(seen.has(id)&&seen.get(id)!==sig)conflictingIds.add(id);seen.set(id,sig);}seen.clear();
 for(const p of inputs){const {t,day,odo,rate,terminal}=p;
  if(t===null||!(odo>0)||!validRate(rate)){reasons.invalid++;continue;}if(day<dates.start||day>dates.end||confirmedFrom&&day<confirmedFrom||t>cutoff||!owned(db,day,odo)){reasons.outside++;continue;}
  // Retain conflicting duplicate IDs for validation; never count identical readings twice.
  const k=p.id==null?'':String(p.id),signature=`${t}:${odo}:${rate}`;if(k&&conflictingIds.has(k))p.invalidId=true;if(k&&seen.get(k)===signature){reasons.duplicate++;continue;}if(k)seen.set(k,signature);
  if(events.some(c=>!c.day)){reasons.anchor++;continue;}
  const prior=events.filter(c=>c!==terminal&&(c.start!==null?c.start<=t:c.day<=day));const a=prior.at(-1);
  if(!a||a.start===null||a.end===null||a.end>t||!(a.odo>0)||!owned(db,dayAt(a.end),a.odo)||dayAt(a.end)<dates.start||confirmedFrom&&a.day<confirmedFrom||odo<a.odo||odo-a.odo>2000||!['AC','DC'].includes(a.type)||prior.some(c=>c!==a&&((c.start===null&&c.day>=dayAt(a.start))||(c.start!==null&&c.start>=a.start)))||events.some(c=>c.start!==null&&c.start<a.start&&c.end!==null&&c.end>a.start)||terminal&&events.some(c=>c!==terminal&&c.start===terminal.start)){reasons.anchor++;continue;}
  const km=odo-a.odo;if(km===0){reasons.short++;continue;}
  const g=groups.get(a)||[];g.push({...p,energy:km*rate/100,ambient:tempIndex.get(`${t}:${odo}`)??null});groups.set(a,g);
 }
 for(const [a,points] of groups){points.sort((x,y)=>x.t-y.t||x.odo-y.odo||Number(!!x.terminal)-Number(!!y.terminal));let prev={t:a.end,odo:a.odo,energy:0,ambient:null},blocked=false,closed=false,overlapCount=0,lastRaw=null;const accepted=[];
  for(let i=0;i<points.length;i++){const p=points[i],next=points[i+1];if(blocked){reasons.conflict++;continue;}
   if(p.invalidId||(next&&next.t===p.t&&(next.odo!==p.odo||Math.abs(next.energy-p.energy)>.001))||(lastRaw&&(p.odo<lastRaw.odo||p.energy<lastRaw.energy-.001))){reasons.conflict++;blocked=true;continue;}lastRaw=p;
   const km=p.odo-prev.odo,energy=p.energy-prev.energy;
   if(km===0&&Math.abs(energy)<.001){reasons.duplicate++;if(p.terminal)closed=true;continue;}
   if(p.t<=prev.t||km<0||km===0||energy<-.001){reasons.conflict++;blocked=true;continue;}
   if(km<10){reasons.short++;continue;}
   const rate=energy/km*100;if(!validRate(rate)){reasons.conflict++;blocked=true;continue;}
   const ambient=p.t-prev.t<=86400000&&tempValid(prev.ambient)&&tempValid(p.ambient)&&band(prev.ambient)===band(p.ambient)?(prev.ambient+p.ambient)/2:null;
   const r={day:p.day,startDay:dayAt(prev.t),start:prev.t,end:p.t,lo:prev.odo,hi:p.odo,km,rate,temp:null,ambient,source:'counter',unit:'charge:'+a.key};prev=p;accepted.push(r);if(p.terminal)closed=true;
   if(direct.some(d=>overlaps(r,d))||rows.some(d=>overlaps(r,d))){reasons.overlap++;overlapCount++;continue;}rows.push(r);
  }
  const next=events[events.indexOf(a)+1],nextKnown=next&&next.start!==null&&next.start<=cutoff&&next.odo!==null&&next.odo>=a.odo&&next.start>=a.end,observedKm=prev.odo-a.odo,expectedKm=nextKnown?next.odo-a.odo:null;
  // A cycle is explicitly closed only by its next charge's valid pre-charge reading.
  const complete=!!(closed&&!blocked&&nextKnown&&prev.odo===next.odo&&observedKm>0),cap=n(db?.settings?.batteryUsableCapacity)??n(db?.settings?.referenceCapacity),drop=complete&&a.endSoc!==null&&a.endSoc>=0&&a.endSoc<=100&&next.startSoc!==null&&next.startSoc>=0&&next.startSoc<=a.endSoc?a.endSoc-next.startSoc:null;
  cycles.push({unit:'charge:'+a.key,start:a.end,end:prev.t,startDay:dayAt(a.end),startOdo:a.odo,endOdo:prev.odo,nextStart:next&&next.start!==null&&next.start<=cutoff?next.start:null,expectedKm,observedKm,energy:observedKm>0?prev.energy:null,rate:observedKm>0?prev.energy/observedKm*100:null,status:blocked?'conflict':complete?'closed':next&&(next.start===null||next.start<=cutoff)?'partial':'open',overlapCount,acceptedCount:accepted.length,drop,socKwh:drop!==null&&cap>20&&cap<=150?drop*cap/100:null,nextChargeKwh:nextKnown&&next.energy>0?next.energy:null});
 }
 // Show a known charge with no usable counter observation as missing, not zero consumption.
 for(let i=0;i<events.length;i++){const a=events[i],next=events[i+1];if(groups.has(a)||!a.day||a.day<dates.start||a.day>dates.end||confirmedFrom&&a.day<confirmedFrom||a.start!==null&&a.start>cutoff||!owned(db,a.day,a.odo))continue;const nextKnown=next&&next.start!==null&&next.start<=cutoff&&next.odo!==null&&a.odo!==null&&next.odo>=a.odo&&a.end!==null&&next.start>=a.end;
  cycles.push({unit:'charge:'+a.key,start:a.end??a.start,end:null,startDay:a.day,startOdo:a.odo,endOdo:null,nextStart:next&&next.start!==null&&next.start<=cutoff?next.start:null,expectedKm:nextKnown?next.odo-a.odo:null,observedKm:0,energy:null,rate:null,status:a.end===null||!(a.odo>0)?'boundary':'no-data',overlapCount:0,acceptedCount:0,drop:null,socKwh:null,nextChargeKwh:nextKnown&&next.energy>0?next.energy:null});
 }
 rows.sort((a,b)=>a.start-b.start);cycles.sort((a,b)=>(a.start??-Infinity)-(b.start??-Infinity));report.cycles=new Set(rows.map(r=>r.unit)).size;report.km=sum(rows,x=>x.km);return report;}
function counterUnits(rows){const by=new Map();for(const r of rows){const g=by.get(r.unit)||[];g.push(r);by.set(r.unit,g);}return [...by.values()].map(g=>{const km=sum(g,x=>x.km);return {...g[0],day:g.at(-1).day,end:g.at(-1).end,hi:g.at(-1).hi,km,rate:sum(g,x=>x.rate*x.km)/km};});}
function aggregate(rows){const km=sum(rows,x=>x.km),kwh=sum(rows,x=>x.km*x.rate/100);return {count:rows.length,km,kwh,rate:km?kwh/km*100:null};}
function trend(rows){const months=new Map(),seasons=new Map(),cross=[];for(const r of rows){const m=r.day.slice(0,7);if(r.startDay.slice(0,7)!==m){cross.push(r);continue;}const group=months.get(m)||[];group.push(r);months.set(m,group);const mo=+m.slice(5),season=mo===12||mo<=2?'winter':mo<=5?'spring':mo<=8?'summer':'autumn';const s=seasons.get(season)||[];s.push(r);seasons.set(season,s);}return {monthly:[...months.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,r])=>({key,...aggregate(r)})),seasonal:['winter','spring','summer','autumn'].map(key=>({key,...aggregate(seasons.get(key)||[])})),crossMonth:aggregate(cross)};}
function evidence(db,asOf=Date.now(),{confirmed=db?.settings?.consumptionCounterConfirmed===true}={}){
 const dates={start:'0001-01-01',end:dayAt(+new Date(asOf))};const direct=driveRows(db,asOf,{dates});const counter=counterRows(db,asOf,direct.rows,{confirmed,dates});const rows=[...direct.rows,...counter.rows];return {rows,counter,direct,combined:aggregate(rows),sources:['trip','drive','counter'].map(key=>({key,...aggregate(rows.filter(r=>r.source===key))})),trend:trend(rows)};
}
function periodEvidence(e,from,to){const rows=e.rows.filter(r=>r.startDay>=from&&r.day<=to),excluded=e.rows.filter(r=>r.startDay<=to&&r.day>=from&&(r.startDay<from||r.day>to));const group=key=>{const map=new Map();for(const r of rows){const a=key(r.startDay),b=key(r.day);if(a!==b)continue;const xs=map.get(a)||[];xs.push(r);map.set(a,xs);}return [...map.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,xs])=>({key,...aggregate(xs)}));};
 return {rows,combined:aggregate(rows),excluded:aggregate(excluded),trend:trend(rows),daily:group(d=>d),yearly:group(d=>d.slice(0,4)),seasonal:group(d=>{const m=+d.slice(5,7),y=+d.slice(0,4);return (m===12?y+1:y)+' '+(m===12||m<=2?'Kış':m<=5?'İlkbahar':m<=8?'Yaz':'Sonbahar');}),temperature:['cold','mild','hot','unknown'].map(key=>({key,...aggregate(rows.filter(r=>band(r.source==='counter'?r.ambient:r.temp)===key))})),counter:aggregate(rows.filter(r=>r.source==='counter')),direct:aggregate(rows.filter(r=>r.source!=='counter'))};
}
function socComparison(db,asOf,confirmed){const dates=windowDates(asOf),s=db?.settings||{},confirmedFrom=dateKey(s.consumptionCounterFrom),capacity=n(s.batteryUsableCapacity)??n(s.referenceCapacity);const result={count:0,km:0,rate:null,capacity,confirmed,nominal:!(n(s.batteryUsableCapacity)>0)};if(!(capacity>20&&capacity<=150)||!confirmed||s.consumptionCounterFrom&&!confirmedFrom)return result;
 const events=chargeEvents(db);if(events.some(c=>!c.day))return result;
 const points=[];const add=(date,odo,soc)=>{const t=exactTime(date),o=n(odo),p=n(soc),day=dateKey(date);if(t!==null&&t<=+new Date(asOf)&&day>=dates.start&&day<=dates.end&&(!confirmedFrom||day>=confirmedFrom)&&o>0&&p!==null&&p>=0&&p<=100&&owned(db,day,o))points.push({t,o,p,day});};
 for(const r of db?.socSnapshots||[])if(own(r))add(r.date,r.odo,r.soc);
 for(const d of db?.driveSessions||[])if(own(d)&&d.complete){add(d.startAt,d.startOdo,d.startSoc);add(d.endAt,d.endOdo,d.endSoc);}
 points.sort((a,b)=>a.t-b.t||a.o-b.o);const unique=[];for(const p of points){const q=unique.at(-1);if(q&&p.t===q.t){if(p.o!==q.o||p.p!==q.p)q.conflict=true;continue;}unique.push(p);}
 let anchor=null,prev=null;const rows=[];for(const p of unique){if(p.conflict){anchor=prev=null;continue;}if(!anchor){anchor=prev=p;continue;}const a=anchor,km=p.o-a.o,drop=a.p-p.p,reset=prev&&(p.o<prev.o||p.p>prev.p);prev=p;const charge=events.some(c=>c.start===null?c.day>=a.day&&c.day<=p.day:c.start<=p.t&&(c.end===null?c.day>=a.day:c.end>=a.t));if(charge||reset||p.t-a.t>7*86400000||km<0||drop<0){anchor=p;continue;}if(km<30||drop<8)continue;const rate=drop/100*capacity/km*100;if(validRate(rate)){rows.push({km,rate});anchor=p;}else anchor=p;}
 return {...result,...aggregate(rows)};}
function ownershipComparison(db,asOf){const s=db?.settings||{},at=exactTime(s.currentSocUpdatedAt),start=dateKey(s.ownershipStartDate),cap=n(s.batteryUsableCapacity)??n(s.referenceCapacity),owner=(db?.charges||[]).filter(own);const out={status:'unconfirmed',rate:null,km:null,capacity:cap};if(!s.chargingLedgerComplete)return out;if(at===null||at>+new Date(asOf)||owner.some(c=>{const t=exactTime(c.date),dur=n(c.durationMin);return t===null||!(dur>0)||t+dur*60000>at||(start&&dateKey(c.date)<start)||(n(s.ownershipStartOdo)>0&&n(c.odo)!==null&&n(c.odo)<n(s.ownershipStartOdo))||(n(s.currentOdo)>0&&n(c.odo)!==null&&n(c.odo)>n(s.currentOdo));}))return {...out,status:'boundary'};
 const api=globalThis.T10XConsumption||(typeof module==='object'&&module.exports?require('./consumption-model'):null);if(!api)return {...out,status:'unavailable'};
 const km=n(s.currentOdo)!==null&&n(s.ownershipStartOdo)!==null?n(s.currentOdo)-n(s.ownershipStartOdo):null;const b=api.energyBalance({charges:owner,ownershipKm:km,startSoc:s.ownershipStartSoc,currentSoc:s.currentSoc,usableCapacity:cap,ledgerComplete:true,acEfficiency:(n(s.acChargeEfficiency)??90)/100,dcEfficiency:(n(s.dcChargeEfficiency)??96)/100});return {...out,status:b.status,rate:b.average,km,asOf:dayAt(at),capacity:cap};}
function fitDrive(rows,mode='normalized'){const norm=rows.map(x=>({...x,adjusted:mode==='normalized'?x.rate/(1+temperatureFactor(x.temp)):x.rate}));const mid=quantile(norm.map(x=>x.adjusted),.5);const used=norm.filter(x=>x.adjusted>=.60*mid&&x.adjusted<=1.60*mid);const km=sum(used,x=>x.km);if(used.length<5||km<300)return null;const w=sum(used,x=>Math.min(200,x.km));const base=sum(used,x=>Math.min(200,x.km)*x.adjusted)/w;return {base,used,km,removed:norm.length-used.length};}
function driving(db,asOf=Date.now(),{mode='normalized',confirmed=false}={}){const {rows,dates,invalid,outside,duplicates,ambiguous}=driveRows(db,asOf);const counter=counterRows(db,asOf,rows,{confirmed});const independent=[...rows,...counter.rows];const long=rows.filter(x=>x.km>=50),known=long.filter(x=>x.temp!==null);const observed=[...long,...counterUnits(counter.rows).filter(x=>x.km>=50)].sort((a,b)=>a.day.localeCompare(b.day));const groups=['cold','mild','hot','unknown'].map(k=>({key:k,...aggregate([...long,...counterUnits(counter.rows).filter(x=>x.km>=50)].filter(x=>band(x.temp)===k))}));
 const normalized=fitDrive(known,'normalized');const chosen=mode==='observed'||(mode==='auto'&&!normalized)?'observed':'normalized';const input=chosen==='normalized'?known:observed;const model=chosen==='normalized'?normalized:fitDrive(input,'observed');const info={dates,mode:chosen,valid:rows.length,validKm:sum(rows,x=>x.km),long:long.length,known:known.length,knownKm:sum(known,x=>x.km),invalid,outside,duplicates,ambiguous,groups,counter,combined:aggregate(independent),sources:['trip','drive','counter'].map(key=>({key,...aggregate(independent.filter(x=>x.source===key))})),trend:trend(independent),soc:socComparison(db,asOf,confirmed),ownership:ownershipComparison(db,asOf),ready:false,base:null,margin:null,validation:null};
 if(!model)return {...info,reason:chosen==='normalized'?'En az 5 sıcaklık bilgili 50 km ve üzeri sürüş ve toplam 300 km gerekli.':'En az 5 bağımsız ≥50 km sürüş/şarj çevrimi ve 300 km gerekli. Sayaç için şarj sınırları ve teyit gerekir.'};
 const days=[...new Set(input.map(x=>x.day))].sort();const cutoff=days[Math.max(1,Math.floor(days.length*.8))];let validation=null;const train=cutoff?fitDrive(input.filter(x=>x.day<cutoff),chosen):null,holdout=cutoff?input.filter(x=>x.startDay>=cutoff):[];
 const predicted=(r,base)=>chosen==='normalized'?base*(1+temperatureFactor(r.temp)):base;const error=(r,base)=>Math.abs(r.rate-predicted(r,base))/Math.max(5,predicted(r,base))*100;
 let uncertainty=quantile(model.used.map(r=>error(r,model.base)),.9);if(train&&holdout.length>=2){const errors=holdout.map(r=>error(r,train.base));validation={count:holdout.length,km:sum(holdout,x=>x.km),mae:sum(holdout,x=>Math.abs(x.rate-predicted(x,train.base)))/holdout.length,relative90:quantile(errors,.9),cutoff};uncertainty=Math.max(uncertainty,validation.relative90);}
 const extra={base:round(model.base),count:model.used.length,km:model.km,removed:model.removed,validation,observedError90:round(uncertainty,1),usedCounter:model.used.filter(x=>x.source==='counter').length,usedCounterKm:sum(model.used.filter(x=>x.source==='counter'),x=>x.km)};
 if(uncertainty>40)return {...info,...extra,reason:'Geçmiş sapma %40 üstünde; otomatik öneri güvenilir değil, elle güvenlik payı seçin.'};
 return {...info,...extra,ready:true,margin:Math.min(40,Math.max(chosen==='observed'?20:15,Math.ceil(uncertainty/5)*5)),reason:chosen==='normalized'?'Sıcaklık varsayımıyla normalize edilmiş kişisel referans; hız, rakım, rüzgâr ve sürüş tarzı ayrı öğrenilmedi.':'Gözlenen karma kullanım referansı; sıcaklık normalizasyonu yapılmadı. Yeni rota hava/eğim etkisini tekrar ekleyebilir. ≥%20 senaryo payı önerilir; gerçek düz yol referansı değildir.'};}
// Charge duration calibration: whole-session energy/time, never an inferred per-SOC charging trace.
const CURVE=[[0,10,.55],[10,30,.90],[30,50,1],[50,60,.80],[60,70,.65],[70,80,.48],[80,90,.30],[90,100,.16]];
function theoreticalMean(from,to,cap){let integral=0;for(const [l,h,f] of CURVE)integral+=Math.max(0,Math.min(to,h)-Math.max(from,l))/(cap*f);return integral>0?(to-from)/integral:null;}
function charging(db,{asOf=Date.now(),capacity=88.5,maxPower=180,condition='all'}={}){const dates=windowDates(asOf),seen=new Set(),rows=[];let total=0,excluded=0,duplicates=0;const cap=n(capacity),power=n(maxPower);const invalidInput=!(cap>=20&&cap<=150&&power>=20&&power<=500)||!['all','cold','mild','hot'].includes(condition);if(invalidInput)return {ready:false,reason:'Önce geçerli kapasite ve araç DC güç sınırı girin.',count:0,total:0,dates,condition};
 for(const c of db?.charges||[]){if(c.type!=='DC'||c.scope==='previous_owner')continue;const day=dateKey(c.date);if(!day||day<dates.start||day>dates.end)continue;total++;const id=c.id==null?'':String(c.id);if(id&&seen.has(id)){duplicates++;continue;}if(id)seen.add(id);
 const a=n(c.startSoc),b=n(c.endSoc),kwh=n(c.energy),mins=n(c.durationMin),peak=n(c.power),temp=n(c.temp),bat=n(c.batteryTemp);if(condition!=='all'&&band(temp)!==condition){excluded++;continue;}
 const expected=theoreticalMean(a,b,power),avg=kwh/(mins/60),apparent=(b-a)*cap/100/kwh;
 // Require a sizeable session and observed high peak; avoid mistaking low-power stations for the car's taper.
 if(!(a!==null&&b!==null&&a>=0&&b<=100&&b-a>=15&&kwh>=10&&kwh<=160&&mins>=5&&mins<=360&&peak!==null&&peak>=Math.max(50,.60*power)&&peak<=power*1.3&&avg>5&&avg<=peak*1.08&&apparent>=.65&&apparent<=1.15&&expected>0)){excluded++;continue;}
 rows.push({day,kwh,mins,avg,peak,temp:tempValid(temp)?temp:null,bat:tempValid(bat)?bat:null,apparent,ratio:avg/expected});}
 const kwh=sum(rows,x=>x.kwh),mins=sum(rows,x=>x.mins),ratio=quantile(rows.map(x=>x.ratio),.25),median=quantile(rows.map(x=>x.ratio),.5);const groups=['cold','mild','hot','unknown'].map(key=>({key,count:rows.filter(x=>band(x.temp)===key).length}));const info={dates,total,excluded,duplicates,count:rows.length,kwh,mins,meanPower:mins?kwh/(mins/60):null,peak:rows.length?Math.max(...rows.map(x=>x.peak)):null,cRate:mins?kwh/(mins/60)/cap:null,apparentEfficiency:quantile(rows.map(x=>x.apparent),.5),batteryTempCount:rows.filter(x=>x.bat!==null).length,groups,condition,capacity:cap,maxPower:power,ready:false,factor:null,medianFactor:median===null?null:round(median*100,1)};
 if(rows.length<3||kwh<60)return {...info,reason:'En az 3 uygun DC oturumu ve toplam 60 kWh gerekli. SOC, istasyon enerjisi, süre ve gözlenen tepe güç şarttır.'};
 if(ratio<.30)return {...info,reason:'Gözlenen gerçekleşme oranı %30 altında; bu model aralığına otomatik uygulanamaz.'};
 return {...info,ready:true,factor:clamp(Math.floor(ratio*100),30,100),reason:'Muhafazakâr %25 alt çeyrek oturum oranı. Gerçek istasyon limiti ve SOC dilimlerine ait ölçümler bilinmiyor; şarj eğrisi varsayımsal kalır.'};}
return {temperatureFactor,band,driveRows,counterRows,evidence,periodEvidence,driving,charging,theoreticalMean,CURVE};});
