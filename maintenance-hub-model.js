/* v0.26.6 - read-only maintenance, warranty and service decision support. */
(function(root,factory){const api=typeof module==='object'&&module.exports?factory(require('./maintenance-model'),require('./coverage-model'),require('./service-model'),require('./ownership-cost-model')):factory(root.T10XMaintenance,root.T10XCoverage,root.T10XService,root.TOSUNOwnershipCost);if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNMaintenanceHub=api;})(globalThis,function(M,W,S,C){
'use strict';
const localDay=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const validOdo=x=>x!==null&&x!==undefined&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
const byDate=(a,b)=>String(b.date||'').localeCompare(String(a.date||''));
function forecast(db,currentOdo,today){
 const current=validOdo(currentOdo),owner=db.settings?.ownershipStartDate,days=new Map();
 for(const r of C.readings(db)){const age=M.daysBetween(r.date,today);if(age===null||age<0||age>180||(M.validDate(owner)&&r.date<owner))continue;days.set(r.date,Math.max(days.get(r.date)??0,r.odo));}
 const rows=[...days].map(([date,odo])=>({date,odo})).sort((a,b)=>a.date.localeCompare(b.date));
 const first=rows[0],last=rows.at(-1),span=first&&last?M.daysBetween(first.date,last.date):0,delta=first&&last?last.odo-first.odo:0;
 if(current===null||rows.length<3||span<30||delta<200||M.daysBetween(last.date,today)>30||current!==last.odo||rows.some((r,i)=>i>0&&r.odo<rows[i-1].odo))return {ready:false,reason:'Tahmin için son 180 günde en az 3 farklı tarih, 30 günlük aralık, 200 km artış ve son 30 günde güncel, tutarlı km kaydı gerekli.',count:rows.length};
 return {ready:true,kmPerDay:delta/span,from:first.date,to:last.date,span,delta,count:rows.length,lastOdo:last.odo};
}
function crossing(left,f){if(!f.ready||left===null||!Number.isFinite(left)||left<=0)return null;const days=Math.ceil(left/f.kmPerDay);if(days>3650)return null;const d=new Date(f.to+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function horizon(date,left,f,today){const kmDate=crossing(left,f);const kmPast=kmDate&&kmDate<today;const effective=kmDate&&(!date||kmDate<date)?kmDate:date||null;return{kmDate,kmPast:!!kmPast,firstEstimated:effective,firstBy:effective?(kmDate===effective?'km':'date'):null};}
function build(db={},opts={}){
 const today=M.validDate(opts.today)?opts.today:localDay(),currentOdo=validOdo(opts.currentOdo),f=forecast(db,currentOdo,today),m=db.maintenance||{},maintenance=M.compute({config:m.config,records:m.records||[],currentOdo,today});
 const upcoming=[];if(maintenance.ready){const done=new Set(maintenance.completedIndices);for(let n=maintenance.milestone;n<=maintenance.milestone+5&&n<100&&upcoming.length<3;n++){if(done.has(n))continue;const dueDate=M.addMonths(maintenance.config.startDate,maintenance.config.intervalMonths*n),dueOdo=maintenance.config.startOdo+maintenance.config.intervalKm*n,remainingKm=currentOdo===null?null:dueOdo-currentOdo;upcoming.push({milestone:n,dueDate,dueOdo,remainingKm,remainingDays:M.daysBetween(today,dueDate),...horizon(dueDate,remainingKm,f,today)});}}
 const cov=W.normalize(db.coverage),warranties=W.warrantyList(cov,currentOdo,today).map(w=>({...w,label:w.type==='vehicle'?'Araç genel garantisi':'Yüksek voltaj bataryası',provider:w.config.provider,missingKm:currentOdo===null&&w.maxOdo!==null,...horizon(w.endDate,w.remainingKm,f,today)}));
 const extNames={vehicle:'Araç garanti uzatması',battery:'Batarya garanti uzatması',other:'Diğer ek teminat',service_plan:'Servis paketi',casco_addon:'Kasko ek teminatı'};
 const extensions=cov.extensions.map(r=>({...W.extensionSummary(r,currentOdo,today,cov.warnings),id:r.id,label:extNames[r.type]||'Ek teminat',provider:r.provider,endDate:r.endDate||null,maxOdo:validOdo(r.maxOdo),missingKm:currentOdo===null&&validOdo(r.maxOdo)!==null,...horizon(r.endDate, currentOdo===null||validOdo(r.maxOdo)===null?null:Number(r.maxOdo)-currentOdo,f,today)}));
 const service=S.normalize(db.service),stats=S.summarize(service),workflow=S.workflowStats(service,{today});const issues=new Map(service.issues.map(i=>[i.id,i])),components=new Map(service.components.map(c=>[c.id,c])),visits=new Map(service.visits.map(v=>[v.id,v]));
 const actionRows=service.actions.map(a=>{const i=issues.get(a.issueId),c=components.get(a.componentId||i?.componentId),v=visits.get(a.visitId);return {...a,issueTitle:i?.title||'',componentName:c?.name||'Bileşen belirtilmedi',center:v?.center||'',odo:validOdo(v?.odo),cost:C.money(a.cost),paid:C.money(a.paid),decision:S.DECISIONS[a.coverageDecision]?a.coverageDecision:'unknown',coverageLabel:S.COVERAGE[a.coverageType]||S.COVERAGE.unknown};}).sort(byDate);
 const claimTypes=new Set(['vehicle','battery','extension','casco','traffic','goodwill']);const decisions=actionRows.filter(a=>claimTypes.has(a.coverageType)||['requested','approved','denied'].includes(a.decision));const counts={requested:0,approved:0,denied:0,unknown:0,not_applicable:0};for(const a of decisions)counts[a.decision]++;
 const replacements=actionRows.filter(a=>a.type==='replacement').map(a=>({...a,kmSince:currentOdo!==null&&a.odo!==null&&currentOdo>=a.odo?currentOdo-a.odo:null,daysSince:M.validDate(a.date)&&a.date<=today?M.daysBetween(a.date,today):null}));
 const r=C.report(db,{mode:'all'}),categories=new Set(['maintenance','service','extension']);const rows=r.rows.filter(e=>categories.has(e.category)&&!e.excluded),costs={total:rows.reduce((s,e)=>s+e.amount,0),paid:rows.filter(e=>e.basis==='reported-paid').reduce((s,e)=>s+e.amount,0),paidCount:rows.filter(e=>e.basis==='reported-paid').length,otherCount:rows.filter(e=>e.basis!=='reported-paid').length,other:rows.filter(e=>e.basis!=='reported-paid').reduce((s,e)=>s+e.amount,0),count:rows.length,missing:r.missing.filter(e=>categories.has(e.category)).length,excluded:r.rows.filter(e=>categories.has(e.category)&&e.excluded).length,byCategory:['maintenance','service','extension'].map(k=>({label:C.CATEGORIES[k],amount:rows.filter(e=>e.category===k).reduce((s,e)=>s+e.amount,0),count:rows.filter(e=>e.category===k).length}))};
 return {today,currentOdo,warnKm:cov.warnings.km,forecast:f,maintenance,upcoming,warranties,extensions,stats,workflow,serviceTasks:S.reminderSources(service).sort((a,b)=>(a.date||'9999-12-31').localeCompare(b.date||'9999-12-31')),decisions,counts,replacements,recurring:stats.recurringRows.filter(x=>x.isRecurring),unclassified:service.issues.filter(i=>!components.has(i.componentId)).length,costs};
}
function agenda(x,limit=90){
 const rows=[];
 function add(id,title,date,detail,urgent=false,estimate=false,tab='service'){
  const days=M.validDate(date)?M.daysBetween(x.today,date):null;
  if(limit&&days!==null&&days>limit&&!urgent)return;
  rows.push({id,title,date:days===null?'':date,days,detail,urgent,estimate,tab});
 }
 function boundary(id,title,r,tab,soon){
  const hit=r.remainingKm!=null&&r.remainingKm<=0;
  const estimate=!hit&&r.firstBy==='km'&&r.kmDate!==(r.dueDate||r.endDate);
  const detail=r.remainingKm==null?(r.missingKm||r.dueOdo!=null?'Km bilgisi gerekli':'Takvim sınırı'):
    (hit?(r.remainingKm===0?'Km sınırına ulaşıldı':Math.abs(r.remainingKm).toLocaleString('tr-TR')+' km aşıldı'):r.remainingKm.toLocaleString('tr-TR')+' km kaldı');
  add(id,title,hit?'':r.firstEstimated,detail,hit||soon,estimate,tab);
 }
 const next=x.upcoming[0];
 if(next)boundary('maintenance-'+next.milestone,next.milestone+'. periyodik bakım',next,'maintenance',next.remainingKm!=null&&next.remainingKm<=x.maintenance.config.warnKm);
 for(const r of [...x.warranties,...x.extensions]){
  if(['future','unknown'].includes(r.state)||r.remainingDays!=null&&r.remainingDays<0)continue;
  boundary(r.id?'extension-'+r.id:'warranty-'+r.type,r.label+(r.provider?' · '+r.provider:''),r,'warranty',r.remainingKm!=null&&r.remainingKm<=x.warnKm);
 }
 for(const t of x.serviceTasks)add(t.id,t.title,t.date,t.date?'Servis kaydı':'Tarih belirlenmemiş');
 const rank=r=>r.urgent&&!r.date?-Infinity:r.days??Infinity;
 return rows.sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title,'tr'));
}
function calendar(rows,today,now=new Date()){
 const clean=s=>String(s).replace(/\\/g,'\\\\').replace(/[\r\n]+/g,' ').replace(/[,;]/g,'\\$&');
 const compact=d=>d.replace(/-/g,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TOSUN//Bakim//TR'];
 for(const r of rows){
  if(!M.validDate(r.date)||r.date<today)continue;
  lines.push('BEGIN:VEVENT','UID:'+clean(r.id)+'@tosun.local','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',
   'DTSTART;VALUE=DATE:'+compact(r.date),'SUMMARY:TOSUN · '+(r.estimate?'Tahmini km sınırı · ':'')+clean(r.title),
   'DESCRIPTION:'+clean(r.detail),'TRANSP:TRANSPARENT','END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 const enc=new TextEncoder();
 return lines.map(line=>{
  let out='',len=0;
  for(const ch of line){const n=enc.encode(ch).length;if(len+n>75){out+='\r\n ';len=1}out+=ch;len+=n}
  return out;
 }).join('\r\n')+'\r\n';
}
return{build,forecast,crossing,agenda,calendar};
});
