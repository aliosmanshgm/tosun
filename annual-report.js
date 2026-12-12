(function(g){
'use strict';
const node=typeof module==='object'&&module.exports;
const C=node?require('./ownership-cost-model'):g.TOSUNOwnershipCost;
const P=node?require('./ev-personal-model'):g.TOSUNPersonalModel;
const S=node?require('./soh-model'):g.T10XSohModel;
const W=node?require('./coverage-model'):g.T10XCoverage;
const J=node?require('./journey-review-model'):g.TOSUNJourneyReview;
const JP=node?require('./journey-performance'):g.TOSUNPerformance;
const date=d=>d?d.slice(0,10).split('-').reverse().join('.'):'—';
const season=['Kış','İlkbahar','Yaz','Sonbahar'];
const sum=(xs,fn)=>xs.reduce((n,x)=>n+fn(x),0);
const round=n=>Number.isFinite(n)?Math.round(n*100)/100:null;
function build(db,year,now=Date.now()){
 const today=J.localDay(now),current=+today.slice(0,4),owner=C.date(db.settings?.ownershipStartDate);
 if(!Number.isInteger(year)||year<1901||year>current)throw Error('Rapor yılı geçersiz.');
 const evidence=P.evidence(db,now),readings=C.readings(db),records=J.normalize(db.journeys).records;
 const suffix=year===current?today.slice(4):'-12-31';
 const point=d=>C.date(d);
 function period(y){
  const begin=y+'-01-01',to=C.validDay(y+suffix)?y+suffix:y+'-02-28',from=owner>begin?owner:begin;
  const inRange=d=>point(d)>=from&&point(d)<=to;
  const cost=C.report(db,{mode:'range',from:begin,to});
  const charges=(db.charges||[]).filter(c=>c.scope!=='previous_owner'&&inRange(c.date)&&!(C.num(c.odo)!=null&&C.num(c.odo)<C.num(db.settings?.ownershipStartOdo)));
  const drives=P.periodEvidence(evidence,from,to);
  const soh=S.evidence((db.sohTests||[]).filter(t=>inRange(t.date)),to);
  const journeys=JP.summarize(records.filter(x=>inRange(x.actual?.to)),0,false,to);
  const odos=readings.filter(x=>inRange(x.date)&&x.odo>=(C.num(db.settings?.ownershipStartOdo)??0));
  const consistent=odos.every((x,i)=>!i||x.odo>=odos[i-1].odo);
  const km=consistent&&cost.kmMeta.from>=from?cost.km:null;
  const known=charges.filter(c=>C.num(c.energy)>0);
  const energy=xs=>xs.length?sum(xs,c=>+c.energy):null;
  const paid=charges.filter(c=>C.money(c.cost)!=null);
  const paired=paid.filter(c=>C.num(c.energy)>0);
  const visits=(db.service?.visits||[]).filter(v=>inRange(v.entryDate));
  const maintenance=(db.maintenance?.records||[]).filter(m=>inRange(m.date));
  const total=cost.activeCount?cost.total:null;
  const figures=[
   ['Sayaç farkı','km',km],['Kayıtlı tüketim mesafesi','km',drives.combined.km||null],
   ['Ortalama tüketim','kWh/100 km',drives.combined.rate],['İstasyon enerjisi','kWh',energy(known)],
   ['Şarj sayısı','adet',charges.length],['AC enerji','kWh',energy(known.filter(c=>c.type==='AC'))],['DC enerji','kWh',energy(known.filter(c=>c.type==='DC'))],
   ['Şarj defteri ödemesi','TL',paid.length?sum(paid,c=>+c.cost):null],['Birim enerji bedeli','TL/kWh',paired.length?sum(paired,c=>+c.cost)/energy(paired):null],
   ['İşletme gideri','TL',total],['Sayaç aralığında gider','TL/km',km?cost.costPerKm:null],
   ['Son BMS / servis SOH','%',soh.last?.value],['SOH değişimi','puan',soh.points.length>1?soh.last.value-soh.first.value:null],
   ['Periyodik bakım','adet',maintenance.filter(x=>x.type==='periodic').length],['Servis ziyareti','adet',visits.length],
   ['Gerçekleşen yolculuk','adet',journeys.trips.length]
  ];
  return {from,to,drives,charges,known,paid,km,cost,figures,maintenance,visits,journeys,soh,odos};
 }
 const x=period(year),prev=period(year-1);
 const sheets=[];
 function sheet(name,head,rows){sheets.push([name,[head,...rows]])}
 const comparison=x.figures.map(([label,unit,v],i)=>{
  const old=prev.from>prev.to?null:prev.figures[i][2];
  return [label,unit,round(v),round(old),Number.isFinite(v)&&Number.isFinite(old)?round(v-old):null];
 });
 sheet('Yıllık özet',['Gösterge','Birim',String(year),String(year-1),'Fark'],comparison);
 function segment(label,match){
  const rows=x.drives.rows.filter(r=>match(r.day)&&match(r.startDay));
  const km=sum(rows,r=>r.km),charges=x.known.filter(c=>match(c.date));
  return [label,round(km||null),km?round(sum(rows,r=>r.km*r.rate)/km):null,charges.length?round(sum(charges,c=>+c.energy)):null];
 }
 const months=Array.from({length:+x.to.slice(5,7)},(_,i)=>String(i+1).padStart(2,'0'));
 sheet('Aylar',['Ay','Sürüş km','kWh/100 km','Şarj kWh','Gider TL'],months.map(m=>[...segment(year+'-'+m,d=>d.slice(5,7)===m),round(x.cost.months[year+'-'+m]?.amount)]));
 sheet('Mevsimler',['Mevsim','Sürüş km','kWh/100 km','Şarj kWh'],season.map((s,i)=>segment(s,d=>Math.floor(+d.slice(5,7)%12/3)===i)));
 sheet('Giderler',['Kategori','Kayıt','Tutar TL'],Object.entries(x.cost.categories).filter(([,r])=>r.count).map(([k,r])=>[C.CATEGORIES[k],r.count,round(r.amount)]));
 sheet('Yolculuk doğruluğu',['Ölçüt','Tolerans','Uygun','Toplam','Başarı %'],x.journeys.rows.map(r=>[r.name,r.tolerance,r.hits,r.count,r.count?round(100*r.hits/r.count):null]));
 sheet('Batarya',['Tarih','Sayaç km','BMS / servis SOH %'],x.soh.points.map(p=>[date(p.date),p.odo,p.value]));
 const events=[...x.visits.map(v=>[v.entryDate,'Servis ziyareti',C.num(v.odo)]),...x.maintenance.map(m=>[m.date,m.type==='periodic'?'Periyodik bakım':'Bakım kaydı',C.num(m.odo)])];
 sheet('Servis ve bakım',['Tarih','İşlem','Sayaç km'],events.sort((a,b)=>String(a[0]).localeCompare(b[0])).map(([d,...v])=>[date(d),...v]));
 const last=x.odos.at(-1);
 sheet('Garanti sınırları',['Kapsam','Başlangıç','Bitiş','Km sınırı'],W.warrantyList(db.coverage,last?.odo??null,x.to).map(w=>[w.type==='vehicle'?'Araç':'Batarya',date(w.startDate),date(w.endDate),w.maxOdo]));
 const scope=p=>p.from<=p.to?date(p.from)+' – '+date(p.to):'Sahiplik öncesi';
 const currentKm=C.currentKm(db,today),start=C.num(db.settings?.ownershipStartOdo);
 const notes=[
 ['Rapor dönemi',scope(x)],['Karşılaştırma',scope(prev)],['Güncel sayaç',currentKm?currentKm+' km':'—'],
 ['Bugüne kadar sahiplik',start!=null&&currentKm>=start&&currentKm!=null?(currentKm-start)+' km':'Başlangıç veya güncel km eksik'],
 ['Sayaç aralığı',x.km?date(x.cost.kmMeta.from)+' – '+date(x.cost.kmMeta.to):'Yeterli tutarlı sayaç yok'],
 ['Enerji bilgisi',x.known.length+' / '+x.charges.length+' şarj'],['Ödeme bilgisi',x.paid.length+' / '+x.charges.length+' şarj'],
 ['Tutarı eksik giderler',String(x.cost.missing.length)],['Hariç tutulan giderler',String(x.cost.excludedCount)],
 ['Çelişkili SOH günleri',String(x.soh.conflicts)],['Tüketim','Mesafe ağırlıklı, çakışmalar ayıklanmış.'],
 ['Dönem sınırları','Sınırı aşan sürüşler alt döneme yazılmaz.'],['Kış','Aynı yılın ocak, şubat ve aralık ayları.'],
 ['Giderler','Araç alımı ve değer kaybı hariç nominal TL.'],['Şarj defteri','Gider hariç tutmaları defter ödemesini değiştirmez.'],
 ['TL/km','Yalnız sayaç aralığı içindeki giderleri kapsar.'],['Garanti','Mevcut kayıtlardaki sınırlar gösterilir.'],
 ['Yolculuklar','Gerçek varış tarihi ve geçerli ölçüm çiftleri esas.'],['Boş değer','Veri yok veya hesap için yetersiz.']
 ];
 sheet('Kapsam',['Alan','Açıklama'],notes);
 return {year,period:scope(x),previous:scope(prev),sheets};
}
if(node)module.exports={build};else g.TosunAnnual={build};
})(globalThis);
