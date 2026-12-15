(function(g){
'use strict';
const node=typeof module==='object'&&module.exports;
const J=node?require('./journey-review-model'):g.TOSUNJourneyReview;
const R=node?require('./ev-route-model'):g.TOSUNEVRoute;
const ok=Number.isFinite,round=x=>ok(x)?Math.round(x*100)/100:null;
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const diff=(a,b)=>ok(a)&&ok(b)?a-b:null;
const rate=m=>m?.distanceKm>0&&m.driveKwh>0?100*m.driveKwh/m.distanceKm:null;
const records=db=>J.normalize(db?.journeys).records;
const day=n=>J.localDay(n);
function sameRoute(a,b){
 const x=a?.points,y=b?.points,d=a?.metrics?.distanceKm;
 return d>0&&Math.abs(b?.metrics?.distanceKm/d-1)<=.1&&x?.length>=2&&y?.length>=2&&[0,-1].every(i=>{
  const p=x.at(i)?.coordinate,q=y.at(i)?.coordinate;
  return Array.isArray(p)&&Array.isArray(q)&&R.distance(p,q)<=2;
 });
}
function memory(db,plan,temp=null){
 const history=records(db).filter(r=>r.actual&&sameRoute(plan,r.plan)&&
  (!ok(temp)||ok(r.tracking50?.temp)&&Math.abs(r.tracking50.temp-temp)<=5));
 const pairs=history.filter(r=>rate(r.actual.metrics)&&rate(r.plan.metrics)&&!r.tracking50?.replans&&
  Math.abs(r.actual.metrics.distanceKm/r.plan.metrics.distanceKm-1)<=.1);
 const ratios=pairs.map(r=>rate(r.actual.metrics)*(r.plan.learning52?.energyRatio||1)/rate(r.plan.metrics)).sort((a,b)=>a-b);
 const n=pairs.length,ratio=n>=3?mean(ratios.slice(Math.floor((n-1)/2),Math.floor(n/2)+1)):null;
 const gaps=k=>history.map(r=>diff(r.actual.metrics[k],r.plan.metrics[k])).filter(ok);
 const times=gaps('totalMin'),socs=gaps('arrivalSoc');
 return {count:history.length,n,ratio,time:mean(times),soc:mean(socs),times:times.length,socs:socs.length,
  predicted:ratio&&rate(plan.metrics)?ratio*rate(plan.metrics)/(plan.learning52?.energyRatio||1):null};
}
function forecast(db,plan,weather=[]){
 const temp=mean(weather.map(w=>w?.temp).filter(ok));
 if(ok(temp)){
  const local=memory(db,plan,temp);
  if(local.n>=3)return {...local,temp};
 }
 return memory(db,plan);
}
function stationIndex(db,at){
 const eligible=new Map(),seen=new Set(),days=new Map(),charged=new Map();
 const start=db.settings?.ownershipStartDate||'',odo=db.settings?.ownershipStartOdo;
 for(const c of db.charges||[]){
  const date=String(c?.date||'').slice(0,10);
  if(c?.type!=='DC'||!c.stationId||c.scope==='previous_owner'||!date||date<start||date>at||
    (c.odo!=null&&c.odo!==''&&+c.odo<+odo)||!(+c.energy>0&&+c.durationMin>0))continue;
  const key=JSON.stringify([String(c.stationId),date]);
  if(!charged.has(key))charged.set(key,[]);
  charged.get(key).push(c);
 }
 for(const r of db.journeys?.records||[]){
  if(!r?.actual||!Array.isArray(r.tracking50?.log))continue;
  for(const l of r.tracking50.log){
   if(l?.kind!=='charge'||!l.stationId||!ok(l.now)||!(l.kwh>0&&l.min>0)||!ok(l.kwh)||!ok(l.min))continue;
   const date=day(l.now),id=String(l.stationId);
   if(!date||date<start||date>at)continue;
   const stamp=JSON.stringify([id,l.now]),key=JSON.stringify([id,date]);
   if(seen.has(stamp))continue;
   seen.add(stamp);
   if(!days.has(key))days.set(key,[]);
   days.get(key).push(l);
  }
 }
 for(const [key,sessions] of days){
  // One ledger row can cover only one visit. Prefer the closest energy and duration.
  for(const c of charged.get(key)||[]){
   if(!sessions.length)break;
   const error=l=>Math.abs(l.kwh-c.energy)/c.energy+Math.abs(l.min-c.durationMin)/c.durationMin;
   let i=0;for(let j=1;j<sessions.length;j++)if(error(sessions[j])<error(sessions[i]))i=j;
   sessions.splice(i,1);
  }
  for(const l of sessions){
   const id=String(l.stationId);
   if(!eligible.has(id))eligible.set(id,[]);
   eligible.get(id).push(l);
  }
 }
 return eligible;
}
function station(db,id,type,at){
 return id&&type==='DC'?stationIndex(db,at).get(String(id))||[]:[];
}
function archive(db,t,now=Date.now()){
 const p=t.initial;
 if(!p?.metrics||!p.points?.length||t.state!=='done'||p.routing?.providerId==='tomtom'||t.pilot)throw Error('Bu takip için arşivlenebilir ilk plan bulunamadı.');
 const list=records(db),id='track-'+t.started;
 if(list.length!==(db.journeys?.records?.length||0))throw Error('Okunamayan eski yolculuk var. Veri kontrolünü çalıştırın.');
 const existing=list.find(r=>r.id===id||r.tracking50?.started===t.started);
 if(existing){
  if(existing.tracking50?.started!==t.started||existing.tracking50.finished!==t.finished||existing.actual?.metrics?.arrivalSoc!==t.actual)
   throw Error('Takip kimliği çakışıyor. Defterdeki kayıt korunuyor.');
  return existing.id;
 }
 const match=list.filter(r=>r.plan.departure===p.departure&&sameRoute(p,r.plan)&&
  r.plan.metrics.startSoc===p.metrics.startSoc&&r.plan.metrics.distanceKm===p.metrics.distanceKm&&
  r.plan.metrics.arrivalSoc===p.metrics.arrivalSoc&&JSON.stringify((r.plan.stops||[]).map(s=>s.id))===JSON.stringify((p.stops||[]).map(s=>s.id)));
 if(match.length>1||match[0]?.actual||match.length&&list.filter(x=>x.id===match[0].id).length>1)throw Error('Bu planın birden çok kopyası veya gerçekleşen kaydı var. Defterde kontrol edin. Mevcut kayıt korunuyor.');
 const charges=t.log.filter(l=>l.kind==='charge'),total=k=>charges.every(l=>ok(l[k]))?charges.reduce((a,l)=>a+l[k],0):null;
 const metrics={startSoc:p.metrics.startSoc,arrivalSoc:t.actual,totalMin:(t.finished-t.started)/60000,
  chargeCount:charges.length,gridKwh:total('kwh'),cost:total('cost'),chargeMin:total('min'),
  distanceKm:t.measured?.km??null,driveKwh:t.measured?.energy??null};
 const actual=J.actual({from:day(t.started),to:day(t.finished),metrics,notes:'Yolculuk takibi · süre molalar dahil. Şarj değerleri bildirilen DC duraklara aittir.'},now);
 const tracking50={started:t.started,finished:t.finished,temp:t.measured?.temp??null,replans:t.log.filter(l=>l.kind==='replan').length,
  routeKm:t.offset+t.km,log:t.log.map(l=>({...l}))};
 const r=match[0]||{id,plan:p};
 if(!match.length)list.push(r);
 r.actual=actual;r.tracking50=tracking50;
 db.journeys={...db.journeys,records:match.length?db.journeys.records.map(x=>x.id===r.id?{...x,actual,tracking50}:x):[...(db.journeys?.records||[]),r]};return r.id;
}
const labels=[['distanceKm','Mesafe (km)'],['driveKwh','Sürüş enerjisi (kWh)'],['rate','Tüketim (kWh/100 km)'],['totalMin','Toplam süre (dk)'],['arrivalSoc','Varış SOC (%)'],['startSoc','Başlangıç SOC (%)'],['chargeCount','DC durak sayısı'],['gridKwh','DC enerji (kWh)'],['chargeMin','DC şarj süresi (dk)'],['cost','DC ödeme (TL)']];
function summary(r){
 const a=r.actual?.metrics,b=r.plan.metrics;
 return labels.map(([k,label])=>{
  const x=k==='rate'?rate(b):b[k],y=k==='rate'?rate(a):a?.[k];
  return [label,round(x),round(y),round(diff(y,x))];
 });
}
const names={start:'Başlangıç',measure:'Ölçüm',charge:'Şarj',skip:'Atlandı',replan:'Yeni plan',finish:'Varış'};
const date=n=>new Date(n).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'});
function sheets(r){
 const t=r.tracking50,log=Array.isArray(t?.log)?t.log.filter(Boolean):[];
 return [
 ['Yolculuk',[['Alan','Değer'],['Rota',r.plan.label],['Hareket',date(t?.started||r.plan.departure)],['Varış',t?date(t.finished):r.actual?.to],['Sıcaklık (°C)',t?.temp],['Rota hesabı (km)',round(t?.routeKm)],['Yeni plan sayısı',t?.replans],['Fark','Gerçekleşen − ilk plan. Boş hücre ölçüm yok.']]],
 ['Karşılaştırma',[['Ölçüt','Plan','Gerçek','Fark'],...summary(r)]],
 ['Ölçümler',[['Tarih','İşlem','Km','SOC %','Plan %'],...log.map(l=>[date(l.now),names[l.kind],round(l.km),l.actual,round(l.expected)])]],
 ['İstasyonlar',[['İstasyon','kWh','dk','TL','kW'],...log.filter(l=>l.kind==='charge').map(l=>[l.stationName||l.stationId,l.kwh,l.min,l.cost,l.min&&l.kwh?round(60*l.kwh/l.min):null])]]
 ].map(([name,rows])=>[name,rows.map(row=>row.map(v=>v??null))]);
}
const api={memory,forecast,archive,stationIndex,station,summary,sheets,sameRoute};
if(node){module.exports=api;return}
g.TosunArchive=api;
const $=id=>document.getElementById(id),host=$('archive50'),panel=$('journeys');
const fmt=n=>ok(n)?round(n).toLocaleString('tr-TR'):'—';
function add(p,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;p.append(n);return n}
let selected='',user;
api.select=id=>{user=g.TOSUNEpvysRemote?.uid?.();selected=id};
function locked(){return $('appShell').hidden||document.body.classList.contains('auth-locked')}
function render(){
 host.replaceChildren();
 const uid=g.TOSUNEpvysRemote?.uid?.();
 if(locked()||uid!==user){selected='';user=uid}
 if(locked()||!panel.classList.contains('active'))return;
 const db=g.T10XApp.getData(),rs=records(db).filter(r=>r.actual).sort((a,b)=>String(b.actual.to).localeCompare(String(a.actual.to)));
 add(host,'span','TOSUN · KİŞİSEL ÖĞRENME','cockpit-eyebrow');
 add(host,'h2','Yolculuk arşivi');
 if(!rs.length){add(host,'p','Tamamlanan yolculuklar ve deftere girilen gerçekleşmeler burada görünür.');return}
 const pick=add(host,'select');pick.setAttribute('aria-label','Arşiv kaydı');
 for(const r of rs)pick.add(new Option((r.tracking50?.started?date(r.tracking50.started):r.actual.to)+' · '+r.plan.label,r.id));
 pick.value=rs.some(r=>r.id===selected)?selected:rs[0].id;
 pick.onchange=()=>{selected=pick.value;render()};
 const r=rs.find(r=>r.id===pick.value),t=r.tracking50;
 const actions=add(host,'div','','buttons50'),notice=add(host,'p','','muted');
 for(const ext of ['pdf','xlsx']){
  const btn=add(actions,'button',ext==='pdf'?'PDF indir':'Excel indir','secondary');btn.type='button';
  btn.onclick=()=>{
   if(locked()||user!==g.TOSUNEpvysRemote?.uid?.()||!host.contains(btn))return;
   try{
    const rows=sheets(r);
    const blob=ext==='pdf'?g.TosunReportPDF({title:'Yolculuk raporu',subtitle:r.actual.to+'   •   '+r.plan.label,sheets:rows}):new Blob([g.TOSUNTariffWorkbook.exportSheets(rows)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const a=document.createElement('a');a.download='TOSUN-Yolculuk-'+r.actual.to+'.'+ext;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }catch(e){notice.textContent=e.message}
  };
 }
 const data=summary(r),grid=add(host,'div','','tiles45');
 for(const i of [4,3,2,9]){
  const [k,,v,d]=data[i],box=add(grid,'div');add(box,'small',k);add(box,'strong',fmt(v));add(box,'small','Fark '+(d>0?'+':'')+fmt(d)+(i===4&&ok(d)?' puan':''));
 }
 add(host,'p','Fark, gerçekleşen değerden ilk plan çıkarılarak hesaplanır. Çizgi eksik veriyi gösterir.','muted');
 add(host,'h3','Benzer yolculuklar');
 const filter=add(host,'label','','checkbox-label'),checkBox=add(filter,'input');checkBox.type='checkbox';checkBox.disabled=!ok(t?.temp);add(filter,'span',checkBox.disabled?'Sıcaklık kaydı yok':'Sıcaklık ±5 °C ('+fmt(t.temp)+' °C)');
 const box=add(host,'div','','summary49');
 checkBox.onchange=()=>{
  const m=memory(db,r.plan,checkBox.checked?t.temp:null);
  box.replaceChildren();add(box,'strong',m.count+' eşleşme · '+m.n+' tüketim çifti');
  add(box,'div','Ortalama süre farkı '+fmt(m.time)+' dk · SOC farkı '+fmt(m.soc)+' puan');
  add(box,'div',m.predicted?'Benzer planda beklenen tüketim '+fmt(m.predicted)+' kWh/100 km':'Tahmin için en az 3 geçerli tüketim çifti gerekli.');
 };checkBox.onchange();
 add(host,'p','Seçili kayıt dahildir. Başlangıç ve hedef en çok 2 km, rota uzunluğu ±%10 farklı olabilir. Yeniden planlanan yolculuklar tüketim katsayısına girmez.','muted');
 for(const [name,rows] of sheets(r).slice(1)){
  const d=add(host,'details');add(d,'summary',name);
  const wrap=add(d,'div','','oc-table-wrap'),table=add(wrap,'table');
  for(const row of rows){const tr=add(table,'tr');for(const v of row)add(tr,row===rows[0]?'th':'td',typeof v==='number'?fmt(v):v??'—')}
 }
}
for(const [n,a] of [[panel,'class'],[$('appShell'),'hidden']])new MutationObserver(render).observe(n,{attributes:true,attributeFilter:[a]});
for(const e of ['t10x:data-changed','tosun-personal-data-changed'])g.addEventListener(e,render);
render();
})(globalThis);
