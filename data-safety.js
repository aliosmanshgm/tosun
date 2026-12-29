/* TOSUN v0.18.1 - read-only data checks, canonical comparisons and local recovery. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNDataSafety=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_ISSUES=250;
const BACKUP_KEY='tosun_recovery_v1';
function canonical(value,path=''){
  if(Array.isArray(value))return value.map(v=>canonical(v,path));
  if(value&&typeof value==='object'){
    const out={};for(const k of Object.keys(value).sort()){
      if(path==='meta'&&(k==='syncRevision'||k==='syncedAt'))continue; // Only top-level meta bookkeeping is excluded.
      if(value[k]!==undefined)out[k]=canonical(value[k],path?`${path}.${k}`:k);
    }return out;
  }
  return value;
}
function serialize(value){return JSON.stringify(canonical(value??null));}
function same(a,b){return serialize(a)===serialize(b);}
function fingerprint(value){const str=serialize(value);let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519);}return `${(a>>>0).toString(16)}:${(b>>>0).toString(16)}:${str.length}`;}
function proposeWrite(current,expected,candidate,now=new Date().toISOString()){
  if(!same(current,expected))return undefined;
  const output=structuredClone(candidate);
  const prev=Number(current?.meta?.syncRevision)||0;
  output.meta={...(output.meta||{}),syncRevision:Math.max(0,prev)+1,syncedAt:now};
  return output;
}
function initialDecision(local,cloud,baseTag,hasLocal){
  if(!cloud)return 'seed';
  if(!hasLocal||same(local,cloud))return 'receive';
  if(baseTag&&baseTag===fingerprint(local))return 'receive';
  if(baseTag&&baseTag===fingerprint(cloud))return 'upload';
  return 'conflict';
}
const present=x=>x!==''&&x!==null&&x!==undefined;
const num=x=>present(x)&&Number.isFinite(Number(x))?Number(x):null;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const arr=(d,k)=>Array.isArray(d?.[k])?d[k].filter(record):[];
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
  const checks=[['charges','Şarj'],['trips','Sürüş'],['consumptionSnapshots','Tüketim'],['sohTests','SOH'],['socSnapshots','SOC'],['driveSessions','Sürüş dönemi'],['maintenance.records','Bakım'],['systemCare.records','Sistem yönetimi'],['coverage.policies','Poliçe'],['coverage.extensions','Ek teminat'],['service.visits','Servis ziyareti'],['service.issues','Arıza'],['service.actions','Müdahale'],['service.components','Bileşen'],['service.interactions','Görüşme'],['service.partOrders','Parça talebi'],['service.followUps','Takip görevi'],['inspection.records','Muayene'],['phase5.documents','Belgeler'],['vehicleIdentity.reports','Ekspertiz'],['vehicleFileExtras.tax','MTV'],['vehicleFileExtras.roadhelp','Yol yardım'],['tires.sets','Lastik seti'],['tires.events','Lastik hareketi'],['tires.hotels','Lastik oteli'],['tires.measurements','Lastik ölçümü'],['tires.services','Lastik işlemleri'],['costs.manual','Kişisel giderler'],['tires.units','Fiziksel lastikler'],['tires.positions','Lastik konumları'],['tires.unitMeasurements','Lastik bazlı ölçümler'],['tasks.manual','Kişisel görevler'],['tasks.decisions','Görev işlem geçmişi'],['tariffs.records','Şarj tarifesi'],['tariffs.aliases','Tarife sağlayıcı eşleştirmesi'],['tariffs.campaigns','Şarj kampanyası'],['tariffs.entitlements','Kişisel şarj hakkı'],['tariffs.energyPackages','Enerji paketi'],['journeys.records','Yolculuk karşılaştırması'],['travelTemplates.records','Seyahat şablonu'],['stationMemory.visits','İstasyon deneyimleri'],['stationMemory.favorites','Favori istasyonlar']];
const readPath=(d,path)=>path.split('.').reduce((a,key)=>a?.[key],d);
function previewRestore(current,raw,migrate){
  if(!record(raw)||!record(raw.settings)||!['charges','trips','sohTests'].every(k=>Array.isArray(raw[k])))
    throw Error('Araç ayarları veya temel kayıt listeleri eksik.');
  if(raw.meta!=null&&(!record(raw.meta)||Number(raw.meta.schemaVersion)>25))
    throw Error('Uyumsuz yedek sürümü.');
  for(const [path,label] of checks){
    const group=path.split('.')[0],items=readPath(raw,path);
    if(path.includes('.')&&raw[group]!=null&&!record(raw[group]))throw Error(label+' bölümü bozuk.');
    if(items!==undefined&&(!Array.isArray(items)||!items.every(record)))throw Error(label+' listesi bozuk.');
  }
  const candidate=migrate(structuredClone(raw)),changes=[];
  for(const [path,label] of checks){
    const before=readPath(current,path)?.length||0,after=readPath(candidate,path)?.length||0;
    if(after<(readPath(raw,path)?.length||0))throw Error(label+' kayıtları dönüştürmede eksildi.');
    if(before!==after)changes.push({label,before,after});
  }
  const report=inspect(candidate);
  return {candidate,changes,report};
}
function audit51(d,add=()=>{}){
 const rows=arr(d?.journeys,'records'),charges=arr(d,'charges');
 let complete=0,tracked=0,missing=0,errors=0,warnings=0,measures=0;
 const started=new Set(),points=new Map();
 const issue=(code,where,msg,error=false)=>{if(error)errors++;else warnings++;add(error?'error':'warning',code,where,msg)};
 for(const [i,r] of rows.entries()){
  const tag='Yolculuk '+(i+1),a=r.actual,t=r.tracking50;
  if(!record(r.plan?.metrics))issue('J_PLAN',tag,'İlk plan ölçütleri okunamıyor.',true);
  if(a){
   complete++;
   if(!dateOk(a.from)||!dateOk(a.to)||a.from>a.to)issue('J_DAY',tag,'Başlangıç ve bitiş tarihlerini kontrol edin.');
   for(const k of ['startSoc','arrivalSoc'])if(present(a.metrics?.[k])&&!(num(a.metrics[k])!==null&&num(a.metrics[k])>=0&&num(a.metrics[k])<=100))issue('J_SOC',tag,'SOC değeri 0–100 dışında.',true);
  }
  if(!t)continue;
  tracked++;
  if(!a||!Number.isFinite(t.started)||!Number.isFinite(t.finished)||t.finished<t.started)issue('J_TIME',tag,'Takip süresi veya gerçekleşen kayıt geçersiz.',true);
  if(started.has(t.started))issue('J_DUP',tag,'Aynı başlangıç zamanına sahip ikinci takip var.');
  started.add(t.started);
  if(!Array.isArray(t.log)||!t.log.length){issue('J_LOG',tag,'Ölçüm listesi okunamıyor.',true);continue}
  let km=0,time=t.started,count=0,invalid=false;
  for(const l of t.log){
   if(!record(l)||![l.now,l.km,l.actual].every(Number.isFinite)||l.km<km||l.now<time||l.now>t.finished||l.actual<0||l.actual>100){invalid=true;continue}
   measures++;km=l.km;time=l.now;
   if(l.kind==='charge')count++;
  }
  if(invalid)issue('J_ORDER',tag,'Ölçüm sırası, kilometre veya SOC geçersiz.',true);
  if(a?.metrics?.chargeCount!=null&&a.metrics.chargeCount!==count)issue('J_COUNT',tag,'DC durak sayısı ile şarj bildirimleri farklı.');
  if(a?.metrics?.arrivalSoc!=null&&t.log.at(-1)?.actual!==a.metrics.arrivalSoc)issue('J_END',tag,'Son SOC ölçümü ile defterdeki varış farklı.');
 }
 for(const c of charges){
  if(c.scope==='previous_owner')continue;
  if(!present(c.cost))missing++;
  else if(num(c.cost)===null||num(c.cost)<0)issue('C_PAYMENT','Şarj '+(c.date||c.id||''),'Geçersiz ödeme tutarı.',true);
  if(c.stationId&&c.type==='DC'&&c.energy>0&&c.durationMin>0){
   const key=JSON.stringify([c.stationId,String(c.date).slice(0,10)]);
   points.set(key,(points.get(key)||0)+1);
  }
 }
 return {complete,tracked,missing,errors,warnings,measures,repeatDays:[...points.values()].filter(n=>n>1).length};
}
function inspect(d){
  const issues=[];let errors=0,warnings=0;
  const add=(level,code,where,detail)=>{
    const item={level,code,where,detail};
    if(level==='error'){
      errors++;
      if(errors<=MAX_ISSUES){issues.splice(errors-1,0,item);if(issues.length>MAX_ISSUES)issues.pop();}
    }else{warnings++;if(issues.length<MAX_ISSUES)issues.push(item);}
  };
  if(!record(d)){add('error','DATA_INVALID','Veri tabanı','Kayıt yapısı okunamadı.');return{issues,errors:1,warnings:0,checkedAt:new Date().toISOString()};}

  const audit=audit51(d,add);
  function read(path){return path.split('.').reduce((a,key)=>a?.[key],d);}
  for(const [path,label] of checks){const items=read(path);if(items!==undefined&&!Array.isArray(items)){add('error','ARRAY_EXPECTED',label,'Beklenen kayıt listesi yapısı geçersiz.');continue;}const seen=new Set();for(const item of items||[]){if(!record(item)){add('error','RECORD_INVALID',label,'Geçersiz kayıt bulundu.');continue;}if(!present(item.id)){add('warning','MISSING_ID',label,'Kimliği bulunmayan kayıt var.');continue;}const id=String(item.id);if(seen.has(id))add('error','DUPLICATE_ID',label,`Mükerrer kayıt kimliği: ${id.slice(0,50)}`);seen.add(id);}}
  const c=arr(d,'charges'),sessions=new Map();
  const memory=globalThis.TOSUNStationMemory;
  if(d.stationMemory&&memory){
    for(const g of memory.index(d).values()){
      for(const v of g.visits)if(v.invalid)add('warning','STATION_VISIT_LINK','İstasyon deneyimleri',g.id+' · Şarj bağlantısını, zamanı veya olası tekrarı kontrol edin.');
    }
  }
  for(const [i,x] of c.entries()){
    const odo=num(x.odo),energy=num(x.energy),start=num(x.startSoc),end=num(x.endSoc);
    if(typeof x.date!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(x.date)||!dateOk(x.date.slice(0,10))||
       !Number.isFinite(Date.parse(x.date))||odo===null||!(energy>0)||start===null||end===null)continue;
    const key=JSON.stringify([x.scope||'owner_current',x.date,odo,energy,start,end]);
    if(sessions.has(key))add('warning','CHARGE_REPEAT','Olası çift şarj kaydı',
      x.date+' · '+odo+' km · '+energy+' kWh · Liste sıraları '+sessions.get(key)+' ve '+(i+1)+'. Fişleri karşılaştırın.');
    else sessions.set(key,i+1);
  }
  for(const x of c){if(!x||typeof x!=='object')continue;const start=num(x.startSoc),end=num(x.endSoc),e=num(x.energy),duration=num(x.durationMin);if(start!==null&&(start<0||start>100)||end!==null&&(end<0||end>100))add('error','SOC_RANGE','Şarj kaydı',`${x.date||'Tarihsiz'}: SOC %0–100 aralığı dışında.`);if(start!==null&&end!==null&&end<start)add('warning','SOC_REVERSED','Şarj kaydı',`${x.date||'Tarihsiz'}: bitiş SOC başlangıçtan küçük.`);if(e!==null&&e<0||duration!==null&&duration<=0)add('warning','CHARGE_VALUE','Şarj kaydı',`${x.date||'Tarihsiz'}: enerji veya süre olağan dışı.`);if(e===null)add('warning','MISSING_ENERGY','Şarj kaydı',`${x.date||'Tarihsiz'}: kWh bilinmediği için enerji toplamında kullanılamaz.`);}
  const settings=d.settings||{};const current=num(settings.currentOdo),own=num(settings.ownershipStartOdo);if(current!==null&&own!==null&&current<own)add('error','ODO_REGRESSION','Araç kilometresi',`Güncel ${current} km, sahiplik başlangıcı ${own} km'den küçük.`);
  const sn=arr(d,'socSnapshots');const byStamp=new Map();for(const x of sn){if(!x||!x.at)continue;const stamp=String(x.at),soc=num(x.soc);if(soc!==null&&(soc<0||soc>100))add('error','SOC_RANGE','SOC gözlemleri',`${stamp}: geçersiz SOC.`);const old=byStamp.get(stamp);if(old!==undefined&&soc!==null&&old!==soc)add('warning','SOC_CONFLICT','SOC gözlemleri',`${stamp}: aynı anda farklı SOC değerleri.`);if(soc!==null)byStamp.set(stamp,soc);}
  const visitIds=new Set(arr(d.service,'visits').map(x=>x.id));const issueIds=new Set(arr(d.service,'issues').map(x=>x.id));const componentIds=new Set(arr(d.service,'components').map(x=>x.id));
  for(const x of arr(d.service,'visits'))if(x.exitDate&&x.entryDate&&x.exitDate<x.entryDate)add('error','VISIT_DATES','Servis ziyareti',`${x.entryDate}: çıkış tarihi girişten önce.`);
  for(const x of arr(d.service,'issues')){if(x.firstVisitId&&!visitIds.has(x.firstVisitId))add('warning','BROKEN_LINK','Arıza',`${x.title||x.id}: bağlı servis ziyareti bulunamıyor.`);if(x.componentId&&!componentIds.has(x.componentId))add('warning','BROKEN_LINK','Arıza',`${x.title||x.id}: bağlı bileşen bulunamıyor.`);}
  for(const [key,label] of [['actions','Müdahale'],['interactions','Görüşme'],['partOrders','Parça talebi'],['followUps','Takip görevi']])for(const x of arr(d.service,key)){if(x.issueId&&!issueIds.has(x.issueId))add('warning','BROKEN_LINK',label,`${x.id}: bağlı arıza bulunamıyor.`);if(key==='actions'&&x.visitId&&!visitIds.has(x.visitId))add('warning','BROKEN_LINK',label,`${x.id}: bağlı servis ziyareti bulunamıyor.`);}
  for(const x of arr(d.coverage,'policies'))if(x.startDate&&x.endDate&&x.startDate>x.endDate)add('error','POLICY_DATES','Sigorta/Kasko',`${x.company||x.id}: bitiş başlangıçtan önce.`);
  for(const x of arr(d.maintenance,'records'))if(num(x.odo)!==null&&num(x.odo)<0)add('warning','MAINTENANCE_ODO','Bakım',`${x.date||x.id}: geçersiz kilometre.`);
  if(globalThis.TOSUNTireUnits){try{for(const msg of globalThis.TOSUNTireUnits.consistency(d.tires||{}))add('warning','TIRE_UNIT','Lastikler',msg);}catch{add('warning','TIRE_CHECK_UNAVAILABLE','Lastikler','Lastik ilişkileri kontrol edilemedi; kayıt yapısını inceleyin.');}}
  for(const x of arr(d.tires,'events')){const mounted=num(x.odo);if(mounted!==null&&mounted<0)add('warning','TIRE_ODO','Lastikler',`${x.date||x.id}: geçersiz kilometre.`);}
  // The new vehicle-file records are examined without normalizing or changing them.
  const periods=new Set(),expenses=new Set(),manualTax=new Set(arr(d.costs,'manual').filter(r=>r.category==='tax'&&present(r.id)).map(r=>String(r.id)));
  for(const r of arr(d.vehicleFileExtras,'tax')){
    const period=present(r.year)&&present(r.period)?`${r.year}|${r.period}`:null;
    if(period&&periods.has(period))add('error','TAX_PERIOD_DUPLICATE','MTV','Aynı vergi yılı ve dönem için birden fazla kayıt var.');if(period)periods.add(period);
    if(present(r.expenseId)){const k=String(r.expenseId);if(expenses.has(k))add('error','TAX_EXPENSE_DUPLICATE','MTV','Aynı gider birden fazla MTV kaydına bağlı.');expenses.add(k);if(!manualTax.has(k))add('warning','TAX_EXPENSE_MISSING','MTV','Bağlı vergi gideri bulunamadı.');}
    if([r.dueDate,r.paidDate].some(v=>present(v)&&!dateOk(v)))add('warning','TAX_DATE','MTV','Geçersiz tarih kaydı var.');
  }
  for(const r of arr(d.vehicleFileExtras,'roadhelp')){
    if([r.startDate,r.endDate].some(v=>present(v)&&!dateOk(v)))add('warning','ROADHELP_DATE','Yol yardım','Geçersiz tarih kaydı var.');
    if(dateOk(r.startDate)&&dateOk(r.endDate)&&r.startDate>r.endDate)add('error','ROADHELP_RANGE','Yol yardım','Bitiş tarihi başlangıçtan önce.');
    if(num(r.startOdo)!==null&&num(r.maxOdo)!==null&&num(r.startOdo)>num(r.maxOdo))add('error','ROADHELP_ODO','Yol yardım','Azami km başlangıç km değerinden küçük.');
  }
  for(const [key,rule] of Object.entries(d.tasks?.preferences?.rules||{}))if(globalThis.TOSUNTaskCenter&&!globalThis.TOSUNTaskCenter.validRule(key,rule))add('warning','ALERT_RULE_INVALID','Görev merkezi','Geçersiz kategori uyarı eşiği; varsayılan kurallar uygulanabilir.');
  if(globalThis.TOSUNVehicleFile&&globalThis.T10XPhase5){try{const F=globalThis.TOSUNVehicleFile,refs=new Set();for(const r of F.index(d)){
    if(!r.valid)add('warning','DOCUMENT_URL_INVALID','Belge merkezi','Geçersiz belge bağlantısı var.');
    if(r.relation==='orphan')add('warning','DOCUMENT_ORPHAN','Belge merkezi','Belgenin kaynak kaydı bulunamadı.');
    const k=F.refKey(r);if(refs.has(k))add('warning','DOCUMENT_DUPLICATE','Belge merkezi','Aynı kayıt ve bağlantı için birden fazla referans var.');refs.add(k);
  }}catch{add('warning','DOCUMENT_CHECK_UNAVAILABLE','Belge merkezi','Belge ilişkileri kontrol edilemedi; kayıt yapısını inceleyin.');}}
  return{audit,issues,errors,warnings,checkedAt:new Date().toISOString(),truncated:errors+warnings>MAX_ISSUES};
}
function listLocal(){try{const v=JSON.parse(localStorage.getItem(BACKUP_KEY)||'[]');return Array.isArray(v)?v:[];}catch{return[];}}
function captureLocal(data,{reason='Yerel değişiklik',force=false}={}){
  try{
    const snapshot=typeof data==='string'?JSON.parse(data):data;
    if(!snapshot||typeof snapshot!=='object'||!snapshot.settings)return false;
    const now=Date.now(),old=listLocal(),sig=fingerprint(snapshot);
    if(old.some(x=>x.fingerprint===sig))return true;
    if(!force&&old.length&&now-Date.parse(old[0].createdAt)<5*60*1000)return true;
    const entry={id:`${now}-${Math.random().toString(36).slice(2,8)}`,createdAt:new Date(now).toISOString(),reason,fingerprint:sig,data:snapshot};
    let list=[entry,...old].slice(0,6);
    while(list.length){try{localStorage.setItem(BACKUP_KEY,JSON.stringify(list));return true;}catch{list=list.slice(0,-1);}}
    return false;
  }catch{return false;}
}
function trimLocal(keep=3){try{const list=listLocal();localStorage.setItem(BACKUP_KEY,JSON.stringify(list.slice(0,Math.max(0,keep))));return true;}catch{return false;}}
function getLocal(id){const entry=listLocal().find(x=>x.id===id);return entry?.data||null;}
return{audit51,previewRestore,canonical,serialize,same,fingerprint,proposeWrite,initialDecision,inspect,listLocal,captureLocal,getLocal,trimLocal};
});
