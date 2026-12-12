(function(){
'use strict';
const $=id=>document.getElementById(id),M=window.TOSUNPersonalRange,host=$('prPanel');
const fmt=(x,d=0)=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
const date=x=>x?x.split('-').reverse().join('.'):'—';
const locked=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden;
let records=null,settings=null;
function clear(){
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
  const r=M.forecast(records,settings,{mode:$('prMode').value,temp:$('prTemp').value});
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
  settings=d.settings;show();
 }catch{clear();$('prSummary').textContent='Kişisel menzil hesaplanamadı';}
}
$('prTemp').addEventListener('input',show);$('prMode').addEventListener('change',show);
$('prReset').onclick=()=>{$('prMode').value='all';$('prTemp').value='';refresh();};
host.addEventListener('toggle',()=>{if(host.open)refresh();});
new MutationObserver(()=>refresh()).observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
let wasLocked=locked();new MutationObserver(()=>{if(locked()!==wasLocked){wasLocked=locked();refresh();}}).observe(document.body,{attributes:true,attributeFilter:['class']});
window.TOSUNPersonalRangeUI={refresh};
})();
