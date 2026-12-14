(function(g){
'use strict';
const node=typeof module==='object'&&module.exports;
const E=node?require('./charge-economy'):g.TosunEconomy;
const C=node?require('./ownership-cost-model'):g.TOSUNOwnershipCost;
const sum=(rows,k)=>rows.reduce((s,r)=>s+Number(r[k]),0);
function stats(rows){
 const energy=sum(rows,'energy'),paid=sum(rows,'cost'),timed=rows.filter(r=>C.num(r.durationMin)>0);
 return {energy,paid,count:rows.length,price:energy?paid/energy:null,
  power:timed.length?60*sum(timed,'energy')/sum(timed,'durationMin'):null,timed:timed.length};
}
function groups(rows,station){
 const map=new Map();
 for(const r of rows){
  const provider=String(r.provider||'').trim(),site=String(r.stationName||r.stationId||'').trim();
  if(station?!site:!provider)continue;
  const name=station?[site,provider].filter(Boolean).join(' · '):provider;
  const key=JSON.stringify([provider.toLocaleLowerCase('tr'),station?String(r.stationId||site+'|'+(r.stationProvince||'')).toLocaleLowerCase('tr'):'']);
  if(!map.has(key))map.set(key,{name,items:[]});
  map.get(key).items.push(r);
 }
 return Array.from(map.values(),x=>({name:x.name,...stats(x.items)})).sort((a,b)=>a.price-b.price||b.power-a.power);
}
function analyze(rows){
 const valid=rows.filter(r=>['AC','DC'].includes(r.type)&&r.energy>0&&Number.isFinite(+r.energy)&&C.money(r.cost)!=null);
 const result={total:stats(valid),skipped:rows.length-valid.length};
 for(const t of ['AC','DC']){
  const items=valid.filter(r=>r.type===t);
  result[t]={...stats(items),providers:groups(items,false),sites:groups(items,true)};
 }
 return result;
}
function shift(x,pct){
 if(!x.DC.energy||x.AC.price==null||!(pct>=0&&pct<=100))return null;
 const energy=x.DC.energy*pct/100,delta=energy*(x.DC.price-x.AC.price);
 return {energy,delta,cost:x.total.paid-delta,share:100*(x.AC.energy+energy)/x.total.energy};
}
function forecast(db,at){
 const month=i=>new Date(Date.UTC(+at.slice(0,4),+at.slice(5,7)-1+i,1)).toISOString().slice(0,7);
 const months=[-3,-2,-1].map(month),from=months[0]+'-01';
 const to=new Date(Date.parse(month(0)+'-01')-86400000).toISOString().slice(0,10);
 const history=E.build(db,C.report(db,{mode:'range',from,to}),at);
 const vals=months.map(m=>sum(history.rows.filter(r=>r.day.startsWith(m)),'cost'));
 const complete=!history.missing&&months.every(m=>history.rows.some(r=>r.day.startsWith(m)))&&!(C.date(db.settings?.ownershipStartDate)>from);
 return {months,next:month(1),vals,mean:complete?vals.reduce((a,b)=>a+b,0)/3:null};
}
if(node){module.exports={analyze,shift,forecast};return}
const host=document.getElementById('savings46'),shell=document.getElementById('appShell');
const fmt=n=>n==null?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:2});
function add(parent,tag,text='',cls=''){
 const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n;
}
function render(db,report){
 host.replaceChildren();
 if(shell.hidden||document.body.classList.contains('auth-locked')||report.error)return;
 const today=g.TOSUNChargeTariffs.localTime().date;
 const history=E.build(db,report,today),x=analyze(history.rows),future=forecast(db,today);
 add(host,'span','TOSUN · ENERJİ','cockpit-eyebrow');
 add(host,'h2','Şarj stratejisi ve tasarruf');
 const tiles=add(host,'div','','tiles45');
 for(const t of ['AC','DC']){
  const box=add(tiles,'div');
  add(box,'small',t+' · '+x[t].count+' şarj');
  add(box,'strong',x[t].energy?fmt(x[t].price)+' TL/kWh':'—');
 }
 add(host,'p','Seçili dönemde '+fmt(x.total.energy)+' kWh için '+fmt(x.total.paid)+' TL. Eksik ödeme, tür veya enerji nedeniyle dışarıda kalan kayıt sayısı '+(history.missing+x.skipped)+'.','muted');
 const card=add(host,'div','','plan46');
 add(card,'small','Gelecek ay · '+future.next);
 add(card,'strong',future.mean==null?'Tahmin için veri yetersiz':fmt(future.mean)+' TL');
 add(card,'div',future.mean==null?'Son üç tam ayın her birinde ödeme kaydı gerekli. Eksik tutarları kontrol edin.':'Son üç tam ayın ortalaması. Dönem filtresinden bağımsızdır. Fiyat değişimleri hesaba katılmaz.');
 if(future.mean!=null)add(card,'small',future.months.map((m,i)=>m.slice(5)+' → '+fmt(future.vals[i])+' TL').join('   ·   '));
 add(host,'h3','DC enerjisinin bir kısmını AC’ye taşı');
 if(x.AC.energy&&x.DC.energy){
  const label=add(host,'label'),title=add(label,'span'),slider=add(label,'input');
  slider.type='range';slider.min=0;slider.max=100;slider.step=5;slider.value=25;
  const out=add(host,'div','','info-box');out.setAttribute('aria-live','polite');
  slider.oninput=()=>{
   const r=shift(x,+slider.value);
   title.textContent='DC’den AC’ye %'+slider.value+' · '+fmt(r.energy)+' kWh';
   out.replaceChildren();
   add(out,'strong',Math.abs(r.delta)<.005?'Maliyet aynı':fmt(Math.abs(r.delta))+' TL '+(r.delta>0?'tasarruf':'ek gider'));
   add(out,'div','Yeni tutar '+fmt(r.cost)+' TL · AC payı %'+fmt(r.share));
  };slider.oninput();
  add(host,'p','Toplam kWh sabit tutulur. Hesapta kendi AC ve DC ortalamalarınız kullanılır.','muted');
 }else add(host,'p','Bu senaryo için hem AC hem DC şarjında enerji ve ödeme kaydı gerekli.');
 const rates=E.rates(db.tariffs,today);
 for(const t of ['AC','DC']){
  const s=x[t];if(!s.energy)continue;
  const section=add(host,'details');section.open=t==='DC'||!x.DC.energy;
  add(section,'summary',t+' karşılaştırması · '+fmt(s.energy)+' kWh');
  const line=(name,price,detail)=>{
   const row=add(section,'div','','line46');
   add(row,'b',name);add(row,'strong',fmt(price)+' TL/kWh');add(row,'small',detail);
  };
  add(section,'h4','Operatörler · geçmiş ödemeler');
  if(!s.providers.length)add(section,'p','Operatör bilgisi yok.');
  for(const p of s.providers)line(p.name,p.price,p.count+' şarj · Aynı enerji '+fmt(s.energy*p.price)+' TL');
  add(section,'h4','Kayıtlı genel tarifelerle aynı enerji');
  const choices=rates.filter(r=>r.type===t).sort((a,b)=>a.price-b.price);
  if(!choices.length)add(section,'p','Uygun güncel genel tarife bulunamadı.');
  for(const r of choices)line(r.provider,r.price,fmt(s.energy*r.price)+' TL · Kontrol '+r.checkedOn);
  add(section,'h4','İstasyonlar · düşük fiyattan yükseğe');
  if(!s.sites.length)add(section,'p','İstasyon adı veya kimliği eksik.');
  for(const p of s.sites)line(p.name,p.price,p.count+' şarj · '+(p.timed?fmt(p.power)+' kW ortalama ('+p.timed+' süre kaydı)':'Süre kaydı yok'));
 }
 add(host,'p','Geçmiş fiyatlar toplam ödeme / kWh, güç ise süre kaydı olan oturumlardaki kWh / saattir. Tek kayıt temsil gücü düşük bir örnektir. Genel tarifeler canlı fiyat, kişisel indirim veya ek ücret içermez.','muted');
}
g.TosunSavings={render};
function refresh(){
 host.replaceChildren();
 if(!shell.hidden&&!document.body.classList.contains('auth-locked')&&document.getElementById('costs').classList.contains('active'))g.TOSUNOwnershipCostUI?.render?.();
}
new MutationObserver(refresh).observe(shell,{attributes:true,attributeFilter:['hidden']});
let locked=document.body.classList.contains('auth-locked');
new MutationObserver(()=>{if(locked!==document.body.classList.contains('auth-locked')){locked=!locked;refresh()}}).observe(document.body,{attributes:true,attributeFilter:['class']});
})(globalThis);
