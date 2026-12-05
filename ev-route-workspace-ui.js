/* Map-first layout only: delegates all calculations and export to existing controllers. */
(function(){'use strict';
const $=id=>document.getElementById(id),root=$('evRoute');if(!root||!$('routeWorkspaceCanvas'))return;
const desktop=matchMedia('(min-width:960px)'),active=()=>root.classList.contains('active')&&!document.body.classList.contains('auth-locked')&&!$('appShell').hidden,standard=()=>root.dataset.plannerMode==='standard',editing=()=>root.classList.contains('map-editing');
let seen=false,autoAttempted=false,timer=null,lastSummary=null;
const fmt=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('tr-TR',{maximumFractionDigits:d}):'—',mins=v=>Number.isFinite(v)?`${Math.floor(Math.round(v)/60)} sa ${Math.round(v)%60} dk`:'—';
function text(id,value){const n=$(id);if(n.textContent!==value)n.textContent=value;}
function setSummary(p,base,busy=false,failed=false,stale=false){lastSummary={p,base,busy,failed,stale};renderSummary();}
function clearPlan(){setSummary(null,null,true);}
const preview=()=>window.TOSUNRoutePlannerUI?.getMapPreview?.();
function renderSummary(){let {p,base,busy,failed,stale}=lastSummary||{};const candidate=preview(),canShow=active()&&!editing()&&!$('evMap').hidden;if(candidate&&canShow&&!$('routeWorkspaceForm').inert){$('workspaceMapSummary').hidden=false;text('workspaceSummaryTitle',candidate.title);text('workspaceSummaryState',candidate.state);text('workspaceSummaryNote',candidate.note||'');$('workspaceSummaryNote').hidden=!candidate.note;text('workspaceSummaryEnergyLabel',candidate.energyLabel||'Sürüş enerjisi');text('workspaceSummaryDistance',Number.isFinite(candidate.distance)?fmt(candidate.distance)+' km':'—');text('workspaceSummaryTime',mins(candidate.time));text('workspaceSummaryEnergy',Number.isFinite(candidate.energy)?fmt(candidate.energy)+' kWh':'—');text('workspaceSummarySoc',Number.isFinite(candidate.soc)?'%'+fmt(candidate.soc):'—');return;}
 text('workspaceSummaryTitle','Yolculuk özeti');text('workspaceSummaryEnergyLabel','Sürüş enerjisi');text('workspaceSummaryNote','');$('workspaceSummaryNote').hidden=true;if(!standard()){p=null;base=window.TOSUNRoutePlannerUI?.getContext()?.route;busy=$('evPlan').disabled;failed=!!window.TOSUNChargeOptUI?.getAssistantState()?.failed;stale=false;}const shown=active()&&!editing()&&!$('evMap').hidden&&!busy&&!!(p||base);$('workspaceMapSummary').hidden=!shown;if(!shown){for(const k of ['Distance','Time','Energy','Soc'])text('workspaceSummary'+k,'—');text('workspaceSummaryState','Henüz plan yok');return;}
 if(p){const m=p.metrics; text('workspaceSummaryState',stale?'Tarife değişti · yeniden hesapla':p.verified&&p.dynamicWeather?.status==='stable'?'Dinamik kontrol tamamlandı':p.verified?'Yol kontrolü · hava tahmini':'Ön plan · model tahmini');text('workspaceSummaryDistance',fmt(m.distanceKm)+' km');text('workspaceSummaryTime',mins(m.totalMin));text('workspaceSummaryEnergy',fmt(m.driveKwh)+' kWh');text('workspaceSummarySoc','%'+fmt(m.arrivalSoc));}
 else{text('workspaceSummaryState',failed?'Son kontrol başarısız · yalnız ana rota':'Ana rota · şarj hariç');if(failed){const reason=window.TOSUNChargeOptUI?.getAssistantState()?.failureReason;if(reason){text('workspaceSummaryNote',reason.replace(' Eski hava verisine otomatik dönülmedi; navigasyon bağlantısı açılmaz.',''));$('workspaceSummaryNote').hidden=false;}}text('workspaceSummaryDistance',fmt(base.distanceKm)+' km');text('workspaceSummaryTime',mins(base.elapsedMin??base.durationMin));text('workspaceSummaryEnergy','—');text('workspaceSummarySoc','—');}}
function allowed(button){return active()&&!editing()&&!preview()&&!$(button).disabled&&!$(button).hidden;}
function open(){if(active()&&!$('evShowMap').disabled&&$('evMap').hidden)$('evShowMap').click();}
function jump(id){$(id).scrollIntoView({block:'nearest',behavior:'smooth'});}
$('workspaceOpenMap').onclick=open;$('workspaceMapJump').onclick=()=>{open();jump('routeWorkspaceMapPanel');};$('workspaceFormJump').onclick=()=>jump('routeWorkspaceSidebar');$('workspaceResultJump').onclick=()=>{if(active()&&!editing()&&!$('workspaceResultJump').disabled)jump('guidedResult');};
$('workspaceVerify').onclick=()=>{if(standard()&&allowed('guidedVerify'))$('guidedVerify').click();};$('workspaceExport').onclick=()=>{if(standard()&&allowed('guidedNavExport'))$('guidedNavExport').click();};
$('evCloseMap').addEventListener('click',()=>{autoAttempted=true;});
function update(){timer=null;const on=active();if(!on){seen=false;autoAttempted=false;lastSummary=null;renderSummary();return;}if(!seen){seen=true;autoAttempted=false;}if(standard()&&desktop.matches&&!autoAttempted&&!editing()){
 autoAttempted=true;if($('evMap').hidden){if($('evMapMode').value==='national'){$('evMapMode').value=window.TOSUNRoutePlannerUI?.getRecommendations()?.length?'plan':'route';$('evMapMode').dispatchEvent(new Event('change'));}open();}}
 const mapHidden=$('evMap').hidden;$('workspaceMapPlaceholder').hidden=!mapHidden;$('workspaceMapLegend').hidden=mapHidden;$('workspaceOpenMap').disabled=$('evShowMap').disabled;
 $('workspaceVerify').disabled=!standard()||!allowed('guidedVerify');$('workspaceExport').disabled=!standard()||!allowed('guidedNavExport');$('workspaceResultJump').disabled=!standard()||editing()||!!preview()||!$('guidedMetrics').children.length||!$('guidedCancel').hidden;
 if(!$('guidedCancel').hidden)$('routeWorkspaceProgress').open=true;
 renderSummary();}
function schedule(){if(timer===null)timer=setTimeout(update,30);}
window.TOSUNRouteWorkspaceUI={updateSummary:setSummary,clearPlan,refreshMapSummary:schedule};
const watcher=new MutationObserver(schedule);for(const [n,attrs] of [[root,['class','data-planner-mode']],[document.body,['class']],[$('appShell'),['hidden']],[$('evMap'),['hidden']],[$('evShowMap'),['hidden','disabled']],[$('guidedVerify'),['disabled']],[$('guidedNavExport'),['disabled']],[$('guidedCancel'),['hidden']],[$('evPlan'),['disabled']]])watcher.observe(n,{attributes:true,attributeFilter:attrs});
watcher.observe($('guidedMetrics'),{childList:true});for(const name of ['tosun-route-context-changed','tosun-energy-changed'])window.addEventListener(name,schedule);
if(desktop.addEventListener)desktop.addEventListener('change',schedule);else desktop.addListener(schedule);schedule();
})();
