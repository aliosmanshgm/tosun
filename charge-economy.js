(function(g,T){
'use strict';
const key=v=>String(v||'').trim().toLocaleLowerCase('tr-TR');
const home=v=>['ev','evim','evde','ev şarjı','ev tipi','konut','home'].includes(key(v));
function summary(rows){
 const paired=rows.filter(r=>r.energy>0);
 const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0);
 const energy=sum(paired,'energy'),paid=sum(paired,'cost');
 return {count:rows.length,pairs:paired.length,total:sum(rows,'cost'),energy,paid,price:energy?paid/energy:null};
}
function group(rows,fn){
 const m=new Map();
 for(const r of rows){const k=fn(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}
 return [...m].map(([label,a])=>({label,...summary(a)}));
}
function area(r,selected){
 if(home(r.location)||home(r.provider)||selected&&key(r.provider)===selected)return 'Ev';
 if(['dışarı','istasyon','halka açık','iş yeri','işyeri'].includes(key(r.location))||r.stationId||r.providerSource==='epdk'||r.type==='DC')return 'Dışarı';
 return 'Belirsiz';
}
function build(db,report,at){
 const lookup=new Map((db.charges||[]).map((r,i)=>[String(r.id??i),r]));
 const rows=[],seen=new Set();
 let missing=0;
 for(const e of [...report.rows,...(report.missing||[])]){
  if(e.source!=='charge'||e.excluded||e.date>at||seen.has(e.key))continue;
  const r=lookup.get(e.sourceId);if(!r||r.scope==='previous_owner')continue;
  seen.add(e.key);
  if(e.amount==null||String(r.cost??'').trim()===''){missing++;continue}
  rows.push({...r,day:e.date,provider:String(r.provider||'').trim(),cost:e.amount,energy:T.num(r.energy),odo:T.num(r.odo)});
 }
 rows.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const first=rows[0],last=rows.at(-1);
 const km=!missing&&rows.length>1&&first.day!==last.day&&rows.every((r,i)=>r.odo!==null&&r.odo>=0&&(!i||r.odo>=rows[i-1].odo))&&last.odo>first.odo?last.odo-first.odo:null;
 const totals=summary(rows);
 const providers=group(rows,r=>(r.provider||'Belirtilmemiş')+' · '+(r.type||'?')).sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
 return {rows,totals,providers,missing,km,perKm:km?(totals.total-first.cost)/km:null};
}
function rates(book,at){
 const active=T.activeVersions(T.normalize(book).records,at).filter(r=>!r.stationId&&!r.socketId&&!r.membership);
 return active.filter(r=>!r.timeFrom&&r.minPower==null&&r.maxPower==null&&!T.stale(r,at)&&r.checkedOn<=at&&active.filter(q=>T.key(q.provider)===T.key(r.provider)&&q.type===r.type).length===1);
}
function scenario(rows,price,type=''){
 const s=summary(rows.filter(r=>!type||r.type===type));
 if(!s.energy||!Number.isFinite(price)||price<0)return null;
 return {...s,alternative:s.energy*price,difference:s.paid-s.energy*price};
}
if(typeof module==='object'&&module.exports){module.exports={build,area,scenario,rates,group};return}
const fmt=(n,d=2)=>n==null?'—':n.toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
function render(db,report){
 g.TosunSavings?.render(db,report);
 const host=document.getElementById('economy38');if(!host)return;
 host.replaceChildren();if(report.error)return;
 const at=T.localTime().date,x=build(db,report,at),s=x.totals;
 function add(p,t,v='',cls=''){const n=document.createElement(t);n.textContent=v;n.className=cls;p.append(n);return n}
 function select(p,label,opts){
  const l=add(p,'label',label),n=add(l,'select');opts.forEach((v,i)=>n.add(new Option(v,String(i))));return n;
 }
 function table(p,items){
  p.replaceChildren();
  for(const r of items){
   const line=add(p,'div','','ecoRow'),left=add(line,'div');
   add(left,'strong',r.label);add(left,'small',r.count+' oturum · '+fmt(r.total)+' TL');
   const right=add(line,'div');add(right,'b',r.price==null?'—':fmt(r.price)+' TL/kWh');add(right,'small',fmt(r.energy)+' kWh · '+r.pairs+'/'+r.count);
  }
 }
 add(host,'span','ENERJİ · SEÇİLİ RAPOR DÖNEMİ','cockpit-eyebrow');
 add(host,'h2','Şarj ekonomisi');
 add(host,'p',s.count+' ödemesi kayıtlı oturum · '+x.missing+' tutarı eksik kayıt','muted');
 if(!s.count){add(host,'p','Bu dönemde ödenen tutarı girilmiş kişisel şarj bulunamadı.');return}
 const grid=add(host,'div','','ecoGrid');
 for(const [label,val] of [['Kayıtlı ödeme',fmt(s.total)+' TL'],['Birim maliyet',fmt(s.price)+' TL/kWh'],['Eşleşen enerji',fmt(s.energy)+' kWh'],['Şarjlar arası',fmt(x.perKm,3)+' TL/km']]){
  const box=add(grid,'div');add(box,'small',label);add(box,'strong',val);
 }
 add(host,'p',s.pairs+'/'+s.count+' kayıtta enerji ve ödeme birlikte var. Birim fiyat ve senaryo yalnız bu kayıtları kullanır.','muted');
 add(host,'small',x.km?'İlk şarjdan sonraki ödemeler / '+fmt(x.km,0)+' km. Başlangıç ve bitiş doluluk farkı düzeltilmez.':'TL/km için farklı günlerde artan kilometre, eksiksiz sayaç ve ödeme bilgisi gerekir.');
 add(host,'h3','Ev ve dışarı');
 const names=[...new Set(x.rows.map(r=>r.provider).filter(Boolean))];
 const pick=select(host,'Ev olarak değerlendir',['Yalnız açık ev etiketleri',...names]);
 const places=add(host,'div');
 pick.onchange=()=>table(places,group(x.rows,r=>area(r,key(names[+pick.value-1]))));pick.onchange();
 add(host,'small','DC, EPDK ve istasyon kimlikli kayıtlar dışarı kabul edilir. Ev etiketi veya seçiminiz önceliklidir. Seçim yalnız bu rapora uygulanır.');
 add(host,'h3','Aynı enerjiyi bugün alsaydım');
 const choices=rates(db.tariffs,at);
 const choice=select(host,'Karşılaştırma fiyatı',['Elle fiyat gir · tüm oturumlar',...choices.map(r=>r.provider+' · '+r.type+' · '+fmt(r.price)+' TL/kWh')]);
 const label=add(host,'label','Alternatif TL/kWh'),input=add(label,'input');input.type='number';input.min='0';input.step='any';input.placeholder='Birim fiyat girin';
 const result=add(host,'div','','info-box');result.setAttribute('aria-live','polite');
 function update(){
  const rate=choices[+choice.value-1];label.hidden=!!rate;
  const z=scenario(x.rows,rate?rate.price:input.valueAsNumber,rate?.type);
  result.textContent=!z?(rate?'Bu türde karşılaştırılabilir kayıt yok.':'Karşılaştırmak için sıfır veya pozitif bir fiyat girin.'):
   z.pairs+' oturum · '+fmt(z.energy)+' kWh · Ödenen '+fmt(z.paid)+' TL · Senaryo '+fmt(z.alternative)+' TL';
  if(z)add(result,'strong',Math.abs(z.difference)<.005?'Aynı maliyet':fmt(Math.abs(z.difference))+(z.difference>0?' TL daha ucuz':' TL daha pahalı'));
 }
 input.oninput=choice.onchange=update;update();
 add(host,'small','Kayıtlı genel tarifeler yalnız aynı AC/DC türüyle karşılaştırılır. Süresi geçmiş, eski veya belirsiz fiyatlar listelenmez. Canlı fiyat, kampanya ve ek ücretler dahil değildir.');
 for(const [title,items] of [['Sağlayıcı ve şarj türü',x.providers],['Aylık harcamalar',group(x.rows,r=>r.day.slice(0,7)).reverse()],['Yıllık harcamalar',group(x.rows,r=>r.day.slice(0,4)).reverse()]]){
  const d=add(host,'details');add(d,'summary',title);table(add(d,'div'),items);
 }
}
g.TosunEconomy={render,build,rates};
})(globalThis,typeof module==='object'&&module.exports?require('./charge-tariff-model'):globalThis.TOSUNChargeTariffs);
