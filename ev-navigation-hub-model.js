/* Consolidated navigation presentation; never makes routing or export decisions. */
(function(root){'use strict';
const n=v=>typeof v==='number'&&Number.isFinite(v);
function summary(x={}){
 if(x.locked)return {state:'locked',label:'Giriş yapın.',soc:null,transfer:'Kapalı'};
 const p=x.plan, a=x.assistant||{};
 const busy=!!(a.busy||a.roadBusy||x.busy), stale=!!a.economicStale, failed=!!a.failed;
 let state='empty',label='Henüz EV planı yok.';
 if(busy){state='busy';label='Hesaplama / doğrulama sürüyor.';}
 else if(x.browsing){state='preview';label='Alternatif yol önizlemesi; aktif plana dönün.';}
 else if(stale){state='stale';label='Tarifeler değişti; yeniden hesaplayın.';}
 else if(failed){state='failed';label='Son kontrol başarısız; mevcut değerler ön tahmindir.';}
 else if(p?.feasible){state=p.roadChecked?(p.dynamicWeather?.status==='stable'?'verified':'road'):'estimate';label={verified:'Yol ve dinamik hava kontrolü tamamlandı (model tahmini).',road:'Yol kontrolü tamamlandı; dinamik hava kontrolü henüz tamamlanmadı.',estimate:'Ön plan; nihai kontrol koşulları ayrıca uygulanır.'}[state];}
 const target=x.target,reserve=x.reserve,tolerance=x.tolerance;
 const floor=n(target)&&n(reserve)&&n(tolerance)&&target>=reserve&&reserve>=0&&target<=100&&tolerance>=0&&tolerance<=10?Math.max(reserve,target-tolerance):null;
 const arrival=!busy&&!x.browsing&&n(p?.arrivalSoc)?p.arrivalSoc:null;
 const soc=floor!==null?{target,floor,reserve,tolerance,arrival,classification:arrival===null?'pending':arrival<floor-1e-6?'below':arrival<target-1e-6?'tolerance':arrival>Math.min(100,target+tolerance)+1e-6?'above':'target'}:null;
 return {state,label,soc,transfer:x.exportAllowed&&!busy&&!stale&&!failed&&!x.browsing?'Aktarım uygun':'Kapalı · mevcut doğrulama ve pilot kuralları'};
}
function canAdopt(x={}){return !!(!x.locked&&!x.busy&&x.fresh&&x.inputsMatch&&x.pointCount===2&&x.result?.meetsReserve&&x.result.coordinates?.length>=2&&x.result.stops?.length>0&&x.result.stops.length<=10&&Array.isArray(x.matches)&&x.matches.length===x.result.stops.length&&x.matches.every(m=>m.station?.id!=null)&&new Set(x.matches.map(m=>String(m.station.id))).size===x.matches.length);}
const api={summary,canAdopt};root.TOSUNNavigationHub=api;if(typeof module==='object'&&module.exports)module.exports=api;})(globalThis);
