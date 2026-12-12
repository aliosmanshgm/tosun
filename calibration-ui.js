(function(){
'use strict';
const $=id=>document.getElementById(id),M=window.TOSUNCalibration;
const fmt=n=>n==null?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:2});
const panel=$('calibrationPanel'),locked=()=>document.body.classList.contains('auth-locked')||$('appShell').hidden;
function clear(){
 for(const k of ['calProfile','calSource','calAC','calDC','calSkip','calOutput'])$(k).textContent='';
}
function render(){
 if(!panel.open||locked()){clear();return;}
 const db=window.T10XApp.getData(),s=db.settings,p=db.vehicleIdentity?.profile||{},r=M.analyze(db);
 $('calProfile').textContent=[p.brand,p.model||s.vehicleName,p.variant,p.equipment,p.modelYear,p.color].filter(Boolean).join(' · ');
 $('calSource').textContent='Referans '+fmt(r.ref)+' kWh · '+(r.usable?'Kayıtlı kullanılabilir kapasite '+fmt(r.usable)+' kWh':'Kullanılabilir kapasite girilmemiş veya geçersiz. Referansla hesap iyimser olabilir.')+
 (r.ref&&r.usable>r.ref?' Kullanılabilir değer referansı aşıyor. Ayarları doğrulayın.':'');
 for(const type of ['AC','DC']){
   const g=r[type],eff=type==='AC'?s.acChargeEfficiency:s.dcChargeEfficiency;
   $('cal'+type).textContent=type+' · '+g.count+' uygun oturum · %'+fmt(Number(eff))+' verim varsayımı. '+(g.count?'İstasyondan '+fmt(g.grid)+' kWh, bataryaya tahmini '+fmt(g.battery)+' kWh, fark '+fmt(g.grid-g.battery)+' kWh. ':'')+
    (g.median===null?'Medyan için '+(5-g.count)+' uygun oturum daha gerekli.':'Kapasite tahmini '+fmt(g.median)+' kWh (medyan). Ortadaki %50 '+fmt(g.low)+'–'+fmt(g.high)+' kWh.');
 }
 const k=r.skipped;
 $('calSkip').textContent='Dışlanan kayıtlar · Sahiplik '+k.scope+' · Tarih '+k.date+' · Eksik veya geçersiz değer '+k.missing+' · SOC artışı 30 puanın altında '+k.span+' · Olası tekrar '+k.repeat+' · 20–150 kWh dışında '+k.range;
 const out=$('calOutput');out.replaceChildren();
 for(const [label,c] of [['Referans',r.ref],['Kayıtlı kullanılabilir',r.usable],['Deneme',$('calTry').value]]){
   if(!c)continue;
   const result=M.scenario(c,s.currentSoc,s.plannerReserveSoc,$('calKm').value,$('calRate').value);
   const line=document.createElement('p');
   line.textContent=label+' ('+fmt(Number(c))+' kWh) · '+(!result?'Kapasite, SOC, rezerv, mesafe ve tüketimi kontrol edin.':
    'Başlangıç %'+fmt(Number(s.currentSoc))+' · %'+fmt(Number(s.plannerReserveSoc))+' rezerve kadar '+fmt(result.available)+' kWh / '+fmt(result.range)+' km · '+
    (result.arrival<0?'Şarjsız varış mümkün görünmüyor.':'Varış SOC %'+fmt(result.arrival)+'.')+
    (result.shortfall>1e-8?' Rezerv için ek '+fmt(result.shortfall)+' kWh gerekiyor.':''));
   out.append(line);
 }
}
$('calUseProfile').addEventListener('click',()=>{
 if(locked())return;
 const {ref,usable}=M.capacity(window.T10XApp.getData().settings);
 const value=usable??ref;
 if(value==null){$('evCapacitySource').textContent='Geçerli profil kapasitesi bulunamadı. Girdi korunuyor.';return;}
 const input=$('evCapacity');
 input.value=value;
 input.dispatchEvent(new Event('input',{bubbles:true}));
 $('evCapacitySource').textContent=usable?'Kayıtlı kullanılabilir kapasite alındı.':'Referans kapasite alındı. Varış tahmini iyimser olabilir.';
});
panel.addEventListener('toggle',render);
panel.addEventListener('input',render);
new MutationObserver(render).observe(document.body,{attributes:true,attributeFilter:['class']});
new MutationObserver(render).observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
window.TOSUNCalibrationUI={render};
})();
