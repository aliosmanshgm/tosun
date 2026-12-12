/* TOSUN v0.21.0 - ownership costs. No source record is mutated by reconciliation. */
(function(){'use strict';
 const M=window.TOSUNOwnershipCost;if(!M)return;
 const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=(n,d=2)=>n===null||n===undefined||!Number.isFinite(Number(n))?'—':Number(n).toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
 const money=n=>n===null?'—':fmt(n,2)+' ₺';
 const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
 const get=()=>window.T10XApp.getData();
 const update=fn=>window.T10XApp.updateData(d=>{d.costs=M.normalize(d.costs);fn(d);});
 let last=null,search='',category='all',basis='all';
 function show(msg,error=false){const el=$('costFeedback');if(el){el.textContent=msg;el.className=error?'oc-alert oc-danger':'oc-alert oc-success';}}
 function period(){return {mode:$('costPeriodMode').value,from:$('costFrom').value,to:$('costTo').value};}
 function sourceLabel(e){return `${e.date||'Tarihsiz'} · ${e.title} · ${e.amount===null?'Tutar bilinmiyor':money(e.amount)}`;}
 function populateLinks(d){const sel=$('costManualLinked');if(!sel)return;const current=sel.value;sel.replaceChildren(new Option('— Ayrı, bağımsız harcama —',''));
  M.entries(d).filter(e=>e.source!=='manual'&&e.amount!==null).sort((a,b)=>b.date.localeCompare(a.date)).forEach(e=>sel.add(new Option(sourceLabel(e).slice(0,130),e.key)));
  if([...sel.options].some(x=>x.value===current))sel.value=current;
 }
 function clearManual(){const form=$('costManualForm');form.reset();$('costManualId').value='';$('costManualSave').textContent='Gideri Kaydet';$('costManualDate').value=today();$('costManualCategory').value='other';$('costManualLinked').value='';}
 function editManual(id){const x=M.normalize(get().costs).manual.find(r=>r.id===id);if(!x)return;for(const [k,v] of Object.entries({costManualId:x.id,costManualDate:x.date,costManualCategory:x.category,costManualTitle:x.title,costManualAmount:x.amount,costManualNotes:x.notes||'',costManualLinked:x.linkedSource||''})){if($(k))$(k).value=v;}
  $('costManualSave').textContent='Değişiklikleri Kaydet';$('costManualForm').scrollIntoView({behavior:'smooth',block:'center'});}
 function renderPreview(d){const p=$('ownershipCostPreview');if(!p)return;const r=M.report(d,{mode:'all'});
  p.innerHTML=`<div class="oc-home"><div><small>Kaydedilmiş sahiplik giderleri · nominal</small><strong>${money(r.total)}</strong><span>${r.costPerKm!==null?fmt(r.costPerKm,2)+' ₺/km':'TL/km için km verisi gerekli'} · ${r.activeCount} maliyet kaydı</span></div><button type="button" class="secondary" data-goto="costs">Maliyet raporunu aç</button></div><p class="muted">Ödeme doğrulanmamış prim/fatura bedelleri bulunabilir; araç alımı ve değer kaybı dahil değildir.${r.ownerStartKnown?'':' Sahiplik başlangıç tarihini Ayarlar’dan girerek kapsamı kesinleştirin.'}</p>`;
  p.querySelector('[data-goto="costs"]').addEventListener('click',()=>document.querySelector('.tab[data-tab="costs"]')?.click());
 }
 function render(){if(!$('costLedgerRows'))return;const d=get(),r=M.report(d,period());last=r;window.TosunEconomy?.render(d,r);
  $('costDateRange').hidden=period().mode==='all';const ownerNote=$('costOwnerNote');ownerNote.textContent=d.settings?.ownershipStartDate?`Sahiplik başlangıcı: ${d.settings.ownershipStartDate} · ${fmt(d.settings.ownershipStartOdo,0)} km`:'Sahiplik başlangıç tarihi Ayarlar’da boş. Eski sahipten kalan tarihli masraflar otomatik ayırt edilemeyebilir. Lütfen başlangıç tarihini girin.';
  renderPreview(d);populateLinks(d);
  const sum=$('costSummary'),cats=$('costCategoryBars'),months=$('costMonthlyBars'),years=$('costYearRows'),rows=$('costLedgerRows');
  if(r.error){sum.innerHTML='<p class="oc-alert oc-danger">'+esc(r.error)+'</p>';rows.innerHTML='';cats.innerHTML='';months.innerHTML='';years.innerHTML='';return;}
  const kpi=(label,value,note)=>`<div class="oc-kpi"><small>${label}</small><strong>${value}</strong><span>${note}</span></div>`;
  sum.innerHTML=[kpi('Kayıtlı gider · seçili dönem',money(r.total),`${r.activeCount} gider · nominal TL, eksik kayıtlar hariç`),kpi('TL / km',r.costPerKm!==null?fmt(r.costPerKm,2)+' ₺/km':'—',r.kmMeta.kind==='observed'?`${money(r.kmCostAmount)} eşleşen gider · gözlemlenen km`:'Sahiplik km üzerinden'),kpi('Ödendiği bildirilen',money(r.paidKnown),'Şarj, manuel giderler ve ödenen tutarı açıkça girilen kayıtlar'),kpi('Ödeme bilgisi eksik bedeller',money(r.billed),`${r.unknownPaymentCount} fiyat/prim/fatura kaydı; ödendiği doğrulanmadı`),kpi('Araç alımı · ayrı',money(r.capitalTotal),'Operasyon giderine ve TL/km toplamına dahil değil')].join('');
  $('costCaveat').textContent=`${r.kmMeta.coverage} ${r.ownerStartKnown?'':'Sahiplik başlangıç tarihi eksik. '} ${r.missing.length} kaydın tutarı, ${r.omitted.filter(x=>x.reason==='Tarih bilinmiyor').length} kaydın tarihi eksik; bunlar toplama katılmadı. ${r.excludedCount} gider mükerrerlik/tercih nedeniyle hariç. Tüm tutarlar nominal TL; banka ödemesi, enflasyon veya değer kaybı doğrulaması değildir.`;
  const categoryRows=Object.entries(r.categories).filter(([key,v])=>v.count&&!M.CAPITAL.has(key)).sort((a,b)=>b[1].amount-a[1].amount);const cmx=Math.max(1,...categoryRows.map(x=>x[1].amount));
  cats.innerHTML=categoryRows.length?categoryRows.map(([key,v])=>`<div class="oc-bar-row"><div><strong>${esc(M.CATEGORIES[key])}</strong><span>${money(v.amount)} · ${v.count} kayıt</span></div><div class="oc-bar-track"><span style="width:${(100*v.amount/cmx).toFixed(2)}%"></span></div></div>`).join(''):'<p class="muted">Dönem için kategorize edilmiş gider bulunmuyor.</p>';
  const monthly=Object.entries(r.months).sort((a,b)=>a[0].localeCompare(b[0])),mmx=Math.max(1,...monthly.map(x=>x[1].amount));
  months.innerHTML=monthly.length?monthly.map(([month,v])=>`<div class="oc-bar-row"><div><strong>${esc(month)}</strong><span>${money(v.amount)}</span></div><div class="oc-bar-track"><span style="width:${(100*v.amount/mmx).toFixed(2)}%"></span></div></div>`).join(''):'<p class="muted">Seçili tarihlerde gider kaydı yok.</p>';
  years.innerHTML=Object.entries(r.years).sort((a,b)=>b[0].localeCompare(a[0])).map(([y,v])=>`<tr><td>${esc(y)}</td><td>${v.count}</td><td>${money(v.amount)}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">Yıllık kayıt yok.</td></tr>';
  const filtered=r.rows.filter(x=>(category==='all'||x.category===category)&&(basis==='all'||(basis==='included'?!x.excluded:x.excluded))&&(!search||(`${x.title} ${x.key} ${M.CATEGORIES[x.category]}`).toLocaleLowerCase('tr-TR').includes(search)));
  $('costCount').textContent=`${filtered.length} kayıt gösteriliyor · ${r.rows.length} tutarlı kayıt`;
  rows.innerHTML=filtered.length?filtered.map(x=>{
    const overridden=M.normalize(d.costs).includedAuto?.includes(x.key)||false;
    const lockedLink=M.normalize(d.costs).manual.some(m=>m.linkedSource===x.key);
    const state=x.excluded?`<span class="oc-tag excluded">Hariç: ${esc(x.reason||'mükerrer')}</span>`:`<span class="oc-tag included">Dahil</span>`;
    const controls=x.source==='manual'?`<button type="button" class="secondary" data-cost-edit="${esc(x.sourceId)}">Düzenle</button><button type="button" class="secondary" data-cost-delete="${esc(x.sourceId)}">Sil</button>`:
       lockedLink?'<small>Manuel giderle ilişkilendirildi</small>':`<button type="button" class="secondary" data-cost-toggle="${esc(x.key)}">${x.excluded?'Dahil et':'Hariç tut'}</button>`;
    return `<tr class="${x.excluded?'oc-row-excluded':''}"><td>${esc(x.date)}</td><td>${esc(M.CATEGORIES[x.category]||x.category)}</td><td><strong>${esc(x.title)}</strong><div class="muted">${esc(x.dateBasis)} · ${esc(x.key)}${x.basis==='premium'?' · prim bedeli':''}${x.basis==='invoice'?' · fatura bedeli':''}${overridden?' · kullanıcı kararıyla dahil':''}</div></td><td>${money(x.amount)}</td><td>${state}</td><td><div class="oc-row-actions">${controls}</div></td></tr>`;
  }).join(''):'<tr><td colspan="6" class="muted">Bu filtrede gider bulunamadı.</td></tr>';
 }
 function csv(){if(!last||last.error)return;const r=last;const header=['Tarih','Kategori','Açıklama','Kaynak anahtarı','Tutar TL','Tutar niteliği','Durum','Gerekçe','Tarih dayanağı'];const list=r.rows.map(x=>[x.date,M.CATEGORIES[x.category],x.title,x.key,x.amount,x.basis,x.excluded?'Hariç':'Dahil',x.reason,x.dateBasis]);
  const escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';const payload='\uFEFF'+[header,...list].map(row=>row.map(escape).join(';')).join('\r\n');const u=URL.createObjectURL(new Blob([payload],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=`TOSUN_sahiplik_maliyetleri_${today()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 function init(){const form=$('costManualForm');if(!form)return;
  const select=$('costManualCategory'),filter=$('costCategory');for(const [k,label] of Object.entries(M.CATEGORIES)){select.add(new Option(label,k));filter.add(new Option(label,k));}
  const to=today();$('costTo').value=to;$('costFrom').value=`${Number(to.slice(0,4))-1}-01-01`;clearManual();
  $('costPeriodForm').addEventListener('submit',e=>{e.preventDefault();render();});$('costPeriodMode').addEventListener('change',render);
  $('costCategory').addEventListener('change',e=>{category=e.target.value;render();});$('costLedgerFilter').addEventListener('change',e=>{basis=e.target.value;render();});$('costSearch').addEventListener('input',e=>{search=e.target.value.trim().toLocaleLowerCase('tr-TR');render();});
  $('costExportCsv').addEventListener('click',csv);
  form.addEventListener('submit',e=>{e.preventDefault();const item={id:$('costManualId').value||`cost-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,date:$('costManualDate').value,category:$('costManualCategory').value,title:$('costManualTitle').value.trim(),amount:$('costManualAmount').value===''?null:Number($('costManualAmount').value),notes:$('costManualNotes').value.trim(),linkedSource:$('costManualLinked').value};
   const errors=M.validManual(item);if(errors.length)return show(errors.join(' '),true);if(item.linkedSource&&!M.entries(get()).some(x=>x.key===item.linkedSource))return show('Bağlanan kayıt bulunamadı.',true);
   update(d=>{const rows=d.costs.manual,idx=rows.findIndex(x=>x.id===item.id);if(idx>=0)rows[idx]=item;else rows.push(item);});clearManual();show('Harcama kaydedildi. Kaynak kayıtlar değiştirilmedi.');render();});
  $('costManualReset').addEventListener('click',clearManual);
  $('costLedgerRows').addEventListener('click',e=>{const b=e.target.closest('[data-cost-edit],[data-cost-delete],[data-cost-toggle]');if(!b)return;
    if(b.dataset.costEdit)return editManual(b.dataset.costEdit);
    if(b.dataset.costDelete){if(!confirm('Bu kişisel harcama kaydı silinsin mi? Diğer modüllerdeki kayıtlar etkilenmez.'))return;update(d=>{d.costs.manual=d.costs.manual.filter(x=>x.id!==b.dataset.costDelete);});show('Kayıt silindi.');return;}
    if(b.dataset.costToggle){const key=b.dataset.costToggle,entry=last.rows.find(x=>x.key===key);if(!entry)return;const normalized=M.normalize(get().costs),manuallyExcluded=normalized.excluded.includes(key),auto=!!entry.autoReason;
       if(manuallyExcluded)update(d=>{d.costs.excluded=d.costs.excluded.filter(v=>v!==key);});
       else if(auto&&entry.excluded){if(!confirm('Bu gider başka kayıtta da bulunabilir. Bilinçli olarak maliyet hesabına dahil edilsin mi?'))return;update(d=>{d.costs.includedAuto=[...new Set([...(d.costs.includedAuto||[]),key])];});}
       else if(auto&&!entry.excluded){update(d=>{d.costs.includedAuto=(d.costs.includedAuto||[]).filter(v=>v!==key);});}
       else update(d=>{d.costs.excluded=[...new Set([...d.costs.excluded,key])];});
       show('Maliyet kapsamı tercihiniz kaydedildi; kaynak kayıt değişmedi.');
    }
  });
  window.addEventListener('t10x:data-changed',render);
  window.TOSUNOwnershipCostUI={render};render();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
