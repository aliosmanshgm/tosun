(function(){
'use strict';
const $=id=>document.getElementById(id),panel=$('rcPanel'),host=$('rcRows'),root=$('evRoute'),opt=window.TOSUNChargeOptUI;
const active=()=>!$('appShell').hidden&&!document.body.classList.contains('auth-locked')&&root.classList.contains('active');
const fmt=(x,d=1)=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
function add(parent,tag,str){const n=document.createElement(tag);n.textContent=str;parent.append(n);return n;}
function reset(note=''){
 $('summary44').replaceChildren();host.replaceChildren();$('rcStatus').textContent=note;$('rcTransfer').textContent='';$('rcExport').hidden=true;$('rcBridge').hidden=true;
}
function ready(){
 const flow=window.TOSUNGuidedPlannerUI?.getWorkflowState?.(),a=opt.getAssistantState();
 if(!active()||a.busy||a.roadBusy||flow?.busy||window.TOSUNMapEditorUI?.active?.()||window.TOSUNRoutePlannerUI?.isBrowsingAlternatives?.())return 'Planlama, düzenleme veya alternatif önizlemesi tamamlanınca tekrar deneyin.';
 if(a.economicStale)return 'Tarifeler değişti. Yeni plan hesaplayın.';
 if(root.dataset.plannerMode==='standard'&&!flow?.socConfirmed)return 'Önce hareket SOC değerini teyit edin.';
 return '';
}
function transfer(){
 const nav=window.TOSUNNavigationExportUI,allowed=nav?.canOpen()===true;
 $('rcTransfer').textContent=allowed?'Seçili plan için aktarım paneli açılabilir.':nav?.reason()||'Aktarım için son kontrolü tamamlayın.';
 $('rcExport').hidden=!allowed;
 $('rcBridge').hidden=allowed||!window.TOSUNTransferBridgeUI?.available();
}
function compare(){
 const custom=$('rcPersonal').checked&&$('rcProfile').value==='custom';
 $('rcProfile').disabled=!$('rcPersonal').checked;$('conditions44').hidden=!custom;
 reset();if(!active()||!panel.open)return;
 try{
  const block=ready();if(block)return reset(block);
  const source=opt.getVerifiedChoices();
  const candidates=(source?.rows||[]).filter(x=>!$('rcDirect').checked||!x.reason);
  if(!candidates.length){$('rcStatus').textContent='Karşılaştırılabilecek plan yok. Son kontrolü tamamlayın veya doğrudan aktarım filtresini kaldırın.';return;}
  const penalty=$('rcPenalty').valueAsNumber,personal=$('rcPersonal').checked;
  if(!Number.isFinite(penalty)||penalty<0||penalty>120)return reset('Aksama süresi 0–120 dakika arasında olmalı.');
  const db=window.T10XApp.getData(),memory=personal?window.TOSUNStationMemory.index(db):new Map();
  let profile=null;
  if(personal){
   const now=Date.now(),api=window.TOSUNPersonalRange;
   const data=api.observations(window.TOSUNPersonalModel.evidence(db,now),now);
   const settings={...db.settings,currentSoc:candidates[0].snapshot.metrics.startSoc,plannerReserveSoc:candidates[0].snapshot.reserve};
   if(custom&&![$('rcSpeed'),$('rcTemp')].every(x=>x.validity.valid))return reset('Hız veya sıcaklık değerini kontrol edin.');
   profile=api.forecast(data,settings,custom?{mode:$('rcLength').value,road:$('rcRoad').value,speed:$('rcSpeed').value,temp:$('rcTemp').value,season:$('rcSeason').value,days:$('rcDays').value}:{mode:candidates[0].plan.totalKm>=50?'long':'short'});
  }
  const timeValue=source.timeValue;
  const strategy=$('rcStrategy').value;
  const result=window.TOSUNRouteChoice.compare(candidates,memory,profile,{timeValue,failureMinutes:penalty,strategy});
  const {rows,best,priced}=result;
  const mode={balanced:priced?'Zaman değeri '+fmt(timeValue)+' TL/saat.':'Eksik fiyat nedeniyle süre esas alındı.',fast:'Süreye bekleme ve aksama payı dahildir.',economy:priced?'Şarj bedeli karşılaştırıldı.':'Eksik fiyat var. Ekonomik öneri üretilmedi.',cautious:'Öncelik en dar etapta kalan SOC payıdır.'}[strategy];
  $('rcStatus').textContent=rows.length+' uygun aday. '+mode+
   (personal?(profile.ready?' Kişisel tüketim '+fmt(profile.rate,2)+' kWh/100 km · '+profile.count+' kayıt · '+profile.tests+' geçmiş sınama.'+(strategy==='cautious'?' İhtiyat payı %'+fmt(profile.margin*100)+'.':''):' Kişisel tüketim uygulanmadı. '+profile.reason):' Kişisel geçmiş kapalı.')+
   (!best&&!result.unavailable?' Öneri için yeterli koşul sağlanmadı.':'');
  const selected=rows.find(r=>r.index===source.selected);
  if(selected)transfer();
  if(selected?.caution){
   $('rcExport').hidden=$('rcBridge').hidden=true;
   $('rcTransfer').textContent='Seçili plan bu sınamayı geçmedi. Bu panelden aktarım için başka bir plan seçin veya yeniden hesaplayın.';
  }
  if(best){
   const summary=$('summary44');
   add(summary,'small','ÖNERİ · '+$('rcStrategy').selectedOptions[0].text.split(' · ')[0].toLocaleUpperCase('tr-TR'));
   add(summary,'h3','Plan · '+best.label+(best===selected?' · Seçili':''));
   add(summary,'p',fmt(best.minutes)+' dk · '+(best.cost==null?'Bedel bilinmiyor':fmt(best.cost,2)+' TL')+' · '+best.stops.length+' şarj durağı');
   if(best.minBuffer!=null)add(summary,'p','Sınamada varış %'+fmt(best.stressArrival)+' · En dar pay '+fmt(best.minBuffer)+' puan');
   if(selected&&selected!==best){
    const diff=best.minutes-selected.minutes,costDiff=best.cost===null||selected.cost===null?null:best.cost-selected.cost;
    add(summary,'small','Seçili plana göre '+(diff>0?'+':'')+fmt(diff)+' dk'+(costDiff==null?'':' · '+(costDiff>0?'+':'')+fmt(costDiff,2)+' TL'));
   }
  }
  for(const r of rows){
   const card=add(host,'article',''),p=r.plan,current=source.selected===r.index;
   if(best===r)card.className='rc-best';
   add(card,'h3',(best===r?(rows.length>1?'Öneri · ':'Tek aday · '):'')+r.label+(current?' · Seçili':''));
   add(card,'strong','Plandaki değerler · '+fmt(p.totalKm)+' km · '+fmt(p.totalMin,0)+' dk · '+(r.cost==null?'Fiyat eksik':fmt(r.cost,2)+' TL')+' · Varış %'+fmt(p.arrivalSoc));
   if(personal&&r.stops.length){
    add(card,'p','Süre tahmini '+fmt(r.adjusted)+' dk · Bekleme +'+fmt(r.wait)+' dk · Şarj +'+fmt(r.extra)+' dk');
    if(r.stops.some(t=>!(t.history?.total>=3&&t.history?.waitCount>=2&&t.history?.power?.DC?.count>=3)))add(card,'small','Eksik geçmiş için süre eklenmedi. Bekleme ve şarj süresi değişebilir.');
   }
   const s=r.snapshot;
   add(card,'p','Rezerv %'+fmt(s.reserve)+' · Hedef %'+fmt(s.destinationTarget)+' ±'+fmt(s.arrivalTolerance??0)+' puan · Varış alt sınırı %'+fmt(r.floor));
   add(card,'small','Aksama payı '+fmt(r.risk)+' dk · Toplam '+fmt(r.minutes)+' dk'+(priced&&strategy==='balanced'?' · '+fmt(r.score)+' TL eşdeğeri':''));
   if(!r.blocked&&!r.checks.length)add(card,'small','Ayrıntılı etap kontrolü için veri yok.');
   if(r.blocked)add(card,'p','Etap verisi yetersiz. Bu aday öneriye alınmadı.');
   if(r.checks.length){
    add(card,'p',(r.rate?'Kişisel sınama · '+fmt(r.rate,2)+' kWh/100 km':'Plan sınaması')+' · Varış %'+fmt(r.stressArrival)+' · En dar pay '+fmt(r.minBuffer)+' puan.');
    if(r.caution)add(card,'p','Sınırın altında. Ek şarj veya farklı durakla yeniden planlayın.').className='warning44';
    else if(r.belowTarget)add(card,'p','Varış hedefin altında, izin verilen aralıkta.');
    else if(r.stressArrival>s.destinationTarget+(s.arrivalTolerance??0))add(card,'p','Varış hedef aralığının üzerinde. Fazla enerji korunuyor.');
    const detail=add(card,'details','');add(detail,'summary','Etaplara göre SOC kontrolü');
    for(const l of r.checks)add(detail,'p',l.label+' · %'+fmt(l.arrival)+' / alt sınır %'+fmt(l.limit)+' · '+fmt(l.buffer)+' puan');
   }
   for(const t of r.stops){
    const g=t.history;
    if(t.backup&&r.stops.length>1)add(card,'small',t.name+' kullanılmadan başlangıçtan alternatif · '+t.backup);
    const recent=g?.visits?.find(v=>!v.invalid&&!v.chargeId);
    add(card,'p',(g?.favorite?'★ ':'')+t.name+' · Varış %'+fmt(t.arrival)+(g?' · '+g.success+'/'+g.total+' başarılı'+(g.power.DC?' · DC '+fmt(g.power.DC.kw)+' kW':'')+(g.wait!=null?' · '+fmt(g.wait)+' dk bekleme':''):' · Kişisel kayıt yok'));
    if(g?.spend?.DC)add(card,'small','Geçmiş DC ödemesi · '+fmt(g.spend.DC.price)+' TL/kWh · '+g.spend.DC.count+' kayıt');
    if(recent)add(card,'small','Son başarısız deneme · '+recent.at.slice(0,10)+' · '+window.TOSUNStationMemory.reasons[recent.reason]);
   }
   const alt=rows.find(x=>x.index===r.alternative);
   if(r.stops.length)add(card,'small',alt?'Başlangıçtan alternatif · '+alt.label+' · '+(alt.stops.map(x=>x.name).join(' → ')||'Duraksız'):'Başlangıçtan farklı duraklı uygun alternatif doğrulanmadı.');
   add(card,'p',r.reason||'Plan doğrudan aktarım ölçütlerini karşılıyor. Seçimden sonra son kontrol uygulanır.');
   if(!current&&!r.caution){
    const b=add(card,'button','Bu planı seç');b.type='button';
    b.onclick=()=>{
     if(ready())return compare();
     const live=opt.getVerifiedChoices();
     if(live?.token!==source.token||!live.rows.some(x=>x.index===r.index&&x.plan.arrivalSoc===p.arrivalSoc&&x.plan.totalMin===p.totalMin))return reset('Plan değişti. Yeniden karşılaştırın.');
     opt.selectAssistantPlan(r.index);window.TOSUNGuidedPlannerUI?.refresh?.();compare();
    };
   }
  }
 }catch(e){reset('Karşılaştırma tamamlanamadı. '+e.message);}
}
for(const k of ['rcSpeed','rcTemp','rcPenalty'])$(k).addEventListener('input',()=>reset('Değer değişti. Karşılaştırmayı yenileyin.'));
$('rcRun').onclick=compare;
$('rcJump').onclick=()=>{panel.open=true;compare();panel.scrollIntoView({block:'start'});};
$('rcExport').onclick=()=>{if(!ready()&&window.TOSUNNavigationExportUI?.canOpen())window.TOSUNNavigationExportUI.open();else compare();};
$('rcBridge').onclick=()=>{if(!ready()&&window.TOSUNTransferBridgeUI?.available())window.TOSUNTransferBridgeUI.open();else compare();};
for(const id of ['rcStrategy','rcProfile','rcRoad','rcSeason','rcDays','rcLength','rcPenalty','rcPersonal','rcDirect','guidedSocConfirmed'])$(id).addEventListener('change',compare);
panel.addEventListener('toggle',compare);
let timer;
function invalidate(){
 clearTimeout(timer);reset();
 if(!active()){
  if($('appShell').hidden||document.body.classList.contains('auth-locked')){
   for(const el of panel.querySelectorAll('select'))el.selectedIndex=0;
   for(const el of panel.querySelectorAll('input')){el.value=el.defaultValue;el.checked=el.defaultChecked}
   $('conditions44').hidden=true;
  }
  panel.open=false;return;
 }
 if(panel.open)timer=setTimeout(compare,120);
}
for(const name of ['tosun-energy-changed','tosun-route-context-changed','t10x:data-changed','tosun-personal-data-changed'])window.addEventListener(name,invalidate);
const observer=new MutationObserver(invalidate);
observer.observe($('optKpis'),{childList:true});
observer.observe(root,{attributes:true,attributeFilter:['class','data-planner-mode']});
observer.observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
})();
