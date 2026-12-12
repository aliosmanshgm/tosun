(function(){
'use strict';
const $=id=>document.getElementById(id),M=window.TOSUNPersonalRange,host=$('prPanel');
const fmt=(x,d=0)=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
const date=x=>x?x.split('-').reverse().join('.'):'—';
const locked=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden;
let records=null,settings=null;
function drawProfiles(){
 const panel=$('profiles43');if(!panel)return;
 panel.replaceChildren();if(!records)return;
 const p=M.profiles(records);
 function add(host,tag,text,cls=''){const el=document.createElement(tag);el.textContent=text;el.className=cls;host.append(el);return el}
 add(panel,'small','KİŞİSEL TÜKETİM · SON 365 GÜN','cockpit-eyebrow');
 add(panel,'h2','Sürüş profilim');
 add(panel,'p','Mesafe ağırlıklı ortalama · kWh/100 km','muted');
 const grid=add(panel,'div','','p43Grid');
 for(const r of p.windows){
  const tile=add(grid,'div','');
  add(tile,'small',r.label);add(tile,'strong',fmt(r.rate,2));add(tile,'small',fmt(r.km,0)+' km');
 }
 add(panel,'p',p.count+' sürüşün '+p.tagged+' tanesinde yol türü, '+p.measured+' tanesinde ortalama hız var.','muted');
 const select=add(panel,'select','');select.setAttribute('aria-label','Profilleri karşılaştır');
 for(const [k,v] of Object.entries({roads:'Yol türü',seasons:'Mevsim',speed:'Ortalama hız (km/sa)',distance:'Mesafe',temp:'Sıcaklık'}))select.add(new Option(v,k));
 select.value=profileKey;
 const list=add(panel,'div','');list.setAttribute('aria-live','polite');
 select.onchange=()=>{
  profileKey=select.value;list.replaceChildren();
  const groups=p[select.value],max=Math.max(1,...groups.map(r=>r.rate||0));
  for(const r of groups){
   const row=add(list,'div','','p43Row');
   const head=add(row,'div','');add(head,'b',r.label);add(head,'strong',fmt(r.rate,2));
   if(r.count){
    const track=add(row,'div','','p43Track');add(track,'span','').style.width=(100*r.rate/max)+'%';
    add(row,'small',r.count+' sürüş · '+fmt(r.km,1)+' km'+(r.enough?'':' · Sınırlı veri'));
   }else add(row,'small','Uygun sürüş yok');
  }
 };
 select.onchange();
 add(panel,'p','Dönemler tamamlanmış uygun sayaç çevrimlerini de kapsar. Gruplar yalnız sürüşleri içerir. Farklar tek başına neden göstermez.','muted');
 const b=add(panel,'button','Koşullara göre menzil ›','secondary');b.type='button';b.dataset.d26Tab='dashboard';b.dataset.d26Anchor='prPanel';
}
let profileKey='roads';

const extra=['prRoad43','prSpeed43','prSeason43','prDays43'];
function resetFilters(){for(const k of extra)$(k).value=k==='prDays43'?'365':'';$('filters43').open=false;$('filters43').querySelector('summary').textContent='Yol türü, hız, mevsim ve dönem'}
function clear(){
 resetFilters();profileKey='roads';$('profiles43').replaceChildren();
 records=settings=null;host.open=false;$('prMode').value='all';$('prTemp').value='';$('prSummary').textContent='Kişisel menzil';$('prResult').replaceChildren();
}
function show(){
 if(locked()){clear();return;}
 const out=$('prResult');out.replaceChildren();
 function add(tag,text,parent=out){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
 $('prSummary').textContent='Kişisel menzil';
 if(!records)return;
 try{
  if($('prTemp').validity.badInput)throw Error('Sıcaklık değerini kontrol edin.');
  const active=extra.filter(k=>$(k).value!==(k==='prDays43'?'365':'')).length;
  $('filters43').querySelector('summary').textContent='Yol türü, hız, mevsim ve dönem'+(active?' · '+active+' filtre':'');
  if(!$('prSpeed43').validity.valid)throw Error('Ortalama hız 0,1–250 km/sa arasında olmalı.');
  const r=M.forecast(records,settings,{road:$('prRoad43').value,speed:$('prSpeed43').value,season:$('prSeason43').value,days:$('prDays43').value,mode:$('prMode').value,temp:$('prTemp').value});
  $('prSummary').textContent='Kişisel menzil · '+(r.ready?fmt(Math.floor(r.range))+' km':r.count+' kayıt');
  if(r.rate!=null){
   const grid=add('div','');grid.className='pr-grid';
   function tile(label,value){const t=add('div','',grid);add('small',label,t);add('strong',value,t);}
   tile('Tüketim',fmt(r.rate,2)+' kWh/100 km');
   if(r.ready){
    tile('Rezerve kadar',fmt(Math.floor(r.range))+' km');
    tile('İhtiyatlı',fmt(Math.floor(r.cautious))+' km');
    add('p','SOC %'+fmt(r.soc,1)+' → %'+fmt(r.reserve,1)+' rezerv · '+fmt(r.energy,2)+' kWh kullanılabilir enerji. '+fmt(r.capacity,1)+' kWh '+(r.manual?'kayıtlı kullanılabilir kapasite.':'referans kapasite kullanılıyor. Menzil iyimser olabilir.'));
    if(r.manual&&Number(settings.referenceCapacity)>0&&r.capacity>Number(settings.referenceCapacity))add('p','Kullanılabilir kapasite referansı aşıyor. Kapasite ayarını doğrulayın.');
    if(r.soc<=r.reserve)add('p','Kayıtlı SOC rezerv seviyesinde veya altında.');
    add('p','İhtiyatlı senaryoda tüketim %'+fmt(r.margin*100,1)+' artırıldı. Bu bir menzil garantisi değildir.');
   }
  }
  if(!r.ready)add('p',r.reason);
  if(r.last&&records.today-r.lastAt>90)add('p','Seçili gruptaki en yeni kayıt 90 günden eski.');
  add('p',r.count+' kayıt · '+r.days+' gün · '+fmt(r.km,1)+' km · Son kayıt '+date(r.last));
  add('p',r.sources.trip+' sürüş kaydı · '+r.sources.drive+' sürüş dönemi · '+r.sources.counter+' tamamlanmış şarj çevrimi');
  add('p',r.mae==null?'Geçmiş hata için en az 3 sınama gerekiyor. Mevcut sınama sayısı '+r.tests+'.':r.tests+' geçmiş sınamada ortalama mutlak tüketim hatası '+fmt(r.mae,2)+' kWh/100 km. Göreli sapmanın 90. yüzdeliği %'+fmt(r.p90*100,1)+'.');
  if(r.tests>=3){
   add('p',Math.abs(r.bias)<.005?'Ortalama yönlü sapma sıfıra yakın.':'Gerçekleşen tüketim tahminden ortalama '+fmt(Math.abs(r.bias),2)+' kWh/100 km '+(r.bias<0?'düşük.':'yüksek.'));
   if(r.count<records.list.filter(x=>x.startAt>=records.today-Number($('prDays43').value)+1).length){
    const diff=r.baselineMae-r.mae;
    add('p','Aynı sürüşlerde genel modelin ortalama mutlak hatası '+fmt(r.baselineMae,2)+' kWh/100 km. '+(Math.abs(diff)<.005?'İki sonuç çok yakın.':'Filtreli tahminin hatası '+fmt(Math.abs(diff),2)+' kWh/100 km daha '+(diff>0?'düşük.':'yüksek.')));
   }
  }
  if(r.rows.length){
   const details=add('details','');add('summary','Hesaba katılan son '+r.rows.length+' kayıt',details);
   for(const x of r.rows)add('p',date(x.day)+' · '+({counter:'Çevrim',drive:'Sürüş dönemi',trip:'Sürüş'})[x.source]+' · '+fmt(x.km,1)+' km · '+fmt(x.rate,2)+' kWh/100 km · '+(x.temp==null?'Sıcaklık yok':fmt(x.temp,1)+' °C'),details);
  }
 }catch(err){add('p',err.message);}
}
function refresh(db,evidence){
 if(locked()){clear();return;}
 try{
  const d=db||window.T10XApp?.getData();if(!d)return;
  const now=Date.now();records=M.observations(evidence||window.TOSUNPersonalModel.evidence(d,now),now);
  settings=d.settings;drawProfiles();show();
 }catch{clear();$('prSummary').textContent='Kişisel menzil hesaplanamadı';}
}
$('prTemp').addEventListener('input',show);$('prMode').addEventListener('change',show);
for(const k of extra)$(k).addEventListener('input',show);
$('prReset').onclick=()=>{resetFilters();$('prMode').value='all';$('prTemp').value='';refresh();};
host.addEventListener('toggle',()=>{if(host.open)refresh();});
new MutationObserver(()=>refresh()).observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
let wasLocked=locked();new MutationObserver(()=>{if(locked()!==wasLocked){wasLocked=locked();refresh();}}).observe(document.body,{attributes:true,attributeFilter:['class']});
window.TOSUNPersonalRangeUI={refresh};
})();
