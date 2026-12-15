(function(g){
'use strict';
function compare(rows,reserve,value){
 if(!Number.isFinite(reserve)||reserve<0||reserve>100)return [];
 const list=[];
 for(const r of rows){
  const p=r.plan,stops=p?.stops;
  if(!p?.feasible||!Number.isFinite(p.totalKm)||p.totalKm<0||!Array.isArray(stops)||!Number.isFinite(p.totalMin)||p.totalMin<0||
    !Number.isFinite(p.arrivalSoc)||p.arrivalSoc<0||p.arrivalSoc>100)continue;
  if(stops.length&&(!p.roadChecked||!Number.isFinite(p.detourKm)||stops.some(s=>
   !s.station||!Number.isFinite(s.arrivalSoc)||s.arrivalSoc+1e-6<reserve||s.arrivalSoc>100)))continue;
  const cost=Number.isFinite(p.cost)&&p.cost>=0?p.cost:stops.length?null:0;
  list.push({...r,cost,score:cost!=null&&Number.isFinite(value)&&value>=0?cost+p.totalMin*value/60:null,badges:[]});
 }
 for(const [name,fn] of [['En hızlı',r=>r.plan.totalMin],['En ekonomik',r=>r.cost],['Dengeli',r=>r.score]]){
  const candidates=list.filter(x=>fn(x)!=null);
  if(candidates.length<2||name!=='En hızlı'&&candidates.length!==list.length)continue;
  const best=Math.min(...candidates.map(fn));
  for(const r of candidates)if(Math.abs(fn(r)-best)<.005)r.badges.push(name);
 }
 return list;
}
if(typeof module==='object'&&module.exports){module.exports={compare};return}
const $=id=>document.getElementById(id),panel=$('evRoute'),host=$('cards48'),run=$('run48'),read=$('read48'),gps=$('gps48');
const opt=()=>g.TOSUNChargeOptUI,route=()=>g.TOSUNRoutePlannerUI,guide=()=>g.TOSUNGuidedPlannerUI;
const note=t=>$('status48').textContent=t;
const fmt=n=>Number.isFinite(n)?n.toLocaleString('tr-TR',{maximumFractionDigits:1}):'—';
const valid=()=>!$('appShell').hidden&&!document.body.classList.contains('auth-locked')&&panel.classList.contains('active')&&panel.dataset.plannerMode==='standard';
function add(p,t,text,cls=''){const n=document.createElement(t);n.textContent=text;n.className=cls;p.append(n);return n}
let seq=0,shown=null,running=false;
function busy(b){running=b;run.disabled=read.disabled=gps.disabled=b}
function reset(t=''){shown=null;host.replaceChildren();note(t)}
function stop(){seq++;busy(false);gps.checked=false;reset()}
function current(){
 if(!valid()||!guide().getWorkflowState().socConfirmed||!route().routeCurrent()||!g.TOSUNRouteEnergyUI.estimateCurrent())return null;
 return opt().getVerifiedChoices();
}
function show(message=''){
 reset();const src=current();
 if(!src)return note('Hareket SOC değerini teyit edip güncel yol ve enerji hesabını tamamlayın.');
 const reserve=$('evReserve').valueAsNumber,items=compare(src.rows,reserve,src.timeValue);
 if(!items.length)return note('Rezervi karşılayan doğrulanmış plan bulunamadı. Son yol kontrolünü ve istasyon filtrelerini inceleyin.');
 const token=src.token;shown={token,selected:src.selected,reserve};
 if(running)$('guidedStatus').textContent='İstasyon karşılaştırması tamamlandı. Yolculuk planını ve SOC tahminlerini inceleyin.';
 const personal=g.TOSUNPersonalUI?.driveSource(),learned=g.TOSUNRouteEnergyUI.getEstimate?.()?.learning52;
 note(message+items.length+' uygun plan · İstasyonda en az %'+fmt(reserve)+' SOC · '+(learned?.factor&&learned.factor!==1?'Güzergâh katsayısı ×'+learned.factor.toLocaleString('tr-TR',{maximumFractionDigits:2}):personal?'Kişisel tüketim ('+fmt(personal.km)+' km)':'Planlayıcı tüketim profili'));
 const archiveData=g.TosunArchive?g.T10XApp.getData():null;
 const histAt=archiveData?g.TosunHistoryIndex?.(archiveData,g.TOSUNJourneyReview.localDay(Date.now())):null;
 for(const r of items){
  const p=r.plan,chosen=r.index===src.selected;
  const box=add(host,'article','','route48'+(chosen?' chosen48':''));
  add(box,'small',[chosen?'Etkin plan':'',...r.badges].filter(Boolean).join(' · ')||r.label);
  add(box,'h4',p.stops.length?p.stops.map(s=>s.station.name||s.station.id).join(' → '):'Şarjsız yolculuk');
  add(box,'strong',fmt(p.totalKm)+' km · '+fmt(p.totalMin)+' dk · '+(r.cost==null?'Fiyat eksik':fmt(r.cost)+' TL'));
  add(box,'p','Ana rotaya göre '+(p.detourKm>0?'+':'')+fmt(p.detourKm??0)+' km · Hedefte %'+fmt(p.arrivalSoc)+' SOC');
  if(g.TosunArchive&&r.snapshot?.metrics){
   const m=g.TosunArchive.forecast(archiveData,r.snapshot,g.TOSUNRouteEnergyUI.getEstimate()?.weather||[]);
   if(m.count)add(box,'p',m.count+' benzer yolculuk'+(Number.isFinite(m.temp)?' ('+fmt(m.temp)+' °C ±5)':'')+' · Süre farkı '+fmt(m.time)+' dk · Varış farkı '+fmt(m.soc)+' puan'+(m.predicted&&!r.snapshot.learning52&&!g.TosunLearning52?' · Geçmişe göre '+fmt(m.predicted)+' kWh/100 km (bilgi amaçlı)':''));
  }
  for(const [i,s] of p.stops.entries()){
   const price=p.pricing?.stops?.[i];
   const source=price?.basis==='tariff'?'tarife':price?.basis==='manual'?'elle girilen fiyat':price?.basis==='fallback'?'yedek fiyat':'';
   const line=add(box,'div','','leg48');
   const hist=histAt?.(s.station.id,'DC');
   add(line,'b',(i+1)+'. '+(s.station.name||s.station.id));
   const ref=r.referenceMinutes?.[i];
   if(Number.isFinite(ref)&&Number.isFinite(s.chargeMin)&&s.chargeMin>ref+.05)add(line,'small','DC geçmişiyle '+fmt(ref)+' → '+fmt(s.chargeMin)+' dk');
   if(hist?.n)add(line,'small','Geçmiş ortalama '+fmt(hist.kw)+' kW · '+hist.n+' oturum');
   add(line,'div','Varış %'+fmt(s.arrivalSoc)+' → çıkış %'+fmt(s.departureSoc)+' · rezerv üstü '+fmt(Math.max(0,s.arrivalSoc-reserve))+' puan');
   add(line,'small',[fmt(s.gridKwh)+' kWh',fmt(s.chargeMin)+' dk',source,price?.stale?'eski fiyat':''].filter(Boolean).join(' · '));
  }
  const btn=add(box,'button',chosen?'Yolculuk planını aç':'Bu duraklarla planı seç','secondary');btn.type='button';
  btn.onclick=()=>{
   const fresh=current();
   if(fresh?.token!==token||!fresh||reserve!==$('evReserve').valueAsNumber||!compare(fresh.rows,reserve,fresh.timeValue).some(x=>x.index===r.index))return reset('Plan değişti. Yeniden hesaplayın.');
   opt().selectAssistantPlan(r.index);guide().refresh();
   if(current()?.selected!==r.index)return reset('Seçim doğrulanamadı. Güncel planı kontrol edin.');
   show('Plan seçildi. ');$('guidedResult').scrollIntoView({block:'start'});
  };
 }
 const follow=add(host,'button','Yolculuk takibine git','secondary');follow.type='button';
 follow.onclick=()=>$('live49')?.scrollIntoView({block:'start'});
 add(host,'p','Sapma tüm yolculuğun net yol farkıdır. Tutar yolda alınan enerjiyi kapsar. '+(items.some(r=>r.cost==null)?'Eksik fiyat nedeniyle maliyet sıralaması yapılmadı.':Number.isFinite(src.timeValue)?'Zaman değeri '+fmt(src.timeValue)+' TL/sa.':'')+' SOC değerleri tahminidir. Canlı soket müsaitliği doğrulanmaz.','muted');
}
read.onclick=()=>show();
run.onclick=async(avoid)=>{
 if(!valid()||running)return;
 const flow=guide().getWorkflowState(),o=opt().getAssistantState();
 if(flow.busy||o.busy||o.roadBusy||route().isBrowsingAlternatives())return note('Önce süren planlamayı veya güzergâh seçimini tamamlayın.');
 if(!flow.socConfirmed)return note('Hareket SOC değerini kontrol edip teyit edin.');
 if(flow.roadOnly)return note('Enerji hesabı için rakım kaynağı seçin.');
 const id=++seq,uid=g.TOSUNEpvysRemote?.uid?.(),ok=()=>id===seq&&valid()&&uid===g.TOSUNEpvysRemote?.uid?.();
 reset();busy(true);
 try{
  if(gps.checked){
   if(!navigator.geolocation)throw Error('Konum desteği yok. Başlangıcı elle seçin.');
   const revision=route().getWizardRevision();note('Cihaz konumu bekleniyor…');
   const pos=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,()=>reject(Error('Konum alınamadı. İzni kontrol edin veya başlangıcı elle seçin.')),{timeout:12000,maximumAge:30000}));
   if(!ok())return;
   if(guide().getWorkflowState().busy||!route().setDeviceStart([pos.coords.longitude,pos.coords.latitude],revision))throw Error('Rota değişti. Konumu tekrar alın.');
   gps.checked=false;
  }
  note('Rota, tüketim ve uygun DC istasyonları hesaplanıyor…');
  await guide().compareStations(ok,s=>{if(ok())note(s)},Array.isArray(avoid)?avoid:[]);
  if(ok())show();
 }catch(e){if(ok())reset(e.message)}
 finally{if(id===seq)busy(false)}
};
function gate(){if(!valid())stop()}
for(const [element,attribute] of [[panel,'class'],[panel,'data-planner-mode'],[document.body,'class'],[$('appShell'),'hidden']]){
 new MutationObserver(gate).observe(element,{attributes:true,attributeFilter:[attribute]});
}
for(const e of ['tosun-energy-changed','tosun-route-context-changed','t10x:data-changed'])g.addEventListener(e,()=>{if(shown)reset('Veriler değişti. Planı yenileyin.')});
setInterval(()=>{
 if(!shown)return;
 const src=opt().getAssistantState();
 if(!valid()||!guide().getWorkflowState().socConfirmed||!g.TOSUNRouteEnergyUI.estimateCurrent()||opt().verifiedToken()!==shown.token||shown.reserve!==$('evReserve').valueAsNumber)reset('Plan değişti. Güncel sonucu yeniden gösterin.');
 else if(src.selected!==shown.selected)show();
},1500);
})(globalThis);
