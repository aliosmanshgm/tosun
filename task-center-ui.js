/* TOSUN 0.19.0 - Unified task center. All source records remain untouched. */
(function(){'use strict';
const M=window.TOSUNTaskCenter, el=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const trDate=s=>M.validDate(s)?s.split('-').reverse().join('.'):'Tarih belirtilmedi';
const db=()=>window.T10XApp.getData();
const sourceTitle=s=>M.SOURCES[s]?.label||'Diğer';
function mutate(fn){window.T10XApp.updateData(d=>{d.tasks=M.normalize(d.tasks);fn(d);});}
function showMessage(message,bad=false){const node=el('taskFeedback');if(node){node.textContent=message;node.classList.toggle('bad-text',!!bad);}}
const idGen=()=>`my-${(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))}`;
let activeStatus='open',activeSource='all',search='';
let lastTasks=[];
function detail(t){const arr=[];if(t.date)arr.push(`Tarih: ${trDate(t.date)}`);if(t.daysLeft!==null)arr.push(t.daysLeft<0?`${Math.abs(t.daysLeft)} gün gecikti`:t.daysLeft===0?'Bugün':`${t.daysLeft} gün kaldı`);if(t.kmRemaining!==null)arr.push(t.kmRemaining<=0?`${Math.abs(t.kmRemaining).toLocaleString('tr-TR')} km sınır aşıldı`:`${t.kmRemaining.toLocaleString('tr-TR')} km kaldı`);if(t.status==='snoozed')arr.push(`${trDate(t.snoozedUntil)} tarihine ertelendi`);if(t.status==='done')arr.push(`Kapatıldı: ${String(t.completedAt||'').slice(0,10).split('-').reverse().join('.')}`);return arr.join(' · ');}
function taskRow(t){const name=t.origin==='automatic'?'Hatırlatmayı kapat':'Tamamlandı';const priority=t.priority==='critical'?'Acil':t.priority==='soon'?'Yaklaşıyor':'Planlı';const cls=t.status==='done'?'done':t.status==='snoozed'?'snoozed':t.priority;
return `<article class="tc-task ${cls}" data-task-row="${esc(t.id)}">
  <div class="tc-main"><div class="tc-task-top"><span class="tc-source">${esc(sourceTitle(t.source))}</span><span class="tc-pill ${cls}">${esc(t.status==='done'?'Tamamlanan':t.status==='snoozed'?'Ertelendi':priority)}</span></div><strong class="tc-task-title">${esc(t.title)}</strong><p class="tc-task-meta">${esc(detail(t)||'Tarih belirlenmedi')}</p>${t.notes?`<p class="tc-task-notes">${esc(t.notes)}</p>`:''}</div>
  <div class="tc-task-actions">${t.target?.id?`<button type="button" class="secondary" data-tc-jump="${esc(t.id)}">Kaydı aç</button>`:M.SOURCES[t.source]?.tab!=='reminders'?`<button type="button" class="secondary" data-tc-jump="${esc(t.id)}">İlgili menüye git</button>`:''}
  ${t.status==='done'?`<button type="button" class="secondary" data-tc-action="reopen" data-tc-id="${esc(t.id)}">Yeniden aç</button>`:
  `<button type="button" data-tc-action="done" data-tc-id="${esc(t.id)}">${name}</button>
  <select aria-label="Erteleme süresi" data-tc-delay="${esc(t.id)}"><option value="1">1 gün</option><option value="3">3 gün</option><option value="7" selected>7 gün</option><option value="14">14 gün</option><option value="30">30 gün</option></select><button type="button" class="secondary" data-tc-action="snooze" data-tc-id="${esc(t.id)}">Ertele</button>`}
  ${t.origin==='manual'?`<button type="button" class="secondary" data-tc-edit="${esc(t.id)}">Düzenle</button><button type="button" class="secondary" data-tc-delete="${esc(t.id)}">Sil</button>`:''}
  </div></article>`;}
function renderHome(tasks,settings){const active=tasks.filter(t=>t.status==='open'),urgent=active.filter(t=>t.priority!=='normal'),summary=M.stats(tasks,{horizonDays:settings.horizonDays});const chosen=(urgent.length?urgent:active).slice(0,3);
 const container=el('phase5Dashboard');if(!container)return;
 container.innerHTML=`<div class="tc-home-numbers"><span><strong>${summary.critical}</strong> geciken / kritik</span><span><strong>${summary.soon}</strong> yaklaşan</span><span><strong>${summary.snoozed}</strong> ertelenen</span></div>${chosen.map(t=>`<button type="button" class="tc-home-item" data-tc-go="${esc(t.id)}"><strong>${esc(t.title)}</strong><small>${esc(detail(t)||sourceTitle(t.source))}</small><span aria-hidden="true">›</span></button>`).join('')||'<p class="muted">Şu anda açık takip görevi bulunmuyor.</p>'}`;
}
function renderManualLinks(d){const dropdown=el('taskManualLink');if(!dropdown)return;const current=dropdown.value;dropdown.replaceChildren(new Option('— Yalnız kategori —',''));for(const record of window.T10XPhase5?.availableLinks(d)||[]){if(record.type==='general')continue;dropdown.add(new Option(`${window.T10XPhase5.LINKS[record.type]||record.type} · ${record.label}`,`${record.type}::${record.id}`));}if([...dropdown.options].some(x=>x.value===current))dropdown.value=current;}
function render(){const d=db(),tc=M.normalize(d.tasks),tasks=M.allTasks(d),s=M.stats(tasks,{horizonDays:tc.preferences.horizonDays});lastTasks=tasks;const stats=el('taskStats');if(stats)stats.innerHTML=[['Geciken / kritik',s.critical],['Yaklaşan',s.soon],['Ertelenen',s.snoozed],['Tamamlanan',s.done]].map(([label,n])=>`<div class="tc-stat"><strong>${n}</strong><span>${esc(label)}</span></div>`).join('');
 const list=M.visible(tasks,{status:activeStatus,source:activeSource,query:search,horizonDays:tc.preferences.horizonDays});const target=el('taskList');if(target)target.innerHTML=list.length?list.map(taskRow).join(''):'<p class="muted tc-empty">Bu filtrede görev yok. Kaynak menülerde kayıt oluşturduğunuzda takipler otomatik eklenir.</p>';
 renderManualLinks(d);if(el('taskListCount'))el('taskListCount').textContent=`${list.length} gösteriliyor · ${s.total} toplam`;
 if(el('taskHorizon'))el('taskHorizon').value=String(tc.preferences.horizonDays);
 if(el('taskKmAlert'))el('taskKmAlert').value=String(tc.preferences.warnKm);
 renderHome(tasks,tc.preferences);
}
function advanceDays(today,n){const d=new Date(`${today}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function findTask(id){return lastTasks.find(x=>x.id===id)||null;}
function taskAction(id,action,row){const task=findTask(id);if(!task)return showMessage('Görev değişmiş veya artık mevcut değil. Listeyi yenileyin.',true);try{const today=M.localToday(),delay=Number(row.querySelector('[data-tc-delay]')?.value||7),until=advanceDays(today,Number.isInteger(delay)&&delay>=1&&delay<=90?delay:7);
 mutate(d=>{d.tasks=M.changeTask(d.tasks,task,action,{today,until});});showMessage(action==='done'?(task.origin==='automatic'?'Hatırlatma kapatıldı; asıl bakım/garanti/servis kaydı değiştirilmedi.':'Görev tamamlandı.'):(action==='snooze'?`${trDate(until)} tarihine ertelendi.`:'Görev yeniden açıldı.'));
 }catch(e){showMessage(e.message,true);}}
function nav(tab){const btn=document.querySelector(`.tab[data-tab="${tab}"]`);if(btn)btn.click();else showMessage('İlgili menü açılamadı.',true);}
function navigateTask(id){const task=findTask(id);if(!task)return;if(['tax','roadhelp'].includes(task.target?.kind)&&window.TOSUNVehicleFileUI){window.TOSUNVehicleFileUI.openRecord(task.target.kind,task.target.id);return;}const linkTab={issue:'service',visit:'service',action:'service',insurance:'insurance',extension:'warranty',maintenance:'maintenance',inspection:'inspection',tire_set:'tires',tire_unit:'tires',tire_hotel:'tires',tire_service:'tires',vehicle_warranty:'warranty',battery_warranty:'warranty'};nav(linkTab[task.target?.kind]||M.SOURCES[task.source]?.tab||'reminders');if(task.target?.kind==='issue'&&task.target.id){window.T10XServiceWorkflowUI?.openCase(task.target.id);const detail=el('svFlowDetail');if(detail?.offsetParent!==null)detail.scrollIntoView({behavior:'smooth',block:'start'});return;}
 const kind=task.target?.kind,recordId=task.target?.id;let btn=null;
 if(kind==='insurance')btn=[...document.querySelectorAll('[data-cov-edit="insurance"]')].find(x=>x.dataset.covId===recordId);
 else if(kind==='extension')btn=[...document.querySelectorAll('[data-cov-edit="extension"]')].find(x=>x.dataset.covId===recordId);
 else if(kind==='maintenance')btn=[...document.querySelectorAll('[data-maintenance-edit]')].find(x=>x.dataset.maintenanceEdit===recordId);
 else if(kind==='tire_unit')btn=[...document.querySelectorAll('[data-tire-unit-edit]')].find(x=>x.dataset.tireUnitEdit===recordId);
 else if(kind==='tire_set')btn=[...document.querySelectorAll('[data-tire-edit="sets"]')].find(x=>x.dataset.id===recordId);
 else if(kind==='visit')btn=[...document.querySelectorAll('[data-svb-editvisit]')].find(x=>x.dataset.svbEditvisit===recordId);
 else if(kind==='inspection')btn=[...document.querySelectorAll('[data-inspection-edit]')].find(x=>x.dataset.inspectionEdit===recordId);
 if(btn)btn.click();else document.getElementById(linkTab[task.target?.kind]||M.SOURCES[task.source]?.tab||'reminders')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function resetManual(){el('taskManualForm').reset();el('taskManualId').value='';el('taskManualSave').textContent='Görevi Kaydet';el('taskManualSource').value='custom';el('taskManualLink').value='';}
function editManual(id){const item=M.normalize(db().tasks).manual.find(x=>x.id===id);if(!item)return;el('taskManualId').value=item.id;el('taskManualTitle').value=item.title||'';el('taskManualDate').value=item.dueDate||'';el('taskManualSource').value=item.source||'custom';el('taskManualLink').value=item.linkType?`${item.linkType}::${item.linkId||''}`:'';el('taskManualNotes').value=item.notes||'';el('taskManualSave').textContent='Değişiklikleri Kaydet';el('taskManualForm').scrollIntoView({block:'start',behavior:'smooth'});el('taskManualTitle').focus({preventScroll:true});}
function init(){if(!el('taskList'))return;const select=el('taskSource');for(const [key,value]of Object.entries(M.SOURCES))select.add(new Option(value.label,key));for(const [key,value]of Object.entries(M.SOURCES))el('taskManualSource').add(new Option(value.label,key));
 el('taskStatus').addEventListener('change',ev=>{activeStatus=ev.target.value;render();});select.addEventListener('change',ev=>{activeSource=ev.target.value;render();});el('taskSearch').addEventListener('input',ev=>{search=ev.target.value.trim();render();});
 for(const pref of ['taskHorizon','taskKmAlert'])el(pref).addEventListener('change',()=>{const horizonDays=Number(el('taskHorizon').value),warnKm=Number(el('taskKmAlert').value);mutate(d=>{d.tasks.preferences={horizonDays,warnKm};});showMessage('Görev Merkezi tercihleri kaydedildi.');});
 el('taskManualForm').addEventListener('submit',ev=>{ev.preventDefault();const id=el('taskManualId').value;const item={id:id||idGen(),title:el('taskManualTitle').value.trim(),dueDate:el('taskManualDate').value,source:el('taskManualSource').value,notes:el('taskManualNotes').value.trim(),linkType:el('taskManualLink').value.split('::')[0]||'',linkId:el('taskManualLink').value.split('::')[1]||''};const issues=M.validateManual(item);if(issues.length)return showMessage(issues.join(' '),true);mutate(d=>{const exists=d.tasks.manual.findIndex(x=>x.id===item.id);const old=exists>=0?d.tasks.manual[exists]:null;const value={...old,...item,status:old?.status||'open',completedAt:old?.completedAt||'',snoozedUntil:old?.snoozedUntil||'',createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};if(exists>=0)d.tasks.manual[exists]=value;else d.tasks.manual.push(value);});resetManual();showMessage('Görev kaydedildi. Firebase eşitlemesi normal veri güvenliği kontrolünden geçecek.');});
 el('taskManualReset').addEventListener('click',resetManual);
 el('taskList').addEventListener('click',ev=>{const b=ev.target.closest('[data-tc-action],[data-tc-jump],[data-tc-edit],[data-tc-delete]');if(!b)return;const id=b.dataset.tcId||b.dataset.tcJump||b.dataset.tcEdit||b.dataset.tcDelete;if(b.dataset.tcJump)return navigateTask(id);if(b.dataset.tcEdit)return editManual(id);if(b.dataset.tcDelete){if(!confirm('Kişisel görev silinsin mi? İlgili araç kaydı silinmez.'))return;mutate(d=>{d.tasks.manual=d.tasks.manual.filter(x=>x.id!==id);});showMessage('Kişisel görev silindi.');return;}if(b.dataset.tcAction){taskAction(id,b.dataset.tcAction,b.closest('[data-task-row]'));}});
 el('phase5Dashboard')?.addEventListener('click',ev=>{const b=ev.target.closest('[data-tc-go]');if(!b)return;activeStatus='all';el('taskStatus').value='all';nav('reminders');render();const target=[...el('taskList').querySelectorAll('[data-task-row]')].find(x=>x.dataset.taskRow===b.dataset.tcGo);target?.scrollIntoView({block:'center',behavior:'smooth'});});
 render();}
window.TOSUNTaskCenterUI={render};init();
})();
