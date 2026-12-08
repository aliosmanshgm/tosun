/* v0.17.0 Servis: Arıza defteri + Randevular + randevu sonucu.
   Eski servis kayıtları aynen korunur; yalnızca service.visitIssues alanı eklenir. */
(function () {
  'use strict';
  const M = window.T10XService, app = window.T10XApp;
  if (!M || !app) return;
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const today = () => { const x = new Date(); return [x.getFullYear(), String(x.getMonth() + 1).padStart(2, '0'), String(x.getDate()).padStart(2, '0')].join('-'); };
  const fmt = s => (s ? s.split('-').reverse().join('.') : '—');
  const newid = () => (crypto.randomUUID ? crypto.randomUUID() : 'svb-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  const svc = () => M.normalize(app.getData().service);
  const OPEN = v => v.status === 'planned' || v.status === 'active';
  const VIEWS = ['defter', 'randevu', 'dosya', 'gecmis'];

  let view = 'defter';
  const picked = new Set();      // arıza defterinde işaretlenenler
  const visitPick = new Set();   // yeni randevu formunda işaretlenenler
  const openCards = new Set();   // açık tutulan randevu kartları
  const seenVisits = new Set();  // ilk kez görülen planlı randevu kartları açık başlar (bulut verisi geç gelse de)
  let toastTimer = 0;

  function update(fn) {
    let result;
    app.updateData(d => { d.service = M.normalize(d.service); result = fn(d.service); });
    return result;
  }
  function toast(msg, kind) {
    const el = $('svbToast'); if (!el) return;
    el.textContent = msg; el.hidden = !msg; el.className = 'svb-toast' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer); if (msg) toastTimer = setTimeout(() => { el.hidden = true; }, 7000);
  }
  function showView(name) {
    if (!VIEWS.includes(name)) name = 'defter';
    view = name;
    document.querySelectorAll('[data-svc-view]').forEach(el => { el.hidden = el.dataset.svcView !== name; });
    document.querySelectorAll('[data-svc-viewbtn]').forEach(b => {
      const on = b.dataset.svcViewbtn === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (name === 'dosya') window.T10XServiceWorkflowUI?.render?.();
  }
  const orderVisits = d => {
    const open = d.visits.filter(OPEN).sort((a, b) => String(a.entryDate).localeCompare(String(b.entryDate)) || String(a.entryTime || '').localeCompare(String(b.entryTime || '')));
    const rest = d.visits.filter(v => !OPEN(v)).sort((a, b) => String(b.entryDate).localeCompare(String(a.entryDate)));
    return { open, rest };
  };
  const visitTitle = v => `${fmt(v.entryDate)}${v.entryTime ? ' ' + v.entryTime : ''} · ${v.center || 'Servis merkezi belirtilmedi'}`;
  const short = (t, n) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* ---------- Render ---------- */
  function renderTabs(d) {
    const s = M.boardStats(d);
    $('svbTabDefter').textContent = s.openIssues ? String(s.openIssues) : '';
    const r = $('svbTabRandevu'); r.textContent = s.upcomingVisits ? String(s.upcomingVisits) : '';
    r.title = s.pendingOutcomes ? `${s.pendingOutcomes} arızanın sonucu bekleniyor` : '';
  }
  function renderComponents(d) {
    const el = $('svbComponent'); const old = el.value;
    const html = '<option value="">Belirtilmedi</option>' + d.components.map(c => `<option value="${esc(c.id)}">${esc(c.name + (c.partNo ? ' · ' + c.partNo : ''))}</option>`).join('');
    if (el.innerHTML !== html) { el.innerHTML = html; el.value = old; }
  }
  function renderInbox(d) {
    const open = d.issues.filter(i => i.status !== 'resolved').sort((a, b) => String(b.reportDate).localeCompare(String(a.reportDate)) || String(b.reportTime || '').localeCompare(String(a.reportTime || '')));
    const un = new Set(M.unassignedOpenIssues(d).map(i => i.id));
    for (const id of [...picked]) if (!un.has(id)) picked.delete(id);
    const bookedFor = {};
    for (const v of d.visits.filter(OPEN)) for (const r of M.issuesOfVisit(d, v.id)) (bookedFor[r.issue.id] ||= v);
    $('svbInboxCount').textContent = `${open.length} arıza`;
    $('svbInboxHint').textContent = un.size ? `${un.size} arıza henüz randevuya eklenmedi. Eklemek istediklerinizi işaretleyin.` : (open.length ? 'Açık arızaların tümü bir randevuya bağlı.' : 'Randevuya eklenecek arıza yok.');
    $('svbInbox').innerHTML = open.length ? open.map(i => {
      const v = bookedFor[i.id]; const comp = d.components.find(c => c.id === i.componentId);
      const stage = M.STAGES[i.stage] || M.ISSUE_STATUS[i.status] || 'Açık';
      return `<div class="svb-row${v ? ' is-booked' : ''}">
        <label class="svb-check"><input type="checkbox" data-svb-pick="${esc(i.id)}" ${un.has(i.id) ? '' : 'disabled'} ${picked.has(i.id) ? 'checked' : ''} aria-label="${esc(i.title)} arızasını seç" /></label>
        <div class="svb-main"><strong>${esc(i.title)}</strong>
          <small>Bildirim: ${fmt(i.reportDate)}${i.reportTime ? ' ' + esc(i.reportTime) : ''} · ${esc(stage)}${comp ? ' · ' + esc(comp.name) : ''}</small>
          ${i.symptom ? `<p>${esc(short(i.symptom, 200))}</p>` : ''}
          ${i.evidenceUrl && M.https(i.evidenceUrl) ? `<a href="${esc(i.evidenceUrl)}" target="_blank" rel="noopener noreferrer">Fotoğraf / video ↗</a>` : ''}</div>
        <div class="svb-side">${v ? `<span class="service-pill ok" title="${esc(visitTitle(v))}">Randevu: ${fmt(v.entryDate)}</span>` : '<span class="service-pill warn">Randevusuz</span>'}
          <button type="button" class="link-btn" data-svb-edit="${esc(i.id)}">Düzenle</button>
          <button type="button" class="link-btn" data-svb-case="${esc(i.id)}">Dosyayı aç</button></div></div>`;
    }).join('') : '<p class="muted svb-empty">Açık arıza yok. Yeni bir arıza fark ederseniz yukarıdan deftere ekleyin.</p>';
    renderAttachBar(d);
  }
  function renderAttachBar(d) {
    d = d || svc();
    const bar = $('svbAttachBar'), n = picked.size; bar.hidden = n === 0;
    if (!n) return;
    $('svbSelCount').textContent = `${n} arıza seçildi`;
    const open = orderVisits(d).open, sel = $('svbAttachVisit'), old = sel.value;
    sel.innerHTML = open.length ? open.map(v => `<option value="${esc(v.id)}">${esc(visitTitle(v))}</option>`).join('') : '<option value="">Planlı randevu yok</option>';
    if (open.some(v => v.id === old)) sel.value = old;
    sel.hidden = !open.length;
    $('svbAttachBtn').textContent = open.length ? 'Randevuya ekle' : 'Yeni randevu oluştur';
  }
  function renderPick(d) {
    const list = M.unassignedOpenIssues(d);
    for (const id of [...visitPick]) if (!list.some(i => i.id === id)) visitPick.delete(id);
    $('svbVisitPick').innerHTML = list.length ? list.map(i => `<label class="svb-pickrow"><input type="checkbox" data-svb-vpick="${esc(i.id)}" ${visitPick.has(i.id) ? 'checked' : ''} /> <span><strong>${esc(i.title)}</strong> <small>${fmt(i.reportDate)}</small></span></label>`).join('') : '<p class="muted">Randevusuz açık arıza yok. Randevuyu arıza eklemeden de oluşturabilirsiniz.</p>';
  }
  function statusOptions(cur) { return Object.entries(M.TYPES).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v)}</option>`).join(''); }
  function outcomeOptions(cur) { return Object.entries(M.OUTCOMES).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v)}</option>`).join(''); }
  function renderVisits(d) {
    const { open, rest } = orderVisits(d);
    for (const v of open) if (!seenVisits.has(v.id)) { seenVisits.add(v.id); openCards.add(v.id); }
    for (const v of rest) seenVisits.add(v.id);
    const un = M.unassignedOpenIssues(d);
    const card = v => {
      const rows = M.issuesOfVisit(d, v.id), sum = M.outcomeSummary(rows);
      const pending = sum.pending || 0, allDecided = rows.length > 0 && !pending;
      const chips = Object.entries(sum).map(([k, n]) => `<span class="svb-chip o-${k}">${n} ${esc(M.OUTCOMES[k].toLowerCase())}</span>`).join('');
      const issuesHtml = rows.length ? rows.map(r => `<div class="svb-issue">
          <div class="svb-main"><strong>${esc(r.issue.title)}</strong><small>Bildirim: ${fmt(r.issue.reportDate)} · Durum: ${esc(M.ISSUE_STATUS[r.issue.status] || '')}${r.inferred ? ' · eski kayıttan' : ''}${r.decidedDate ? ' · Karar: ' + fmt(r.decidedDate) : ''}</small>${r.issue.symptom ? `<p>${esc(short(r.issue.symptom, 160))}</p>` : ''}</div>
          <div class="svb-ctl"><label>Sonuç <select data-svb-outcome="${esc(r.issue.id)}" data-svb-visit="${esc(v.id)}">${outcomeOptions(r.outcome)}</select></label>
            <label>Not <input data-svb-note="${esc(r.issue.id)}" data-svb-visit="${esc(v.id)}" maxlength="2000" value="${esc(r.note)}" placeholder="Servis notu (isteğe bağlı)" /></label></div>
          <div class="svb-side"><button type="button" class="link-btn" data-svb-case="${esc(r.issue.id)}">Dosyayı aç</button><button type="button" class="link-btn maintenance-delete" data-svb-detach="${esc(r.issue.id)}" data-svb-visit="${esc(v.id)}">Randevudan çıkar</button></div></div>`).join('')
        : '<p class="muted svb-empty">Bu randevuya henüz arıza eklenmedi.</p>';
      const addHtml = un.length ? `<details class="svb-add"><summary>Arıza ekle (${un.length} randevusuz)</summary><div class="svb-picklist">${un.map(i => `<label class="svb-pickrow"><input type="checkbox" data-svb-add="${esc(v.id)}" value="${esc(i.id)}" /> <span><strong>${esc(i.title)}</strong> <small>${fmt(i.reportDate)}</small></span></label>`).join('')}</div><button type="button" class="secondary" data-svb-addgo="${esc(v.id)}">Seçilenleri ekle</button></details>` : '';
      return `<details class="svb-visit st-${esc(v.status)}" data-svb-card="${esc(v.id)}" ${openCards.has(v.id) ? 'open' : ''}>
        <summary><span class="svb-vtitle"><strong>${esc(visitTitle(v))}</strong><small>${rows.length} arıza${v.orderNo ? ' · ' + esc(v.orderNo) : ''}</small></span><span class="svb-chips">${chips}</span><span class="service-pill ${v.status === 'closed' ? 'ok' : v.status === 'cancelled' ? 'neutral' : 'warn'}">${esc(M.TYPES[v.status] || '')}</span></summary>
        <div class="svb-vbody">${issuesHtml}${addHtml}
          <div class="svb-vfoot"><label>Randevu durumu <select data-svb-status="${esc(v.id)}">${statusOptions(v.status)}</select></label>
            <button type="button" class="secondary" data-svb-copy="${esc(v.id)}">Arıza listesini kopyala</button>
            <button type="button" class="secondary" data-svb-editvisit="${esc(v.id)}">Randevuyu düzenle</button>
            ${OPEN(v) && allDecided ? `<button type="button" data-svb-close="${esc(v.id)}">Randevuyu tamamlandı yap</button>` : ''}</div>
          ${OPEN(v) && pending ? `<p class="muted svb-hint">${pending} arızanın sonucu bekleniyor. Servisten döndüğünüzde her arıza için sonucu seçin.</p>` : ''}</div></details>`;
    };
    $('svbVisits').innerHTML = (open.length ? `<h3 class="svb-h">Yaklaşan / devam eden</h3>${open.map(card).join('')}` : '<p class="muted svb-empty">Planlı randevu yok. “+ Yeni randevu” ile oluşturabilirsiniz.</p>') + (rest.length ? `<h3 class="svb-h">Geçmiş randevular</h3>${rest.map(card).join('')}` : '');
  }
  function render() {
    if (!$('svbInbox')) return;
    const d = svc(); renderTabs(d); renderComponents(d); renderInbox(d); renderPick(d); renderVisits(d);
  }

  /* ---------- İşlemler ---------- */
  function attach(visitId, ids) {
    if (!ids.length) { toast('Önce eklenecek arızaları işaretleyin.', 'warn'); return; }
    const r = update(s => M.attachIssues(s, visitId, ids, { newId: newid, today: today() }));
    if (!r.ok) { toast(r.errors.join(' '), 'bad'); return; }
    ids.forEach(id => picked.delete(id)); openCards.add(visitId);
    toast(`${r.added} arıza randevuya eklendi.`);
    render();
  }
  function applyOutcome(visitId, issueId) {
    const sel = document.querySelector(`[data-svb-outcome="${CSS.escape(issueId)}"][data-svb-visit="${CSS.escape(visitId)}"]`);
    const note = document.querySelector(`[data-svb-note="${CSS.escape(issueId)}"][data-svb-visit="${CSS.escape(visitId)}"]`);
    if (!sel) return;
    const r = update(s => M.setOutcome(s, visitId, issueId, sel.value, note ? note.value : '', { newId: newid, today: today() }));
    if (!r.ok) { toast(r.errors.join(' '), 'bad'); return; }
    toast(`Sonuç kaydedildi: ${M.OUTCOMES[sel.value]}. Arıza durumu: ${M.ISSUE_STATUS[r.issue.status] || '—'}${r.issue.stage ? ' · ' + (M.STAGES[r.issue.stage] || '') : ''}.`);
    render();
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* eski tarayıcı için yedek */ }
    try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) return true; } catch { /* aşağıda istem gösterilir */ }
    window.prompt('Metni kopyalayın:', text); return false;
  }
  function toggleVisitForm(open) {
    const f = $('svbVisitForm'); const show = open ?? f.hidden; f.hidden = !show;
    if (show) {
      if (!$('svbVisitDate').value) $('svbVisitDate').value = today();
      visitPick.clear(); const un = M.unassignedOpenIssues(svc());
      (picked.size ? [...picked] : un.map(i => i.id)).forEach(id => visitPick.add(id));
      renderPick(svc()); $('svbVisitFeedback').textContent = '';
      f.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); $('svbVisitDate').focus({ preventScroll: true });
    }
  }
  function submitQuick(ev) {
    ev.preventDefault();
    const r = { id: newid(), firstVisitId: '', reportDate: $('svbDate').value, reportTime: $('svbTime').value, title: $('svbTitle').value.trim(), componentId: $('svbComponent').value, status: 'open', stage: 'reported', relatedIssueId: '', symptom: $('svbSymptom').value.trim(), notes: '', evidenceUrl: $('svbEvidence').value.trim() };
    const errors = M.validateIssue(r, svc());
    if (errors.length) { $('svbQuickFeedback').textContent = errors.join(' '); return; }
    update(s => { s.issues.push(r); });
    resetQuick(); $('svbQuickFeedback').textContent = 'Arıza deftere eklendi. Randevu alınca “Randevular” sekmesinden ekleyebilirsiniz.';
    $('svbTitle').focus({ preventScroll: true });
  }
  function resetQuick() { $('svbQuickForm').reset(); $('svbDate').value = today(); }
  function submitVisit(ev) {
    ev.preventDefault();
    const odo = $('svbVisitOdo').value;
    const r = { id: newid(), entryDate: $('svbVisitDate').value, entryTime: $('svbVisitTime').value, exitDate: '', odo: odo === '' ? null : Number(odo), status: 'planned', center: $('svbVisitCenter').value.trim(), orderNo: $('svbVisitOrder').value.trim(), maintenanceId: '', totalCost: null, paidCost: null, documentUrl: '', notes: '' };
    const errors = M.validateVisit(r);
    if (errors.length) { $('svbVisitFeedback').textContent = errors.join(' '); return; }
    const ids = [...visitPick];
    const res = update(s => { s.visits.push(r); return ids.length ? M.attachIssues(s, r.id, ids, { newId: newid, today: today() }) : { ok: true, added: 0 }; });
    openCards.add(r.id); picked.clear(); visitPick.clear();
    $('svbVisitForm').reset(); $('svbVisitForm').hidden = true;
    toast(res.added ? `Randevu oluşturuldu ve ${res.added} arıza eklendi.` : 'Randevu oluşturuldu.');
    render();
  }

  /* ---------- Olaylar ---------- */
  function init() {
    if (!$('svbInbox')) return;
    $('svbDate').value = today();
    $('svbQuickForm').addEventListener('submit', submitQuick);
    $('svbVisitForm').addEventListener('submit', submitVisit);
    $('svbVisits').addEventListener('toggle', ev => { const c = ev.target.closest?.('[data-svb-card]'); if (c && ev.target === c) { if (c.open) openCards.add(c.dataset.svbCard); else openCards.delete(c.dataset.svbCard); } }, true);
    $('service').addEventListener('click', ev => {
      const b = ev.target.closest('button,[data-svc-viewbtn]'); if (!b) return;
      if (b.dataset.svcViewbtn) { showView(b.dataset.svcViewbtn); return; }
      if (b.id === 'svbNewVisitToggle') { toggleVisitForm(); return; }
      if (b.id === 'svbVisitCancel') { toggleVisitForm(false); return; }
      if (b.id === 'svbAttachBtn') {
        const sel = $('svbAttachVisit');
        if (sel.hidden || !sel.value) { showView('randevu'); toggleVisitForm(true); return; }
        attach(sel.value, [...picked]); return;
      }
      if (b.dataset.svbEdit) { if (typeof window.serviceEdit === 'function') window.serviceEdit('issue', b.dataset.svbEdit); return; }
      if (b.dataset.svbCase) { window.T10XServiceWorkflowUI?.openCase?.(b.dataset.svbCase); showView('dosya'); setTimeout(() => $('svFlowDetail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); return; }
      if (b.dataset.svbAddgo) { const v = b.dataset.svbAddgo; attach(v, [...document.querySelectorAll(`[data-svb-add="${CSS.escape(v)}"]:checked`)].map(x => x.value)); return; }
      if (b.dataset.svbDetach) {
        if (!confirm('Bu arıza randevudan çıkarılsın mı? Arıza kaydı silinmez, tekrar eklenebilir.')) return;
        update(s => M.detachIssue(s, b.dataset.svbVisit, b.dataset.svbDetach)); toast('Arıza randevudan çıkarıldı.'); render(); return;
      }
      if (b.dataset.svbCopy) { const text = M.appointmentText(svc(), b.dataset.svbCopy); copyText(text).then(ok => toast(ok ? 'Arıza listesi panoya kopyalandı. WhatsApp veya e-postaya yapıştırabilirsiniz.' : 'Kopyalama için metin gösterildi.')); return; }
      if (b.dataset.svbEditvisit) { if (typeof window.serviceEdit === 'function') window.serviceEdit('visit', b.dataset.svbEditvisit); return; }
      if (b.dataset.svbClose) { update(s => { const v = s.visits.find(x => x.id === b.dataset.svbClose); if (v) v.status = 'closed'; }); toast('Randevu tamamlandı olarak işaretlendi.'); render(); }
    });
    $('service').addEventListener('change', ev => {
      const t = ev.target;
      if (t.dataset.svbPick) { t.checked ? picked.add(t.dataset.svbPick) : picked.delete(t.dataset.svbPick); renderAttachBar(); return; }
      if (t.dataset.svbVpick) { t.checked ? visitPick.add(t.dataset.svbVpick) : visitPick.delete(t.dataset.svbVpick); return; }
      if (t.dataset.svbOutcome) { applyOutcome(t.dataset.svbVisit, t.dataset.svbOutcome); return; }
      if (t.dataset.svbNote) { applyOutcome(t.dataset.svbVisit, t.dataset.svbNote); return; }
      if (t.dataset.svbStatus) {
        const id = t.dataset.svbStatus, status = t.value;
        update(s => { const v = s.visits.find(x => x.id === id); if (v) v.status = status; });
        if (status === 'planned' || status === 'active') openCards.add(id);
        toast(`Randevu durumu: ${M.TYPES[status]}.`); render();
      }
    });
    showView('defter'); render();
  }
  function openVisit(id){showView('randevu');openCards.add(id);render();const card=[...document.querySelectorAll('[data-svb-card]')].find(x=>x.dataset.svbCard===id);if(card){card.open=true;card.scrollIntoView({block:'start',behavior:'smooth'});}}
  window.T10XServiceBoardUI = { render, showView, openVisit };
  init();
})();
