/* Sole inputs: existing deduplicated consumption evidence and saved settings. */
(function(root){
'use strict';
const dayMs=86400000,ordinal=d=>Date.parse(d+'T00:00:00Z')/dayMs;
const numeric=x=>typeof x==='number'&&Number.isFinite(x)?x:typeof x==='string'&&x.trim()&&Number.isFinite(+x)?+x:null;
const valid=(x,lo,hi)=>x!==null&&x>=lo&&x<=hi;
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
function observations(e,now){
 const day=new Date(now+10800000).toISOString().slice(0,10),today=ordinal(day);
 const list=[],closed=new Map(e.counter.cycleDetails.filter(x=>x.status==='closed'&&!x.overlapCount).map(x=>[x.unit,x])),parts=new Map();
 for(const r of e.rows){
  if(ordinal(r.startDay)<today-364||ordinal(r.day)>today||r.end>now)continue;
  if(r.source!=='counter'){list.push({...r});continue;}
  if(!closed.has(r.unit))continue;
  if(!parts.has(r.unit))parts.set(r.unit,[]);
  parts.get(r.unit).push(r);
 }
 for(const [unit,rows] of parts){
  const c=closed.get(unit),km=sum(rows,x=>x.km);
  if(Math.abs(km-c.observedKm)>0.001||c.startDay!==rows[0].startDay)continue;
  list.push({source:'counter',unit,km,rate:sum(rows,x=>x.km*x.rate)/km,temp:null,startDay:c.startDay,day:rows.at(-1).day});
 }
 return {today,list:list.sort((a,b)=>a.day.localeCompare(b.day)).map(r=>({...r,at:ordinal(r.day),startAt:ordinal(r.startDay)}))};
}
function fit(rows,asOf){
 const km=sum(rows,r=>r.km),days=new Set(rows.map(r=>r.day)).size;
 if(rows.length<5||days<3||km<300)return {km,days,rate:null};
 const w=r=>Math.min(200,r.km)*Math.pow(.5,(asOf-r.at)/90);
 return {km,days,rate:sum(rows,r=>r.rate*w(r))/sum(rows,w)};
}
const roads={urban:'Şehir içi',intercity:'Şehirler arası',mixed:'Karma'};
const seasons=['Kış','İlkbahar','Yaz','Sonbahar'];
const season=d=>seasons[Math.floor((Number(d.slice(5,7))%12)/3)];
const inWindow=(r,today,days)=>r.startAt>=today-days+1&&r.at<=today;
function profiles(data){
 const all=data.list.filter(r=>inWindow(r,data.today,365));
 const drives=all.filter(r=>r.source!=='counter');
 function group(label,rows){
  const km=sum(rows,r=>r.km),count=rows.length;
  return {label,count,km,rate:km?sum(rows,r=>r.km*r.rate)/km:null,enough:fit(rows,data.today).rate!==null};
 }
 const speeds=[['40 altı',0,40],['40 – <70',40,70],['70 – <100',70,100],['100 ve üzeri',100,Infinity]];
 return {
  windows:[30,90,365].map(days=>group(days+' gün',all.filter(r=>inWindow(r,data.today,days)))),
  roads:Object.entries(roads).map(([k,v])=>group(v,drives.filter(r=>r.road===k))),
  seasons:seasons.map(v=>group(v,drives.filter(r=>season(r.startDay)===v&&season(r.day)===v))),
  speed:speeds.map(([v,a,b])=>group(v,drives.filter(r=>r.speed>0&&r.speed>=a&&r.speed<b))),
  distance:[group('50 km altı',drives.filter(r=>r.km<50)),group('50 km ve üzeri',drives.filter(r=>r.km>=50))],
  temp:[['10 °C altı',-Infinity,10],['10 – <25 °C',10,25],['25 °C ve üzeri',25,Infinity]].map(([label,a,b])=>group(label,drives.filter(r=>r.temp!=null&&r.temp>=a&&r.temp<b))),
  count:drives.length,tagged:drives.filter(r=>r.road).length,measured:drives.filter(r=>r.speed>0).length
 };
}
function forecast(data,s,opts={}){
 const temp=opts.temp==null||opts.temp===''?null:numeric(opts.temp);
 if(opts.temp!=null&&opts.temp!==''&&!valid(temp,-40,55))throw Error('Sıcaklık −40 ile 55 °C arasında olmalı.');
 const mode=opts.mode||'all';
 if(!['all','short','long'].includes(mode))throw Error('Sürüş grubu geçersiz.');
 const days=Number(opts.days??365),road=opts.road||'',which=opts.season||'';
 if(![30,90,365].includes(days)||road&&!Object.hasOwn(roads,road)||which&&!seasons.includes(which))throw Error('Profil seçimini kontrol edin.');
 const speed=opts.speed==null||opts.speed===''?null:numeric(opts.speed);
 if(opts.speed!=null&&opts.speed!==''&&!valid(speed,.1,250))throw Error('Ortalama hız 0,1–250 km/sa arasında olmalı.');
 const rows=data.list.filter(r=>inWindow(r,data.today,days)&&
  (!(road||which||speed!==null||temp!==null)||r.source!=='counter')&&
  (!road||road===r.road)&&(!which||season(r.day)===which&&season(r.startDay)===which)&&
  (speed===null||r.speed>0&&Math.abs(speed-r.speed)<=10)&&(mode==='all'||(r.source!=='counter'&&(mode==='short'?r.km<50:r.km>=50)))&&(temp===null||(r.temp!=null&&Math.abs(r.temp-temp)<=5)));
 const fitNow=fit(rows,data.today),sources={trip:0,drive:0,counter:0};
 for(const r of rows)sources[r.source]++;
 const result={...fitNow,count:rows.length,sources,last:rows.at(-1)?.day,lastAt:rows.at(-1)?.at,rows:rows.slice(-10).reverse(),ready:false,tests:0};
 if(fitNow.rate===null)return {...result,reason:'En az 5 bağımsız kayıt, 3 farklı bitiş günü ve toplam 300 km gerekiyor.'};
 const errors=[];
 for(const r of rows.slice(-30)){
  const past=fit(rows.filter(p=>p.at<r.startAt),r.startAt);
  if(past.rate==null)continue;
  const general=fit(data.list.filter(p=>p.startAt>=data.today-days+1&&p.at<r.startAt),r.startAt);
  errors.push({baseline:Math.abs(r.rate-general.rate),signed:r.rate-past.rate,absolute:Math.abs(r.rate-past.rate),rel:Math.abs(r.rate-past.rate)/past.rate});
 }
 const tested=errors.length>=3;
 result.tests=errors.length;
 if(tested){
  result.baselineMae=sum(errors,x=>x.baseline)/errors.length;
  result.bias=sum(errors,x=>x.signed)/errors.length;
  result.mae=sum(errors,x=>x.absolute)/errors.length;
  result.p90=errors.map(x=>x.rel).sort((a,b)=>a-b)[Math.ceil(.9*errors.length)-1];
 }
 const dispersion=Math.sqrt(sum(rows,r=>r.km*(r.rate-fitNow.rate)**2)/fitNow.km)/fitNow.rate;
 if(dispersion>.4||result.p90>.4)return {...result,reason:'Geçmiş sapma %40 sınırını aşıyor. Bu grup için menzil gösterilmiyor.'};
 const usable=numeric(s.batteryUsableCapacity),ref=numeric(s.referenceCapacity),soc=numeric(s.currentSoc),reserve=numeric(s.plannerReserveSoc);
 const manual=s.batteryUsableCapacity!=null&&s.batteryUsableCapacity!=='';
 const capacity=manual?usable:ref;
 if(!valid(capacity,20,150)||!valid(soc,0,100)||!valid(reserve,0,100))return {...result,reason:'Kapasite, güncel SOC ve rezerv ayarlarını kontrol edin.'};
 const energy=Math.max(0,soc-reserve)*capacity/100,margin=Math.max(tested ? .15 : .20,result.p90||0,dispersion);
 return {...result,ready:true,capacity,manual,soc,reserve,energy,margin,range:energy*100/fitNow.rate,cautious:energy*100/(fitNow.rate*(1+margin))};
}
const api={observations,forecast,profiles,roads};
if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNPersonalRange=api;
})(globalThis);
