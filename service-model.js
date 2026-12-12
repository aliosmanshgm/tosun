/* T10X Phase 4: service visits, independent issue cases and interventions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.T10XService=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const timeOk=s=>s===undefined||s===null||s===''||typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const txt=(x,n=4000)=>String(x??'').trim().slice(0,n);
const num=x=>x===undefined||x===null||x===''?null:Number(x);
const dateTime=s=>s?Date.parse(s+'T12:00:00Z'):NaN;
const https=s=>!s||(()=>{try{return new URL(s).protocol==='https:';}catch{return false;}})();
const TYPES={planned:'Planlandı',active:'Serviste',closed:'Tamamlandı',cancelled:'İptal'};
const ISSUE_STATUS={open:'Açık',investigating:'İncelemede',monitoring:'Takipte',resolved:'Çözüldü',unresolved:'Çözülmedi'};
const ACTION_TYPES={diagnosis:'Kontrol / teşhis',software:'Yazılım işlemi',repair:'Onarım',replacement:'Parça değişimi',adjustment:'Ayar / kalibrasyon',other:'Diğer'};
const COVERAGE={unknown:'Henüz belli değil',vehicle:'Araç üretici garantisi',battery:'Batarya üretici garantisi',extension:'Ek teminat / servis paketi',casco:'Kasko',traffic:'Trafik sigortası',goodwill:'İyi niyet desteği',paid:'Ücretli işlem'};
const DECISIONS={unknown:'Henüz belli değil',requested:'Talep edildi',approved:'Kabul edildi',denied:'Reddedildi',not_applicable:'Uygulanmadı'};
const STAGES={reported:'Şikâyet bildirildi',awaiting_reply:'Servisten dönüş bekleniyor',inspection_planned:'Ön kontrol planlandı',inspected:'Ön kontrol yapıldı',temporary:'Geçici müdahale',part_wait:'Parça bekleniyor',appointment_wait:'Randevu bekleniyor',repair_planned:'Kesin onarım planlandı',repair_done:'Onarım gerçekleştirildi',monitoring:'Sonuç takip ediliyor',closed:'Çözüldü / kapatıldı'};
const CONTACT_CHANNELS={phone:'Telefon',trumore:'Trumore',in_person:'Yüz yüze',email:'E-posta',other:'Diğer'};
const CONTACT_TYPES={complaint:'Şikâyet bildirimi',response:'Servis yanıtı',inspection:'Ön kontrol',temporary:'Geçici müdahale',call:'Görüşme / bilgi',appointment:'Randevu bilgisi',other:'Diğer gelişme'};
const PART_STATUS={requested:'Talep edildi',ordered:'Sipariş verildi',waiting:'Tedarik bekleniyor',ready:'Parça temin edildi',installed:'Takıldı',cancelled:'İptal'};
const FOLLOW_STATUS={open:'Bekliyor',done:'Tamamlandı',cancelled:'İptal'};
const OUTCOMES={pending:'Sonuç bekleniyor',resolved:'Çözüldü',continuing:'Devam ediyor',part_waiting:'Parça bekleniyor',not_reproduced:'Servis tekrarlayamadı',not_covered:'Kapsam dışı / ücretli',revisit:'Yeniden randevu gerekli'};
const OPEN_VISIT=new Set(['planned','active']);
const defaultData=()=>({components:[],visits:[],issues:[],actions:[],interactions:[],partOrders:[],followUps:[],timelineOrders:[],visitIssues:[]});
function normalize(d){const def=defaultData();if(!d||typeof d!=='object')return def;for(const k of Object.keys(def)){if(Array.isArray(d[k]))def[k]=d[k].filter(v=>v&&typeof v==='object').map(v=>({...v}));}return def;}
function validateComponent(r){const e=[];if(!txt(r.name,150))e.push('Bileşen adı gerekli.');if(txt(r.name).length>150)e.push('Bileşen adı çok uzun.');return e;}
function validateVisit(r){const e=[];if(!dateOk(r.entryDate))e.push('Servise giriş tarihi gerekli.');if(!timeOk(r.entryTime))e.push('Giriş saati geçersiz.');if(r.exitDate&&(!dateOk(r.exitDate)||dateTime(r.exitDate)<dateTime(r.entryDate)))e.push('Çıkış tarihi giriş tarihinden önce olamaz.');if(num(r.odo)!==null&&(!Number.isInteger(num(r.odo))||num(r.odo)<0))e.push('Kilometre geçersiz.');if(!Object.hasOwn(TYPES,r.status))e.push('Ziyaret durumunu seçin.');if(r.documentUrl&&!https(r.documentUrl))e.push('Belge bağlantısı HTTPS olmalı.');for(const key of ['totalCost','paidCost'])if(num(r[key])!==null&&(!Number.isFinite(num(r[key]))||num(r[key])<0))e.push('Maliyet negatif olamaz.');if(num(r.totalCost)!==null&&num(r.paidCost)!==null&&num(r.paidCost)>num(r.totalCost))e.push('Ödenen tutar toplam işlem tutarını aşamaz.');return e;}
function validateIssue(r,db){const e=[];if(!dateOk(r.reportDate))e.push('Arıza bildirim tarihini girin.');if(!timeOk(r.reportTime))e.push('Bildirim saati geçersiz.');if(!txt(r.title,180))e.push('Arıza başlığı gerekli.');if(r.firstVisitId&&!db.visits.some(v=>v.id===r.firstVisitId))e.push('Bağlanan servis ziyareti geçersiz.');if(r.stage&&!Object.hasOwn(STAGES,r.stage))e.push('Süreç aşamasını seçin.');if(r.evidenceUrl&&!https(r.evidenceUrl))e.push('Fotoğraf / video bağlantısı HTTPS olmalı.');if(r.componentId&&!db.components.some(c=>c.id===r.componentId))e.push('Geçerli bileşen seçin.');if(!Object.hasOwn(ISSUE_STATUS,r.status))e.push('Arıza durumunu seçin.');if(r.relatedIssueId){const previous=db.issues.find(x=>x.id===r.relatedIssueId);if(!previous||previous.id===r.id)e.push('İlişkili önceki arıza geçersiz.');else if(r.componentId&&previous.componentId!==r.componentId)e.push('Tekrar bağlantısındaki bileşen farklı.');}return e;}
function validateAction(r,db){const e=[];if(!dateOk(r.date))e.push('İşlem tarihi gerekli.');if(!timeOk(r.time))e.push('İşlem saati geçersiz.');const visit=db.visits.find(v=>v.id===r.visitId);if(!visit)e.push('İlgili servis ziyaretini seçin.');if(r.issueId&&!db.issues.some(x=>x.id===r.issueId))e.push('Geçersiz arıza referansı.');if(r.componentId&&!db.components.some(x=>x.id===r.componentId))e.push('Geçersiz bileşen referansı.');if(!Object.hasOwn(ACTION_TYPES,r.type))e.push('İşlem türünü seçin.');if(!Object.hasOwn(COVERAGE,r.coverageType)||!Object.hasOwn(DECISIONS,r.coverageDecision))e.push('Teminat alanlarını kontrol edin.');if(r.documentUrl&&!https(r.documentUrl))e.push('Belge bağlantısı HTTPS olmalı.');if(num(r.cost)!==null&&(!Number.isFinite(num(r.cost))||num(r.cost)<0))e.push('İşlem tutarı geçersiz.');if(num(r.paid)!==null&&(!Number.isFinite(num(r.paid))||num(r.paid)<0))e.push('Ödenen tutar geçersiz.');if(num(r.cost)!==null&&num(r.paid)!==null&&num(r.paid)>num(r.cost))e.push('Ödenen tutar işlem maliyetinden fazla olamaz.');if(r.coverageRecordId&&r.coverageType==='unknown')e.push('Teminat referansı için tür belirtin.');if(visit&&dateOk(r.date)&&(dateTime(r.date)<dateTime(visit.entryDate)||visit.exitDate&&dateTime(r.date)>dateTime(visit.exitDate)))e.push('İşlem tarihi ziyaretin giriş/çıkış tarihleri arasında olmalı.');const issue=db.issues.find(x=>x.id===r.issueId);if(issue&&r.componentId&&issue.componentId&&issue.componentId!==r.componentId)e.push('İşlem bileşeni ile arıza bileşeni uyuşmuyor.');return e;}
function validateInteraction(r,d){const e=[];if(!d.issues.some(i=>i.id===r.issueId))e.push('İlgili servis dosyasını seçin.');if(!dateOk(r.date))e.push('Gelişme tarihini girin.');if(!timeOk(r.time)||!timeOk(r.appointmentTime)||r.appointmentTime&&!r.appointmentDate)e.push('Görüşme / randevu saati geçersiz.');if(!Object.hasOwn(CONTACT_CHANNELS,r.channel))e.push('İletişim kanalını seçin.');if(!Object.hasOwn(CONTACT_TYPES,r.type))e.push('Gelişme türünü seçin.');if(!txt(r.description))e.push('Gelişme açıklaması gereklidir.');if(r.documentUrl&&!https(r.documentUrl))e.push('Belge bağlantısı HTTPS olmalı.');if(r.appointmentDate&&!dateOk(r.appointmentDate))e.push('Randevu tarihi geçersiz.');if(r.appointmentDate&&dateOk(r.date)&&r.appointmentDate<r.date)e.push('Randevu tarihi görüşme tarihinden önce olamaz.');return e;}
function validatePartOrder(r,d){const e=[];if(!d.issues.some(i=>i.id===r.issueId))e.push('İlgili servis dosyasını seçin.');if(!dateOk(r.requestDate))e.push('Parça talep tarihini girin.');if(!timeOk(r.requestTime))e.push('Parça talep saati geçersiz.');if(!Object.hasOwn(PART_STATUS,r.status))e.push('Parça tedarik durumunu seçin.');if(r.expectedDate&&!dateOk(r.expectedDate)||r.readyDate&&!dateOk(r.readyDate))e.push('Tedarik tarihlerini kontrol edin.');if(r.readyDate&&dateOk(r.requestDate)&&r.readyDate<r.requestDate)e.push('Temin tarihi talep tarihinden önce olamaz.');if(r.componentId&&!d.components.some(c=>c.id===r.componentId))e.push('Seçilen bileşen geçersiz.');if(!txt(r.description)&&!r.componentId&&!txt(r.partNo))e.push('Parçanın adını veya numarasını girin.');return e;}
function validateFollowUp(r,d){const e=[];if(!d.issues.some(i=>i.id===r.issueId))e.push('İlgili servis dosyasını seçin.');if(!dateOk(r.dueDate))e.push('Takip tarihini girin.');if(!timeOk(r.dueTime))e.push('Takip saati geçersiz.');if(!Object.hasOwn(FOLLOW_STATUS,r.status))e.push('Takip durumunu seçin.');if(!txt(r.description))e.push('Beklenen işlemi yazın.');if(r.doneDate&&!dateOk(r.doneDate))e.push('Tamamlanma tarihini kontrol edin.');return e;}
// A stable key differentiates appointment and interaction events even when they share a record ID.
const timelineKey=x=>`${x.type}:${x.id}`;
const validTime=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const defaultOrder={issue:0,visit:1,interaction:2,part:3,action:4,outcome:4.5,follow:5,appointment:6};
function timeline(data,issueId){const d=normalize(data);
 const entries=[
 ...d.issues.filter(x=>x.id===issueId).map(x=>({id:x.id,date:x.reportDate,time:x.reportTime||'',type:'issue',label:'Şikâyet açıldı',description:x.symptom||x.title})),
 ...d.interactions.filter(x=>x.issueId===issueId).map(x=>({id:x.id,date:x.date,time:x.time||'',type:'interaction',label:x.lifecycleStatus?'Dosya durumu: '+(ISSUE_STATUS[x.lifecycleStatus]||x.lifecycleStatus):CONTACT_TYPES[x.type]||'Gelişme',description:x.description})),
 ...d.interactions.filter(x=>x.issueId===issueId&&dateOk(x.appointmentDate)).map(x=>({id:x.id,date:x.appointmentDate,time:x.appointmentTime||'',type:'appointment',label:'Planlanan '+(x.appointmentType==='repair'?'kesin onarım':x.appointmentType==='inspection'?'ön kontrol':'randevu'),description:x.contactName||x.description})),
 ...d.partOrders.filter(x=>x.issueId===issueId).map(x=>({id:x.id,date:x.requestDate,time:x.requestTime||'',type:'part',label:'Parça: '+(PART_STATUS[x.status]||''),description:x.description||x.partNo||''})),
 ...d.actions.filter(x=>x.issueId===issueId).map(x=>({id:x.id,date:x.date,time:x.time||'',type:'action',label:ACTION_TYPES[x.type]||'Müdahale',description:x.description||''})),
 ...d.visitIssues.filter(l=>l.issueId===issueId&&l.outcome&&l.outcome!=='pending'&&dateOk(l.decidedDate)).map(l=>({id:l.id,date:l.decidedDate,time:'',type:'outcome',label:'Randevu sonucu: '+(OUTCOMES[l.outcome]||''),description:l.note||''})),
 ...d.followUps.filter(x=>x.issueId===issueId).map(x=>({id:x.id,date:x.dueDate,time:x.dueTime||'',type:'follow',label:'Takip: '+(FOLLOW_STATUS[x.status]||''),description:x.description})),
 ...d.visits.filter(v=>v.id===d.issues.find(i=>i.id===issueId)?.firstVisitId||d.actions.some(a=>a.issueId===issueId&&a.visitId===v.id)||d.visitIssues.some(l=>l.issueId===issueId&&l.visitId===v.id)).map(v=>({id:v.id,date:v.entryDate,time:v.entryTime||'',type:'visit',label:'Servis ziyareti · '+(TYPES[v.status]||'Durum belirtilmedi'),description:v.center||''}))
 ];
 // Sort by date. Known clock times are ordered chronologically; unspecified times follow.
 // Within a no-time day group, use saved manual order, then deterministic type defaults.
 return entries.sort((a,b)=>{
  const dd=String(a.date||'').localeCompare(String(b.date||''));if(dd)return dd;
  const at=validTime(a.time),bt=validTime(b.time);
  if(at!==bt)return at?-1:1;
  if(at&&bt){const tt=a.time.localeCompare(b.time);if(tt)return tt;}
  if(!at&&!bt){const day=(d.timelineOrders||[]).find(x=>x.issueId===issueId&&x.date===a.date);
   const pos=x=>Array.isArray(day?.order)?day.order.indexOf(timelineKey(x)):-1;
   const ai=pos(a),bi=pos(b);if(ai!==-1||bi!==-1){if(ai===-1)return 1;if(bi===-1)return -1;if(ai!==bi)return ai-bi;}}
  const priority=(defaultOrder[a.type]??99)-(defaultOrder[b.type]??99);if(priority)return priority;
  return timelineKey(a).localeCompare(timelineKey(b));
 });
}
function moveTimeline(data,issueId,day,key,direction){
 const d=normalize(data),dir=direction==='up'?-1:direction==='down'?1:0;
 if(!dir)return{data:d,changed:false};
 const ordered=timeline(d,issueId).filter(x=>x.date===day&&!validTime(x.time));
 const index=ordered.findIndex(x=>timelineKey(x)===key),next=index+dir;
 if(index<0||next<0||next>=ordered.length)return{data:d,changed:false};
 const keys=ordered.map(timelineKey);[keys[index],keys[next]]=[keys[next],keys[index]];
 d.timelineOrders=d.timelineOrders.filter(x=>!(x.issueId===issueId&&x.date===day));
 d.timelineOrders.push({issueId,date:day,order:keys});
 return{data:d,changed:true};
}
function workflowStats(data,{today=new Date().toISOString().slice(0,10)}={}){const d=normalize(data),open=d.issues.filter(i=>i.status!=='resolved'),awaiting=d.followUps.filter(f=>f.status==='open'),overdue=awaiting.filter(f=>f.dueDate&&f.dueDate<today);return{cases:d.issues.length,openCases:open.length,pendingFollowUps:awaiting.length,overdueFollowUps:overdue.length,waitingParts:d.partOrders.filter(p=>!['ready','installed','cancelled'].includes(p.status)).length,waitingPartCases:new Set(d.partOrders.filter(p=>!['ready','installed','cancelled'].includes(p.status)).map(p=>p.issueId)).size};}
function recurring(data){const d=normalize(data);const buckets=new Map();for(const c of d.components)buckets.set(c.id,{component:c,issues:[],replacementActions:[],actionCount:0});for(const i of d.issues){if(i.componentId&&buckets.has(i.componentId))buckets.get(i.componentId).issues.push(i);}for(const a of d.actions){const issue=d.issues.find(i=>i.id===a.issueId);const id=a.componentId||issue?.componentId;if(!id||!buckets.has(id))continue;const b=buckets.get(id);b.actionCount++;if(a.type==='replacement')b.replacementActions.push(a);}return [...buckets.values()].map(b=>({...b,incidentCount:b.issues.length,replacementCount:b.replacementActions.length,isRecurring:b.issues.length>=2||b.replacementActions.length>=2})).sort((a,b)=>Number(b.isRecurring)-Number(a.isRecurring)||b.incidentCount-a.incidentCount||b.replacementCount-a.replacementCount||a.component.name.localeCompare(b.component.name,'tr'));}
function summarize(data){const d=normalize(data);const recurringRows=recurring(d);return{visits:d.visits.length,openVisits:d.visits.filter(v=>v.status==='active'||v.status==='planned').length,issues:d.issues.length,openIssues:d.issues.filter(x=>x.status==='open'||x.status==='investigating'||x.status==='monitoring'||x.status==='unresolved').length,actions:d.actions.length,replacements:d.actions.filter(x=>x.type==='replacement').length,repeatingParts:recurringRows.filter(x=>x.isRecurring).length,recurringRows};}
// ---- v0.17.0: arıza defteri + randevu bağlantıları (eski kayıtlar değişmez; yalnız visitIssues eklenir) ----
const iso=x=>x instanceof Date?x.toISOString().slice(0,10):String(x||'');
const fmtD=s=>dateOk(s)?s.split('-').reverse().join('.'):'';
const isOpenIssue=i=>i.status!=='resolved';
function fixConsistency(i){if(i.status!=='resolved'&&i.stage==='closed')i.stage='inspected';if(i.status==='resolved'&&i.stage!=='closed')i.stage='closed';}
// Randevu sonucunun arıza durumuna etkisi. Stage 'closed' <-> status 'resolved' tutarlılığı korunur.
function applyOutcome(issue,outcome,prev){
 const early=[undefined,'','reported','awaiting_reply','inspection_planned','appointment_wait','closed'];
 if(outcome==='resolved'){issue.status='resolved';issue.stage='closed';}
 else if(outcome==='continuing'){issue.status='investigating';if(early.includes(issue.stage))issue.stage='inspected';}
 else if(outcome==='part_waiting'){issue.status='open';issue.stage='part_wait';}
 else if(outcome==='not_reproduced'){issue.status='monitoring';issue.stage='monitoring';}
 else if(outcome==='revisit'){issue.status='open';issue.stage='appointment_wait';}
 else if(outcome==='not_covered'){if(issue.status==='resolved')issue.status='open';}
 else if(outcome==='pending'&&prev==='resolved'){issue.status='open';issue.stage='inspected';}
 fixConsistency(issue);
}
// d: normalize() çıktısı (yerinde değiştirilir). Dönüş: {ok,errors,...}
function attachIssues(d,visitId,issueIds,{newId,today}={}){
 const errors=[];const visit=d.visits.find(v=>v.id===visitId);if(!visit)return{ok:false,errors:['Randevu bulunamadı.'],added:0,skipped:0};
 if(typeof newId!=='function')return{ok:false,errors:['Kimlik üretici gerekli.'],added:0,skipped:0};
 let added=0,skipped=0;
 for(const id of [...new Set(issueIds||[])]){const issue=d.issues.find(i=>i.id===id);if(!issue){errors.push('Arıza bulunamadı.');continue;}
  const hasLink=d.visitIssues.some(l=>l.visitId===visitId&&l.issueId===id);
  if(hasLink){skipped++;continue;}
  if(issue.firstVisitId===visitId){skipped++;d.visitIssues.push({id:newId(),visitId,issueId:id,outcome:issue.status==='resolved'?'resolved':'pending',note:'',decidedDate:'',createdDate:iso(today)});continue;}
  d.visitIssues.push({id:newId(),visitId,issueId:id,outcome:'pending',note:'',decidedDate:'',createdDate:iso(today)});
  if(!issue.firstVisitId)issue.firstVisitId=visitId;added++;}
 return{ok:!errors.length,errors,added,skipped};
}
function detachIssue(d,visitId,issueId){
 const before=d.visitIssues.length;d.visitIssues=d.visitIssues.filter(l=>!(l.visitId===visitId&&l.issueId===issueId));
 const issue=d.issues.find(i=>i.id===issueId);let changed=before!==d.visitIssues.length;
 if(issue&&issue.firstVisitId===visitId){issue.firstVisitId='';changed=true;}
 return changed;
}
function setOutcome(d,visitId,issueId,outcome,note,{newId,today}={}){
 if(!Object.hasOwn(OUTCOMES,outcome))return{ok:false,errors:['Randevu sonucunu seçin.']};
 const visit=d.visits.find(v=>v.id===visitId),issue=d.issues.find(i=>i.id===issueId);
 if(!visit||!issue)return{ok:false,errors:['Randevu veya arıza bulunamadı.']};
 if(String(note||'').length>2000)return{ok:false,errors:['Sonuç notu çok uzun.']};
 let link=d.visitIssues.find(l=>l.visitId===visitId&&l.issueId===issueId);
 if(!link){if(issue.firstVisitId!==visitId)return{ok:false,errors:['Bu arıza bu randevuya bağlı değil.']};
  if(typeof newId!=='function')return{ok:false,errors:['Kimlik üretici gerekli.']};
  link={id:newId(),visitId,issueId,outcome:'pending',note:'',decidedDate:'',createdDate:iso(today)};d.visitIssues.push(link);}
 const prev=link.outcome;
 link.outcome=outcome;link.note=txt(note,2000);
 if(outcome==='pending')link.decidedDate='';else if(prev!==outcome||!dateOk(link.decidedDate))link.decidedDate=iso(today)||'';
 // Başka randevuda daha yeni bir karar varsa, bu (eski) kararın arıza durumunu geriye çevirmesine izin verme.
 const visitDate=String(visit.entryDate||'');
 const newer=d.visitIssues.some(l=>{if(l.issueId!==issueId||l.id===link.id||!l.outcome||l.outcome==='pending')return false;const other=d.visits.find(v=>v.id===l.visitId);if(!other||other.status==='cancelled')return false;const otherDate=String(other.entryDate||'');return otherDate>visitDate||(otherDate===visitDate&&String(l.decidedDate||'')>String(link.decidedDate||''));})||d.interactions.some(x=>x.issueId===issueId&&x.lifecycleStatus&&String(x.date||'')>visitDate);
 if(!newer&&visit.status!=='cancelled')applyOutcome(issue,outcome,prev);
 return{ok:true,errors:[],link,issue};
}
function issuesOfVisit(data,visitId){
 const d=normalize(data),out=[],seen=new Set();
 for(const l of d.visitIssues){if(l.visitId!==visitId)continue;const issue=d.issues.find(i=>i.id===l.issueId);if(!issue||seen.has(issue.id))continue;seen.add(issue.id);
  out.push({linkId:l.id,issue,outcome:Object.hasOwn(OUTCOMES,l.outcome)?l.outcome:'pending',note:l.note||'',decidedDate:l.decidedDate||'',inferred:false});}
 for(const i of d.issues){if(i.firstVisitId===visitId&&!seen.has(i.id))out.push({linkId:'',issue:i,outcome:i.status==='resolved'?'resolved':'pending',note:'',decidedDate:'',inferred:true});}
 return out.sort((a,b)=>String(a.issue.reportDate||'').localeCompare(String(b.issue.reportDate||''))||String(a.issue.title).localeCompare(String(b.issue.title),'tr'));
}
// Açık ve şu an planlı/serviste bir randevuya bağlı olmayan arızalar
function unassignedOpenIssues(data){
 const d=normalize(data),active=new Set(d.visits.filter(v=>OPEN_VISIT.has(v.status)).map(v=>v.id));
 return d.issues.filter(i=>isOpenIssue(i)&&!active.has(i.firstVisitId)&&!d.visitIssues.some(l=>l.issueId===i.id&&active.has(l.visitId)))
  .sort((a,b)=>String(a.reportDate||'').localeCompare(String(b.reportDate||''))||String(a.title).localeCompare(String(b.title),'tr'));
}
function outcomeSummary(rows){const c={};for(const r of rows)c[r.outcome]=(c[r.outcome]||0)+1;return c;}
function appointmentText(data,visitId){
 const d=normalize(data),v=d.visits.find(x=>x.id===visitId);if(!v)return '';
 const rows=issuesOfVisit(d,visitId),comp=id=>d.components.find(c=>c.id===id)?.name||'';
 const head=['Servis randevusu: '+[fmtD(v.entryDate),v.entryTime,v.center].filter(Boolean).join(' · ')];
 if(num(v.odo)!==null)head.push('Km: '+v.odo);
 head.push('Randevuya eklenen arızalar ('+rows.length+'):');
 const lines=rows.map((r,i)=>{const x=r.issue,extra=['Bildirim: '+(fmtD(x.reportDate)||'—')];if(comp(x.componentId))extra.push('Bileşen: '+comp(x.componentId));
  let t=(i+1)+') '+x.title+' ('+extra.join(', ')+')';if(txt(x.symptom))t+='\n   Belirti: '+txt(x.symptom,600);if(x.evidenceUrl)t+='\n   Fotoğraf/video: '+x.evidenceUrl;return t;});
 return head.concat(rows.length?lines:['(Henüz arıza eklenmedi)']).join('\n');
}
// Source of truth for service reminders. Historical interactions are never deleted.
function reminderSources(data){
 const d=normalize(data),rows=[],covered=new Set(),issues=new Map(d.issues.map(i=>[i.id,i]));
 const linked=new Map(d.visits.map(v=>[v.id,new Set()]));
 for(const i of d.issues)if(linked.has(i.firstVisitId))linked.get(i.firstVisitId).add(i.id);
 for(const l of d.visitIssues)if(linked.has(l.visitId)&&issues.has(l.issueId))linked.get(l.visitId).add(l.issueId);
 for(const a of d.actions)if(linked.has(a.visitId)&&issues.has(a.issueId))linked.get(a.visitId).add(a.issueId);
 const add=(id,title,date,target,ids=[])=>{rows.push({id,title,date:dateOk(date)?date:'',target});for(const i of ids)if(i)covered.add(i);};
 for(const v of d.visits){if(!v.id||!OPEN_VISIT.has(v.status))continue;
  const ids=[...linked.get(v.id)],name=v.center||'Servis';
  add('service-visit-'+v.id,`${v.status==='active'?'Serviste devam eden ziyaret':'Servis randevusu'} · ${name}`,v.entryDate,{kind:'visit',id:v.id},ids);
 }
 for(const t of d.interactions){const i=issues.get(t.issueId);if(!t.id||!i||i.status==='resolved'||!dateOk(t.appointmentDate))continue;
  // The current visit record, including closed/cancelled, supersedes the old
  // interaction on the same date for the same issue; never match by date alone.
  if(d.visits.some(v=>v.entryDate===t.appointmentDate&&linked.get(v.id)?.has(i.id)))continue;
  add('service-appointment-'+t.id,`Servis randevusu · ${i.title||'Şikâyet'}`,t.appointmentDate,{kind:'issue',id:i.id},[i.id]);
 }
 // Explicitly open dependencies remain visible even if an issue was resolved.
 // Do not fabricate completion of a separate part/follow-up record.
 const pendingLabel=i=>i?.status==='resolved'?'Arıza çözüldü · ':'';
 for(const o of d.partOrders){if(!o.id||!['requested','ordered','waiting'].includes(o.status))continue;const i=issues.get(o.issueId);
  add('service-part-'+o.id,`${pendingLabel(i)}${dateOk(o.expectedDate)?'Tahmini parça temin tarihi':'Parça temini bekleniyor'} · ${i?.title||o.description||'Servis'}`,o.expectedDate,{kind:'issue',id:i?.id||''},[i?.id]);}
 for(const f of d.followUps){if(!f.id||f.status!=='open')continue;const i=issues.get(f.issueId);
  add('service-followup-'+f.id,`${pendingLabel(i)}Servis takip · ${i?.title||'Şikâyet'}: ${f.description||'Geri dönüş bekleniyor'}`,f.dueDate,{kind:'issue',id:i?.id||''},[i?.id]);}
 for(const i of d.issues)if(i.id&&isOpenIssue(i)&&!covered.has(i.id))add('service-issue-'+i.id,`Açık servis dosyası · ${i.title||'Şikâyet'}`,'',{kind:'issue',id:i.id});
 return rows;
}
function boardStats(data){
 const d=normalize(data),open=d.issues.filter(isOpenIssue),un=unassignedOpenIssues(d);
 const upcoming=d.visits.filter(v=>OPEN_VISIT.has(v.status));
 const pending=upcoming.reduce((n,v)=>n+issuesOfVisit(d,v.id).filter(r=>r.outcome==='pending').length,0);
 return{openIssues:open.length,unassigned:un.length,upcomingVisits:upcoming.length,pendingOutcomes:pending};
}
// Read-only issue dossier: all existing links (including legacy and intervention-only links).
function lifecycle(data,issueId){
 const d=normalize(data),issue=d.issues.find(i=>i.id===issueId);if(!issue)return null;
 const visits=d.visits.filter(v=>v.id===issue.firstVisitId||d.visitIssues.some(l=>l.issueId===issueId&&l.visitId===v.id)||d.actions.some(a=>a.issueId===issueId&&a.visitId===v.id)).sort((a,b)=>String(b.entryDate||'').localeCompare(String(a.entryDate||''))||String(b.entryTime||'').localeCompare(String(a.entryTime||''))).map(v=>({id:v.id,date:v.entryDate,time:v.entryTime||'',center:v.center||'',status:v.status,outcome:issuesOfVisit(d,v.id).find(r=>r.issue.id===issueId)?.outcome||'',note:issuesOfVisit(d,v.id).find(r=>r.issue.id===issueId)?.note||''}));
 const parts=d.partOrders.filter(p=>p.issueId===issueId),follows=d.followUps.filter(f=>f.issueId===issueId),actions=d.actions.filter(a=>a.issueId===issueId),contacts=d.interactions.filter(a=>a.issueId===issueId);
 const waitingParts=parts.filter(p=>['requested','ordered','waiting'].includes(p.status)),pendingFollows=follows.filter(f=>f.status==='open'),activeVisits=visits.filter(v=>OPEN_VISIT.has(v.status));
 const previous=d.issues.find(i=>i.id===issue.relatedIssueId),recurrences=d.issues.filter(i=>i.relatedIssueId===issueId);
 return {issue,visits,parts,follows,actions,contacts,waitingParts,pendingFollows,activeVisits,previous:previous||null,recurrences,hasOpenWork:!!(waitingParts.length||pendingFollows.length||activeVisits.length)};
}
// Explicit state transition; retain a dated history record and never auto-close dependencies.
function changeCaseStatus(d,issueId,status,note,{newId,today,time=''}={}){
 const issue=d.issues.find(i=>i.id===issueId),description=String(note||'').trim();
 if(!issue||!['open','monitoring','resolved'].includes(status)||!dateOk(today)||!timeOk(time)||typeof newId!=='function'||!description||description.length>4000||today<issue.reportDate)return {ok:false,errors:['Geçerli durum, tarih ve açıklama gerekli.']};
 if(issue.status===status)return {ok:false,errors:['Dosya zaten bu durumda.']};
 const previous=issue.status,id=newId();if(!id||d.interactions.some(x=>x.id===id))return {ok:false,errors:['Gelişme kimliği geçersiz.']};
 const entry={id,issueId,date:today,time,channel:'other',type:'other',lifecycleStatus:status,previousStatus:previous,description:`${ISSUE_STATUS[previous]||previous} → ${ISSUE_STATUS[status]}: ${description}`};
 issue.status=status;issue.stage=status==='resolved'?'closed':status==='monitoring'?'monitoring':'reported';d.interactions.push(entry);return {ok:true,errors:[],entry};
}
return{lifecycle,changeCaseStatus,reminderSources,OUTCOMES,attachIssues,detachIssue,setOutcome,issuesOfVisit,unassignedOpenIssues,outcomeSummary,appointmentText,boardStats,defaultData,normalize,dateOk,https,txt,num,TYPES,ISSUE_STATUS,ACTION_TYPES,COVERAGE,DECISIONS,validateComponent,validateVisit,validateIssue,validateAction,validateInteraction,validatePartOrder,validateFollowUp,STAGES,CONTACT_CHANNELS,CONTACT_TYPES,PART_STATUS,FOLLOW_STATUS,timeline,moveTimeline,workflowStats,recurring,summarize};
});
