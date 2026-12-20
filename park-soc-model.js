/* Park observations use recorded timestamps, odometer and SOC only. */
(function (root) {
'use strict';
const node = typeof module === 'object' && module.exports;
const personal = node ? require('./ev-personal-model') : root.TOSUNPersonalModel;
const labels = Object.freeze({
  climate:'Kabin iklimlendirmesi',
  update:'Yazılım güncellemesi',
  auxiliary:'12 V akü desteği',
  standby:'Bekleme',
  other:'Diğer',
});
const cause = key => Object.hasOwn(labels,key) ? key : '';
const number = v => v == null || v === '' || typeof v === 'boolean' || !Number.isFinite(Number(v)) ? null : Number(v);
const day = t => new Date(t+10800000).toISOString().slice(0,10);
const pointKey = point => JSON.stringify([String(point.id??''),personal.exactTime(point.date),number(point.odo)]);

function observations(data,now=Date.now()){
  const settings=data.settings||{};
  const points=(data.socSnapshots||[]).filter(x=>x&&x.scope!=='previous_owner')
    .map(record=>({record,time:personal.exactTime(record.date),odo:number(record.odo),soc:number(record.soc)}))
    .filter(p=>p.time!==null&&p.time<=now&&(!settings.ownershipStartDate||day(p.time)>=settings.ownershipStartDate))
    .sort((a,b)=>a.time-b.time);
  const sessions=(data.driveSessions||[]).filter(x=>x&&x.scope!=='previous_owner'&&x.complete)
    .map(x=>[personal.exactTime(x.startAt),personal.exactTime(x.endAt)])
    .filter(([start,end])=>start!==null&&end!==null&&end>start);
  const activeStart=personal.exactTime(data.activeDrive?.startAt);
  if(activeStart!==null&&activeStart<now)sessions.push([activeStart,now]);
  const charges=personal.chargeEvents(data).map(event=>{
    if(!event.day)return null;
    const midnight=Date.parse(event.day+'T00:00:00+03:00');
    return [event.start??midnight,event.end??midnight+86400000];
  }).filter(Boolean);
  const result=[];
  let prior=null;
  for(let i=0;i<points.length;){
    const current=points[i++];
    let conflict=false;
    while(i<points.length&&points[i].time===current.time){
      const duplicate=points[i++];
      if(duplicate.soc!==current.soc||duplicate.odo!==current.odo)conflict=true;
    }
    if(conflict||current.odo===null||current.odo<Math.max(0,settings.ownershipStartOdo||0)
       ||current.soc===null||current.soc<0||current.soc>100){prior=null;continue;}
    const previous=prior;
    prior=current;
    if(!previous||previous.odo!==current.odo||previous.soc<=current.soc)continue;
    if(charges.some(([start,end])=>start<=current.time&&end>previous.time)
      ||sessions.some(([start,end])=>start<current.time&&end>previous.time))continue;
    const fromKey=pointKey(previous.record),toKey=pointKey(current.record),annotation=current.record.parkSocAnnotation;
    const reason=annotation?.from===fromKey&&annotation?.to===toKey?cause(annotation.cause):'';
    const drop=Math.round((previous.soc-current.soc)*100)/100;
    if(drop<=0)continue;
    result.push({from:previous.time,to:current.time,endDate:current.record.date,fromKey,toKey,
      odo:current.odo,startSoc:previous.soc,endSoc:current.soc,drop,reason,
      label:labels[reason]||'Nedeni bilinmiyor',review:drop>=3||!!reason,
      editable:current.record.id!=null});
  }
  return result;
}

function annotate(data,interval,value){
  const selected=observations(data).find(p=>p.fromKey===interval.fromKey&&p.toKey===interval.toKey);
  if(!selected?.editable||selected.startSoc!==interval.startSoc||selected.endSoc!==interval.endSoc||selected.reason!==interval.reason){
    throw Error('SOC aralığı değişti. Listeyi yenileyip yeniden deneyin.');
  }
  const record=data.socSnapshots.find(r=>r&&pointKey(r)===selected.toKey);
  const reason=cause(value);
  if(reason)record.parkSocAnnotation={from:selected.fromKey,to:selected.toKey,cause:reason};
  else delete record.parkSocAnnotation;
}

function latestSaved(data){
  const s=data.settings||{},soc=number(s.currentSoc);
  const time=personal.exactTime(s.currentSocUpdatedAt);
  if(soc===null||soc<0||soc>100)return null;
  return {soc,time};
}

const api={labels,observations,annotate,latestSaved};
if(node)module.exports=api;
else root.TOSUNParkSoc=api;
})(globalThis);
