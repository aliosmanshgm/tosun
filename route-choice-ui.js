(function(){
'use strict';
const $=id=>document.getElementById(id),panel=$('rcPanel'),host=$('rcRows'),root=$('evRoute'),opt=window.TOSUNChargeOptUI;
const active=()=>!$('appShell').hidden&&!document.body.classList.contains('auth-locked')&&root.classList.contains('active');
const fmt=(x,d=1)=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—';
function add(parent,tag,str){const n=document.createElement(tag);n.textContent=str;parent.append(n);return n;}
function reset(note=''){
 host.replaceChildren();$('rcStatus').textContent=note;$('rcTransfer').textContent='';$('rcExport').hidden=true;$('rcBridge').hidden=true;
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
 reset();if(!active()||!panel.open)return;
 try{
  const block=ready();if(block)return reset(block);
  const source=opt.getVerifiedChoices();transfer();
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
   profile=api.forecast(data,settings,{mode:candidates[0].plan.totalKm>=50?'long':'short'});
  }
  const timeValue=source.timeValue;
  const result=window.TOSUNRouteChoice.compare(candidates,memory,profile,{timeValue,failureMinutes:penalty});
  const {rows,best,priced}=result;
  $('rcStatus').textContent=rows.length+' uygun plan. '+(priced?'Zaman değeri '+fmt(timeValue)+' TL/saat.':'Eksik fiyat nedeniyle tüm adaylar dakika üzerinden karşılaştırıldı.')+
   (personal?(profile.ready?' Kişisel karşılaştırma '+fmt(profile.rate,2)+' kWh/100 km · '+profile.count+' sürüş.':' Kişisel tüketim uygulanmadı. '+profile.reason):' Kişisel düzeltmeler kapalı.')+
   (!best?' Öneri için yeterli koşul sağlanmadı.':'');
  for(const r of rows){
   const card=add(host,'article',''),p=r.plan,current=source.selected===r.index;
   if(best===r)card.className='rc-best';
   add(card,'h3',(best===r?(rows.length>1?'Öneri · ':'Tek aday · '):'')+r.label+(current?' · Seçili':''));
   add(card,'strong',fmt(p.totalKm)+' km · '+fmt(p.totalMin,0)+' dk · '+(r.cost==null?'Fiyat eksik':fmt(r.cost,2)+' TL')+' · Varış %'+fmt(p.arrivalSoc));
   if(personal&&r.stops.length){
    add(card,'p','Süre tahmini '+fmt(r.adjusted)+' dk · Bekleme +'+fmt(r.wait)+' dk · Şarj +'+fmt(r.extra)+' dk');
    if(r.stops.some(t=>!(t.history?.total>=3&&t.history?.waitCount>=2&&t.history?.power?.DC?.count>=3)))add(card,'small','Eksik geçmiş için süre eklenmedi. Bekleme ve şarj süresi değişebilir.');
   }
   add(card,'p','Aksama payı '+fmt(r.risk)+' dk · Puan '+fmt(r.score)+(priced?' TL eşdeğeri':' dk'));
   if(r.minBuffer!=null)add(card,'p','Kişisel sınama · '+fmt(r.capacity)+' kWh · En dar SOC payı '+fmt(r.minBuffer)+' puan. '+(r.caution?'Sınırın altında. Daha fazla şarjla yeniden planlayın.':''));
   else if(r.rate)add(card,'p','Etap verileri eksik. Kişisel SOC sınaması yapılamadı.');
   for(const t of r.stops){
    const g=t.history;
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
$('rcRun').onclick=compare;
$('rcJump').onclick=()=>{panel.open=true;compare();panel.scrollIntoView({block:'start'});};
$('rcExport').onclick=()=>{if(!ready()&&window.TOSUNNavigationExportUI?.canOpen())window.TOSUNNavigationExportUI.open();else compare();};
$('rcBridge').onclick=()=>{if(!ready()&&window.TOSUNTransferBridgeUI?.available())window.TOSUNTransferBridgeUI.open();else compare();};
for(const id of ['rcPenalty','rcPersonal','rcDirect','guidedSocConfirmed'])$(id).addEventListener('change',compare);
panel.addEventListener('toggle',compare);
let timer;
function invalidate(){
 clearTimeout(timer);reset();
 if(!active()){panel.open=false;return;}
 if(panel.open)timer=setTimeout(compare,120);
}
for(const name of ['tosun-energy-changed','tosun-route-context-changed','t10x:data-changed','tosun-personal-data-changed'])window.addEventListener(name,invalidate);
const observer=new MutationObserver(invalidate);
observer.observe($('optKpis'),{childList:true});
observer.observe(root,{attributes:true,attributeFilter:['class','data-planner-mode']});
observer.observe($('appShell'),{attributes:true,attributeFilter:['hidden']});
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
})();
