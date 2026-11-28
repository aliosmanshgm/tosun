/* T10X v0.16.0 — Menü grupları, açık/koyu tema ve veri menüsü davranışı.
   Sayfa mantığına dokunmaz: sekme düğmeleri (.tab) ve showTab() aynen kullanılır. */
(function () {
  'use strict';
  var KEY = 't10xTheme';
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var NAMES = { system: 'Sistem', light: 'Açık', dark: 'Koyu' };

  function readPref() {
    try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system'; }
    catch (e) { return 'system'; }
  }
  function savePref(p) {
    try { if (p === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch (e) { /* ayar kaydedilemezse oturum boyunca geçerli kalır */ }
  }
  function applyTheme(p) {
    var t = p === 'system' ? (mq && mq.matches ? 'dark' : 'light') : p;
    root.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0c1216' : '#eef1f4');
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.setAttribute('data-pref', p);
      btn.setAttribute('aria-label', 'Tema: ' + NAMES[p] + '. Değiştirmek için dokunun');
      btn.title = 'Tema: ' + NAMES[p];
    }
  }

  var pref = readPref();
  applyTheme(pref);
  if (mq) {
    var onSys = function () { if (readPref() === 'system') applyTheme('system'); };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }
  var toggle = document.getElementById('themeToggle');
  if (toggle) toggle.addEventListener('click', function () {
    var order = ['system', 'light', 'dark'];
    pref = order[(order.indexOf(readPref()) + 1) % order.length];
    savePref(pref);
    applyTheme(pref);
  });

  /* ---- Gruplanmış menü ---- */
  var groups = [].slice.call(document.querySelectorAll('.nav-group'));
  function setOpen(g, open) {
    g.classList.toggle('open', open);
    var t = g.querySelector('.nav-trigger');
    if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeAll(except) {
    groups.forEach(function (g) { if (g !== except) setOpen(g, false); });
    document.body.classList.toggle('nav-open', !!except && except.classList.contains('open'));
  }
  groups.forEach(function (g) {
    var t = g.querySelector('.nav-trigger');
    if (!t) return;
    t.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !g.classList.contains('open');
      closeAll(willOpen ? g : null);
      setOpen(g, willOpen);
      document.body.classList.toggle('nav-open', willOpen);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.nav-group')) closeAll(null);
    var dm = document.querySelector('.data-menu[open]');
    if (dm && !dm.contains(e.target)) dm.removeAttribute('open');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeAll(null);
      var dm = document.querySelector('.data-menu[open]');
      if (dm) dm.removeAttribute('open');
    }
  });
  var scrim = document.getElementById('navScrim');
  if (scrim) scrim.addEventListener('click', function () { closeAll(null); });

  /* Sekme seçilince menüyü kapat ve sayfanın başına git (sayfa içi kaydırma, showTab'dan sonra gelir) */
  [].slice.call(document.querySelectorAll('.appnav .tab')).forEach(function (b) {
    b.addEventListener('click', function () { closeAll(null); window.scrollTo(0, 0); });
  });

  /* Hangi grubun etkin olduğunu .tab.active sınıfından türet (showTab hangi yoldan çağrılırsa çağrılsın çalışır) */
  function syncActive() {
    groups.forEach(function (g) { g.classList.toggle('active', !!g.querySelector('.tab.active')); });
    [].slice.call(document.querySelectorAll('.appnav .tab')).forEach(function (b) {
      if (b.classList.contains('active')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  if (window.MutationObserver) {
    var mo = new MutationObserver(syncActive);
    [].slice.call(document.querySelectorAll('.appnav .tab')).forEach(function (b) {
      mo.observe(b, { attributes: true, attributeFilter: ['class'] });
    });
  }
  syncActive();
})();
