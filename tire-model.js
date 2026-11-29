/* TOSUN v0.18.0 - Lastik setleri, kullanım döngüleri, lastik oteli ve uyarılar. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.T10XTire=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SEASONS={summer:'Yazlık',winter:'Kışlık',all:'4 mevsim'};
const STATUSES={mounted:'Takılı',stored:'Depoda',disposed:'Elden çıkarıldı'};
const EVENTS={install:'Takıldı',remove:'Söküldü'};
const SERVICE_KINDS={rotation:'Yer değişimi / rotasyon',alignment:'Rot ayarı',balance:'Balans',direction:'Yön değişimi',other:'Diğer işlem'};
const POSITIONS={fl:'Ön sol',fr:'Ön sağ',rl:'Arka sol',rr:'Arka sağ'};
const DEFAULT_CONFIG={winterReminder:'11-01',summerReminder:'04-15',dotReviewYears:6,summerTreadWarnMm:3,winterTreadWarnMm:4};
const empty=()=>({config:{...DEFAULT_CONFIG},sets:[],events:[],hotels:[],measurements:[],services:[],units:[],positions:[],unitMeasurements:[]});
const dateOk=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const localDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const numeric=v=>v===''||v===null||v===undefined?null:(Number.isFinite(Number(v))?Number(v):null);
const nonNegative=v=>numeric(v)!==null&&Number(v)>=0;
const validMmdd=s=>typeof s==='string'&&/^\d{2}-\d{2}$/.test(s)&&dateOk('2025-'+s);
function normalize(raw){const o=empty();if(!raw||typeof raw!=='object')return o;
 o.config={...o.config,...(raw.config&&typeof raw.config==='object'?raw.config:{})};
 for(const k of ['winterReminder','summerReminder'])if(!validMmdd(o.config[k]))o.config[k]=DEFAULT_CONFIG[k];
 for(const k of ['dotReviewYears','summerTreadWarnMm','winterTreadWarnMm'])if(!Number.isFinite(Number(o.config[k]))||Number(o.config[k])<=0)o.config[k]=DEFAULT_CONFIG[k];
 for(const k of ['sets','events','hotels','measurements','services','units','positions','unitMeasurements'])o[k]=Array.isArray(raw[k])?raw[k].filter(x=>x&&typeof x==='object').map(x=>({...x})):[];
 return o;
}
function dotStart(week,year){const w=numeric(week),y=numeric(year);if(!Number.isInteger(w)||!Number.isInteger(y)||w<1||w>53||y<1990||y>2100)return null;const jan4=new Date(Date.UTC(y,0,4,12)),mon=jan4.getUTCDay()||7;jan4.setUTCDate(jan4.getUTCDate()-mon+1+(w-1)*7);if(Number(jan4.toISOString().slice(0,4))>y+1)return null;return jan4.toISOString().slice(0,10);}
function addYears(s,years){if(!dateOk(s))return null;const d=new Date(s+'T12:00:00Z');d.setUTCFullYear(d.getUTCFullYear()+Number(years));return d.toISOString().slice(0,10);}
function setErrors(s,existing=[]){const e=[];if(!String(s.brand||'').trim())e.push('Marka gerekli.');if(!String(s.model||'').trim())e.push('Model gerekli.');if(!String(s.size||'').trim())e.push('Lastik ebadı gerekli.');if(!Object.hasOwn(SEASONS,s.season))e.push('Lastik türünü seçin.');if(!Object.hasOwn(STATUSES,s.status))e.push('Durum geçersiz.');if(!Number.isInteger(numeric(s.quantity))||numeric(s.quantity)<1||numeric(s.quantity)>20)e.push('Adet 1–20 olmalı.');if(s.purchaseDate&&!dateOk(s.purchaseDate))e.push('Alım tarihi geçersiz.');if(s.price!==null&&s.price!==undefined&&s.price!==''&&!nonNegative(s.price))e.push('Alım fiyatı geçersiz.');
 if((s.dotWeek!==null&&s.dotWeek!==undefined&&s.dotWeek!=='')||(s.dotYear!==null&&s.dotYear!==undefined&&s.dotYear!==''))if(!dotStart(s.dotWeek,s.dotYear))e.push('DOT hafta ve yılı birlikte girilmeli (ör. 12 / 2025).');
 if(!['none','steel','aluminium'].includes(s.rimType))e.push('Jant tipini seçin.');return e;
}
function eventErrors(v,db){const e=[];if(!db.sets.some(s=>s.id===v.setId))e.push('Lastik seti seçin.');if(!Object.hasOwn(EVENTS,v.type))e.push('Takma veya sökme seçin.');if(!dateOk(v.date))e.push('Geçerli tarih gerekli.');if(!nonNegative(v.odo))e.push('Kilometre gerekli.');return e;}
function hotelErrors(v,db){const e=[];if(!db.sets.some(s=>s.id===v.setId))e.push('Lastik seti seçin.');if(!String(v.hotel||'').trim())e.push('Lastik oteli adı gerekli.');if(!dateOk(v.dropDate))e.push('Teslim tarihi gerekli.');if(v.pickupDate&&(!dateOk(v.pickupDate)||v.pickupDate<v.dropDate))e.push('Alış tarihi teslimden önce olamaz.');if(v.fee!==null&&v.fee!==''&&v.fee!==undefined&&!nonNegative(v.fee))e.push('Ücret geçersiz.');return e;}
function measurementErrors(v,db){const e=[];if(!db.sets.some(s=>s.id===v.setId))e.push('Lastik seti seçin.');if(!dateOk(v.date))e.push('Ölçüm tarihi gerekli.');if(v.odo!==null&&v.odo!==undefined&&v.odo!==''&&!nonNegative(v.odo))e.push('Kilometre geçersiz.');let n=0;for(const type of ['tread','pressure'])for(const pos of Object.keys(POSITIONS)){const q=numeric(v[type]?.[pos]);if(q!==null){n++;if(q<=0||q>(type==='tread'?20:6))e.push(`${POSITIONS[pos]} ${type==='tread'?'diş derinliği':'basınç'} ölçüsü geçersiz.`);}}if(!n)e.push('En az bir diş derinliği veya basınç ölçüsü girin.');return e;}
function serviceErrors(v,db){const e=[];if(!db.sets.some(s=>s.id===v.setId))e.push('Lastik seti seçin.');if(!Object.hasOwn(SERVICE_KINDS,v.type))e.push('İşlem türü seçin.');if(!dateOk(v.date))e.push('İşlem tarihi gerekli.');if(v.odo!==null&&v.odo!==undefined&&v.odo!==''&&!nonNegative(v.odo))e.push('Kilometre geçersiz.');if(v.cost!==null&&v.cost!==''&&!nonNegative(v.cost))e.push('Tutar geçersiz.');return e;}
const eventSort=(a,b)=>String(a.date||'').localeCompare(String(b.date||''))||String(a.time||'').localeCompare(String(b.time||''))||String(a.createdAt||'').localeCompare(String(b.createdAt||''))||String(a.id||'').localeCompare(String(b.id||''));
function mileageForSet(setId,db,currentOdo){const events=(db.events||[]).filter(e=>e.setId===setId&&Object.hasOwn(EVENTS,e.type)&&dateOk(e.date)&&nonNegative(e.odo)).sort(eventSort);let total=0,knownIntervals=0,unknownIntervals=0,open=null;const spans=[];
 for(const e of events){if(e.type==='install'){if(open){unknownIntervals++;spans.push({from:open,to:e,km:null,problem:'Önceki takma için sökme kaydı yok.'});}open=e;}
 else if(e.type==='remove'&&open){const delta=Number(e.odo)-Number(open.odo);if(delta>=0){total+=delta;knownIntervals++;spans.push({from:open,to:e,km:delta});}else{unknownIntervals++;spans.push({from:open,to:e,km:null,problem:'Sökme km, takma km değerinden küçük.'});}open=null;}
 }
 if(open){const now=numeric(currentOdo),set=db.sets?.find(x=>x.id===setId);if(set?.status!=='mounted'){unknownIntervals++;spans.push({from:open,to:null,km:null,current:false,problem:'Sökme kaydı yok; lastik seti takılı görünmüyor.'});}else if(now!==null&&now>=Number(open.odo)){const delta=now-Number(open.odo);total+=delta;spans.push({from:open,to:null,km:delta,current:true});}else{unknownIntervals++;spans.push({from:open,to:null,km:null,current:true,problem:'Güncel kilometre eksik veya takma km değerinden düşük.'});}}
 return {totalKm:total,knownIntervals,unknownIntervals,active:!!open&&db.sets?.some(x=>x.id===setId&&x.status==='mounted'),hasHistory:events.length>0,spans};}
function lastMeasurement(setId,db){return (db.measurements||[]).filter(m=>m.setId===setId).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))[0]||null;}
function depthForSet(set,db){const m=(db.measurements||[]).filter(x=>x.setId===set.id&&Object.values(x.tread||{}).some(v=>numeric(v)!==null&&Number(v)>0)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))[0]||null;const d=Object.values(m?.tread||{}).map(numeric).filter(v=>v!==null&&v>0);return {date:m?.date||null,minMm:d.length?Math.min(...d):null,sampleCount:d.length};}
function dotAgeYears(set,today=localDay()){const start=dotStart(set.dotWeek,set.dotYear);return start&&dateOk(today)?Math.max(0,(Date.parse(today+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/(365.2425*86400000)):null;}
function monthDayDate(today,md){if(!dateOk(today)||!validMmdd(md))return null;const y=Number(today.slice(0,4));const candidate=`${y}-${md}`;return dateOk(candidate)?candidate:null;}
function nextAnnual(today,md){let d=monthDayDate(today,md);if(!d)return null;const yr=Number(today.slice(0,4));if(d<today)d=`${yr+1}-${md}`;return d;}
function seasonAlerts(tireData,{today=localDay()}={}){const data=normalize(tireData),items=[];
 const last=globalThis.TOSUNTireUnits?.latestPlacement?.(data);const active=last?data.sets.filter(s=>data.units.some(u=>u.setId===s.id&&Object.values(last.placements).includes(u.id))):data.sets.filter(s=>s.status==='mounted');if(!active.length||!dateOk(today))return items;
 const winterOk=active.some(s=>s.season==='winter'||s.season==='all');const summerOk=active.some(s=>s.season==='summer'||s.season==='all');
 const yr=Number(today.slice(0,4)),winterDay=`${yr}-${data.config.winterReminder}`,summerDay=`${yr}-${data.config.summerReminder}`;
 // A personal review reminder; this is not a declaration of a legal obligation.
 const winterActive=today>=winterDay||today<summerDay;
 if(!winterOk){const date=winterActive?(today>=winterDay?winterDay:`${yr-1}-${data.config.winterReminder}`):nextAnnual(today,data.config.winterReminder);if(date)items.push({id:'tires-season-winter',title:'Kış lastiği / hava koşulları kontrolü · kişisel hatırlatma',date,source:'tires'});}
 if(!summerOk){const date=!winterActive?summerDay:nextAnnual(today,data.config.summerReminder);if(date)items.push({id:'tires-season-summer',title:'Yaz lastiğine geçiş / mevsim kontrolü · kişisel hatırlatma',date,source:'tires'});}
 return items;}
function tireAlerts(tireData,{today=localDay()}={}){const data=normalize(tireData),a=[];for(const s of data.sets){if(s.status==='disposed')continue;const physical=data.units.filter(u=>u.setId===s.id&&u.state!=='disposed');const full=physical.length>=Number(s.quantity||4);const allDot=full&&physical.every(u=>dotStart(u.dotWeek,u.dotYear));const allTread=full&&physical.every(u=>globalThis.TOSUNTireUnits?.latestMeasurement?.(u.id,data,'treadMm'));const dot=dotStart(s.dotWeek,s.dotYear);if(dot&&!allDot){const date=addYears(dot,Number(data.config.dotReviewYears));if(date)a.push({id:`tires-dot-${s.id}`,title:`DOT yaş değerlendirmesi (set referansı) · ${s.brand} ${s.model}`,date,source:'tires'});}
 const dep=depthForSet(s,data),threshold=s.season==='winter'?Number(data.config.winterTreadWarnMm):Number(data.config.summerTreadWarnMm);if(!allTread&&dep.minMm!==null&&dep.minMm<=threshold)a.push({id:`tires-tread-${s.id}`,title:`Diş derinliği kontrolü (eski set ölçümü) · ${s.brand} ${s.model} (${dep.minMm.toLocaleString('tr-TR')} mm)`,date:today,state:'upcoming',source:'tires'});
 }const perUnit=globalThis.TOSUNTireUnits?.unitAlerts?.(data,{today})||[];return [...a,...perUnit,...seasonAlerts(data,{today})];}
return {SEASONS,STATUSES,EVENTS,SERVICE_KINDS,POSITIONS,DEFAULT_CONFIG,defaultData:empty,normalize,dateOk,localDay,numeric,nonNegative,validMmdd,dotStart,dotAgeYears,setErrors,eventErrors,hotelErrors,measurementErrors,serviceErrors,mileageForSet,lastMeasurement,depthForSet,nextAnnual,seasonAlerts,tireAlerts};
});
