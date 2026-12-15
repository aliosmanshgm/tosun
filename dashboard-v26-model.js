/* v0.26.0a: read-only adapters for the V4 dashboard. No vehicle data writes. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNDashboard26Model=api;})(globalThis,function(g){
'use strict';
const shortcuts=Object.freeze([
 ['status','Km / SOC','gauge','dashboard','quickCurrentOdo'],['charge','Şarj kaydet','zap','charges','chargeForm'],['route','Yolculuk planla','route','evRoute'],['station','İstasyon bul','pin','stationCenter'],['planner','Şarj hesabı','battery','evRoute','planner'],['expense','Gider kaydet','wallet','costs','costManualForm'],['doc','Belge ekle','file','documents','p5DocumentForm'],['service','Servis / arıza','wrench','service'],['soh','SOH testi','battery','soh'],['trip','Sürüş kaydet','route','trips','tripForm'],['tires','Lastikler','disc','tires'],['tasks','Görev merkezi','calendar','reminders'],['insurance','Poliçeler','shield','insurance'],['costs','Maliyetler','wallet','costs'],['nearstation','Yakınımdaki istasyonlar','pin','stationCenter','scNearSection'],['timeline','Araç geçmişi','calendar','vehicleTimeline']
].map(([id,label,icon,tab,anchor])=>({id,label,icon,tab,anchor})));
const defaultDisplay=Object.freeze({density:'balanced',taskLimit:3,period:'month',extraHealth:true});
function normalizeDisplay(input){const x=input&&typeof input==='object'?input:{};return {density:['balanced','compact','spacious'].includes(x.density)?x.density:'balanced',taskLimit:[3,5,8].includes(Number(x.taskLimit))?Number(x.taskLimit):3,period:x.period==='all'?'all':'month',extraHealth:x.extraHealth!==false};}
const defaultShortcuts=Object.freeze(shortcuts.slice(0,8).map(x=>x.id));
function normalizeShortcuts(input){return Array.isArray(input)?[...new Set(input.filter(id=>shortcuts.some(x=>x.id===id)))].slice(0,12):[...defaultShortcuts];}
const arr=x=>Array.isArray(x)?x:[];
const num=x=>x===null||x===undefined||x===''||!Number.isFinite(Number(x))?null:Number(x);
const day=x=>g.TOSUNOwnershipCost.date(x);
const today=()=>g.TOSUNTaskCenter.localToday();
const fmt=(v,d=0)=>num(v)===null?'Kayıt yok':Number(v).toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
const km=x=>num(x)===null?'Kayıt yok':fmt(x)+' km';
const date=x=>day(x)?day(x).split('-').reverse().join('.'):'Kayıt yok';
const latest=(list,key='date',to='9999-12-31')=>arr(list).filter(x=>day(x?.[key])&&day(x[key])<=to).sort((a,b)=>String(b[key]).localeCompare(String(a[key]))||String(b.createdAt||'').localeCompare(String(a.createdAt||''))||(num(b.odo)??-1)-(num(a.odo)??-1))[0]||null;
const remaining=(x,unit)=>num(x)===null?'':Number(x)<0?`${fmt(-Number(x))} ${unit} aşıldı`:`${fmt(x)} ${unit} kaldı`;
const stateNames={active:'Geçerli',soon:'Yaklaşıyor',expired:'Sınır doldu',future:'Henüz başlamadı',unknown:'Eksik bilgi',ok:'Kayıtlara göre güncel',due:'Sınır doldu',overdue:'Süre aşıldı',repeat:'Tekrar muayenesi gerekli',needs_report:'Rapor tarihi eksik',setup:'Eksik bilgi'};
const stateTone=s=>['expired','due','overdue','repeat'].includes(s)?'bad':s==='soon'?'warn':['active','ok'].includes(s)?'good':'neutral';
function files(d,odo,at=today()){
 const s=d.settings||{},m=g.T10XMaintenance.compute({config:d.maintenance?.config,records:arr(d.maintenance?.records),currentOdo:odo,today:at}),i=g.T10XInspection.compute(d.inspection,{today:at}),ins=g.T10XCoverage.insuranceSummary(d.coverage,at),w=g.T10XCoverage.warrantyList(d.coverage,odo,at),t=d.tires||{},srv=d.service||{},C=g.TOSUNOwnershipCost;
 const cards=[];const add=(id,label,icon,tab,rows,state='unknown',status=stateNames[state]||'Eksik bilgi')=>cards.push({id,label,icon,tab,rows,status,tone:stateTone(state)});
 const V=g.TOSUNVehicleIdentity,identity=V?.normalize(d.vehicleIdentity)||{profile:{},reports:[]},profile=identity.profile,lastExpert=V?.latest(identity),report=V?.purchase(identity)||lastExpert;const docsCount=(type,id)=>V?.linkedDocs(d,type,id).length||0;
 add('registration','Ruhsat','id','vehicleFile',[['Araç',[profile.brand,profile.model].filter(Boolean).join(' ')||s.vehicleName||'Kayıt yok'],['Model yılı',profile.modelYear||'Kayıt yok'],['İlk tescil',date(profile.firstRegistration)],['Ruhsat düzenleme',date(profile.registrationDate)],['Belge km',km(profile.registrationOdo)],['Sahiplik başlangıcı',date(s.ownershipStartDate)],['Satın alma km',km(s.ownershipStartOdo)],['Plaka / VIN',[V?.mask(profile.plate)||'Kayıt yok',V?.mask(profile.vin)||'Kayıt yok'].join(' / ')],['Bağlı belge',fmt(docsCount('registration','vehicle'))]],'unknown',V?.hasProfile(profile)?'Kimlik kaydı mevcut':'Ruhsat bilgisi eksik');
 add('expert','Ekspertiz','clipboard','vehicleFile',[['Ekspertiz tarihi',date(report?.date)],['Ekspertiz km',km(report?.odo)],['Rapor amacı',report?.purpose==='purchase'?'Satın alma':report?.purpose==='other'?'Diğer':'Kayıt yok'],['Rapordaki SOH',num(report?.soh)===null?'Kayıt yok':'%'+fmt(report.soh,1)],['SOH yöntemi',report?.sohMethod||'Kayıt yok'],...(lastExpert&&lastExpert.id!==report?.id?[['Son ekspertiz tarihi',date(lastExpert.date)],['Son ekspertiz km',km(lastExpert.odo)]]:[]),['Rapor sayısı',fmt(identity.reports.length)],['Bağlı belge',fmt(report?docsCount('expertise',report.id):0)]],'unknown',report?(report.purpose==='purchase'?'Satın alma ekspertizi':'Son ekspertiz'):'Ekspertiz kaydı yok');
 for(const [type,label] of [['traffic','Trafik sigortası'],['casco','Kasko']]){const p=ins[type].highlighted;const rows=[['Başlangıç',date(p?.startDate)],['Bitiş',date(p?.endDate)],['Kalan süre',remaining(p?.remainingDays,'gün')||'Kayıt yok']];if(p?.state==='future')rows[2]=['Başlangıca',remaining(g.T10XCoverage.days(at,p.startDate),'gün')];add(type,label,'shield','insurance',rows,p?.state||'unknown',p?stateNames[p.state]:'Poliçe kaydı yok');}
 add('inspection','Muayene','calendar','inspection',[['Son muayene',date(i.last?.date)],['Son muayene km',km(i.last?.odo)],['Sonraki tarih',date(i.dueDate)],['Kalan süre',remaining(i.daysLeft,'gün')||'Kayıt yok']],i.status);
 add('maintenance','Periyodik bakım','wrench','maintenance',[['Son bakım',date(m.latestPeriodic?.date)],['Son bakım km',km(m.latestPeriodic?.odo)],['Sonraki tarih',date(m.dueDate)],['Sonraki km',km(m.dueOdo)],['Kalan sınırlar',[remaining(m.remainingDays,'gün'),remaining(m.remainingKm,'km')].filter(Boolean).join(' · ')||'Kayıt yok']],m.status);
 cards.at(-1).nextMaintenance={date:date(m.dueDate),odo:km(m.dueOdo)};
 const worst=w.find(x=>x.state==='expired')||w.find(x=>x.state==='soon')||w.find(x=>x.state==='unknown')||w.find(x=>x.state==='future')||w[0];
 add('warranty','Garantiler','shield','warranty',w.flatMap(x=>{const n=x.type==='vehicle'?'Araç':'Batarya';return [[`${n} başlangıç`,date(x.startDate)],[`${n} bitiş`,date(x.endDate)],[`${n} km sınırı`,km(x.maxOdo)],[`${n} durumu`,[stateNames[x.state],remaining(x.remainingDays,'gün'),remaining(x.remainingKm,'km')].filter(Boolean).join(' · ')]];}),worst?.state||'unknown','Araç ve batarya ayrı');
 cards.at(-1).limits=w.map(x=>({type:x.type,label:stateNames[x.state]||'Eksik bilgi',until:date(x.endDate)}));
 const mounted=arr(t.sets).filter(x=>x.status==='mounted'),setIds=new Set(mounted.map(x=>x.id)),pl=g.TOSUNTireUnits?.latestPlacement?.(t),unitIds=new Set(Object.values(pl?.placements||{}).filter(Boolean)),units=arr(t.units).filter(x=>unitIds.has(x.id));
 const event=latest(arr(t.events).filter(x=>x.type==='install'&&setIds.has(x.setId)),'date',at),measure=latest([...arr(t.measurements).filter(x=>setIds.has(x.setId)),...arr(t.unitMeasurements).filter(x=>unitIds.has(x.unitId))],'date',at);
 const dots=[...new Set((units.length?units:mounted).filter(x=>x.dotYear&&x.dotWeek).map(x=>`${x.dotYear}/${String(x.dotWeek).padStart(2,'0')}`))];
 add('tires','Lastikler','disc','tires',[['Takılı set',mounted.map(x=>g.T10XTire.SEASONS[x.season]||'Set').join(', ')||(units.length?`${units.length} fiziksel lastik`:'Kayıt yok')],['Takılma (set)',date(event?.date)],['Takılma km',km(event?.odo)],['Son konum kaydı',date(pl?.date)],['Konum kaydı km',km(pl?.odo)],['DOT',dots.join(' · ')||'Kayıt yok'],['Son ölçüm',date(measure?.date)],['Ölçüm km',km(measure?.odo)]],'unknown','Set, konum ve ölçümler');
 const visit=latest(srv.visits,'entryDate',at),issue=latest(arr(srv.issues).filter(x=>x.status!=='resolved'),'reportDate',at),action=latest(srv.actions,'date',at);
 add('service','Servis geçmişi','wrench','service',[['Son servis',date(visit?.entryDate)],['Son servis km',km(visit?.odo)],['Servisten çıkış',date(visit?.exitDate)],['Son işlem',date(action?.date)],['Son açık arıza',date(issue?.reportDate)],['Arıza km',km(issue?.odo)]],issue?'soon':'unknown',`${arr(srv.issues).filter(x=>x.status!=='resolved').length} açık arıza`);
 // Tax payments and roadside agreements are explicit user records, never inferred from costs.
 const F=g.TOSUNVehicleFile,tax=latest(arr(d.costs?.manual).filter(x=>x.category==='tax'),'date',at),taxes=F?.taxSummary(d,at),road=F?.roadSummary(d,odo,at),next=taxes?.next,paid=taxes?.paid,rh=road?.current;
 add('tax','MTV','wallet','vehicleFile',[['Son vergi gideri',date(tax?.date)],['Son teyitli ödeme',date(paid?.paidDate)],['Ödeme km',km(paid?.odo)],['Sonraki MTV tarihi',taxes?.rows.length?date(next?.dueDate):'Henüz yapılandırılmadı'],['Dönem',next?F.labelTax(next):'Kayıt yok'],['Kalan süre',remaining(g.T10XPhase5?.daysBetween(at,next?.dueDate),'gün')||'Kayıt yok']],next?F.taxState(next,at):'unknown',next?F.taxState(next,at)==='expired'?'Ödeme tarihi aşıldı':'Ödeme teyidi bekliyor':taxes?.rows.length?'Kayıtlı dönemler ödenmiş':'MTV kaydı yok');
 add('roadhelp','Yol yardım','phone','vehicleFile',[['Başlangıç',date(rh?.startDate)],['Bitiş',date(rh?.endDate)],['Başlangıç km',km(rh?.startOdo)],['Azami km',km(rh?.maxOdo)],['Kalan sınırlar',[remaining(g.T10XPhase5?.daysBetween(at,rh?.endDate),'gün'),remaining(num(rh?.maxOdo)!==null&&num(odo)!==null?Number(rh.maxOdo)-Number(odo):null,'km')].filter(Boolean).join(' · ')||'Kayıt yok']],rh?.state||'unknown',rh?stateNames[rh.state]:'Takip edilen yol yardım kaydı yok');
 const docs=F?F.index(d):arr(d.phase5?.documents),doc=latest(docs,'date',at);let linked=doc?.record||null;
 if(doc&&!linked){const lookup={maintenance:d.maintenance?.records,inspection:d.inspection?.records,visit:srv.visits,issue:srv.issues,action:srv.actions,tire_service:t.services,expertise:identity.reports,registration:[{id:"vehicle",odo:profile.registrationOdo}]};linked=arr(lookup[doc.linkType]).find(x=>String(x.id)===String(doc.linkId));}
 add('archive','Belge arşivi','folder','documents',[['Son belge tarihi',date(doc?.date)],['İlişkili kayıt km',km(linked?.odo)],['Belge sayısı',fmt(docs.length)]],'unknown',docs.length?'Belge referansları ve kaynak bağlantıları':'Belge kaydı yok');
 if(F){const n=F.counts(docs);for(const c of cards){if(c.id==='archive'){c.rows.push(['Kaynak bağlantıları',fmt(n.legacy)],['Kopuk / geçersiz',fmt(docs.filter(x=>x.relation==='orphan'||!x.valid).length)]);continue;}c.rows=c.rows.filter(x=>x[0]!=='Bağlı belge');c.rows.push(['Belge referansı',fmt(docs.filter(x=>x.group===c.id).length)]);}}
 return cards;
}
function tasks(d,odo,at=today()){
 const T=g.TOSUNTaskCenter,copy={...d,settings:{...d.settings,currentOdo:odo}},all=T.allTasks(copy,{today:at}),pref=T.normalize(d.tasks).preferences;
 const urgent=all.filter(t=>T.attention(t)&&t.priority==='critical');
 const near=all.filter(t=>t.priority!=='critical'&&T.nearTask(t,pref));
 const items=[...urgent,...near].map(t=>({...t,tab:T.SOURCES[t.source]?.tab||'reminders'}));return{items,critical:urgent.length,near:near.length,snoozed:all.filter(x=>x.status==='snoozed').length};
}
function period(d,mode,at=today()){
 const owner=day(d.settings?.ownershipStartDate),dates=[...arr(d.trips).map(x=>day(x.date)),...arr(d.driveSessions).map(x=>day(x.startAt)),...arr(d.socSnapshots).map(x=>day(x.date)),...arr(d.consumptionSnapshots).map(x=>day(x.date)),...arr(d.charges).filter(x=>x.scope!=='previous_owner').map(x=>day(x.date)),...g.TOSUNOwnershipCost.entries(d).filter(x=>x.sourceNote!=='Önceki sahibin şarj kaydı'&&(x.odo===null||num(d.settings?.ownershipStartOdo)===null||x.odo>=Number(d.settings.ownershipStartOdo))).map(x=>x.date)].filter(x=>x&&x<=at).sort();
 const start=mode==='month'?at.slice(0,7)+'-01':owner||dates[0]||at;return{from:owner&&owner>start?owner:start,to:at,ownerKnown:!!owner,mode};
}
function analytics(d,mode,at=today()){
 const p=period(d,mode,at),C=g.TOSUNOwnershipCost, s=d.settings||{},inRange=x=>day(x)&&day(x)>=p.from&&day(x)<=p.to;
 const owned=arr(d.charges).filter(x=>x.scope!=='previous_owner'),charges=owned.filter(x=>inRange(x.date));
 const r=g.TOSUNMonthlyEnergy.report({from:p.from,to:p.to,trips:arr(d.trips),driveSessions:arr(d.driveSessions),charges:owned,socSnapshots:arr(d.socSnapshots),capacity:s.batteryUsableCapacity||s.referenceCapacity,rangeApi:g.T10XRange,db:d});
 const t=r.totals,rate=t?.reportedPer100??t?.socPer100??null,method=t?.reportedPer100!=null?(t.counterCount?'Sürüş + sayaç aralıkları':'Kayıtlı sürüş'):t?.socPer100!=null?'SOC tahmini':'Kayıt yok';let net=0,paid=0,ac=0,dc=0,other=0;
 for(const x of charges){const e=num(x.energy),c=num(x.cost);if(!(e>0))continue;if(x.type==='AC')ac+=e;else if(x.type==='DC')dc+=e;else other+=e;const efficiency=num(x.type==='AC'?s.acChargeEfficiency:x.type==='DC'?s.dcChargeEfficiency:null);if(c!==null&&c>=0&&efficiency>0&&efficiency<=100){net+=e*efficiency/100;paid+=c;}}
 const cost=C.report(d,{mode:'range',from:p.from,to:p.to}),lastCost=arr(cost.rows).find(x=>!x.excluded&&!C.CAPITAL.has(x.category))||null;
 const readings=C.readings({...d,charges:owned}).filter(x=>inRange(x.date)&&(num(s.ownershipStartOdo)===null||x.odo>=Number(s.ownershipStartOdo)));
 return{p,t,error:r.error,rate,method,cost100:rate!==null&&net>0?rate*paid/net:null,ac,dc,other,lastCharge:latest(charges,'date',at),cost,lastCost,firstReading:readings[0]||null,lastReading:readings.at(-1)||null};
}
function sohRecord(d,ref){if(!ref)return null;return arr(d.sohTests).find(x=>x.method===ref.method&&x.date===ref.date&&Number(ref.method==='bms'?x.measuredSoh??x.soh:x.soh)===Number(ref.soh))||null;}
function daily(d,at=today()){
 const from=new Date(Date.parse(at+'T12:00:00Z')-29*86400000).toISOString().slice(0,10);
 const own=arr(d.charges).filter(x=>x&&x.scope!=='previous_owner'&&day(x.date)&&day(x.date)<=at);
 const rows=own.filter(x=>day(x.date)>=from);
 const total=(field,min)=>{const values=rows.map(x=>x[field]).filter(v=>typeof v==='number'||typeof v==='string'&&v.trim()).map(num).filter(x=>x!==null&&x>=min);
 return {count:values.length,value:values.length?values.reduce((a,b)=>a+b,0):null};};
 return {from,at,last:latest(own),count:rows.length,energy:total('energy',Number.MIN_VALUE),cost:total('cost',0)};
}
return{daily,shortcuts,defaultShortcuts,normalizeShortcuts,defaultDisplay,normalizeDisplay,num,day,date,fmt,km,latest,remaining,files,tasks,period,analytics,sohRecord,today};
});
