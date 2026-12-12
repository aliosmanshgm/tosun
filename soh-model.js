/* v0.9.5: SOH evidence classification and capacity sensitivity, not a diagnostic. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.T10XSohModel=api;
})(typeof window!=='undefined'?window:undefined,function(){
  const num=v=>(v===null||v===undefined||v==='')?null:(Number.isFinite(Number(v))?Number(v):null);
  const isPercent=v=>num(v)!==null&&num(v)>=0&&num(v)<=100;
  const illustrativeLoss={AC:{min:5,max:15},DC:{min:2,max:12}};
  function compute(input={}){
    const method=input.method||'meter';
    if(method==='bms'){
      const soh=num(input.measuredSoh);
      if(soh===null||soh<=0||soh>120)return{valid:false,error:'BMS/servis SOH değerini girin (0–120%).'};
      return{valid:true,method,soh,sohRange:{min:soh,max:soh},level:'verified',basis:'BMS/servis tarafından raporlanan değer; araç verisi uygulama tarafından doğrulanmaz.'};
    }
    const start=num(input.startSoc),end=num(input.endSoc);
    if(!isPercent(start)||!isPercent(end)||!(end>start))return{valid:false,error:'Bitiş SOC başlangıçtan yüksek ve 0–100 aralığında olmalı.'};
    const delta=(end-start)/100;
    const ref=num(input.usableReference);
    if(ref!==null&&!(ref>0&&ref<=150))return{valid:false,error:'Referans kullanılabilir kapasite geçersiz.'};
    let capMin,capMax,netMin,netMax,lossRange=null,level,basis;
    if(method==='net'){
      const net=num(input.netEnergy);
      if(!(net>0))return{valid:false,error:'Gerçekten ölçülmüş net batarya enerjisi gerekli.'};
      netMin=netMax=net;capMin=capMax=net/delta;level=ref!==null?'measured-capacity':'net-no-reference';
      basis='Net batarya enerjisi ölçümü; SOC yüzdesi ve referans kapasite sınırlamaları devam eder.';
    }else if(method==='meter'){
      const meter=num(input.meterEnergy),type=input.type;
      if(!(meter>0))return{valid:false,error:'İstasyon/sayaç enerji değerini girin.'};
      if(!illustrativeLoss[type])return{valid:false,error:'AC veya DC şarj türünü seçin.'};
      const measuredLoss=num(input.measuredLoss);
      if(measuredLoss!==null&&(measuredLoss<0||measuredLoss>30))return{valid:false,error:'Ölçülmüş kayıp 0–30% aralığında olmalı.'};
      // The defaults are illustrative sensitivity hypotheses, not measured losses or calibrated CI bounds.
      lossRange=measuredLoss!==null?{min:measuredLoss,max:measuredLoss,kind:'measured'}:{...illustrativeLoss[type],kind:'illustrative'};
      netMin=meter*(1-lossRange.max/100);netMax=meter*(1-lossRange.min/100);
      capMin=netMin/delta;capMax=netMax/delta;
      level=measuredLoss!==null&&ref!==null?'meter-with-measured-loss':'scenario';
      basis=measuredLoss!==null?'Girilen ölçülmüş kayıp üzerinden hesaplanmış saha kapasite kestirimi.':'Şarj kaybı bilinmediğinden yalnızca varsayımsal duyarlılık senaryosu. SOH ölçümü değildir.';
    }else return{valid:false,error:'Bilinmeyen SOH test yöntemi.'};
    const sohRange=ref!==null?{min:capMin/ref*100,max:capMax/ref*100}:null;
    const representativeSoh=sohRange&&Math.abs(sohRange.max-sohRange.min)<0.00001?sohRange.min:null;
    return{valid:true,method,level,basis,deltaSoc:end-start,netRange:{min:netMin,max:netMax},capacityRange:{min:capMin,max:capMax},referenceCapacity:ref,sohRange,soh:representativeSoh,lossRange};
  }
  function normalizedRecord(x={}){
    // Legacy records carried an assumed 8%/4% loss and a synthetic SOH. Preserve for audit only.
    if(!x.method)return{...x,method:'legacy',evidence:'legacy-assumption'};
    return x;
  }
  function evidence(tests=[],at=new Date(Date.now()+10800000).toISOString().slice(0,10)){
const num=v=>['string','number'].includes(typeof v)&&String(v).trim()&&Number.isFinite(+v)?+v:null;
const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;

 const days=new Map(),net=[];
 let skipped=0,scenarios=0;
 for(const t of tests||[]){
  if(!t||!valid(t.date)||t.date>at){skipped++;continue}
  if(!['bms','net'].includes(t.method)){scenarios++;continue}
  const value=num(t.method==='bms'?t.measuredSoh??t.soh:t.soh);
  if(!(value>0&&value<=120)||t.method==='net'&&!(num(t.referenceCapacity)>0)){skipped++;continue}
  const point={date:t.date,value,odo:num(t.odo)};
  if(t.method==='net'){net.push(point);continue}
  const prior=days.get(t.date);
  if(prior===null||prior&&(prior.value!==value||prior.odo!==point.odo))days.set(t.date,null);
  else days.set(t.date,point);
 }
 const byDate=(a,b)=>a.date.localeCompare(b.date);
 const points=[...days.values()].filter(Boolean).sort(byDate),first=points[0],last=points.at(-1);
return {points,first,last,conflicts:days.size-points.length,net:net.sort(byDate).at(-1),skipped,scenarios};
  }
  function reference(tests=[],at){
    const {last,points,net}=evidence(tests,at);
    if(last)return{soh:last.value,mode:'Son girilen BMS/servis SOH değeri (kullanıcı beyanı)',date:last.date,count:points.length,method:'bms'};
    if(net)return{soh:net.value,mode:'Net enerji ve referansla hesaplanan saha kestirimi',date:net.date,count:tests.filter(t=>t?.method==='net'&&t.date<=net.date&&num(t.soh)>0&&num(t.soh)<=120&&num(t.referenceCapacity)>0).length,method:'net'};
    return null;
  }
  return{compute,evidence,reference,normalizedRecord,illustrativeLoss};
});
