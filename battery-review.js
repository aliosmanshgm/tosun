(function(g){
'use strict';
const num=v=>['string','number'].includes(typeof v)&&String(v).trim()&&Number.isFinite(+v)?+v:null;
const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
function review(db,at=today(),period=0){
 const days=new Map(),net=[];
 let skipped=0,scenarios=0;
 for(const t of db.sohTests||[]){
  if(!valid(t.date)||t.date>at){skipped++;continue}
  if(!['bms','net'].includes(t.method)){scenarios++;continue}
  const value=num(t.method==='bms'?t.measuredSoh??t.soh:t.soh);
  if(!(value>0&&value<=120)||t.method==='net'&&!(num(t.referenceCapacity)>0)){skipped++;continue}
  const point={date:t.date,value,odo:num(t.odo)};
  if(t.method==='net'){net.push(point);continue}
  const prior=days.get(t.date);
  if(prior===null||prior&&(prior.value!==value||prior.odo!==point.odo))days.set(t.date,null);
  else days.set(t.date,point);
 }
 const byDate=(a,b)=>a.date.localeCompare(b.date);
 const points=[...days.values()].filter(Boolean).sort(byDate),first=points[0],last=points.at(-1);
 const span=first?(Date.parse(last.date)-Date.parse(first.date))/86400000:0;
 const delta=span?last.value-first.value:null;
 const readings=points.filter(p=>p.odo!==null);
 const km=span&&first.odo!==null&&last.odo!==null&&readings.every((p,i)=>p.odo>=0&&(!i||p.odo>=readings[i-1].odo))?last.odo-first.odo:null;
 const annual=span>=90?delta*365/span:null,per10k=km>=1000?delta*10000/km:null;
 const mix={AC:0,DC:0},bins=[[0,0],[0,0],[0,0],[0,0]];
 let pairs=0,missing=0;
 for(const c of db.charges||[]){
  if(c.scope&&!['owner_current','owner_history'].includes(c.scope))continue;
  const d=String(c.date||'').split('T')[0];
  if(!valid(d)||d>at||!['AC','DC'].includes(c.type)){missing++;continue}
  if(period&&Date.parse(at)-Date.parse(d)>=period*86400000)continue;
  mix[c.type]++;
  const a=num(c.startSoc),b=num(c.endSoc);
  if(a===null||b===null||a<0||b>100||b<=a)continue;
  pairs++;
  [a,b].forEach((v,i)=>bins[v<=20?0:v<=50?1:v<=80?2:3][i]++);
 }
 return {points,first,last,span,delta,annual,per10k,km,conflicts:days.size-points.length,net:net.sort(byDate).at(-1),skipped,scenarios,mix,bins,pairs,missing};
}
if(typeof module==='object'&&module.exports){module.exports={review};return}
const fmt=n=>n==null?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:2});
const date=d=>d?d.split('-').reverse().join('.'):'—';
const sign=n=>n==null?'—':(n>0?'+':'')+fmt(n);
function render(db,odo){
 const host=document.getElementById('bat37');
 if(!host)return;
 const at=today(),x=review(db,at),w=g.T10XCoverage.warrantyList(db.coverage,odo,at).find(v=>v.type==='battery');
 const cell=(k,v)=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>';
 const period=host.querySelector('select')?.value||'0';
 host.innerHTML=`<span class="cockpit-eyebrow">BATARYA • SOH</span><h2>Batarya sağlığı ve değişimi</h2>
 <p class="muted">BMS / servis · Kullanıcı girişi · ${x.points.length} farklı gün</p>
 <div class="batGrid">${cell('Son SOH',x.last?'%'+fmt(x.last.value):'—')+cell('İlk ölçüme göre',x.span?sign(x.delta)+' puan':'—')+cell('Puan / yıl',sign(x.annual))+cell('Puan / 10.000 km',sign(x.per10k))}</div>
 <p>${x.span?date(x.first.date)+' → '+date(x.last.date)+' · '+x.span+' gün · '+(x.km==null?'Km doğrulanamadı':fmt(x.km)+' km'):x.last?date(x.last.date)+' · İkinci bir ölçüm gerekli.':'İlk BMS veya servis raporunuzu aşağıdan ekleyin.'}</p>
 <p class="muted">${x.annual===null?'Yıllık değişim için en az 90 gün gerekli. ':''}${x.per10k===null?'Km hesabı için tutarlı sayaçlar ve en az 1.000 km fark gerekli. ':''}İlk ve son değer arasındaki fark ölçeklenir. Eksi değer düşüşü gösterir.</p>
 <details><summary>Ölçüm geçmişi ve veri kalitesi</summary>
 ${x.points.map(p=>'<div class="batRow"><span>'+date(p.date)+'</span><span>'+fmt(p.odo)+' km</span><b>%'+fmt(p.value)+'</b></div>').join('')}
 <p>Çelişkili gün · ${x.conflicts} | Geçersiz veya ileri tarihli kayıt · ${x.skipped} | Senaryo ve diğer kayıtlar · ${x.scenarios}</p>
 <p>Aynı günün eş kayıtları tek sayılır. Çelişen günler hariç tutulur. Raporların aynı bataryaya ve karşılaştırılabilir ölçüm yöntemlerine ait olduğunu kontrol edin.</p></details>
 <p class="info-box">Net enerjiyle saha tahmini · ${x.net?'%'+fmt(x.net.value)+' ('+date(x.net.date)+')':'Veri yok'}<br>SOH eğilimine katılmaz.</p>
 <h3>Batarya garantisi</h3><p>${w.state==='unknown'?'Garanti kayıtlarını tamamlayın.':({expired:'Sınır dolmuş',future:'Henüz başlamadı',soon:'Sınır yaklaşıyor',active:'Kayıtlı sınırlar'}[w.state]+' · '+date(w.endDate)+(w.maxOdo==null?'':w.remainingKm==null?' · Km gerekli':' · '+fmt(Math.abs(w.remainingKm))+(w.remainingKm<0?' km aşıldı':' km kaldı')))}</p>
 <h3>Şarj alışkanlıklarım</h3><select aria-label="Şarj dönemi"><option value="0">Tüm kişisel kayıtlar</option><option value="90">Son 90 gün</option><option value="365">Son 365 gün</option></select><div id="batMix" aria-live="polite"></div>`;
 const select=host.querySelector('select');select.value=period;
 select.onchange=()=>{
  const r=+select.value?review(db,at,+select.value):x,n=r.mix.AC+r.mix.DC;
  document.getElementById('batMix').innerHTML=n?`<p>AC · ${r.mix.AC} oturum (%${fmt(100*r.mix.AC/n)}) &nbsp; DC · ${r.mix.DC} oturum (%${fmt(100*r.mix.DC/n)})</p>
  <div class="batBar"><div style="width:${100*r.mix.AC/n}%"></div></div>
  <div class="batRow"><b>SOC</b><b>Başlangıç</b><b>Bitiş</b></div>${r.bins.map(([a,b],i)=>'<div class="batRow"><span>'+['≤ %20','%20–50','%50–80','> %80'][i]+'</span><span>'+a+'</span><span>'+b+'</span></div>').join('')}
  <small>${n} oturumun ${r.pairs} tanesinde geçerli SOC çifti var. Sınır değerler alt aralıkta sayılır. Şarj dağılımı SOH değişiminin nedenini göstermez.</small>`:'<p>Bu dönemde kişisel AC/DC kaydı yok.</p>';
 };
 select.onchange();
}
g.TosunBatteryReview={render};
})(globalThis);
