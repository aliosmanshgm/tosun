(function(g){
'use strict';
const node=typeof module==='object'&&module.exports,P=node?require('./ev-personal-model'):g.TOSUNPersonalModel;
const Park=node?require('./park-soc-model'):g.TOSUNParkSoc;
const ok=Number.isFinite,soc=x=>ok(x)&&x>=0&&x<=100,day=t=>new Date(t+10800000).toISOString().slice(0,10);
function median(xs){const a=xs.filter(ok).sort((a,b)=>a-b);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null}
function analyze(db,now=Date.now()){
 const s=db.settings||{},dates={start:s.ownershipStartDate||'0001-01-01',end:day(now)};
 const parking=Park?.observations(db,now)||[];
 const events=P.chargeEvents(db),confirmed=s.consumptionCounterConfirmed===true;
 const counter=P.counterRows(db,now,[],{dates,confirmed}),cycles=new Map(counter.cycleDetails.map(x=>[x.unit,x]));
 const direct=P.driveRows(db,now,{dates}),drives=new Map((db.driveSessions||[]).filter(x=>x?.complete&&x.scope!=='previous_owner').map(x=>[String(x.id),x]));
 const trips=new Map((db.trips||[]).filter(Boolean).map(x=>[String(x.id),x.linkedDriveId]));
 const anchors=new Map(events.map(e=>['charge:'+e.key,e])),points=new Map(),rows=[],grid=[],skip={};
 function reject(k){skip[k]=(skip[k]||0)+1}
 function point(date,odo,value){
  const t=P.exactTime(date);if(t===null||!soc(value))return;
  const k=t+'/'+odo;points.set(k,points.has(k)&&points.get(k)!==value?null:value);
 }
 for(const x of db.socSnapshots||[])if(x&&x.scope!=='previous_owner')point(x.date,x.odo,x.soc);
 for(const x of drives.values()){point(x.startAt,x.startOdo,x.startSoc);point(x.endAt,x.endOdo,x.endSoc)}
 const ref=s.referenceCapacity,valid=v=>ok(v)&&v>=20&&v<=150&&(!(ref>0)||(v>=ref*.55&&v<=ref*1.12));
 const seen=new Set();
 for(const e of events){
  if(!e.day||e.day<dates.start||e.day>dates.end||e.start>now||e.end>now||e.odo<(s.ownershipStartOdo||0))continue;
  const eff=e.type==='AC'?s.acChargeEfficiency:e.type==='DC'?s.dcChargeEfficiency:null;
  if(!soc(e.startSoc)||!soc(e.endSoc)||e.endSoc-e.startSoc<30||!(e.energy>0)||!ok(eff)||eff<75||eff>100||!e.start||seen.has(e.start))continue;
  seen.add(e.start);
  const cap=e.energy*eff/(e.endSoc-e.startSoc);
  if(valid(cap))grid.push({start:e.start,cap,type:e.type,date:e.day,energy:e.energy,
   rise:e.endSoc-e.startSoc,cost:e.cost,loss:e.energy*(1-eff/100)});
 }
 const byStart=new Map(grid.map(x=>[x.start,x]));
 const candidates=[],history=[],byCycle=new Map(),readings=new Map();
 const snaps=(db.socSnapshots||[]).filter(Boolean);
 const range=node?require('./range-model'):g.T10XRange;
 const rangeCount=range?.observedSnapshotSegments(snaps,(db.charges||[]).filter(x=>x&&x.scope!=='previous_owner')).length;
 for(const p of db.consumptionSnapshots||[]){
  if(!p||p.scope==='previous_owner')continue;
  const k=P.exactTime(p.date)+'/'+p.odo,v=Number(p.sinceCharge);
  readings.set(k,readings.has(k)&&readings.get(k)!==v?null:v);
 }
 const observations=snaps.filter(x=>(x.kind||'observation')==='observation').map(x=>{
  const time=P.exactTime(x.date),key=time+'/'+x.odo,rate=time===null?null:readings.get(key);
  const owned=x.scope!=='previous_owner'&&time!==null&&time<=now&&day(time)>=dates.start&&x.odo>=(s.ownershipStartOdo||0);
  const usable=ok(rate)&&rate>=5&&rate<=60;
  const status=!owned?'Dönem dışında veya saat eksik':!usable?'Geçerli sayaç yok':!counter.confirmed?'Sayaç teyidi bekleniyor':'Çevrimle eşleşmedi';
  return {time,odo:x.odo,soc:x.soc,temp:x.temp,rate,owned,usable,status};
 }).sort((a,b)=>a.time-b.time);
 for(const r of counter.rows){
  if(!byCycle.has(r.unit))byCycle.set(r.unit,[]);
  byCycle.get(r.unit).push(r);
 }
 for(const c of cycles.values()){
  const a=anchors.get(c.unit);
  if(!a||!c.start)continue;
  const next=events[events.indexOf(a)+1];
  const boundary=next?.start ?? (next?.day ? Date.parse(next.day+'T00:00:00+03:00') : null);
  const items=a.end===null?[]:observations.filter(x=>x.owned&&x.time>=a.end&&(boundary===null||x.time<boundary));
  for(const x of items)if(x.usable)x.status='Uygun sayaç aralığı yok';
  const h={
   charge:byStart.get(a.start)?.cap,chargeSample:byStart.get(a.start),
   start:c.start,chargeStart:a.start,chargeEnd:a.end,type:a.type,odo:c.startOdo,soc:a.endSoc,
   next:next&&next.day<=dates.end&&(next.start===null||next.start<=now)?next:null,
   items,parking:parking.filter(p=>a.end!==null&&p.from>=a.end&&(boundary===null||p.to<boundary)),status:a.end===null?'Şarj bitiş saati doğrulanamadı':'Uygun sayaç yok',estimates:[],steps:[],issues:[]
  };
  for(let i=1;i<items.length;i++){
   const previous=items[i-1],current=items[i];
   if(ok(previous.odo)&&previous.odo===current.odo&&soc(previous.soc)&&soc(current.soc)&&current.soc-previous.soc>=3){
    h.issues.push({kind:'park',label:'Aynı kilometrede SOC artışı',time:current.time,value:current.soc-previous.soc});
   }
  }
  for(const parked of h.parking.filter(p=>p.review)){
   h.issues.push({kind:'park',label:'Parkta gözlenen SOC düşüşü',time:parked.to,value:-parked.drop,parked});
  }
  history.push(h);
  if(c.status==='conflict'){h.status='Çelişkili sayaç';reject(h.status);continue}
  if(!c.end||!c.energy)continue;
  let energy=0,last=null,prev=null;
  for(const r of byCycle.get(c.unit)||[]){
   energy+=r.km*r.rate/100;
   const v=points.get(r.end+'/'+r.hi),closed=c.status==='closed'&&r.end===c.end;
   const drop=closed?c.drop:soc(v)&&soc(a.endSoc)?a.endSoc-v:null;
   const cap=drop>0?100*energy/drop:null;
   const obs=items.filter(x=>x.time===r.end&&x.odo===r.hi&&x.usable);
   const reason=!ok(drop)?'Eşleşen SOC yok':drop<30?'SOC farkı 30 puandan az':!valid(cap)?'Kapasite aralık dışında':'';
   const step=prev&&drop-prev.drop>=10&&ok(prev.drop)?100*(energy-prev.energy)/(drop-prev.drop):null;
   for(const x of obs)Object.assign(x,{energy,drop,cap,step,status:reason||'Ara kontrol'});
   if(ok(step))h.steps.push({value:step,start:prev.end,end:r.end,lo:prev.odo,hi:r.hi,drop:drop-prev.drop});
   prev={drop,energy,end:r.end,odo:r.hi};
   if(drop>=10&&drop<30&&valid(cap))h.partial={cap,drop,end:r.end};
   if(reason){if(!last)h.status=reason;continue}
   h.estimates.push(cap);
   last={kind:'Sayaç',start:c.start,end:r.end,lo:c.startOdo,hi:r.hi,drop,energy,cap,h,obs,closed};
  }
  if(!last){reject(h.status);continue}
  for(const step of h.steps.filter(step=>step.end<=last.end)){
   if(Math.abs(step.value/last.cap-1)>.25)h.issues.push({kind:'step',label:'Ara aralıkta kapasite farkı %25 üzerinde',time:step.end,value:step.value,step});
  }
  if(ok(h.charge)&&Math.abs(h.charge/last.cap-1)>.10){
   h.issues.push({kind:'charge',label:'Başlangıç şarjı ile sayaç farkı %10 üzerinde'});
  }
  h.unstable=h.estimates.some(v=>Math.abs(v/last.cap-1)>.10);
  h.candidate=true;
  h.status='Örtüşen aralık';
  candidates.push(last);
 }
 const segments=[];
 for(const r of direct.rows){
  const id=r.unit.slice(2),d=drives.get(String(r.source==='trip'?trips.get(id):id));
  if(!d||!r.start||!r.end||!ok(r.lo)||!ok(r.hi)||!soc(d.startSoc)||!soc(d.endSoc)){reject('Sürüş sınırları eksik');continue}
  if(events.some(e=>e.start===null?(!e.day||e.day>=r.startDay&&e.day<=r.day):e.start<r.end&&(e.end??e.start)>r.start)){reject('Şarjla kesilen sürüş');continue}
  const drop=d.startSoc-d.endSoc,energy=r.km*r.rate/100;
  segments.push({...r,drop,energy,from:d.startSoc,to:d.endSoc});
 }
 // Join short drives only across a continuous odometer and unchanged parked SOC.
 let chain=null;
 for(const r of segments.sort((a,b)=>a.start-b.start)){
  const continuous=chain&&chain.hi===r.lo&&chain.to===r.from&&chain.end<=r.start&&r.end-chain.start<=7*86400000&&
   !events.some(e=>e.start===null?(!e.day||e.day>=day(chain.end)&&e.day<=r.startDay):e.start>=chain.end&&e.start<r.start);
  if(!continuous){
   if(chain)reject('Kısa sürüş dizisi');
   chain={...r,kind:'Sürüş',count:1};
  }else{
   chain.end=r.end;chain.hi=r.hi;chain.to=r.to;chain.energy+=r.energy;chain.drop=chain.from-chain.to;chain.count++;
  }
  if(chain.drop>=30){
   chain.cap=100*chain.energy/chain.drop;candidates.push(chain);chain=null;
  }
 }
 if(chain)reject('Kısa sürüş dizisi');
 const used=[];
 for(const c of candidates){
  if(!valid(c.cap)){reject('Kapasite aralık dışında');continue}
  if(used.some(u=>u.start<c.end&&c.start<u.end||u.lo<c.hi&&c.lo<u.hi)){reject('Örtüşen aralık');continue}
  used.push(c);
  if(c.kind==='Sayaç'){
   const match=segments.filter(r=>r.start>=c.start&&r.end<=c.end&&r.lo>=c.lo&&r.hi<=c.hi);
   if(match.length&&match.reduce((n,r)=>n+r.hi-r.lo,0)===c.hi-c.lo){
    const gap=Math.abs(match.reduce((n,r)=>n+r.energy,0)/c.energy-1);
    if(gap>.1||Math.abs(match.reduce((n,r)=>n+r.drop,0)-c.drop)>3){c.h.status='Sayaç ve sürüş uyuşmuyor';reject(c.h.status);continue}
    c.kind='Sayaç + sürüş';
   }
  }
  if(c.h){
   c.h.status=c.closed?'Şarj öncesi sayaç':'Son uygun gözlem';
   c.h.selected=c.cap;
   c.h.selectedEnd={time:c.end,odo:c.hi,drop:c.drop,energy:c.energy};
   for(const x of c.obs)x.status='Hesaba girdi';
  }
  rows.push({...c,date:day(c.end)});
 }
 rows.sort((a,b)=>a.end-b.end);
 const recent=x=>now-x.end<=180*86400000,active=rows.filter(recent),value=median(active.map(x=>x.cap));
 const mad=median(active.map(x=>Math.abs(x.cap-value))),spread=value?mad/value:null;
 const charges=grid.filter(x=>Date.parse(x.date+'T00:00:00+03:00')>=now-180*86400000),check=median(charges.map(x=>x.cap));
 const days=new Set(active.map(r=>r.date)).size;
 const steady=days>=5&&spread<=.06&&active.every(r=>Math.abs(r.cap/value-1)<=.15);
 const unstable=active.filter(r=>r.h?.unstable).length;
 const review=reviewCapacity(active,history,s,now);
 const blocking=active.filter(r=>r.h?.issues.some(issue=>(issue.kind==='step'||issue.kind==='park')&&issue.time<=r.end)).length;
 const ready=!blocking&&!unstable&&steady&&days>=8&&new Set(charges.map(r=>r.date)).size>=3&&Math.abs(check/value-1)<=.08&&s.chargingLedgerComplete===true&&active.at(-1).end>=now-45*86400000;
 return {review,blocking,parking,observations,rangeCount,history,unstable,rows,grid,active,value,check,days,spread,ready,confirmed:counter.confirmed,skip,reasons:counter.reasons,
 level:ready?'Güçlü':steady&&!unstable&&!blocking?'Orta':active.length?'Sınırlı':'Yetersiz'};
}
function reviewCapacity(active,history,settings,now){
 const center=median(active.map(r=>r.cap));
 const outliers=active.filter(r=>Math.abs(r.cap/center-1)>.10);
 const weighted=active.map(r=>{
  const caution=r.h?.unstable||r.h?.issues.length||outliers.includes(r);
  return {cap:r.cap,weight:(r.drop>=50?2:1)*(caution ? 0.5 : 1)};
 });
 const weightedMean=values=>{
  const total=values.reduce((sum,r)=>sum+r.weight,0);
  return total?values.reduce((sum,r)=>sum+r.cap*r.weight,0)/total:null;
 };
 const recent=h=>h.partial&&now-h.partial.end<=180*86400000;
 const partial=history.filter(h=>recent(h)&&!h.selected&&!h.candidate&&!h.issues.length&&h.status==='SOC farkı 30 puandan az')
  .map(h=>({...h.partial,weight:h.partial.drop>=20 ? 0.5 : 0.25}));
 const quantile=(values,p)=>{
  if(!values.length)return null;
  const sorted=values.slice().sort((a,b)=>a-b),i=(sorted.length-1)*p,k=Math.floor(i);
  return sorted[k]+(sorted[Math.ceil(i)]-sorted[k])*(i-k);
 };
 const efficiency=['AC','DC'].map(type=>{
  const pairs=active.filter(r=>r.h?.chargeSample?.type===type).map(r=>{
   const sample=r.h.chargeSample;
   const implied=r.cap*sample.rise/sample.energy;
   const eligible=!r.h.unstable&&!r.h.issues.some(x=>x.kind==='park'||x.kind==='step')&&!outliers.includes(r)&&implied>=75&&implied<=100;
   return {day:sample.date,odo:r.lo,implied,eligible};
  });
  const valid=pairs.filter(p=>p.eligible),value=median(valid.map(p=>p.implied));
  const days=new Set(valid.map(p=>p.day)).size;
  const proposal=days>=3&&valid.every(p=>Math.abs(p.implied-value)<=3)?value:null;
  return {type,pairs,value,proposal,days};
 });
 const ref=settings.factoryUsableCapacity54;
 return {center,outliers,weighted:weightedMean(weighted),withPartial:weightedMean([...weighted,...partial]),partial,
  quartiles:active.length>=5?[.25,.75].map(p=>quantile(active.map(r=>r.cap),p)):[],
  efficiency,retention:ok(ref)&&ref>=20&&ref<=150&&center?100*center/ref:null};
}
function kmTrend(rows){
 const groups=new Map();
 for(const row of rows){
  if(!ok(row.hi)||row.h?.unstable||row.h?.issues.length)continue;
  const month=+row.date.slice(5,7),season=Math.floor(month%12/3),year=+row.date.slice(0,4)+(month===12?1:0);
  const key=year+':'+season;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
 }
 const periods=[...groups].filter(([,r])=>new Set(r.map(x=>x.date)).size>=3).map(([key,r])=>({
  year:+key.split(':')[0],season:key.split(':')[1],odo:median(r.map(x=>x.hi)),cap:median(r.map(x=>x.cap))
 })).sort((a,b)=>b.year-a.year||b.odo-a.odo);
 for(const current of periods){
  const older=periods.find(p=>p.season===current.season&&p.year<current.year&&current.odo-p.odo>=10000);
  if(older)return {old:older.odo,new:current.odo,change:10000*(current.cap-older.cap)/(current.odo-older.odo)};
 }
 return null;
}
if(node){module.exports={analyze};return}
const $=id=>document.getElementById(id),fmt=n=>ok(n)?n.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
const dateTime=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
const when=t=>ok(t)?dateTime.format(t):'Saat bilinmiyor';
const km=n=>ok(n)?n.toLocaleString('tr-TR',{maximumFractionDigits:1})+' km':'Km bilinmiyor';
const locked=()=>document.body.classList.contains('auth-locked')||$('appShell')?.hidden;
function render(db){
 const host=$('cap53'),route=$('route53');if(!host||!route)return;
 host.replaceChildren();route.replaceChildren();if(locked())return;
 const a=analyze(db),s=db.settings||{},count=k=>a.active.filter(r=>r.kind===k).length;
 const add=(p,t,text,cls='')=>{const el=document.createElement(t);el.className=cls;el.textContent=text;p.append(el);return el};
 const detail=title=>{const el=add(host,'details','');add(el,'summary',title);return el};
 add(host,'span','TOSUN  /  BATARYA','cockpit-eyebrow');
 add(host,'h2','Kullanılabilir kapasite');
 add(host,'p','Son 180 gün · '+a.days+' ayrı gün · Kanıt düzeyi '+a.level,'muted');
 const grid=add(host,'div','','tiles45');
 for(const [title,n] of [[count('Sürüş')?'Sayaç ve sürüş':'Sayaç tahmini',a.value],['Şarj kontrolü',a.check]]){
  const el=add(grid,'div','');add(el,'small',title);add(el,'strong',fmt(n));add(el,'small','kWh · medyan');
 }
 const review=detail('Ağırlıklı kapasite ve veri kalitesi');
 if(ok(a.review.weighted))add(review,'p','Ağırlıklı tahmin · '+fmt(a.review.weighted)+' kWh');
 if(a.review.quartiles.length)add(review,'p','Ortadaki %50 ölçüm · '+a.review.quartiles.map(fmt).join('–')+' kWh');
 if(a.review.partial.length)add(review,'p',a.review.partial.length+' kısmi çevrim dahil yardımcı tahmin · '+fmt(a.review.withPartial)+' kWh');
 add(review,'p','Medyandan %10 üzerinde ayrışan aralık · '+a.review.outliers.length);
 for(const row of a.review.outliers)add(review,'small',when(row.end)+' · '+km(row.hi)+' · '+fmt(row.cap)+' kWh','row54');
 add(review,'small','50 SOC puanı ve üzeri aralıklar iki ağırlık alır. İnceleme işaretli aralıkların ağırlığı yarıya iner. Ana hesapta yer almayan 10–19 ve 20–29 SOC puanlık çevrimler yardımcı hesapta sırasıyla 0,25 ve 0,5 ağırlık alır. Her çevrim en çok bir kez sayılır.');
 add(review,'p','Kayıt kapsamı · '+a.days+' ölçüm günü');
 add(review,'p','Tutarlılık · Medyan mutlak sapma %'+fmt(a.spread===null?null:100*a.spread));
 add(review,'p','Şarj karşılaştırması · '+a.active.filter(r=>ok(r.h?.charge)).length+' eşleşen çevrim');
 const statement=ok(a.value)?'Son 180 günde '+a.days+' ölçüm gününde medyan '+fmt(a.value)+' kWh.':'Kapasite tahmini için uygun kayıt bekleniyor.';
 add(host,'p',statement+(a.review.outliers.length?' '+a.review.outliers.length+' aralık medyandan %10 üzerinde ayrışıyor.':''),'muted');
 const obs=a.observations,matched=obs.filter(x=>x.usable).length;
 const section=add(host,'div','','obs531');
 const line=(title,n)=>{const row=add(section,'div','');add(row,'span',title);add(row,'b',String(n??'—'))};
 add(section,'strong','Araç durumu · tüm kayıtlar');
 line('Durum gözlemi',obs.length);
 line('Menzile uygun km/SOC aralığı',a.rangeCount);
 line('Tüketimle eşleşen gözlem',matched);
 line('Tüketimle eşleşmeyen gözlem',obs.length-matched);
 line('30 puanın altında kalan gözlem',obs.filter(x=>ok(x.drop)&&x.drop<30).length);
 add(section,'strong','Kapasite · son 180 gün');
 line('Sayaçtan hesaplanan çevrim',count('Sayaç')+count('Sayaç + sürüş'));
 line('Ara kontrol yapılabilen çevrim',a.active.filter(r=>r.h?.estimates.length>1).length);
 line('Başlangıç şarjıyla eşleşen çevrim',a.active.filter(r=>ok(r.h?.charge)).length);
 line('Parkta SOC düşüşü gözlenen aralık',a.parking.filter(p=>Date.now()-p.to<=180*86400000).length);
 line('Bağımsız şarj kontrolü',a.grid.filter(x=>Date.parse(x.date+'T00:00:00+03:00')>=Date.now()-180*86400000).length);
 if(count('Sürüş'))line('Ek sürüş aralığı',count('Sürüş'));
 if(count('Sayaç + sürüş'))line('Sürüşle de karşılaştırılan',count('Sayaç + sürüş'));
 add(section,'small','Ayrıntılı sürüş kaydı isteğe bağlıdır. Her çevrimden tek sayaç tahmini alınır.');
 if(a.blocking)add(host,'p',a.blocking+' çevrimde kısa aralık veya sabit kilometre kontrolü inceleme gerektiriyor. Rota önerisi beklemede.','info-box');
 if(a.unstable)add(host,'p',a.unstable+' çevrimde ara tahminler son değerden %10 üzerinde ayrıştı. Rota önerisi beklemede.','info-box');
 const show=(parent,x)=>{
  const el=add(parent,'p','');
  add(el,'b',when(x.time)+' · '+km(x.odo)+' · %'+fmt(x.soc));
  add(el,'br','');add(el,'small',x.status+(x.usable?' · '+fmt(x.rate)+' kWh/100 km':'')+(ok(x.temp)?' · '+fmt(x.temp)+' °C':''));
  if(ok(x.energy)){
   add(el,'br','');add(el,'small',fmt(x.energy)+' kWh · '+fmt(x.drop)+' puan'+(x.drop>=30?' · '+fmt(x.cap)+' kWh tahmin':''));
   if(ok(x.step)&&x.step>0)add(el,'small',' · İki okuma arası '+fmt(x.step)+' kWh kapasite tahmini (yalnız kontrol)');
  }
 };
 const hist=detail('Şarj çevrimleri ve ara okumalar');
 add(hist,'p','Çevrim şarj bitince başlar. Sonraki şarj öncesi okuma önceki çevrimi kapatır. Saatler Türkiye saatidir.');
 if(!a.history.length)add(hist,'p',a.confirmed?'Eşleşen şarj çevrimi bulunamadı.':'Çevrimler için Analizler bölümünde sayaç teyidi gerekir.');
 for(const h of [...a.history].reverse()){
  const d=add(hist,'details','');
  const marked=h.issues.length||h.unstable||a.review.outliers.some(r=>r.h===h);
  const title=add(d,'summary',(ok(h.chargeEnd)?when(h.chargeEnd):day(h.start))+' · '+km(h.odo)
   +' · '+(h.selected?fmt(h.selected)+' kWh':h.status)+(marked?' · İncele':''));
  if(h.next){
   const closeTime=ok(h.next.start)?when(h.next.start):h.next.day+' · Saat bilinmiyor';
   add(title,'small','Sonraki şarj · '+closeTime+' · '+km(h.next.odo),'cycle-end54');
  }
  const facts=add(d,'div','','cycle54');
  add(facts,'p','Başlangıç şarjı · '+h.type+' · '+when(h.chargeStart)+' → '+when(h.chargeEnd)+' · '+km(h.odo)+' · %'+fmt(h.soc)+' SOC');
  if(h.next)add(facts,'p','Sonraki şarj başlangıcı · '+(ok(h.next.start)?when(h.next.start):h.next.day+' · Saat bilinmiyor')
   +' · '+km(h.next.odo)+' · %'+fmt(h.next.startSoc)+' SOC');
  else add(facts,'p','Sonraki şarj kaydı bekleniyor');
  if(h.selectedEnd){
   const selected=h.selectedEnd;
   add(facts,'p',h.status+' · '+when(selected.time)+' · '+km(selected.odo)+' · '
    +fmt(selected.energy)+' kWh / '+fmt(selected.drop)+' SOC puanı');
  }
  add(d,'small',h.items.length+' araç durumu gözlemi');
  for(const parked of h.parking){
   const within=!h.selectedEnd||parked.to<=h.selectedEnd.time;
   add(d,'p','Parkta SOC · '+when(parked.from)+' → '+when(parked.to)+' · '+km(parked.odo)
    +' · −'+fmt(parked.drop)+' puan · '+parked.label+(within?'':' · Seçilen okumadan sonra'),
    parked.review&&within?'flag54':'');
  }
  for(const issue of h.issues){
   if(issue.parked)continue;
   let text=issue.label;
   if(issue.kind==='step')text+=' · '+when(issue.step.start)+' → '+when(issue.step.end)+' · '+km(issue.step.lo)+' → '+km(issue.step.hi)+' · '+fmt(issue.value)+' kWh';
   if(issue.kind==='park')text+=' · '+when(issue.time)+' · '+fmt(issue.value)+' puan';
   add(d,'p',text,'flag54');
  }
  if(a.review.outliers.some(r=>r.h===h))add(d,'p','Son 180 gündeki medyandan fark %10 üzerinde.','flag54');
  if(!h.selected&&h.partial)add(d,'p','Yardımcı okuma · '+fmt(h.partial.drop)+' SOC puanı · '+fmt(h.partial.cap)+' kWh');

  if(ok(h.charge)&&ok(h.selected))add(d,'p','Başlangıç şarjı tahmini '+fmt(h.charge)+' kWh · fark '+fmt(Math.abs(h.selected-h.charge))+' kWh');
  if(h.estimates.length>1)add(d,'small','Aralık '+fmt(Math.min(...h.estimates))+'–'+fmt(Math.max(...h.estimates))+' kWh · '+(h.unstable?'Fark %10 üzerinde':'Son değere göre ±%10 içinde'));
  for(const x of h.items)show(d,x);
 }
 const all=detail('Gözlem geçmişi ('+obs.length+')');
 for(const x of [...obs].reverse())show(all,x);

 if(!a.confirmed)add(host,'p','Sayaç kapalı. Şarjlar eksiksizse ve sayaç her şarjda sıfırlandıysa Analizler bölümünde sayaç teyidini işaretleyin.','info-box');
 if(!a.value)add(host,'p','En az 30 puanlık SOC düşüşü ile başlangıç ve bitiş km bilgisi gerekir. Sürüş sonunda SOC ile sayaç ortalamasını birlikte kaydedin.');
 if(a.value&&a.check)add(host,'p','Şarj tahmini ile fark '+fmt(Math.abs(a.check-a.value))+' kWh. '+(Math.abs(a.check/a.value-1)>.08?'Verim ayarlarını ve kayıtları kontrol edin.':''));
 add(host,'small','Bu tahmin BMS sağlık ölçümünün yerini tutmaz. Park tüketimi, sıcaklık, SOC yuvarlaması ve sayaç kapsamı sonucu etkileyebilir.');
 const groups=new Map(),seasons=[[],[],[],[]];
 for(const r of a.rows){
  const k=r.date.slice(0,7);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r.cap);
  seasons[Math.floor(+k.slice(5)%12/3)].push(r.cap);
 }
 if(groups.size){
  add(host,'h3','Aylık kapasite · kWh');
  const months=[...groups].slice(-12),max=Math.max(...months.map(x=>median(x[1])),s.referenceCapacity||0);
  for(const [k,vs] of months){
   const row=add(host,'div','','month53');add(row,'small',k);const track=add(row,'div','');add(track,'i','').style.width=100*median(vs)/max+'%';add(row,'b',fmt(median(vs))+' ('+vs.length+')');
  }
  add(host,'small','Parantez içi örnek sayısıdır. Aylar arasındaki fark tek başına kapasite kaybı göstermez.');
  const d=detail('Mevsime göre karşılaştır');
  seasons.forEach((v,i)=>add(d,'p',['Kış','İlkbahar','Yaz','Sonbahar'][i]+' · '+fmt(median(v))+' kWh · '+v.length+' aralık'));
  add(d,'small','Tüm yıllar, bitiş ayına göre. Batarya sıcaklığı ölçülmediği için sıcaklık düzeltmesi uygulanmaz.');
 }
 const health=detail('Batarya sağlığı ve net kapasite referansı');
 const form=add(health,'form','');
 const label=add(form,'label','Fabrika çıkışı net kullanılabilir kapasite (kWh)');
 const input=add(label,'input','');
 input.type='number';input.min='20';input.max='150';input.step='0.1';input.value=s.factoryUsableCapacity54??'';
 const submit=add(form,'button','Net referansı kaydet','secondary');submit.type='submit';
 form.onsubmit=event=>{
  event.preventDefault();if(locked())return;
  g.T10XApp.updateData(d=>{d.settings.factoryUsableCapacity54=input.value===''?null:Number(input.value)});
 };
 add(health,'small','Belgenizde belirtilen net değeri girin. Alanı boş bırakarak referansı kaldırabilirsiniz.');
 if(ok(a.review.retention))add(health,'p','Net referansa göre kapasite korunma tahmini · %'+fmt(a.review.retention));
 const reports=(db.sohTests||[]).filter(r=>r?.method==='bms'&&ok(r.measuredSoh)&&r.date<=day(Date.now())).sort((a,b)=>b.date.localeCompare(a.date));
 if(reports.length){
  add(health,'h4','BMS / servis geçmişi');
  for(const r of reports.slice(0,12))add(health,'p',r.date+' · %'+fmt(r.measuredSoh)+' SOH'+(ok(r.odo)?' · '+km(r.odo):''));
 }
 const trend=kmTrend(a.rows);
 add(health,'p',trend?'Aynı mevsim karşılaştırması · '+km(trend.old)+' → '+km(trend.new)+' · '
   +fmt(trend.change)+' kWh / 10.000 km':'10.000 km eğilimi için aynı mevsimde en az üçer ölçümlü, aralarında 10.000 km bulunan iki dönem gerekli.');
 const loss=detail('AC ve DC şarj kayıpları');
 for(const t of ['AC','DC']){
  const v=a.grid.filter(x=>x.type===t);
  add(loss,'p',t+' · '+v.length+' şarj · %'+fmt(t==='AC'?s.acChargeEfficiency:s.dcChargeEfficiency)+' verim');
  if(v.length){
   add(loss,'small','Medyan '+fmt(median(v.map(x=>x.cap)))+' kWh · Tahmini toplam kayıp '+fmt(v.reduce((n,x)=>n+x.loss,0))+' kWh');
   const billed=v.filter(x=>ok(x.cost)&&x.cost>=0);
   if(billed.length)add(loss,'small',billed.length+' bedeli kayıtlı oturumda enerji oranına düşen tahmini kayıp bedeli '+fmt(billed.reduce((n,x)=>n+x.cost*x.loss/x.energy,0))+' TL','row54');
  }
  const estimates=a.review.efficiency.find(x=>x.type===t);
  add(loss,'p','Aynı çevrimden '+estimates.pairs.length+' şarj eşleşmesi · '+estimates.days+' uygun gün'
    +(ok(estimates.value)?' · Uyumlu verim medyanı %'+fmt(estimates.value):''));
  for(const pair of estimates.pairs)add(loss,'small',pair.day+' · '+km(pair.odo)+' · %'+fmt(pair.implied)+(pair.eligible?'':' · İncele'),'row54');
  if(ok(estimates.proposal)){
   const next=Math.round(estimates.proposal);
   const current=t==='AC'?s.acChargeEfficiency:s.dcChargeEfficiency;
   if(next!==current){
    const use=add(loss,'button',t+' verim ayarını %'+next+' yap','secondary');use.type='button';
    use.onclick=()=>{
     if(locked()||!g.confirm(t+' şarj verim ayarı %'+next+' olarak kaydedilsin mi?'))return;
     g.T10XApp.updateData(d=>{d.settings[t==='AC'?'acChargeEfficiency':'dcChargeEfficiency']=next});
    };
   }
  }

 }
 add(loss,'p','Kayıp hesabı şarj kaydındaki enerjinin şebekeden alındığını varsayar. Uyumlu verim, aynı çevrimin sayaç kapasitesi ile şarj kWh ve SOC artışından türetilir. En az üç ayrı günde, medyandan en fazla 3 puan ayrışan sonuçlar öneri oluşturur.');
 const log=detail('Hesaba giren aralıklar ('+a.rows.length+')');
 for(const r of [...a.rows].reverse()){
  const line=add(log,'p','');add(line,'b',r.date+' · '+r.kind+(r.count>1?' × '+r.count:'')+' · '+fmt(r.cap)+' kWh');add(line,'br','');add(line,'small',r.lo+'–'+r.hi+' km · '+fmt(r.energy)+' kWh / '+fmt(r.drop)+' SOC puanı × 100');
 }
 const why=detail('Veri kalitesi ve hesaplama');
 for(const [k,v] of Object.entries(a.skip))add(why,'p',k+' · '+v);
 const labels={invalid:'Eksik veya geçersiz',outside:'Dönem dışı',anchor:'Şarj sınırı belirsiz',duplicate:'Tekrar',conflict:'Çelişki',short:'Kısa aralık',unconfirmed:'Teyitsiz'};
 for(const [k,v] of Object.entries(a.reasons))if(v)add(why,'p','Sayaç · '+labels[k]+' · '+v);
 add(why,'p','Park farkı SOC puanı olarak gösterilir. 3 puan ve üzeri düşüş veya kullanıcı tarafından neden girilen düşüş, ölçüm aralığına denk gelirse inceleme işareti alır. Bu süre için sayaç kWh değeri düzeltilmez.');
 add(why,'p','Kümülatif tüketim aynı çevrimde bir kez sayılır. Sürüşlerin tamamı aynı mesafeyi kapsarsa %10 üzeri enerji farkı veya 3 puanı aşan SOC farkında aralık elenir.');
 add(why,'p','Şarj kontrolü için alınan kWh × verim (%) / SOC artışı kullanılır. İki yöntem ayrı tutulur. Kanıt düzeyi istatistiksel güven aralığı değildir.');
 const help='Rota için son 180 günde en az 8 ayrı gün, son 45 günde bir ölçüm, tutarlı sonuçlar, 3 ayrı günde şarj kontrolü, en fazla %8 fark ve eksiksiz şarj defteri teyidi gerekir.';
 add(why,'p',help);
 const cap=Math.floor(Math.min(a.value||0,s.batteryUsableCapacity||s.referenceCapacity||0)*10)/10;
 if(!a.ready||cap<20){add(route,'small','Kapasite önerisi beklemede. '+help);return}
 add(route,'p','Kapasite önerisi · '+fmt(cap)+' kWh. Profil üst sınırı korunur.');
 const button=add(route,'button','Bu rota için kullan','secondary');button.type='button';
 button.onclick=()=>{
  if(locked())return;
  const input=$('evCapacity');input.value=cap;
  for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}));
  $('evCapacitySource').textContent='Kayıt geçmişinden alındı. Profil değişmedi.';
  add(route,'small','Rota girdisi güncellendi. Yeniden hesaplayın.');button.disabled=true;
  const undo=add(route,'button','Profil kapasitesine dön','secondary');undo.type='button';
  undo.onclick=()=>{if(locked())return;input.value=s.batteryUsableCapacity||s.referenceCapacity;
   for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}));
   $('evCapacitySource').textContent='Profil kapasitesi geri alındı.';render(g.T10XApp.getData())};
 };
}
g.Capacity53={render};
let was=locked();
new MutationObserver(()=>{if(was!==locked()){was=locked();render(was?{}:g.T10XApp?.getData()||{})}}).observe(document.body,{attributes:true,attributeFilter:['class']});
})(globalThis);
