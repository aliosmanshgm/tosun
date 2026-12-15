(function(g){
'use strict';
const node=typeof module==='object'&&module.exports,P=node?require('./ev-personal-model'):g.TOSUNPersonalModel;
const ok=Number.isFinite,soc=x=>ok(x)&&x>=0&&x<=100,day=t=>new Date(t+10800000).toISOString().slice(0,10);
function median(xs){const a=xs.filter(ok).sort((a,b)=>a-b);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null}
function analyze(db,now=Date.now()){
 const s=db.settings||{},dates={start:s.ownershipStartDate||'0001-01-01',end:day(now)};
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
  if(valid(cap))grid.push({start:e.start,cap,type:e.type,date:e.day,loss:e.energy*(1-eff/100)});
 }
 const byStart=new Map(grid.map(x=>[x.start,x.cap]));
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
  const nextTime=events[events.indexOf(a)+1]?.start;
  const items=observations.filter(x=>x.owned&&x.time>=c.start&&(!nextTime||x.time<nextTime));
  for(const x of items)if(x.usable)x.status='Uygun sayaç aralığı yok';
  const h={charge:byStart.get(a.start),start:c.start,odo:c.startOdo,soc:a.endSoc,items,status:'Uygun sayaç yok',estimates:[]};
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
   prev={drop,energy};
   if(reason){if(!last)h.status=reason;continue}
   h.estimates.push(cap);
   last={kind:'Sayaç',start:c.start,end:r.end,lo:c.startOdo,hi:r.hi,drop,energy,cap,h,obs,closed};
  }
  if(!last){reject(h.status);continue}
  h.unstable=h.estimates.some(v=>Math.abs(v/last.cap-1)>.10);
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
 const ready=!unstable&&steady&&days>=8&&new Set(charges.map(r=>r.date)).size>=3&&Math.abs(check/value-1)<=.08&&s.chargingLedgerComplete===true&&active.at(-1).end>=now-45*86400000;
 return {observations,rangeCount,history,unstable,rows,grid,active,value,check,days,spread,ready,confirmed:counter.confirmed,skip,reasons:counter.reasons,
 level:ready?'Güçlü':steady&&!unstable?'Orta':active.length?'Sınırlı':'Yetersiz'};
}
if(node){module.exports={analyze};return}
const $=id=>document.getElementById(id),fmt=n=>ok(n)?n.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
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
 line('Bağımsız şarj kontrolü',a.grid.filter(x=>Date.parse(x.date+'T00:00:00+03:00')>=Date.now()-180*86400000).length);
 if(count('Sürüş'))line('Ek sürüş aralığı',count('Sürüş'));
 if(count('Sayaç + sürüş'))line('Sürüşle de karşılaştırılan',count('Sayaç + sürüş'));
 add(section,'small','Ayrıntılı sürüş kaydı isteğe bağlıdır. Her çevrimden tek sayaç tahmini alınır.');
 if(a.unstable)add(host,'p',a.unstable+' çevrimde ara tahminler son değerden %10 üzerinde ayrıştı. Rota önerisi beklemede.','info-box');
 const show=(parent,x)=>{
  const el=add(parent,'p','');
  add(el,'b',(ok(x.time)?day(x.time):'Saat eksik')+' · '+fmt(x.odo)+' km · %'+fmt(x.soc));
  add(el,'br','');add(el,'small',x.status+(x.usable?' · '+fmt(x.rate)+' kWh/100 km':'')+(ok(x.temp)?' · '+fmt(x.temp)+' °C':''));
  if(ok(x.energy)){
   add(el,'br','');add(el,'small',fmt(x.energy)+' kWh · '+fmt(x.drop)+' puan'+(x.drop>=30?' · '+fmt(x.cap)+' kWh tahmin':''));
   if(ok(x.step)&&x.step>0)add(el,'small',' · İki okuma arası '+fmt(x.step)+' kWh kapasite tahmini (yalnız kontrol)');
  }
 };
 const hist=detail('Şarj çevrimleri ve ara okumalar');
 add(hist,'p','Şarj bitiminden itibaren birikimli enerji izlenir. En az 30 puanlık düşüşü olan son uygun okuma seçilir. Küçük SOC değişimlerinde ara tahminler dalgalanabilir.');
 if(!a.history.length)add(hist,'p',a.confirmed?'Eşleşen şarj çevrimi bulunamadı.':'Çevrimler için Analizler bölümünde sayaç teyidi gerekir.');
 for(const h of [...a.history].reverse()){
  const d=add(hist,'details','');
  add(d,'summary',day(h.start)+' · '+h.items.length+' gözlem · '+(h.selected?fmt(h.selected)+' kWh':h.status));
  add(d,'p','Başlangıç '+fmt(h.odo)+' km · %'+fmt(h.soc)+' SOC · '+h.status);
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
 const loss=detail('AC ve DC şarj kayıpları');
 for(const t of ['AC','DC']){
  const v=a.grid.filter(x=>x.type===t);
  add(loss,'p',t+' · '+v.length+' şarj · %'+fmt(t==='AC'?s.acChargeEfficiency:s.dcChargeEfficiency)+' verim');
  if(v.length)add(loss,'small','Medyan '+fmt(median(v.map(x=>x.cap)))+' kWh · Tahmini toplam kayıp '+fmt(v.reduce((n,x)=>n+x.loss,0))+' kWh');
 }
 add(loss,'p','Tüm geçerli oturumlar. Kayıp, kayıtlı enerjinin şebekeden alındığı varsayımıyla hesaplanır.');
 const log=detail('Hesaba giren aralıklar ('+a.rows.length+')');
 for(const r of [...a.rows].reverse()){
  const line=add(log,'p','');add(line,'b',r.date+' · '+r.kind+(r.count>1?' × '+r.count:'')+' · '+fmt(r.cap)+' kWh');add(line,'br','');add(line,'small',r.lo+'–'+r.hi+' km · '+fmt(r.energy)+' kWh / '+fmt(r.drop)+' SOC puanı × 100');
 }
 const why=detail('Veri kalitesi ve hesaplama');
 for(const [k,v] of Object.entries(a.skip))add(why,'p',k+' · '+v);
 const labels={invalid:'Eksik veya geçersiz',outside:'Dönem dışı',anchor:'Şarj sınırı belirsiz',duplicate:'Tekrar',conflict:'Çelişki',short:'Kısa aralık',unconfirmed:'Teyitsiz'};
 for(const [k,v] of Object.entries(a.reasons))if(v)add(why,'p','Sayaç · '+labels[k]+' · '+v);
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
