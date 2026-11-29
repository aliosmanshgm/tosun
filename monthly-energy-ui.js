/* Monthly energy report UI: runs inside Analytics panel; read-only on app data. */
(function(){
  const $=id=>document.getElementById(id);
  const fmt=(n,d=1)=>n===null||n===undefined||!Number.isFinite(Number(n))?'—':Number(n).toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
  const fmtMonth=month=>{const [year,m]=month.split('-').map(Number);return new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,m-1,15)));};
  const dateInIstanbul=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'});
  function isoToday(){const parts=dateInIstanbul.formatToParts(new Date());const byType=Object.fromEntries(parts.map(p=>[p.type,p.value]));return `${byType.year}-${byType.month}-${byType.day}`;}
  function defaultFrom(to){const year=Number(to.slice(0,4)),month=Number(to.slice(5,7));let m=month-11,y=year;while(m<=0){m+=12;y--;}return `${y}-${String(m).padStart(2,'0')}-01`;}
  function settings(){const d=window.T10XApp?.getData();return d||{};}
  function report(){const db=settings();return window.TOSUNMonthlyEnergy.report({
    from:$('monthlyEnergyFrom').value,to:$('monthlyEnergyTo').value,
    trips:db.trips||[],driveSessions:db.driveSessions||[],charges:db.charges||[],socSnapshots:db.socSnapshots||[],
    capacity:db.settings?.batteryUsableCapacity||db.settings?.referenceCapacity||88.5,rangeApi:window.T10XRange
  });}
  const displaySource=row=>row.method==='reported'?'Sürüş kaydı':row.method==='soc-estimate'?'SOC tahmini':'Veri yok';
  const rowColor=row=>row.method==='reported'?'good':row.method==='soc-estimate'?'warn':'neutral';
  function render(){
    if(!$('monthlyEnergyFrom')||!window.TOSUNMonthlyEnergy)return;
    const r=report();
    const notice=$('monthlyEnergyMessage'),summary=$('monthlyEnergySummary'),table=$('monthlyEnergyRows'),bars=$('monthlyEnergyBars');
    if(r.error){notice.textContent=r.error;notice.className='monthly-energy-message warn';summary.innerHTML='';table.innerHTML='';bars.innerHTML='';$('monthlyEnergyExport').disabled=true;return;}
    $('monthlyEnergyExport').disabled=false;
    notice.className='monthly-energy-message muted';
    notice.textContent='Sürüş enerjisi = kayıtlı mesafe × sürüş tüketimi; SOC tahmini ≈ SOC düşüşü × ayarlı kapasite. Şarj kWh, istasyonda ölçülen enerjidir; eksik kayıt varsa ≥ işareti bilinen toplamın alt sınırını gösterir. Ayrı yöntemleri toplamayın; tarih aralığının yalnızca kayıtlı kısmı hesaplanır.';
    const t=r.totals;
    const card=(name,value,info)=>`<div class="monthly-energy-kpi"><div class="muted">${name}</div><strong>${value}</strong><small>${info}</small></div>`;
    summary.innerHTML=[
      card('Kayıtlı sürüş enerjisi',t.reportedKm?fmt(t.reportedKwh,1)+' kWh':'—',`${fmt(t.reportedKm,0)} km · ${t.reportedCount} sürüş`),
      card('Mesafe ağırlıklı tüketim',t.reportedPer100!=null?fmt(t.reportedPer100,1)+' kWh/100 km':'—','Yalnızca tüketimi girilmiş sürüşler'),
      card('SOC temelli enerji · ayrı tahmin',t.socKm?`≈ ${fmt(t.socKwh,1)} kWh`:'—',`${fmt(t.socKm,0)} km · nominal/ayarlı kapasite`),
      card('İstasyondan alınan enerji',t.chargeCount>t.chargeMissingKwh?(t.chargeMissingKwh?'≥ ':'')+fmt(t.chargeKwh,1)+' kWh':'—',`${t.chargeCount} oturum · ${t.chargeMissingKwh} eksik kWh`),
      card('Şarj için ödenen',t.chargeCostCount?(t.chargeMissingCost?'≥ ':'')+fmt(t.chargeCost,2)+' ₺':'—',`${t.chargeCostCount} maliyetli / ${t.chargeCount} oturum`)
    ].join('');
    const active=r.rows.filter(x=>x.displayKwh!==null||x.chargeCount>0);
    const mx=Math.max(1,...active.map(x=>Math.max(x.displayKwh||0,x.chargeKwh)));
    bars.innerHTML=active.length?active.map(x=>{
      const bar=(value,cls)=>`<div class="monthly-energy-track"><div class="monthly-energy-fill ${cls}" style="width:${Math.min(100,value/mx*100).toFixed(1)}%"></div></div>`;
      return `<div class="monthly-energy-bar-row"><strong>${fmtMonth(x.month)}</strong><div class="monthly-energy-bar-group"><span>Sürüş ${x.method==='soc-estimate'?'≈ ':''}${fmt(x.displayKwh,1)} kWh</span>${bar(x.displayKwh||0,x.method==='soc-estimate'?'estimated':'driving')}
        <span>Şarj ${x.chargeCount>x.chargeMissingKwh?(x.chargeMissingKwh?'≥ ':'')+fmt(x.chargeKwh,1)+' kWh':'—'}</span>${bar(x.chargeKwh,'charging')}</div></div>`;
    }).join(''):'<p class="muted">Seçilen dönemde şarj veya hesaplanabilir sürüş kaydı yok.</p>';
    table.innerHTML=r.rows.map(x=>`<tr><td>${fmtMonth(x.month)}${x.partial?' <span class="muted">(kısmi)</span>':''}</td><td>${x.displayKm===null?'—':fmt(x.displayKm,0)}</td><td>${x.displayKwh===null?'—':(x.method==='soc-estimate'?'≈ ':'')+fmt(x.displayKwh,1)}</td><td>${x.consumptionPer100===null?'—':(x.method==='soc-estimate'?'≈ ':'')+fmt(x.consumptionPer100,1)}</td><td><span class="badge ${rowColor(x)}">${displaySource(x)}</span></td><td>${x.socKm?`≈ ${fmt(x.socKwh,1)}`:'—'}</td><td>${x.chargeCount>x.chargeMissingKwh?(x.chargeMissingKwh?'≥ ':'')+fmt(x.chargeKwh,1):'—'}</td><td>${x.chargeCostCount?(x.chargeMissingCost?'≥ ':'')+fmt(x.chargeCost,2):'—'}</td><td>${x.chargeCount?`${x.chargeCount} şarj${x.chargeMissingKwh?' · '+x.chargeMissingKwh+' eksik kWh':''}`:'—'}${x.excludedTrips?` · ${x.excludedTrips} uygun olmayan sürüş`:''}</td></tr>`).join('');
    $('monthlyEnergyFootnote').textContent='Not: Veri olmayan aylar 0 kWh değildir. “Sürüş kaydı” enerji hesabı araçtaki tüketim sayacından girilen değere dayanır. “SOC tahmini”, kapasite varsayımı içerir ve aynı sürüşler için mükerrer olabileceğinden raporda alternatif yöntem olarak kullanılır. Ay sınırını aşan SOC aralıkları aylara keyfî bölünmez.';
  }
  function escapeCsv(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
  function exportCsv(){
    const r=report();if(r.error)return;
    const headings=['Ay','Kısmi ay','Kayıtlı sürüş km','Kayıtlı sürüş enerji kWh (hesap)','Sürüş ortalama kWh/100','SOC tahmin km','SOC tahmin kWh','SOC tahmin kWh/100','Gösterilen yöntem','Şarj istasyon kWh','Şarj sayısı','Eksik şarj kWh sayısı','Şarj bedeli TL','Maliyeti bilinen şarj sayısı'];
    const data=r.rows.map(x=>[x.month,x.partial?'Evet':'Hayır',x.reportedKm||'',x.reportedKm?x.reportedKwh.toFixed(3):'',x.reportedPer100??'',x.socKm||'',x.socKm?x.socKwh.toFixed(3):'',x.socPer100??'',displaySource(x),x.chargeCount?x.chargeKwh.toFixed(3):'',x.chargeCount,x.chargeMissingKwh,x.chargeCostCount?x.chargeCost.toFixed(2):'',x.chargeCostCount]);
    const contents='\uFEFF'+[headings,...data].map(row=>row.map(escapeCsv).join(';')).join('\r\n');
    const blob=new Blob([contents],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=`TOSUN_aylik_enerji_${r.from}_${r.to}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function init(){
    const from=$('monthlyEnergyFrom'),to=$('monthlyEnergyTo');if(!from||!to)return;
    const today=isoToday();to.value=today;from.value=defaultFrom(today);
    $('monthlyEnergyForm').addEventListener('submit',e=>{e.preventDefault();render();});
    $('monthlyEnergyExport').addEventListener('click',exportCsv);
    window.TOSUNMonthlyEnergyUI={render};render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
