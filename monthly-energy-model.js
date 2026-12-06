/* TOSUN v0.20.1 — Monthly energy analysis. No fabricated monthly driving totals.
   Driving energy from trip-meter consumption is *calculated* (km * kWh/100km),
   SOC energy is a separate nominal/usable-capacity estimate, and charger kWh
   is measured station-side energy. These are never combined into one total. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TOSUNMonthlyEnergy=api;
})(typeof window!=='undefined'?window:undefined,function(){
  const num=v=>(v===null||v===undefined||v===''||!Number.isFinite(Number(v)))?null:Number(v);
  function localDate(value){
    if(typeof value!=='string'||!value.trim())return null;
    const txt=value.trim();
    const m=txt.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if(!m)return null;
    const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);
    const check=new Date(Date.UTC(y,mo-1,d));
    if(check.getUTCFullYear()!==y||check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)return null;
    if(/[zZ]$|[+-]\d\d:\d\d$/.test(txt)&&txt.includes('T')){
      const ms=Date.parse(txt);
      if(!Number.isFinite(ms))return null;
      const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms));
      const obj=Object.fromEntries(parts.map(p=>[p.type,p.value]));
      return `${obj.year}-${obj.month}-${obj.day}`;
    }
    return `${m[1]}-${m[2]}-${m[3]}`;
  }
  function allMonths(from,to){
    const first=localDate(from),last=localDate(to);
    if(!first||!last||first>last)return null;
    const out=[];
    let y=+first.slice(0,4),m=+first.slice(5,7);
    const eY=+last.slice(0,4),eM=+last.slice(5,7);
    while(y<eY||(y===eY&&m<=eM)){
      out.push(`${y}-${String(m).padStart(2,'0')}`);
      if(out.length>120)return null;
      m++;if(m===13){y++;m=1;}
    }
    return out;
  }
  function report({from,to,trips=[],driveSessions=[],charges=[],socSnapshots=[],capacity=88.5,rangeApi=null,db=null,asOf=Date.now()}={}){
    const keys=allMonths(from,to);
    if(!keys)return {error:'Geçerli bir başlangıç/bitiş tarihi ve en çok 120 aylık aralık seçin.',rows:[],totals:null};
    const start=localDate(from),end=localDate(to);
    const rows=keys.map(month=>({month,
      reportedKm:0,reportedKwh:0,reportedCount:0,counterKm:0,counterKwh:0,counterCount:0,
      socKm:0,socKwh:0,socCount:0,socDrops:0,
      chargeKwh:0,chargeCount:0,chargeMissingKwh:0,chargeCost:0,chargeCostCount:0,chargeMissingCost:0,
      excludedTrips:0,estimatedSource:'none',consumptionPer100:null,method:'none',displayKwh:null,displayKm:null,
      partial:month===start.slice(0,7)&&start.slice(8)!=='01'||month===end.slice(0,7)&&end!==lastDayOfMonth(end)}));
    const lookup=Object.fromEntries(rows.map(x=>[x.month,x]));
    const inside=date=>Boolean(date&&date>=start&&date<=end);
    const personal=globalThis.TOSUNPersonalModel||(typeof module==='object'&&module.exports?require('./ev-personal-model'):null);
    const evidence=db&&personal?personal.evidence(db,Math.min(+new Date(asOf),Date.parse(end+'T23:59:59.999+03:00'))):null;
    const period=evidence?personal.periodEvidence(evidence,start,end):null;
    if(period){
      for(const x of period.rows){const r=lookup[x.day.slice(0,7)];if(x.startDay.slice(0,7)!==x.day.slice(0,7))continue;
        r.reportedKm+=x.km;r.reportedKwh+=x.km*x.rate/100;r.reportedCount++;
        if(x.source==='counter'){r.counterKm+=x.km;r.counterKwh+=x.km*x.rate/100;r.counterCount++;}
      }
    }else{
    const linked=new Set((trips||[]).filter(t=>t.linkedDriveId).map(t=>String(t.linkedDriveId)));
    const seenTrips=new Set();
    for(const t of trips||[]){
      const day=localDate(t.date),r=day&&inside(day)?lookup[day.slice(0,7)]:null;
      if(!r)continue;
      const id=String(t.id||'');if(id&&seenTrips.has(id))continue;if(id)seenTrips.add(id);
      const km=num(t.distance),rate=num(t.consumption);
      if(!(km>0&&km<=2000&&rate>=5&&rate<=60)){r.excludedTrips++;continue;}
      r.reportedKm+=km;r.reportedKwh+=km*rate/100;r.reportedCount++;
    }
    for(const d of driveSessions||[]){
      if(!d.complete||linked.has(String(d.id)))continue;
      const day=localDate(d.endAt),startDay=localDate(d.startAt),r=day&&inside(day)?lookup[day.slice(0,7)]:null;
      if(!r)continue;
      const km=num(d.distance),rate=num(d.consumption);
      // A journey spanning month / selection boundaries cannot be allocated accurately.
      if(!startDay||!inside(startDay)||startDay.slice(0,7)!==day.slice(0,7)||!(km>0&&km<=2000&&rate>=5&&rate<=60)){
        r.excludedTrips++;continue;
      }
      r.reportedKm+=km;r.reportedKwh+=km*rate/100;r.reportedCount++;
    }
    }
    for(const c of charges||[]){
      if(c.scope==='previous_owner')continue;
      const day=localDate(c.date),r=day&&inside(day)?lookup[day.slice(0,7)]:null;
      if(!r)continue;
      r.chargeCount++;
      const energy=num(c.energy),cost=num(c.cost);
      if(energy!==null&&energy>0)r.chargeKwh+=energy;else r.chargeMissingKwh++;
      if(cost!==null&&cost>=0){r.chargeCost+=cost;r.chargeCostCount++;}else r.chargeMissingCost++;
    }
    const cap=num(capacity);
    if(rangeApi&&cap!==null&&cap>0&&typeof rangeApi.selectedSocSegments==='function'){
      const chosen=rangeApi.selectedSocSegments({driveSessions,trips,charges,socSnapshots});
      const seen=new Set();
      for(const s of chosen.all||[]){
        const day=localDate(s.observedAt),startDay=localDate(s.startAt);
        const r=day&&inside(day)?lookup[day.slice(0,7)]:null;
        if(!r||!startDay||!inside(startDay)||startDay.slice(0,7)!==day.slice(0,7))continue;
        const km=num(s.km),drop=num(s.drop);
        if(!(km>=30&&drop>=8)||drop>100)continue;
        const id=String(s.id||`${s.startAt}/${s.observedAt}/${km}`);
        if(seen.has(id))continue;seen.add(id);
        r.socKm+=km;r.socDrops+=drop;r.socKwh+=drop/100*cap;r.socCount++;
      }
    }
    for(const r of rows){
      r.reportedPer100=r.reportedKm>0?r.reportedKwh/r.reportedKm*100:null;
      r.socPer100=r.socKm>0?r.socKwh/r.socKm*100:null;
      // Do not sum reported-rate driving and overlapping SOC windows.
      if(r.reportedCount){r.method='reported';r.displayKwh=r.reportedKwh;r.displayKm=r.reportedKm;r.consumptionPer100=r.reportedPer100;}
      else if(r.socCount){r.method='soc-estimate';r.displayKwh=r.socKwh;r.displayKm=r.socKm;r.consumptionPer100=r.socPer100;}
    }
    const sum=key=>rows.reduce((v,r)=>v+r[key],0);
    const totals={reportedKm:sum('reportedKm'),reportedKwh:sum('reportedKwh'),reportedCount:sum('reportedCount'),
      socKm:sum('socKm'),socKwh:sum('socKwh'),socCount:sum('socCount'),
      chargeKwh:sum('chargeKwh'),chargeCount:sum('chargeCount'),chargeMissingKwh:sum('chargeMissingKwh'),
      chargeCost:sum('chargeCost'),chargeCostCount:sum('chargeCostCount'),chargeMissingCost:sum('chargeMissingCost')};
    // Period total includes whole cross-month intervals; monthly rows never allocate them.
    totals.counterKm=sum('counterKm');totals.counterKwh=sum('counterKwh');totals.counterCount=sum('counterCount');
    if(period){totals.reportedKm=period.combined.km;totals.reportedKwh=period.combined.kwh;totals.reportedCount=period.combined.count;totals.counterKm=period.counter.km;totals.counterKwh=period.counter.kwh;totals.counterCount=period.counter.count;}
    totals.reportedPer100=totals.reportedKm>0?100*totals.reportedKwh/totals.reportedKm:null;
    totals.socPer100=totals.socKm>0?100*totals.socKwh/totals.socKm:null;
    return {error:null,from:start,to:end,rows,totals,period,evidence,capacityBasis:cap?'ayarlı/nominal':'none'};
  }
  function lastDayOfMonth(date){
    const y=Number(date.slice(0,4)),m=Number(date.slice(5,7));
    const n=new Date(Date.UTC(y,m,0)).getUTCDate();
    return `${date.slice(0,7)}-${String(n).padStart(2,'0')}`;
  }
  function tripWeightedMonthly(trips=[]){
    const out={};
    for(const t of trips){const d=localDate(t.date),km=num(t.distance),rate=num(t.consumption);if(!d||!(km>0&&rate>=5&&rate<=60))continue;
      const key=d.slice(0,7);out[key]??={km:0,kwh:0};out[key].km+=km;out[key].kwh+=km*rate/100;
    }
    return Object.fromEntries(Object.entries(out).sort().map(([key,s])=>[key,s.kwh*100/s.km]));
  }
  return {localDate,allMonths,report,tripWeightedMonthly};
});
