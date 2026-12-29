/* Local records use the existing T10XApp guarded persistence/sync. */
(function(root){
'use strict';
const M=root.TOSUNSystemCare, $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('tr-TR'):'—';
const tag=r=>r.status==='draft'?'Taslak':r.status==='aborted'?'Durduruldu':'Tamamlandı';
let selected='',shown='',busy=false;
const data=()=>root.T10XApp.getData();
function current(){return M.read(data().systemCare).find(r=>r.id===selected)}
function guidance(r){const g=M.guideFor(r);return '<p class="system-care-source"><strong>'+esc(g.source)+'</strong></p><p>'+esc(g.description)+'</p>'+(g.sources?'<p class="muted">Resmî olmayan kaynaklar (internet gerekir): '+g.sources.map(([name,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(name)+'</a>').join(' · ')+'</p>':'')+(r.kind==='dtc'&&r.previousGuideVersion&&r.status==='draft'?'<p class="info-box">Eski taslak v1.2 kontrol listesine uyarlanmıştır. Eşdeğer işaretler korunur; yeni / eksik adımları tamamlayın. Servis teyidi artık zorunlu değildir.</p>':'');}
function link(){return '<p class="muted"><a href="'+M.OFFICIAL+'" target="_blank" rel="noopener">T10X el kitabı §6.9.5</a> · <a href="'+M.MANUAL+'" target="_blank" rel="noopener">Güncel Togg kılavuzları</a> · <a href="system-care-guide.html" target="_blank" rel="noopener">Çevrimdışı rehber</a> · <a href="system-care-guide.html#dtc" target="_blank" rel="noopener">DTC adımlarını görüntüle</a></p>'}
function render(db){
 const host=$('systemCareBody');if(!host)return;
 const rows=M.read(db.systemCare);
 if(!host.dataset.ready){
  host.innerHTML='<div class="info-box danger-box"><strong>Güvenlik:</strong> Kritik veya yeniden beliren uyarı varsa kod silmeyin; güvenli yerde durun ve yetkili servise danışın. Sıfırlama arıza onarımı değildir. TOSUN yalnızca rehber ve kayıt sağlar.</div>'+link()+'<div id="systemCareSummary" class="system-care-grid"></div><div class="form-actions" id="systemCareActions">'+Object.entries(M.guides).map(([k,g])=>'<button type="button" class="secondary" data-care-new="'+k+'">'+esc(g.title)+'</button>').join('')+'</div><p id="systemCareFeedback" role="status" aria-live="polite" class="muted"></p><div id="systemCareEditor"></div><h3>İşlem geçmişi</h3><div id="systemCareHistory"></div>';
  host.dataset.ready='1';
  host.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.careNew)start(b.dataset.careNew);if(b.dataset.careOpen){selected=b.dataset.careOpen;shown='';render(data());$('systemCareEditor').scrollIntoView({block:'nearest'});}if(b.id==='systemCareSave')save(false);if(b.id==='systemCareFinish')save(true);if(b.id==='systemCareExport')exportRecords();});
  host.addEventListener('change',e=>{if(e.target.closest('#systemCareForm'))save(false);});
 }
 const summary=$('systemCareSummary');
 summary.innerHTML=[['Son kayıtlı sürüm',M.latestVersion(db.systemCare)||'Henüz yok'],['Son ECU',dt(rows.find(r=>r.kind==='ecu'&&r.status==='complete')?.finishedAt)],['Son DTC',dt(rows.find(r=>r.kind==='dtc'&&r.status==='complete')?.finishedAt)],['Taslak',rows.filter(r=>r.status==='draft').length]].map(([a,b])=>'<div><small>'+esc(a)+'</small><strong>'+esc(b)+'</strong></div>').join('');
 $('systemCareHistory').innerHTML=rows.length?'<div class="form-actions"><button type="button" class="secondary" id="systemCareExport">İşlem geçmişi JSON indir</button></div>'+rows.map(r=>'<div class="system-care-row"><div><strong>'+esc(M.guideFor(r).title)+'</strong><small>'+esc(dt(r.createdAt))+' · '+esc(r.version||'Sürüm yok')+' · '+esc(tag(r))+' · '+esc(M.results[r.result]||'Sonuç yok')+'</small></div><button type="button" class="secondary" data-care-open="'+esc(r.id)+'">'+(r.status==='draft'?'Devam et':'Görüntüle')+'</button></div>').join(''):'<p class="muted">Henüz işlem kaydı yok.</p>';
 if(selected&&!rows.some(r=>r.id===selected)){selected='';shown='';}
 if(!selected){selected=rows.find(r=>r.status==='draft')?.id||'';}
 const r=rows.find(x=>x.id===selected),stamp=JSON.stringify(r||null);
 if(busy)return;
 if(stamp!==shown){shown=stamp;editor(r);}
}
function editor(r){
 const box=$('systemCareEditor');if(!r){box.replaceChildren();return;}
 const g=M.guideFor(r),locked=r.status!=='draft',p=M.progress(r);
 const input=(label,name,val,type='text')=>'<label>'+label+'<input type="'+type+'" name="'+name+'" '+(type==='number'?'min="0" step="1"':'maxlength="60"')+' value="'+esc(val)+'" '+(locked?'disabled':'')+'></label>';
 const area=(label,name,val)=>'<label>'+label+'<textarea name="'+name+'" rows="2" maxlength="2000" '+(locked?'disabled':'')+'>'+esc(val)+'</textarea></label>';
 box.innerHTML='<div class="system-care-editor"><div class="card-head"><h3>'+esc(g.title)+'</h3><span class="badge neutral">'+esc(tag(r))+'</span></div>'+guidance(r)+'<p class="muted">Rehber v'+esc(r.guideVersion)+' · Başlangıç: '+esc(dt(r.createdAt))+'</p><form id="systemCareForm"><div class="system-care-fields">'+input('Araç yazılım sürümü','version',r.version)+input('İşlem km (isteğe bağlı)','odo',r.odo,'number')+area('İşlem nedeni','reason',r.reason)+area('İşlem öncesi uyarılar / kodlar','before',r.before)+'</div>'+(r.kind==='update'?'':'<label class="system-care-check system-care-stop"><input type="checkbox" name="critical" '+(r.critical?'checked':'')+' '+(locked?'disabled':'')+'>Kritik güvenlik uyarısı var / güvenli ön koşullar sağlanmadı</label>')+'<p id="systemCareProgress" aria-live="polite">'+p.done+' / '+p.total+' adım</p><progress id="systemCareBar" value="'+p.done+'" max="'+p.total+'"></progress>'+g.steps.map(([id,group,label],i)=>'<label class="system-care-check"><input type="checkbox" data-step="'+id+'" '+(r.checked?.[id]?'checked':'')+' '+(locked?'disabled':'')+'><span><small>'+(r.kind==='dtc'&&r.guideVersion!=='1.0'?(i+1)+'. ':'' )+esc(group)+'</small>'+esc(label)+'</span></label>').join('')+'<label>İşlem sonucu<select name="result" '+(locked?'disabled':'')+'><option value="">Seçiniz</option>'+Object.entries(M.results).map(([k,v])=>'<option value="'+k+'" '+(r.result===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'+area('İşlem sonrası gözlem / servis notu','notes',r.notes)+'<p id="systemCareWarning" role="status"></p>'+(locked?'':'<div class="form-actions"><button id="systemCareSave" class="secondary" type="button">Taslağı kaydet</button><button id="systemCareFinish" type="button">İşlemi sonlandır</button></div>')+'</form></div>';
 box.querySelector('form').addEventListener('submit',e=>{e.preventDefault();save(false);});
 updateEditor(r);
}
function updateEditor(r){
 const form=$('systemCareForm');if(!form)return;
 const p=M.progress(r);$('systemCareProgress').textContent=p.done+' / '+p.total+' adım';$('systemCareBar').value=p.done;
 form.querySelectorAll('[data-step]').forEach(b=>{const id=b.dataset.step;b.checked=r.checked?.[id]===true;b.disabled=r.status!=='draft'||!M.stepEnabled(r,id);});
 $('systemCareWarning').textContent=r.critical?'Sıfırlama yapılmamalı. Yetkili servisle görüşün; durduruldu sonucunu seçin.':['partial','persistent'].includes(r.result)?'Uyarı devam ediyor: tekrar sıfırlamak yerine yetkili servisle görüşün.':'';
}
function flash(s){$('systemCareFeedback').textContent=s;}
function commit(r){busy=true;try{root.T10XApp.updateData(d=>{d.systemCare=M.put(d.systemCare,r);});}finally{busy=false;}shown=JSON.stringify(r);render(data());if($('systemCareForm'))updateEditor(r);}
function start(kind){try{const d=data();const r=M.newRecord(kind,{id:root.crypto.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2),version:kind==='update'?'':M.latestVersion(d.systemCare),odo:d.settings?.currentOdo});selected=r.id;commit(r);shown='';render(data());flash('Yeni taslak bu cihazda kaydedildi. Bulut durumunu üst çubuktan izleyin.');$('systemCareEditor').scrollIntoView({block:'nearest'});}catch(e){flash(e.message);}}
function save(final){try{const r=current(),f=$('systemCareForm');if(!r||r.status!=='draft'||!f)return;const checked={};f.querySelectorAll('[data-step]').forEach(b=>{if(b.checked)checked[b.dataset.step]=true;});const values=Object.fromEntries(new FormData(f));values.checked=checked;values.critical=!!f.elements.critical?.checked;let next=M.edit(r,values);if(final)next=M.finish(next);commit(next);if(final){shown='';render(data());}flash(final?'İşlem bu cihazda sonlandırıldı. Bulut durumunu üst çubuktan izleyin.':'Taslak bu cihazda kaydedildi. Bulut durumu üst çubukta.');}catch(e){flash(e.message);}}
function exportRecords(){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(M.readHistory(data().systemCare),null,2)],{type:'application/json'}));a.href=u;a.download='TOSUN-sistem-yonetimi.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
root.TOSUNSystemCareUI={render};
})(window);
