/* TOSUN v0.20.0 - Per-physical-tire identification, position history and measurement model.
   Set-level legacy records stay separate: historical km/DOT are NOT retroactively attributed to an individual tire. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TOSUNTireUnits=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const POSITIONS={fl:'Ön sol',fr:'Ön sağ',rl:'Arka sol',rr:'Arka sağ'};
const POSITION_KEYS=Object.keys(POSITIONS);
const M=typeof globalThis!=='undefined'?globalThis.T10XTire:null;
const dateOk=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')))return false;const d=new Date(`${s}T12:00:00Z`);return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;};
const num=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const blankPositions=()=>({fl:'',fr:'',rl:'',rr:''});
const normalizedPositions=v=>Object.fromEntries(POSITION_KEYS.map(p=>[p,String(v?.[p]||'')]));
const normalize=raw=>({
 units:Array.isArray(raw?.units)?raw.units.filter(x=>x&&typeof x==='object').map(x=>({...x})):[],
 positions:Array.isArray(raw?.positions)?raw.positions.filter(x=>x&&typeof x==='object').map(x=>({...x,placements:normalizedPositions(x.placements)})):[],
 unitMeasurements:Array.isArray(raw?.unitMeasurements)?raw.unitMeasurements.filter(x=>x&&typeof x==='object').map(x=>({...x})):[]
});
function unitErrors(tire,db){const errors=[];
 if(!db.sets?.some(x=>x.id===tire.setId))errors.push('Lastik seti seçilmeli.');
 if(!String(tire.label||'').trim())errors.push('Lastik etiketi gerekli.');
 if(!['active','disposed'].includes(tire.state))errors.push('Lastik durumu geçersiz.');
 if(tire.dotWeek!==null&&tire.dotWeek!==''&&tire.dotWeek!==undefined || tire.dotYear!==null&&tire.dotYear!==''&&tire.dotYear!==undefined){
  if(!M?.dotStart(tire.dotWeek,tire.dotYear))errors.push('DOT haftası ve yılı birlikte, geçerli olmalı.');
 }
 if(tire.purchaseDate&&!dateOk(tire.purchaseDate))errors.push('Alım tarihi geçersiz.');
 if(tire.price!==''&&tire.price!==null&&tire.price!==undefined&&(num(tire.price)===null||num(tire.price)<0))errors.push('Tutar geçersiz.');
 if(db.units?.some(x=>x.id!==tire.id&&x.setId===tire.setId&&String(x.label||'').trim().toLocaleLowerCase('tr-TR')===String(tire.label||'').trim().toLocaleLowerCase('tr-TR')))errors.push('Aynı set içindeki lastik etiketleri farklı olmalı.');
 const current=latestPlacement(db);if(tire.state==='disposed'&&POSITION_KEYS.some(p=>current?.placements[p]===tire.id))errors.push('Araç üzerinde takılı lastik önce konum kaydıyla sökülmeli.');
 return errors;
}
function positionSort(a,b){return String(a.date||'').localeCompare(String(b.date||''))||Number(a.odo)-Number(b.odo)||String(a.createdAt||'').localeCompare(String(b.createdAt||''))||String(a.id||'').localeCompare(String(b.id||''));}
function orderedPositions(db){return [...(db.positions||[])].sort(positionSort);}
function latestPlacement(db){return orderedPositions(db).at(-1)||null;}
function placementErrors(entry,db){const errors=[];if(!dateOk(entry.date))errors.push('İşlem tarihi gerekli.');else if(M?.localDay&&entry.date>M.localDay())errors.push('Gerçekleşmemiş gelecekteki tarih konum geçmişine kaydedilemez.');
 const odo=num(entry.odo);if(odo===null||!Number.isInteger(odo)||odo<0)errors.push('Kilometre sıfır veya pozitif tam sayı olmalı.');
 const mapping=normalizedPositions(entry.placements),ids=POSITION_KEYS.map(p=>mapping[p]).filter(Boolean);
 if(new Set(ids).size!==ids.length)errors.push('Aynı fiziksel lastik iki konumda bulunamaz.');
 for(const id of ids){const tire=(db.units||[]).find(x=>x.id===id);if(!tire)errors.push('Seçilen lastik silinmiş veya bulunmuyor.');else if(tire.state==='disposed')errors.push(`${tire.label}: elden çıkarılmış lastik takılamaz.`);}
 if(!ids.length&&!orderedPositions(db).length)errors.push('İlk konum kaydında en az bir lastik seçilmeli.');
 const others=orderedPositions(db).filter(x=>x.id!==entry.id);
 if(others.some(x=>x.date===entry.date&&Number(x.odo)===odo))errors.push('Aynı tarih ve kilometrede birden fazla konum kaydı olmaz; mevcut kaydı düzenleyin.');
 const seq=[...others,{...entry,odo}].sort(positionSort);
 for(let i=1;i<seq.length;i++)if(Number(seq[i].odo)<Number(seq[i-1].odo)) {errors.push('Konum kayıtlarının kilometresi tarih sırasına göre azalamaz.');break;}
 return [...new Set(errors)];
}
function measurementErrors(entry,db){const errors=[];if(!(db.units||[]).some(x=>x.id===entry.unitId))errors.push('Fiziksel lastik seçilmeli.');
 if(!dateOk(entry.date))errors.push('Ölçüm tarihi gerekli.');else if(M?.localDay&&entry.date>M.localDay())errors.push('Gelecekteki ölçüm gerçekleşmiş gibi kaydedilemez.');
 if(entry.odo!==null&&entry.odo!==undefined&&entry.odo!==''&&(num(entry.odo)===null||num(entry.odo)<0))errors.push('Km değeri geçersiz.');
 let count=0;for(const [key,max] of [['treadMm',20],['pressureBar',6]]){const v=num(entry[key]);if(v!==null){count++;if(v<=0||v>max)errors.push(`${key==='treadMm'?'Diş derinliği':'Basınç'} ölçüsü geçersiz.`);}}
 if(!count)errors.push('En az bir diş derinliği veya basınç ölçüsü girilmeli.');return errors;
}
function tirePosition(unitId,db){const l=latestPlacement(db);return l?POSITION_KEYS.find(p=>l.placements[p]===unitId)||null:null;}
function physicalMileage(unitId,db,currentOdo){const seq=orderedPositions(db),spans=[];let km=0,unknown=0;
 for(let i=0;i<seq.length-1;i++){const a=seq[i],b=seq[i+1],wasInstalled=POSITION_KEYS.some(p=>a.placements[p]===unitId);if(!wasInstalled)continue;
  const diff=num(b.odo)-num(a.odo);if(Number.isFinite(diff)&&diff>=0){km+=diff;spans.push({start:a.date,end:b.date,km:diff,fromOdo:Number(a.odo),toOdo:Number(b.odo)});}else {unknown++;spans.push({start:a.date,end:b.date,km:null});}
 }
 const last=seq.at(-1);const isMounted=last?POSITION_KEYS.some(p=>last.placements[p]===unitId):false;
 if(isMounted){const now=num(currentOdo),lastOdo=num(last.odo);if(now!==null&&lastOdo!==null&&now>=lastOdo){km+=now-lastOdo;spans.push({start:last.date,end:null,km:now-lastOdo,assumedCurrent:true});}
 else {unknown++;spans.push({start:last.date,end:null,km:null,problem:'Güncel araç kilometresi eksik / eski.'});}}
 return {km,knownKm:km,unknownIntervals:unknown,hasPositionHistory:seq.some(e=>POSITION_KEYS.some(p=>e.placements[p]===unitId)),isMounted,position:tirePosition(unitId,db),spans};
}
function latestMeasurement(id,db,field){const items=(db.unitMeasurements||[]).filter(x=>x.unitId===id&&(field?num(x[field])!==null:true));return items.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||Number(b.odo??0)-Number(a.odo??0)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))[0]||null;}
function unitAlerts(tireData,{today}={}){const data=normalize(tireData),cfg={dotReviewYears:6,summerTreadWarnMm:3,winterTreadWarnMm:4,...tireData?.config};today=today||(M?.localDay?.()||new Date().toISOString().slice(0,10));const alerts=[];
 for(const tire of data.units){if(tire.state==='disposed')continue;
  const set=tireData?.sets?.find(s=>s.id===tire.setId);
  const start=M?.dotStart(tire.dotWeek,tire.dotYear);
  if(start){const d=new Date(start+'T12:00:00Z');d.setUTCFullYear(d.getUTCFullYear()+Number(cfg.dotReviewYears));alerts.push({id:`tires-unit-dot-${tire.id}`,title:`DOT yaş kontrolü · ${tire.label} (${tire.dotWeek}/${tire.dotYear})`,date:d.toISOString().slice(0,10),source:'tires'});}
  const m=latestMeasurement(tire.id,data,'treadMm'),threshold=Number(set?.season==='winter'?cfg.winterTreadWarnMm:cfg.summerTreadWarnMm);
  if(m&&num(m.treadMm)!==null&&num(m.treadMm)<=threshold)alerts.push({id:`tires-unit-tread-${tire.id}`,title:`Diş derinliği kontrolü · ${tire.label} (${Number(m.treadMm).toLocaleString('tr-TR')} mm)`,date:today,source:'tires'});
 }
 return alerts;
}
function consistency(db){const issues=[],data=normalize(db);const seen=new Set();
 for(const u of data.units){if(!db.sets?.some(s=>s.id===u.setId))issues.push(`Lastik ${u.label||u.id}: set bağlantısı bulunamadı.`);if(seen.has(u.id))issues.push(`Mükerrer fiziksel lastik kimliği: ${u.id}`);seen.add(u.id);}
 for(const p of data.positions){for(const error of placementErrors(p,{...db,...data}))issues.push(`${p.date||'Tarihsiz'} konum kaydı: ${error}`);}
 for(const m of data.unitMeasurements)if(!data.units.some(x=>x.id===m.unitId))issues.push(`Ölçüm ${m.id||'?'}: fiziksel lastik bulunamadı.`);
 const last=latestPlacement(data);if(last)for(const pos of POSITION_KEYS){const id=last.placements[pos];if(!id)continue;const tire=data.units.find(x=>x.id===id);if(tire?.state==='disposed')issues.push(`${tire.label}: elden çıkarılmış ama araçta takılı görünüyor.`);}
 return [...new Set(issues)];
}
return {POSITIONS,POSITION_KEYS,blankPositions,normalizedPositions,normalize,unitErrors,placementErrors,measurementErrors,orderedPositions,latestPlacement,tirePosition,physicalMileage,latestMeasurement,unitAlerts,consistency};
});
