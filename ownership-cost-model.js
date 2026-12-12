/* TOSUN v0.21.0 - Read-only expense reconciliation + explicit user exclusions.
   All values are nominal TRY as entered. No bank verification, inflation, depreciation or inferred payments. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNOwnershipCost=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const CATEGORIES=Object.freeze({energy:'Şarj / enerji',maintenance:'Periyodik bakım',service:'Servis / onarım',tires:'Lastik alımı ve işlemleri',tire_hotel:'Lastik oteli',inspection:'Araç muayenesi',traffic:'Trafik sigortası',casco:'Kasko',extension:'Ek teminat / garanti',tax:'Vergiler',parking:'Otopark',toll:'Geçiş ücretleri',cleaning:'Yıkama / temizlik',accessory:'Aksesuar',other:'Diğer giderler',vehicle_purchase:'Araç alım bedeli (sermaye)'});
const CAPITAL=new Set(['vehicle_purchase']);
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&(()=>{const d=new Date(s+'T12:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;})();
const date=x=>{const s=String(x||'').slice(0,10);return validDay(s)?s:'';};
const money=x=>x===null||x===undefined||x===''?null:Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
const num=x=>x===null||x===undefined||x===''?null:Number.isFinite(Number(x))?Number(x):null;
const defaultData=()=>({manual:[],excluded:[],includedAuto:[]});
function normalize(raw){const d=defaultData();if(!raw||typeof raw!=='object')return d;
 d.manual=Array.isArray(raw.manual)?raw.manual.filter(x=>x&&typeof x==='object').map(x=>({...x})):[];
 d.excluded=Array.isArray(raw.excluded)?[...new Set(raw.excluded.map(String))]:[];d.includedAuto=Array.isArray(raw.includedAuto)?[...new Set(raw.includedAuto.map(String))]:[];return d;}
function validManual(x){const errors=[];if(!date(x.date))errors.push('Geçerli harcama tarihi gerekli.');if(!CATEGORIES[x.category])errors.push('Geçerli gider türü seçin.');if(!String(x.title||'').trim())errors.push('Gider açıklaması gerekli.');if(money(x.amount)===null)errors.push('Sıfır veya pozitif tutar gerekli.');if(String(x.title||'').length>180)errors.push('Açıklama 180 karakteri geçemez.');return errors;}
function makeEntry(type,row,index,{category,title,when,amount,gross,paid,odo=null,sourceNote='',basis='declared',autoReason='',dateBasis='kayıt tarihi'}={}){
 const id=String(row?.id??index);return{key:`${type}:${id}`,source:type,sourceId:id,category,title:String(title||CATEGORIES[category]),date:date(when),dateBasis,amount:money(amount),gross:money(gross),paid:money(paid),odo:num(odo),basis,autoReason,sourceNote};
}
function entries(db){const d=db||{},result=[],service=d.service||{},tires=d.tires||{},coverage=d.coverage||{};
 const add=(type,rows,mapper)=>{(Array.isArray(rows)?rows:[]).forEach((r,i)=>{if(r&&typeof r==='object')result.push(makeEntry(type,r,i,mapper(r,i)));});};
 add('charge',d.charges,(x)=>({category:'energy',title:`${x.provider||'Şarj'} · ${x.type||'AC/DC'}`,when:x.date,amount:x.cost,paid:x.cost,odo:x.odo,basis:'reported-paid',sourceNote:x.scope==='previous_owner'?'Önceki sahibin şarj kaydı':''}));
 const visits=Array.isArray(service.visits)?service.visits:[];const actions=Array.isArray(service.actions)?service.actions:[];
 const pricedVisit=new Set(visits.filter(v=>money(v.paidCost)!==null||money(v.totalCost)!==null).map(v=>String(v.id)));
 const linkedMaint=new Set(visits.filter(v=>v.maintenanceId&&pricedVisit.has(String(v.id))).map(v=>String(v.maintenanceId)));
 add('maintenance',d.maintenance?.records,x=>({category:'maintenance',title:`${x.serviceCenter||'Servis'} · ${x.type==='periodic'?'Periyodik bakım':'Bakım/işlem'}`,when:x.date,amount:x.cost,gross:x.cost,odo:x.odo,autoReason:linkedMaint.has(String(x.id))?'Servis ziyareti toplamı ile ilişkili':null,basis:'declared'}));
 add('service_visit',visits,x=>({category:'service',title:`${x.center||'Yetkili servis'} · ${x.orderNo||'ziyaret'}`,when:x.exitDate||x.entryDate,amount:money(x.paidCost)!==null?x.paidCost:x.totalCost,paid:x.paidCost,gross:x.totalCost,odo:x.odo,basis:money(x.paidCost)!==null?'reported-paid':'invoice',dateBasis:x.exitDate?'servisten çıkış tarihi':'servise giriş tarihi'}));
 add('service_action',actions,x=>({category:'service',title:`${x.description||'Servis işlemi'}`,when:x.date,amount:money(x.paid)!==null?x.paid:x.cost,paid:x.paid,gross:x.cost,autoReason:pricedVisit.has(String(x.visitId))?'Servis ziyaretinin toplamı içinde':'',basis:money(x.paid)!==null?'reported-paid':'invoice'}));
 add('inspection',d.inspection?.records,x=>({category:'inspection',title:`Araç muayenesi · ${x.station||'istasyon'}`,when:x.date,amount:x.fee,gross:x.fee,odo:x.odo}));
 add('policy',coverage.policies,x=>({category:x.type==='casco'?'casco':'traffic',title:`${x.type==='casco'?'Kasko':'Trafik sigortası'} · ${x.company||''}`,when:x.paymentDate||x.startDate,amount:money(x.paidAmount)!==null?x.paidAmount:x.premium,paid:x.paidAmount,gross:x.premium,basis:money(x.paidAmount)!==null?'reported-paid':'premium',dateBasis:x.paymentDate?'ödeme tarihi':'poliçe başlangıcı (ödeme tarihi eksik)'}));
 add('extension',coverage.extensions,x=>({category:'extension',title:`${x.provider||'Ek teminat'} · ${x.type||''}`,when:x.startDate,amount:x.premium,gross:x.premium,basis:'premium',dateBasis:'teminat başlangıcı (ödeme tarihi bilinmiyor)'}));
 const sets=Array.isArray(tires.sets)?tires.sets:[];const units=Array.isArray(tires.units)?tires.units:[];
 const pricedSets=new Map(sets.filter(s=>money(s.price)!==null).map(s=>[String(s.id),s]));
 add('tire_set',sets,x=>({category:'tires',title:`Lastik seti · ${x.brand||''} ${x.model||''}`,when:x.purchaseDate,amount:x.price,gross:x.price,basis:'declared'}));
 add('tire_unit',units,x=>{const set=pricedSets.get(String(x.setId));const dateOfUnit=date(x.purchaseDate),dateOfSet=date(set?.purchaseDate);const separatelyPurchased=!set||!!(dateOfSet&&dateOfUnit&&dateOfUnit>dateOfSet&&((Date.parse(dateOfUnit+'T12:00:00Z')-Date.parse(dateOfSet+'T12:00:00Z'))/86400000)>14);
 return{category:'tires',title:`Tekil lastik · ${x.label||x.serial||'lastik'}`,when:x.purchaseDate,amount:x.price,gross:x.price,autoReason:set&&!separatelyPurchased?'Lastik seti fiyatıyla olası mükerrer kayıt':'',basis:'declared'};});
 add('tire_hotel',tires.hotels,x=>({category:'tire_hotel',title:`Lastik oteli · ${x.hotel||''}`,when:x.dropDate||x.pickupDate,amount:x.fee,gross:x.fee,dateBasis:'teslim tarihi (ödeme tarihi yok)',basis:'declared'}));
 add('tire_service',tires.services,x=>({category:'tires',title:`Lastik işlemi · ${x.center||x.type||''}`,when:x.date,amount:x.cost,gross:x.cost,odo:x.odo,basis:'declared'}));
 const manual=normalize(d.costs).manual;
 add('manual',manual,x=>({category:x.category,title:x.title,when:x.date,amount:x.amount,paid:x.amount,odo:x.odo,basis:'reported-paid',sourceNote:x.notes||''}));
 return result;
}
function readings(db){const d=db||{},a=[];const add=(dt,km)=>{const day=date(dt),odo=num(km);if(day&&odo!==null&&odo>=0&&odo<=2000000)a.push({date:day,odo});};
 (d.socSnapshots||[]).forEach(x=>add(x.date,x.odo));(d.charges||[]).forEach(x=>{if(x.scope!=='previous_owner')add(x.date,x.odo)});(d.consumptionSnapshots||[]).forEach(x=>add(x.date,x.odo));
 (d.driveSessions||[]).forEach(x=>{add(x.startAt,x.startOdo);add(x.endAt,x.endOdo);});
 (d.maintenance?.records||[]).forEach(x=>add(x.date,x.odo));(d.service?.visits||[]).forEach(x=>add(x.entryDate,x.odo));
 (d.inspection?.records||[]).forEach(x=>add(x.date,x.odo));(d.tires?.events||[]).forEach(x=>add(x.date,x.odo));(d.tires?.positions||[]).forEach(x=>add(x.date,x.odo));
 add(d.settings?.currentSocUpdatedAt,d.settings?.currentOdo);return a.sort((x,y)=>x.date.localeCompare(y.date)||x.odo-y.odo);
}
function currentKm(db,at=new Date(Date.now()+10800000).toISOString().slice(0,10)){
 const s=db.settings||{},owner=date(s.ownershipStartDate);
 let best=0;
 function see(v){const n=num(v);if(n>best&&n<=2000000)best=n}
 see(s.currentOdo);see(s.trackingStartOdo);
 function dated(d,v){const day=date(d);if(day&&day<=at&&(!owner||day>=owner))see(v)}
 for(const rows of [db.charges,db.consumptionSnapshots,db.sohTests,db.socSnapshots])for(const r of rows||[])if(r&&r.scope!=='previous_owner')dated(r.date,r.odo);
 for(const r of db.driveSessions||[]){dated(r.startAt,r.startOdo);dated(r.endAt,r.endOdo)}
 return best||null;
}
function distance(db,{from='',to='',mode='all'}={}){
 const s=db?.settings||{};const start=num(s.ownershipStartOdo),end=num(s.currentOdo);
 if(mode==='all')return {km:start!==null&&end!==null&&end>=start?end-start:null,kind:'ownership',coverage:'Sahiplik başlangıç km ile kayıtlı güncel km farkı; tüm masraf tarihlerinin tamamını kapsadığı doğrulanmış değildir.'};
 const data=readings(db).filter(x=>x.date>=from&&x.date<=to&&(start===null||x.odo>=start));
 // One odometer value at the start/end of a period cannot reveal the distance travelled in that whole period.
 if(data.length<2)return{km:null,kind:'missing',coverage:'Bu tarih aralığında yeterli kilometre gözlemi yok; TL/km hesaplanmadı.'};
 const first=data[0],last=data[data.length-1];
 if(first.date===last.date||last.odo<=first.odo)return{km:null,kind:'missing',coverage:'Seçili aralıkta artan kilometreyi doğrulayan iki farklı tarih bulunmuyor.'};
 return{km:last.odo-first.odo,kind:'observed',from:first.date,to:last.date,coverage:`Yalnızca ${first.date}–${last.date} arasındaki ${last.odo-first.odo} km ölçülüdür; tüm dönem kilometresi değildir.`};
}
function report(db,{from='',to='',mode='all'}={}){
 const full=mode==='all',s=db?.settings||{},ownerDay=date(s.ownershipStartDate),startOdo=num(s.ownershipStartOdo),costs=normalize(db?.costs);
 if(!full&&(!date(from)||!date(to)||from>to))return{error:'Başlangıç ve bitiş tarihlerini kontrol edin.',rows:[]};
 const exclusions=new Set(costs.excluded),autoIncludes=new Set(costs.includedAuto),linkedKeys=new Set(costs.manual.map(m=>m.linkedSource).filter(Boolean));
 const all=entries(db),selected=[],omitted=[],missing=[];
 for(const e of all){
  let reason='';
  if(e.source==='charge'&&e.sourceNote==='Önceki sahibin şarj kaydı')reason='Önceki sahibin şarjı';
  else if(!e.date)reason='Tarih bilinmiyor';
  else if(ownerDay&&e.date<ownerDay)reason='Sahiplik başlangıcından önce';
  else if(!full&&(e.date<from||e.date>to))reason='Seçilen tarih aralığı dışında';
  else if(startOdo!==null&&e.odo!==null&&e.odo<startOdo)reason='Sahiplik kilometresi öncesi';
  if(reason){omitted.push({...e,reason});continue;}
  if(e.amount===null){missing.push(e);continue;}
  const excluded=exclusions.has(e.key)||!!(e.autoReason&&!autoIncludes.has(e.key))||(e.source!=='manual'&&linkedKeys.has(e.key));
  selected.push({...e,excluded,reason:exclusions.has(e.key)?'Kullanıcı hariç tuttu':(e.source!=='manual'&&linkedKeys.has(e.key))?'Manuel giderle ilişkilendirildi':e.autoReason&&!autoIncludes.has(e.key)?e.autoReason:''});
 }
 const included=selected.filter(e=>!e.excluded),operational=included.filter(e=>!CAPITAL.has(e.category)),capital=included.filter(e=>CAPITAL.has(e.category));
 const total=operational.reduce((s,e)=>s+e.amount,0),capitalTotal=capital.reduce((s,e)=>s+e.amount,0);
 const kmMeta=distance(db,{from,to,mode});
 const kmEntries=kmMeta.kind==='observed'?operational.filter(e=>e.date>=kmMeta.from&&e.date<=kmMeta.to):operational;
 const kmCostAmount=kmEntries.reduce((s,e)=>s+e.amount,0);
 const paidKnown=operational.filter(e=>e.basis==='reported-paid').reduce((s,e)=>s+e.amount,0);
 const billed=operational.filter(e=>e.basis!=='reported-paid').reduce((s,e)=>s+e.amount,0);
 const categories=Object.fromEntries(Object.keys(CATEGORIES).map(k=>[k,{amount:0,count:0}]));const months={};const years={};
 for(const e of operational){categories[e.category].amount+=e.amount;categories[e.category].count++;
  const m=e.date.slice(0,7),y=e.date.slice(0,4);(months[m]??={amount:0,count:0,byCategory:{}}).amount+=e.amount;months[m].count++;
  months[m].byCategory[e.category]=(months[m].byCategory[e.category]||0)+e.amount;
  (years[y]??={amount:0,count:0}).amount+=e.amount;years[y].count++;
 }
 const odometer=kmMeta;
 return{error:null,rows:selected.sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key)),omitted,missing,total,capitalTotal,paidKnown,billed,unknownPaymentCount:operational.filter(e=>e.basis!=='reported-paid').length,km:odometer.km,kmMeta:odometer,kmCostAmount,costPerKm:odometer.km>0&&kmEntries.length>0?kmCostAmount/odometer.km:null,categories,months,years,activeCount:operational.length,excludedCount:selected.filter(e=>e.excluded).length,ownerStartKnown:!!ownerDay,period:{mode,from,to},sourceCount:all.length};
}
return{currentKm,CATEGORIES,CAPITAL,validDay,date,money,num,defaultData,normalize,validManual,entries,readings,distance,report};
});
