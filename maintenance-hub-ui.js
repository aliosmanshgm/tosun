/* v0.26.6 - no writes, no external requests; source records remain authoritative. */
(function(root){'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=(v,d=0)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:d,minimumFractionDigits:d});
const date=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.split('-').reverse().join('.'):'—';
const money=v=>v==null?'Bilinmiyor':number(v,2)+' ₺';
const km=v=>v==null?'Bilinmiyor':number(v)+' km';
const days=v=>v==null?'Bilinmiyor':v<0?number(-v)+' gün geçti':v===0?'Bugün':number(v)+' gün kaldı';
const distance=v=>v==null?'Güncel km gerekli':v<0?km(-v)+' aşıldı':v===0?'Km sınırında':km(v)+' kaldı';
const state={unknown:['Bilgi eksik','neutral'],future:['Henüz başlamadı','neutral'],active:['Kayıtlara göre aktif','good'],soon:['Sınır yaklaşıyor','warn'],expired:['Sınır dolmuş','bad'],setup:['Kurulum gerekli','neutral'],due:['Bakım zamanı geldi','bad'],ok:['Takvimde','good']};
const badge=(key,missing=false)=>{const p=missing&&['active','soon'].includes(key)?['Km doğrulaması gerekli','warn']:state[key]||state.unknown;return `<span class="badge ${p[1]}">${p[0]}</span>`;};
const empty=s=>`<p class="muted">${esc(s)}</p>`;
const cell=s=>`<td>${s}</td>`;
const table=(headers,rows)=>rows.length?`<div class="maintenance-hub-table" tabindex="0" role="region" aria-label="${esc(headers[0])} tablosu"><table><thead><tr>${headers.map(s=>`<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(cell).join('')}</tr>`).join('')}</tbody></table></div>`:'';
const projection=(row,active=true)=>active&&row.kmDate?`${row.kmPast?'Tahmini km eşiği geçmiş: ': 'Tahmini km eşiği: '}${date(row.kmDate)}${row.firstBy==='km'?' · takvimden önce':''}`:'—';
function showAgenda(x,db){
 const panel=document.getElementById('care36');
 if(!panel)return;
 const period=panel.querySelector('select'),list=panel.querySelector('#careRows'),save=panel.querySelector('button');
 function refresh(){
  const rows=root.TOSUNMaintenanceHub.agenda(x,+period.value);
  const future=rows.filter(r=>r.date&&r.date>=x.today);
  list.innerHTML=rows.length?rows.map(r=>{
   const title=r.estimate?(r.days<=0?'Km değerini doğrulayın':'Tahmini km sınırı'):r.date?days(r.days):r.urgent?'Sınıra ulaşıldı':'Takip';
   return '<div class="careLine"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.detail)+'</small></div><div><b>'+esc(title)+'</b><small>'+date(r.date)+'</small></div></div>';
  }).join(''):empty('Seçilen dönemde işlem görünmüyor. Aşağıdaki bakım ve garanti bilgilerini kontrol edin.');
  save.disabled=!future.length;
  save.textContent='Takvime indir ('+future.length+' kayıt · ICS)';
  save.onclick=()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([root.TOSUNMaintenanceHub.calendar(future,x.today)],{type:'text/calendar;charset=utf-8'}));
   a.download='TOSUN-bakim-'+x.today+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
 }
 period.onchange=refresh;refresh();
 const s=root.T10XService.normalize(db.service);
 const visits=s.visits.filter(v=>v.entryDate&&v.entryDate<=x.today).sort((a,b)=>b.entryDate.localeCompare(a.entryDate));
 panel.querySelector('#careHistory').innerHTML='<details><summary>Servis geçmişi ('+visits.length+')</summary>'+table(['Giriş','Servis / km','İşlem','Çıkış'],visits.map(v=>[date(v.entryDate),esc(v.center||'—')+'<small>'+km(v.odo)+'</small>',esc(s.actions.filter(a=>a.visitId===v.id).map(a=>a.description||root.T10XService.ACTION_TYPES[a.type]||'İşlem').join(' · ')||'—'),date(v.exitDate)]))+'</details>';
}
function render(db,currentOdo,today){const host=document.getElementById('maintenanceHubBody');if(!host||!root.TOSUNMaintenanceHub)return;const x=root.TOSUNMaintenanceHub.build(db,{currentOdo,today}),m=x.maintenance,f=x.forecast,c=x.costs;
 const wRows=[...x.warranties,...x.extensions].map(w=>[esc(w.label)+(w.provider?`<small>${esc(w.provider)}</small>`:''),badge(w.state,w.missingKm),`${date(w.endDate)}<small>${w.endDate?days(w.remainingDays):'Tarih sınırı belirtilmedi'}</small>`,`${km(w.maxOdo)}<small>${w.maxOdo==null?'Km sınırı belirtilmedi':distance(w.remainingKm)}</small>`,projection(w,['active','soon'].includes(w.state))]);
 const pRows=x.replacements.map(a=>[date(a.date)+`<small>${a.daysSince==null?'':number(a.daysSince)+' gün önce'}</small>`,esc(a.componentName)+`<small>${esc(a.description||a.issueTitle||'')}</small>`,esc(a.oldPartNo||'—')+' → '+esc(a.newPartNo||'—'),esc(a.center||'—'),km(a.odo)+`<small>${a.kmSince==null?'':km(a.kmSince)+' önce'}</small>`,esc(a.coverageLabel)+`<small>${esc(root.T10XService.DECISIONS[a.decision])}</small>`,money(a.paid)]);
 const claimRows=x.decisions.map(a=>[date(a.date),esc(a.description||a.issueTitle||'İşlem'),esc(a.coverageLabel),esc(root.T10XService.DECISIONS[a.decision]),money(a.cost),money(a.paid)]);
 const stats=[['Açık arıza',x.stats.openIssues],['Planlı / aktif ziyaret',x.stats.openVisits],['Tedarik bekleyen parça',x.workflow.waitingParts],['Beklenen dönüş',x.workflow.pendingFollowUps],['Tekrar eden bileşen',x.recurring.length],['Parça değişimi',x.replacements.length]];
 const previous=document.getElementById('carePeriod')?.value||'90';
 host.innerHTML=`<section id="care36">
 <span class="cockpit-eyebrow">BAKIM VE GARANTİ</span><h3>Yaklaşan işlemler</h3>
 <label>Takvim aralığı<select id="carePeriod"><option value="30">30 gün</option><option value="60">60 gün</option><option value="90">90 gün</option><option value="0">Tüm tarihler</option></select></label>
 <div id="careRows"></div><button class="secondary" type="button"></button>
 <p class="muted">Geciken, tarihsiz ve km uyarı sınırına giren işler de gösterilir. Takvim dosyası bugünden itibaren tarihli satırları içerir. Tahminler kullanımınıza göre değişebilir. Dosya otomatik güncellenmez.</p>
 <div id="careHistory"></div></section><div class="maintenance-hub-stats">${stats.map(([k,v])=>`<div><span>${esc(k)}</span><strong>${number(v)}</strong></div>`).join('')}</div>
 <div class="info-box"><strong>Km eğilimi:</strong> ${f.ready?`${number(f.kmPerDay,1)} km/gün · ${number(f.delta)} km / ${f.span} gün · ${f.count} tarih (${date(f.from)} – ${date(f.to)}). Tahmin yalnızca kayıtlı kullanım temposuna dayanır.`:esc(f.reason)} <br>Esas sınırlar servis ve garanti belgesindeki tarih/km değerleridir. Tahmin görev tarihlerini değiştirmez.</div>
 <h3>Bakım takvimi</h3>${m.ready?`<p>${badge(m.status)} · ${m.milestone}. bakım: ${days(m.remainingDays)} / ${distance(m.remainingKm)}</p>${table(['Bakım','Takvim tarihi','Km sınırı','Km tahmini'],x.upcoming.map(r=>[r.milestone+'. bakım',date(r.dueDate),km(r.dueOdo),projection(r,r.remainingKm>0)]))}${m.serviceAdvice?`<p class="muted">Servisin ayrı önerisi: ${date(m.serviceAdvice.date)} / ${km(m.serviceAdvice.odo)} · ${esc(m.serviceAdvice.source)}. Takvim otomatik değiştirilmez.</p>`:''}${m.missingMilestones.length?'<p class="muted">Atlanmış bakım sırası var; geçmiş kayıtları kontrol edin.</p>':''}`:empty('Bakım başlangıç bilgilerini aşağıdaki formdan tamamlayın.')}
 <h3>Garanti ve ek teminat sınırları</h3>${table(['Kapsam','Durum','Tarih sınırı','Km sınırı','Km tahmini'],wRows)}<p class="muted">Sürenin devam etmesi tek başına bir arızanın garanti kapsamında olduğunu göstermez. Kayıtlı belge ve servis kararı esas alınır.</p>
 <h3>Aktif servis ve takip işleri</h3>${table(['Kaynak görev','Tarih','Durum'],x.serviceTasks.map(t=>[esc(t.title),date(t.date),t.date?days(root.T10XMaintenance.daysBetween(x.today,t.date)):'Tarih belirtilmedi']))||empty('Bekleyen servis görevi yok.')}<h3>Garanti / teminat işlem kararları</h3><div class="maintenance-hub-stats">${[['Talep edildi',x.counts.requested],['Kabul',x.counts.approved],['Ret',x.counts.denied],['Karar bilinmiyor',x.counts.unknown],['Uygulanmadı',x.counts.not_applicable]].map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div><details ${x.counts.requested?'open':''}><summary>İşlem kararları (${x.decisions.length})</summary>${table(['Tarih','İşlem','Kapsam','Karar','İşlem tutarı','Ödenen'],claimRows)||empty('Garanti/teminat kararı kayıtlı işlem yok.')}</details>
 <h3>Parça değişim geçmişi ve tekrar eden arızalar</h3><details><summary>Parça değişimleri (${x.replacements.length})</summary>${table(['Tarih','Bileşen / işlem','Eski → yeni parça no','Servis','İşlem km','Kapsam / karar','Ödenen'],pRows)||empty('Parça değişimi kaydı yok.')}</details>${table(['Bileşen','Arıza sayısı','Değişim sayısı'],x.recurring.map(r=>[esc(r.component.name),number(r.incidentCount),number(r.replacementCount)]))||empty('Kayıtlı bileşenler arasında tekrar eden arıza/değişim yok.')}${x.unclassified?`<p class="muted">${x.unclassified} arıza kaydında tanımlı bileşen yok; tekrar analizi bunları içermez.</p>`:''}<p class="muted">Parça no ve işlem geçmişi gösterilir; parça garantisi için ayrı bir süre veya kapsam varsayılmaz.</p>
 <h3>Bakım, onarım ve ek teminat maliyetleri</h3><div class="maintenance-hub-stats"><div><span>Kayıtlı tutar toplamı</span><strong>${c.count?money(c.total):'—'}</strong></div><div><span>Ödendiği belirtilen</span><strong>${c.paidCount?money(c.paid):'—'}</strong></div><div><span>Diğer beyan / fatura / prim</span><strong>${c.otherCount?money(c.other):'—'}</strong></div></div>${table(['Gider türü','Tutar','Dahil kayıt'],c.byCategory.map(r=>[esc(r.label),r.count?money(r.amount):'—',number(r.count)]))}<p class="muted">Sahiplik giderleri motorunun aynı dahil/hariç kuralları kullanılır; ${c.excluded} kayıt hariç, ${c.missing} kaydın tutarı bilinmiyor. Bağlı servis toplamı ile işlem/bakım satırları yeniden toplanmaz. Tutarlar nominal TL'dir; kesin ödeme veya garanti tasarrufu değildir.</p>`;
 document.getElementById('carePeriod').value=previous;
 showAgenda(x,db);
}
root.TOSUNMaintenanceHubUI={render};
})(window);
