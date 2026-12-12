(function(root,M){
'use strict';
const specs=[
 ['arrivalSoc','Varış SOC','puan',3],
 ['rate','Tüketim','kWh/100 km',7],
 ['totalMin','Toplam süre','dk',10],
 ['chargeMin','DC şarj süresi','dk',15],
 ['cost','DC şarj bedeli','TL',5]
];
function valid(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&M.localDay(s)===s}
function summarize(records,days=0,verified=false,today=M.localDay(Date.now())){
 const seen=new Set(), trips=[];
 let pending=0,invalid=0;
 for(const {id,plan,actual:a} of records){
  if(seen.has(id)||verified&&plan.verified!==true)continue;
  seen.add(id);
  if(!a){pending++;continue}
  if(!valid(a.from)||!valid(a.to)||a.from>a.to||a.to>today){invalid++;continue}
  if(days&&Date.parse(today)-Date.parse(a.to)>=days*86400000)continue;
  const pairs=M.compare(plan,a),arrival=pairs.find(x=>x.key==='arrivalSoc').actual;
  const reserve=Number.isFinite(plan.reserve)&&plan.reserve>=0&&plan.reserve<=100&&arrival!=null?arrival<plan.reserve:null;
  trips.push({pairs,reserve,date:a.to,label:plan.label,verified:plan.verified===true});
 }
 trips.sort((a,b)=>b.date.localeCompare(a.date));
 const rows=specs.map(([key,name,unit,limit])=>{
  const absolute=key==='arrivalSoc';
  const values=trips.map(t=>t.pairs.find(x=>x.key===key)).filter(x=>x.delta!==null);
  const scores=values.map(x=>absolute?x.delta:x.percent).filter(Number.isFinite);
  const mean=fn=>values.length?values.reduce((a,x)=>a+fn(x.delta),0)/values.length:null;
  return {name,unit,tolerance:absolute?'±'+limit+' puan':'±%'+limit,n:values.length,
    mae:mean(Math.abs),bias:mean(v=>v),count:scores.length,hits:scores.filter(v=>Math.abs(v)<=limit+1e-9).length};
 });
 return {trips,rows,pending,invalid};
}
if(typeof module==='object'&&module.exports){module.exports={summarize};return}
const el=id=>document.getElementById('jp'+id);
const fmt=v=>v==null?'—':v.toLocaleString('tr-TR',{maximumFractionDigits:2});
function render(records){
 if(!el('Body'))return;
 const body=el('Body'),period=el('Days'),filter=el('Filter'),csv=el('Csv');
 body.replaceChildren();csv.disabled=true;period.onchange=filter.onchange=csv.onclick=null;
 if(!records){period.value=filter.value='0';return}
 period.onchange=filter.onchange=()=>render(records);
 const {trips,rows,pending,invalid}=summarize(records,+period.value,filter.value==='1');
 function add(parent,tag,str,cls=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=str;parent.append(node);return node;
 }
 const n=trips.length;
 add(body,'p',n+' gerçekleşen yolculuk · '+trips.filter(t=>t.verified).length+' yol kontrolü yapılmış plan','muted');
 if(pending||invalid)add(body,'p','Tüm tarihlerde hesap dışı kalanlar · '+pending+' gerçekleşme bekliyor, '+invalid+' tarih kontrolü gerekiyor.','muted');
 if(!n){add(body,'p','Bu seçimde sonuç yok. Kayıtlı bir plan seçip gerçekleşen değerleri ekleyebilir veya filtreleri değiştirebilirsiniz.');return}
 const breaches=trips.filter(t=>t.reserve),known=trips.filter(t=>t.reserve!==null);
 if(known.length)add(body,'p',known.length+' varışın '+breaches.length+' tanesinde SOC plan rezervinin altında.'+(breaches.length?' Son örnek · '+breaches[0].label+' ('+breaches[0].date+')':''),'info-box');
 for(const r of rows){
  const box=add(body,'div','','jpLine');
  const head=add(box,'div','');
  add(head,'strong',r.name);
  add(head,'b',r.count?'%'+fmt(100*r.hits/r.count)+' · '+r.hits+'/'+r.count:'—');
  if(r.count){const bar=add(box,'progress','');bar.max=r.count;bar.value=r.hits;bar.setAttribute('aria-label',r.name+' tolerans içinde')}
  add(box,'small',r.tolerance+' · '+r.n+' karşılaştırma'+(r.n?' · Ortalama mutlak hata '+fmt(r.mae)+' '+r.unit+' · Ortalama fark '+(r.bias>0?'+':'')+fmt(r.bias)+' '+r.unit:''));
 }
 csv.disabled=!rows.some(r=>r.n);
 csv.onclick=()=>{
  const table=[['Dönem','Planlar','Ölçüt','Birim','Tolerans','Karşılaştırma','Ortalama mutlak hata','Ortalama fark','Oran payı','Oran paydası','Başarı (%)'],
   ...rows.map(r=>[period.selectedOptions[0].text,filter.selectedOptions[0].text,r.name,r.unit,r.tolerance,r.n,r.mae,r.bias,r.hits,r.count,r.count?100*r.hits/r.count:null])];
  const data=table.map(line=>line.map(v=>typeof v==='number'?v.toLocaleString('tr-TR',{useGrouping:false,maximumFractionDigits:5}):v).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));a.download='TOSUN-tahmin-ozeti.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 };
}
root.TOSUNPerformance={render,summarize};
})(globalThis,typeof module==='object'&&module.exports?require('./journey-review-model'):globalThis.TOSUNJourneyReview);
