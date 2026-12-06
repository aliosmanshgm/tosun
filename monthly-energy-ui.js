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
    capacity:db.settings?.batteryUsableCapacity||db.settings?.referenceCapacity||88.5,rangeApi:window.T10XRange,db
  });}
  const displaySource=row=>row.method==='reported'?(row.counterCount?(row.reportedCount===row.counterCount?'Sayaç aralığı':'Sürüş + sayaç'):'Sürüş kaydı'):row.method==='soc-estimate'?'SOC tahmini':'Veri yok';
  const rowColor=row=>row.method==='reported'?'good':row.method==='soc-estimate'?'warn':'neutral';
  function render(){
    if(!$('monthlyEnergyFrom')||!window.TOSUNMonthlyEnergy)return;
    const r=report();
    const notice=$('monthlyEnergyMessage'),summary=$('monthlyEnergySummary'),table=$('monthlyEnergyRows'),bars=$('monthlyEnergyBars');
    if(r.error){renderCycles(r);notice.textContent=r.error;notice.className='monthly-energy-message warn';summary.innerHTML='';table.innerHTML='';bars.innerHTML='';$('monthlyEnergyExport').disabled=true;return;}
    $('monthlyEnergyExport').disabled=false;
    notice.className='monthly-energy-message muted';
    notice.textContent='Sürüş enerjisi = kayıtlı sürüş ve teyitli bağımsız sayaç aralıkları; SOC tahmini ≈ SOC düşüşü × ayarlı kapasite. Şarj kWh, istasyonda ölçülen enerjidir; eksik kayıt varsa ≥ işareti bilinen toplamın alt sınırını gösterir. Ayrı yöntemleri toplamayın; tarih aralığının yalnızca kayıtlı kısmı hesaplanır.';
    const t=r.totals;
    const card=(name,value,info)=>`<div class="monthly-energy-kpi"><div class="muted">${name}</div><strong>${value}</strong><small>${info}</small></div>`;
    summary.innerHTML=[
      card('Kayıtlı sürüş enerjisi',t.reportedKm?fmt(t.reportedKwh,1)+' kWh':'—',`${fmt(t.reportedKm,0)} km · ${t.reportedCount} aralık · ${fmt(t.counterKm,0)} km sayaç`),
      card('Mesafe ağırlıklı tüketim',t.reportedPer100!=null?fmt(t.reportedPer100,1)+' kWh/100 km':'—','Bağımsız aralıklar · mesafe ağırlıklı'),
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
    $('monthlyEnergyFootnote').textContent='Not: Veri olmayan aylar 0 kWh değildir. “Sürüş kaydı” enerji hesabı araçtaki tüketim sayacından girilen değere dayanır. “SOC tahmini”, kapasite varsayımı içerir ve aynı sürüşler için mükerrer olabileceğinden raporda alternatif yöntem olarak kullanılır. Ay sınırını aşan aralıklar aylara keyfî bölünmez. Dönem toplamına dahil, aylara ayrılmayan: '+(r.period?fmt(r.period.trend.crossMonth.km,0):'0')+' km.';
    renderCycles(r);
  }
  const cycleLocked=()=>document.body.classList.contains('auth-locked')||$('appShell')?.hidden;
  function table(host,headers,rows){const el=$(host);if(!el)return;el.replaceChildren();if(!rows.length){const p=document.createElement('p');p.className='muted';p.textContent='Uygun kayıt yok.';el.append(p);return;}const t=document.createElement('table');t.className='monthly-energy-table';const tr=(xs,tag)=>{const r=document.createElement('tr');for(const x of xs){const c=document.createElement(tag);c.textContent=String(x??'—');r.append(c);}return r;};const h=document.createElement('thead');h.append(tr(headers,'th'));const b=document.createElement('tbody');for(const row of rows)b.append(tr(row,'td'));t.append(h,b);el.append(t);}
  const dateTime=t=>Number.isFinite(t)?new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}).format(new Date(t)):'—';
  const ambientName={cold:'Soğuk (<10 °C)',mild:'Ilıman (10–30 °C)',hot:'Sıcak (>30 °C)',unknown:'Bilinmiyor'};
  const cycleNames={closed:'Kapandı (önceki sayaç)',partial:'Kısmi / kapanış teyidi yok',open:'Açık çevrim',conflict:'Tutarsız sayaç',boundary:'Şarj sınırı eksik', 'no-data':'Sayaç verisi yok'};
  const sourceNames={trip:'Ayrıntılı sürüş',drive:'Sürüş oturumu',counter:'Sayaç farkı'};
  function clearCycles(){for(const id of ['cycleStatus','cycleSummary','cycleRows','cycleIntervals','cycleGroups'])$(id)?.replaceChildren();if($('cycleConfirm'))$('cycleConfirm').checked=false;if($('cycleConfirmFrom'))$('cycleConfirmFrom').value='';if($('cycleExport'))$('cycleExport').disabled=true;}
  function renderCycles(r){if(!$('cycleConfirm'))return;if(cycleLocked()){clearCycles();return;}const db=settings();$('cycleConfirm').checked=db.settings?.consumptionCounterConfirmed===true;$('cycleConfirmFrom').value=db.settings?.consumptionCounterFrom||'';$('cycleConfirmFrom').max=isoToday();
    const e=r.evidence,p=r.period;if(r.error||!e||!p){clearCycles();$('cycleConfirm').checked=db.settings?.consumptionCounterConfirmed===true;$('cycleConfirmFrom').value=db.settings?.consumptionCounterFrom||'';$('cycleStatus').textContent=r.error||'Ortak analiz bileşeni hazır değil.';return;}
    const q=e.counter.reasons,all=e.counter.cycleDetails.filter(c=>c.startDay<=r.to&&((c.nextStart!==null?window.TOSUNMonthlyEnergy.localDate(new Date(c.nextStart).toISOString()):c.status==='open'?r.to:c.end!==null?window.TOSUNMonthlyEnergy.localDate(new Date(c.end).toISOString()):c.startDay)>=r.from));
    $('cycleStatus').textContent=`${r.from} – ${r.to}. ${e.counter.confirmed?'Sayaç teyidi açık · '+(e.counter.confirmedFrom||'sahiplik başlangıcı')+'.':'Sayaç teyidi kapalı; yalnız bağımsız sürüşler.'} Dönem: ${p.combined.count} bağımsız aralık, ${fmt(p.counter.km,0)} km sayaç. Sınır aşımı nedeniyle ayrılan ${fmt(p.excluded.km,0)} km. Tüm geçmiş (rapor bitimine kadar) sayaç denetimi: ${e.counter.total} okuma; belirsiz şarj ${q.anchor}, tutarsız ${q.conflict}, çakışan ${q.overlap}, kısa ${q.short}, mükerrer ${q.duplicate}, geçersiz ${q.invalid}, dönem dışı ${q.outside}.`;
    const card=(name,v,info)=>{const d=document.createElement('div');d.className='monthly-energy-kpi';for(const [tag,txt] of [['div',name],['strong',v],['small',info]]){const x=document.createElement(tag);x.textContent=txt;d.append(x);}return d;};
    $('cycleSummary').replaceChildren(card('Bağımsız tüketim',p.combined.rate===null?'—':fmt(p.combined.rate,2)+' kWh/100 km',`${fmt(p.combined.km,0)} km · ${p.combined.count} aralık`),card('Sayaç farkı',p.counter.rate===null?'—':fmt(p.counter.rate,2)+' kWh/100 km',`${fmt(p.counter.km,0)} km · ${p.counter.count} aralık`),card('Kayıtlı enerji',p.combined.km?fmt(p.combined.kwh,2)+' kWh':'—','Sürüş ve sayaç, çakışmalar hariç'),card('Çevrim kapsamı',`${all.filter(c=>c.status==='closed').length}/${all.length}`,'Açıkça kapanan / listelenen çevrim'));
    table('cycleRows',['Şarj bitişi / başlangıç km','Sonraki şarj / beklenen km','Gözlenen km','Sayaç kWh','kWh/100 km','SOC farkı tahmini kWh','Sonraki istasyon kWh','Durum'],all.slice(-60).reverse().map(c=>[`${dateTime(c.start)} · ${fmt(c.startOdo,0)}`,`${dateTime(c.nextStart)} · ${fmt(c.expectedKm,0)} km`,c.observedKm?`${fmt(c.observedKm,0)} km`:'—',fmt(c.energy,2),fmt(c.rate,2),fmt(c.socKwh,2),fmt(c.nextChargeKwh,2),`${cycleNames[c.status]}${c.overlapCount?' · '+c.overlapCount+' örtüşen aralık':''}`]));
    table('cycleIntervals',['Başlangıç – bitiş','Km sınırları','Mesafe','Hesaplanan kWh','kWh/100 km','Kaynak','Dış hava*'],p.rows.slice().sort((a,b)=>a.day.localeCompare(b.day)||(a.end??0)-(b.end??0)).slice(-100).reverse().map(x=>[x.start===null?x.day:dateTime(x.start)+' – '+dateTime(x.end),x.lo===null?'—':fmt(x.lo,0)+' → '+fmt(x.hi,0),fmt(x.km,0),fmt(x.km*x.rate/100,2),fmt(x.rate,2),sourceNames[x.source],fmt(x.source==='counter'?x.ambient:x.temp,1)]));
    const host=$('cycleGroups');host.replaceChildren();const stat=(label,rows)=>{const h=document.createElement('h4');h.textContent=label;const d=document.createElement('div');d.className='monthly-energy-table-wrap';host.append(h,d);d.id='cycleGroup'+host.children.length;table(d.id,['Dönem / grup','Aralık','Km','kWh','kWh/100 km'],rows.map(x=>[ambientName[x.key]||x.key,x.count,fmt(x.km,0),fmt(x.kwh,2),fmt(x.rate,2)]));};
    stat('Günlük (tam gün içine düşen son 90 gün)',p.daily.slice(-90));stat('Yıllık',p.yearly);stat('Mevsimsel (kış: Aralık–Şubat)',p.seasonal);stat('Dış ortam sıcaklığı*',p.temperature);const note=document.createElement('p');note.className='muted';note.textContent='* Sayaç aralığında sıcaklık yalnız iki uçta gerçek eşzamanlı ölçüm, en çok 24 saat ve aynı sıcaklık bandı varsa uçların ortalaması olarak gösterilir; sürüş boyunca ölçülmüş ortalama veya batarya sıcaklığı değildir. Kişisel EV sıcaklık kalibrasyonu için mevcut kurallar korunur. Gün, ay, yıl ve mevsim sınırlarını geçen aralıklar ilgili gruba paylaştırılmaz. Çevrim tablosu, dönemle örtüşen çevrimin tamamını (rapor sonuna kadar) gösterir; çakışan çevrim enerjileri bağımsız toplamla toplanmaz.';host.append(note);
    $('cycleExport').disabled=!p.rows.length;
  }
  function exportIntervals(){if(cycleLocked())return;const r=report();if(r.error||!r.period?.rows.length)return;const head=['Başlangıç','Bitiş','Başlangıç km','Bitiş km','Mesafe km','Hesaplanan kWh','kWh/100 km','Kaynak','Dış ortam uç ortalaması / kayıt °C'];const rows=r.period.rows.map(x=>[x.start===null?x.startDay:dateTime(x.start),x.end===null?x.day:dateTime(x.end),x.lo,x.hi,x.km,(x.km*x.rate/100).toFixed(4),x.rate.toFixed(3),sourceNames[x.source],x.source==='counter'?x.ambient:x.temp]);downloadCsv('TOSUN_bagimsiz_tuketim_'+r.from+'_'+r.to+'.csv',head,rows);}
  function downloadCsv(name,head,rows){const contents='\uFEFF'+[head,...rows].map(row=>row.map(escapeCsv).join(';')).join('\r\n');const blob=new Blob([contents],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function escapeCsv(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
  function exportCsv(){
    const r=report();if(r.error)return;
    const headings=['Ay','Kısmi ay','Kayıtlı sürüş km','Kayıtlı sürüş enerji kWh (hesap)','Sürüş ortalama kWh/100','SOC tahmin km','SOC tahmin kWh','SOC tahmin kWh/100','Gösterilen yöntem','Şarj istasyon kWh','Şarj sayısı','Eksik şarj kWh sayısı','Şarj bedeli TL','Maliyeti bilinen şarj sayısı','Sayaç km','Sayaç enerji kWh','Sayaç aralık sayısı'];
    const data=r.rows.map(x=>[x.month,x.partial?'Evet':'Hayır',x.reportedKm||'',x.reportedKm?x.reportedKwh.toFixed(3):'',x.reportedPer100??'',x.socKm||'',x.socKm?x.socKwh.toFixed(3):'',x.socPer100??'',displaySource(x),x.chargeCount?x.chargeKwh.toFixed(3):'',x.chargeCount,x.chargeMissingKwh,x.chargeCostCount?x.chargeCost.toFixed(2):'',x.chargeCostCount,x.counterKm||'',x.counterKm?x.counterKwh.toFixed(3):'',x.counterCount]);
    const contents='\uFEFF'+[headings,...data].map(row=>row.map(escapeCsv).join(';')).join('\r\n');
    const blob=new Blob([contents],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=`TOSUN_aylik_enerji_${r.from}_${r.to}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function init(){
    const from=$('monthlyEnergyFrom'),to=$('monthlyEnergyTo');if(!from||!to)return;
    const today=isoToday();to.value=today;from.value=defaultFrom(today);
    $('monthlyEnergyForm').addEventListener('submit',e=>{e.preventDefault();render();});
    $('monthlyEnergyExport').addEventListener('click',exportCsv);
    $('cycleConfirmFrom')?.addEventListener('change',()=>{if(cycleLocked())return;const from=$('cycleConfirmFrom').value;if(from&&from>isoToday()){render();return;}window.T10XApp?.updateData(d=>{d.settings.consumptionCounterFrom=from;d.settings.consumptionCounterConfirmed=false;});render();});
    $('cycleRefresh')?.addEventListener('click',render);$('cycleExport')?.addEventListener('click',exportIntervals);$('cycleConfirm')?.addEventListener('change',()=>{if(cycleLocked())return;const checked=$('cycleConfirm').checked;window.T10XApp?.updateData(d=>{d.settings.consumptionCounterConfirmed=checked;});render();});
    const shell=$('appShell');if(shell)new MutationObserver(()=>{if(cycleLocked())clearCycles();else render();}).observe(shell,{attributes:true,attributeFilter:['hidden']});
    window.TOSUNMonthlyEnergyUI={render};render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
