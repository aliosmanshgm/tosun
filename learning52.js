(function(g){
'use strict';
const node=typeof module==='object'&&module.exports,A=node?require('./archive50'):g.TosunArchive;
const ok=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const median=values=>{const a=values.slice().sort((x,y)=>x-y),n=a.length;return (a[(n-1)>>1]+a[n>>1])/2};
const day=ms=>new Date(ms+10800000).toISOString().slice(0,10);
const season=date=>Math.floor(+date.slice(5,7)%12/3);
const seasons=['Kış','İlkbahar','Yaz','Sonbahar'];
function model(db,plan,departure,weather=[],now=Date.now()){
 const today=day(now),stamp=day(departure),s=season(stamp);
 const temps=weather.map(w=>w?.temp).filter(ok);
 const temp=temps.length?temps.reduce((x,y)=>x+y,0)/temps.length:null;
 const seen=new Set(),all=[];
 for(const r of db.journeys?.records||[]){
  const a=r?.actual,m=a?.metrics,b=r?.plan?.metrics,prev=r?.plan?.learning52?.energyRatio??1;
  if(!m||!b||!r.id||r.tracking50?.replans||!A.sameRoute(plan,r.plan)||!/^\d{4}-\d\d-\d\d$/.test(a.to)||!ok(Date.parse(a.to))||day(Date.parse(a.to))!==a.to||a.to>today||a.to>stamp||
    a.to<(db.settings?.ownershipStartDate||'')||![m.distanceKm,m.driveKwh,b.distanceKm,b.driveKwh,prev].every(x=>ok(x)&&x>0))continue;
  const rate=100*m.driveKwh/m.distanceKm,reference=100*b.driveKwh/b.distanceKm/prev;
  if(rate<5||rate>60||reference<5||reference>60||Math.abs(m.distanceKm-b.distanceKm)>b.distanceKm*.1)continue;
  const key=r.plan.departure||r.tracking50?.started||r.id;
  if(seen.has(key))continue;
  seen.add(key);all.push({ratio:rate/reference,temp:r.tracking50?.temp,season:season(a.to)});
 }
 const near=all.filter(x=>ok(x.temp)&&ok(temp)&&Math.abs(x.temp-temp)<=5),same=all.filter(x=>x.season===s);
 const samples=near.length>=3?near:same.length>=3?same:all;
 const basis=samples===near?'Sıcaklık ±5 °C':samples===same?seasons[s]+' dönemi':'Tüm mevsimler';
 const n=samples.length,ratios=samples.map(x=>x.ratio);
 const center=n?median(ratios):1,spread=n?median(ratios.map(x=>Math.abs(x-center))):0;
 const stable=spread<=.15&&center>=.65&&center<=1.5;
 const ready=n>=3&&stable,high=ready&&n>=8&&spread<=.05;
 const weight=high?1:n>=5?.75:.5;
 const factor=ready?clamp(1+(center-1)*weight,n>=5?.95:1,1.10):1;
 return {n,basis,temp,ready,factor,level:!ready?'Yetersiz':high?'Yüksek':n>=5?'Orta':'Sınırlı',
 reason:n<3?'En az 3 geçerli yolculuk gerekli.':!stable?'Geçmiş ölçümler yeterince tutarlı değil.':n<5&&center<1?'Tüketimi azaltmak için en az 5 örnek gerekli.':''};
}
function powers(db,now){
 const index=node?require('./station-decision').indexHistory:g.TosunHistoryIndex;
 if(!index)return {};
 const stats=index(db,day(now)),ids=new Set(),out={};
 for(const c of db.charges||[])if(c?.type==='DC'&&c.stationId)ids.add(String(c.stationId));
 for(const r of db.journeys?.records||[])if(Array.isArray(r?.tracking50?.log))for(const l of r.tracking50.log)if(l?.stationId)ids.add(String(l.stationId));
 for(const id of ids){
  const {kw,n}=stats(id,'DC');
  if(n>=3&&ok(kw)&&kw>=5&&kw<=500)out['s:'+id]={kw,n};
 }
 return out;
}
function apply(db,route,weather,departure,raw,estimate,now=Date.now()){
 const standard=estimate(raw),plan={points:route.waypoints?.length>=2?route.waypoints:[{coordinate:route.coordinates[0]},{coordinate:route.coordinates.at(-1)}],metrics:{distanceKm:route.distanceKm}};
 const info=model(db,plan,departure,weather,now);
 const options={...raw,rate:clamp(raw.rate*info.factor,5,60)};
 const result=options.rate===raw.rate?standard:estimate(options);
 info.factor=options.rate/raw.rate;
 info.standard=standard.normal.rate;info.adjusted=result.normal.rate;
 info.energyRatio=info.standard>0&&info.adjusted>0?info.adjusted/info.standard:1;
 return {options,result,info,powers:powers(db,now)};
}
if(node){module.exports={apply,model,powers};return}
const $=id=>document.getElementById(id),box=$('result52'),toggle=$('use52');
const fmt=v=>v.toLocaleString('tr-TR',{maximumFractionDigits:2});
function clear(){
 box.replaceChildren();toggle.disabled=!$('guidedAutoPersonal').checked;
 box.textContent=toggle.disabled?'Kişisel model tercihleri kapalı.':toggle.checked?'Hesaplama sonrası referans tüketimi ve geçmiş verilerin etkisini burada görebilirsiniz.':'Güzergâh ve istasyon düzeltmeleri kapalı.';
}
function add(p,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;p.append(n);return n}
function render(a){
 const m=a.info;box.replaceChildren();
 add(box,'p',m.n+' yolculuk · '+m.basis+' · Güven '+m.level, 'confidence52');
 const grid=add(box,'div','','tiles45');
 for(const [name,value] of [['Referans',m.standard],['Kişisel',m.adjusted]]){
  const tile=add(grid,'div');add(tile,'small',name);add(tile,'strong',fmt(value));add(tile,'small','kWh/100 km');
 }
 add(box,'p','Baz tüketim katsayısı ×'+fmt(m.factor)+' · Rezerv %'+fmt(a.options.reserve)+' korunuyor.');
 if(m.reason)add(box,'p',m.reason+' Referans kullanıldı.');
 add(box,'small','Ana rota, normal senaryo'+(ok(m.temp)?' · '+fmt(m.temp)+' °C':'')+'. DC geçmişi yeterli istasyon sayısı '+Object.keys(a.powers).length+'.');
 const details=add(box,'details');add(details,'summary','Nasıl hesaplanıyor?');
 add(details,'p','Referans, mevcut araç ve hava ayarlarınızı içerir. Benzer yön ve uzunlukta önce yakın sıcaklık, sonra aynı mevsim aranır. Ölçüm sayısı ve tutarlılık güven düzeyini belirler. En az üç DC oturumunda ölçülen ortalama güç yalnızca süre tahminini sınırlayabilir.');
}
function calculate(raw,weather,departure,estimate){
 if(!toggle.checked||!$('guidedAutoPersonal').checked||$('evRoute').dataset.plannerMode!=='standard')return null;
 const route=g.TOSUNRoutePlannerUI?.getContext()?.route;
 if(!route?.coordinates?.length)return null;
 const a=apply(g.T10XApp.getData(),route,weather,departure,raw,estimate);
 render(a);return a;
}
g.TosunLearning52={calculate};
toggle.onchange=()=>{g.TOSUNRouteEnergyUI.invalidatePersonal();clear()};
$('guidedAutoPersonal').addEventListener('change',clear);
g.addEventListener('tosun-energy-changed',()=>{if(!g.TOSUNRouteEnergyUI?.getEstimate())clear()});
clear();
})(globalThis);
