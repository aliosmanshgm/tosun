/* TOSUN v0.22.3. Read-only calibration from the authenticated user's own records.
   No network/storage; observational data are not an instrumented vehicle test. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNPersonalModel=api;})(globalThis,function(){'use strict';
const n=x=>x===null||x===undefined||x===''||typeof x==='boolean'||!Number.isFinite(Number(x))?null:Number(x);
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
// Exactly the same assumed ambient-temperature correction as the route-energy model.
const temperatureFactor=t=>clamp(Math.max(0,18-t)*.005+Math.max(0,t-25)*.004,0,.35);
const tempValid=x=>x!==null&&x>=-40&&x<=55;
const band=t=>!tempValid(t)?'unknown':t<10?'cold':t>30?'hot':'mild';
function dateKey(value){if(typeof value!=='string')return null;const m=value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T| )/);if(!m)return null;const date=m[1]+'-'+m[2]+'-'+m[3],time=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)return null;if(value.includes('T')&&/[zZ]$|[+-]\d\d:\d\d$/.test(value)){const ts=Date.parse(value);if(!Number.isFinite(ts))return null;return new Date(ts+3*3600000).toISOString().slice(0,10);}return date;}
function windowDates(asOf){const now=new Date(asOf);if(!Number.isFinite(+now))throw Error('Geçersiz analiz tarihi.');const end=new Date(+now+3*3600000).toISOString().slice(0,10);const start=new Date(Date.parse(end+'T00:00:00Z')-365*86400000).toISOString().slice(0,10);return {start,end};}
function sum(xs,fn){return xs.reduce((s,x)=>s+fn(x),0);}
function quantile(xs,q){const ys=xs.filter(Number.isFinite).sort((a,b)=>a-b);if(!ys.length)return null;const i=(ys.length-1)*q,j=Math.floor(i);return ys[j]+(ys[Math.min(j+1,ys.length-1)]-ys[j])*(i-j);}
const round=(x,d=2)=>Number.isFinite(x)?Math.round(x*10**d)/10**d:null;
function driveRows(db,asOf){const dates=windowDates(asOf),seen=new Set(),linked=new Set(),rows=[];let invalid=0,outside=0,duplicates=0;
 function add(x,kind,date){const day=dateKey(date),id=x.id==null?'':String(x.id),km=n(x.distance),rate=n(x.consumption),temp=n(x.temp);if(!day||day<dates.start||day>dates.end){outside++;return false;}if(x.scope==='previous_owner'||!(km>0&&km<=2000&&rate>=5&&rate<=60)){invalid++;return false;}const key=id?kind+':'+id:null;if(key&&seen.has(key)){duplicates++;return false;}if(key)seen.add(key);rows.push({day,km,rate,temp:tempValid(temp)?temp:null});return true;}
 for(const t of db?.trips||[]){const ok=add(t,'t',t.date);if(ok&&t.linkedDriveId)linked.add(String(t.linkedDriveId));}
 for(const t of db?.driveSessions||[]){if(!t.complete){invalid++;continue;}if(linked.has(String(t.id))){duplicates++;continue;}add(t,'d',t.endAt);}
 return {rows:rows.sort((a,b)=>a.day.localeCompare(b.day)),dates,invalid,outside,duplicates};}
function fitDrive(rows){const norm=rows.map(x=>({...x,adjusted:x.rate/(1+temperatureFactor(x.temp))}));const mid=quantile(norm.map(x=>x.adjusted),.5);const used=norm.filter(x=>x.adjusted>=.60*mid&&x.adjusted<=1.60*mid);const km=sum(used,x=>x.km);if(used.length<5||km<300)return null;const w=sum(used,x=>Math.min(200,x.km));const base=sum(used,x=>Math.min(200,x.km)*x.adjusted)/w;return {base,used,km,removed:norm.length-used.length};}
function driving(db,asOf=Date.now()){const {rows,dates,invalid,outside,duplicates}=driveRows(db,asOf);const long=rows.filter(x=>x.km>=50),known=long.filter(x=>x.temp!==null);const groups=['cold','mild','hot','unknown'].map(k=>{const rs=long.filter(x=>band(x.temp)===k),km=sum(rs,x=>x.km);return {key:k,count:rs.length,km,rate:km?sum(rs,x=>x.km*x.rate)/km:null};});
 const info={dates,valid:rows.length,validKm:sum(rows,x=>x.km),long:long.length,known:known.length,knownKm:sum(known,x=>x.km),invalid,outside,duplicates,groups,ready:false,base:null,margin:null,validation:null};const model=fitDrive(known);if(!model)return {...info,reason:'En az 5 geçerli sıcaklık bilgili 50 km ve üzeri sürüş ve toplam 300 km gerekli (aykırı kayıtlar hariç).'};
 // Holdout uses strictly later dates, not records from the same day as training.
 const days=[...new Set(known.map(x=>x.day))];const cutoff=days[Math.max(1,Math.floor(days.length*.8))];let validation=null;const train=cutoff?fitDrive(known.filter(x=>x.day<cutoff)):null,holdout=cutoff?known.filter(x=>x.day>=cutoff):[];
 const error=(r,base)=>Math.abs(r.rate-base*(1+temperatureFactor(r.temp)))/Math.max(5,base*(1+temperatureFactor(r.temp)))*100;
 let uncertainty=quantile(model.used.map(r=>error(r,model.base)),.9);if(train&&holdout.length>=2){const errors=holdout.map(r=>error(r,train.base));validation={count:holdout.length,km:sum(holdout,x=>x.km),mae:sum(holdout,x=>Math.abs(x.rate-train.base*(1+temperatureFactor(x.temp))))/holdout.length,relative90:quantile(errors,.9),cutoff};uncertainty=Math.max(uncertainty,validation.relative90);}
 const extra={base:round(model.base),count:model.used.length,km:model.km,removed:model.removed,validation,observedError90:round(uncertainty,1)};
 if(uncertainty>40)return {...info,...extra,reason:'Geçmiş sapma %40 üstünde; otomatik öneri güvenilir değil, elle güvenlik payı seçin.'};
 return {...info,...extra,ready:true,margin:Math.min(40,Math.max(15,Math.ceil(uncertainty/5)*5)),reason:'Sıcaklık varsayımıyla normalize edilmiş kişisel referans; hız, rakım, rüzgâr ve sürüş tarzı ayrı öğrenilmedi.'};}
// Charge duration calibration: whole-session energy/time, never an inferred per-SOC charging trace.
const CURVE=[[0,10,.55],[10,30,.90],[30,50,1],[50,60,.80],[60,70,.65],[70,80,.48],[80,90,.30],[90,100,.16]];
function theoreticalMean(from,to,cap){let integral=0;for(const [l,h,f] of CURVE)integral+=Math.max(0,Math.min(to,h)-Math.max(from,l))/(cap*f);return integral>0?(to-from)/integral:null;}
function charging(db,{asOf=Date.now(),capacity=88.5,maxPower=180,condition='all'}={}){const dates=windowDates(asOf),seen=new Set(),rows=[];let total=0,excluded=0,duplicates=0;const cap=n(capacity),power=n(maxPower);const invalidInput=!(cap>=20&&cap<=150&&power>=20&&power<=500)||!['all','cold','mild','hot'].includes(condition);if(invalidInput)return {ready:false,reason:'Önce geçerli kapasite ve araç DC güç sınırı girin.',count:0,total:0,dates,condition};
 for(const c of db?.charges||[]){if(c.type!=='DC'||c.scope==='previous_owner')continue;const day=dateKey(c.date);if(!day||day<dates.start||day>dates.end)continue;total++;const id=c.id==null?'':String(c.id);if(id&&seen.has(id)){duplicates++;continue;}if(id)seen.add(id);
 const a=n(c.startSoc),b=n(c.endSoc),kwh=n(c.energy),mins=n(c.durationMin),peak=n(c.power),temp=n(c.temp),bat=n(c.batteryTemp);if(condition!=='all'&&band(temp)!==condition){excluded++;continue;}
 const expected=theoreticalMean(a,b,power),avg=kwh/(mins/60),apparent=(b-a)*cap/100/kwh;
 // Require a sizeable session and observed high peak; avoid mistaking low-power stations for the car's taper.
 if(!(a!==null&&b!==null&&a>=0&&b<=100&&b-a>=15&&kwh>=10&&kwh<=160&&mins>=5&&mins<=360&&peak!==null&&peak>=Math.max(50,.60*power)&&peak<=power*1.3&&avg>5&&avg<=peak*1.08&&apparent>=.65&&apparent<=1.15&&expected>0)){excluded++;continue;}
 rows.push({day,kwh,mins,avg,peak,temp:tempValid(temp)?temp:null,bat:tempValid(bat)?bat:null,apparent,ratio:avg/expected});}
 const kwh=sum(rows,x=>x.kwh),mins=sum(rows,x=>x.mins),ratio=quantile(rows.map(x=>x.ratio),.25),median=quantile(rows.map(x=>x.ratio),.5);const groups=['cold','mild','hot','unknown'].map(key=>({key,count:rows.filter(x=>band(x.temp)===key).length}));const info={dates,total,excluded,duplicates,count:rows.length,kwh,mins,meanPower:mins?kwh/(mins/60):null,peak:rows.length?Math.max(...rows.map(x=>x.peak)):null,cRate:mins?kwh/(mins/60)/cap:null,apparentEfficiency:quantile(rows.map(x=>x.apparent),.5),batteryTempCount:rows.filter(x=>x.bat!==null).length,groups,condition,capacity:cap,maxPower:power,ready:false,factor:null,medianFactor:median===null?null:round(median*100,1)};
 if(rows.length<3||kwh<60)return {...info,reason:'En az 3 uygun DC oturumu ve toplam 60 kWh gerekli. SOC, istasyon enerjisi, süre ve gözlenen tepe güç şarttır.'};
 if(ratio<.30)return {...info,reason:'Gözlenen gerçekleşme oranı %30 altında; bu model aralığına otomatik uygulanamaz.'};
 return {...info,ready:true,factor:clamp(Math.floor(ratio*100),30,100),reason:'Muhafazakâr %25 alt çeyrek oturum oranı. Gerçek istasyon limiti ve SOC dilimlerine ait ölçümler bilinmiyor; şarj eğrisi varsayımsal kalır.'};}
return {temperatureFactor,band,driveRows,driving,charging,theoreticalMean,CURVE};});
