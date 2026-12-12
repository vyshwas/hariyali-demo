/* Core: state, helpers, coordinate stylesheet, in-app sheets (dialogs), toast. */
(function () {
  /* A page can set window.HCoreConfig = { key, defaults } before this file (the nursery app does). */
  var CFG = window.HCoreConfig || {};
  var KEY = CFG.key || 'hariyali-demo-v3';
  var DEFAULTS = CFG.defaults || {
    bundle: 'signature', seat: 'B2', slot: null, paid: false, careAdded: false, carePlan: 'monthly',
    lang: 'en', reduce: false, budget: 30000, spaceType: 'Clinic', waters: 'Staff', pets: false,
    frame: true, chapter: 1,
    loc: null, cart: {}, shop: 'n1', tier: 'all', favs: [], homeFilters: [], finder: {}, search: null, pay: 'upi', lastOrder: null
  };
  var state = {};
  function load() {
    var saved = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
    Object.keys(DEFAULTS).forEach(function (k) { state[k] = (k in saved) ? saved[k] : JSON.parse(JSON.stringify(DEFAULTS[k])); });
  }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function reset() { try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } load(); }
  load();

  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(state.reduce || (mqReduce && mqReduce.matches)); }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function rupee(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* Icons declared as data-icon in static markup */
  function hydrateIcons(root) {
    $$('[data-icon]', root).forEach(function (n) {
      if (!n.firstChild) { n.innerHTML = Icon(n.getAttribute('data-icon'), parseInt(n.getAttribute('data-size') || '16', 10)); }
    });
  }

  /* Image-space coordinates become classes, so markup carries no inline styles. */
  function buildCoords() {
    var D = HD, css = '';
    D.placements.forEach(function (p) {
      var ar = p.ar * (1 - p.pot) / 0.9;
      css += '.p-' + p.id + '{--x:' + p.x + '%;--y:' + p.y + '%;--h:' + p.h + '%;--ar:' + ar.toFixed(4) + ';--pot:' + p.pot + ';--potar:' + (p.potar || '100 / 110') + ';--depth:' + p.depth + '}\n';
    });
    D.seats.forEach(function (s) { css += '.seat-' + s.id + '{--x:' + s.x + '%;--y:' + s.y + '%}\n'; });
    Object.keys(D.planSpots).forEach(function (k) { var s = D.planSpots[k]; css += '.ps-' + k + '{--x:' + s.x + '%;--y:' + s.y + '%}\n'; });
    D.hotspots.forEach(function (h) { css += '.hs-' + h.id + '{--x:' + h.x + '%;--y:' + h.y + '%}\n'; });
    D.draftBoxes.forEach(function (b) { css += '.db-' + b.id + '{--x:' + b.x + '%;--y:' + b.y + '%;--w:' + b.w + '%;--h:' + b.h + '%}\n'; });
    var st = document.getElementById('coords');
    if (!st) { st = document.createElement('style'); st.id = 'coords'; document.head.appendChild(st); }
    st.textContent = css;
  }

  /* ---------- Sheets: in-app dialogs. Never <dialog>.showModal(). ---------- */
  var sheetCtx = null;
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

  function setInert(on) {
    ['screen', 'demoMark'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n) { if (on) n.setAttribute('inert', ''); else n.removeAttribute('inert'); }
    });
  }
  function closeSheet(silent) {
    if (!sheetCtx) return;
    var ctx = sheetCtx; sheetCtx = null;
    var layer = document.getElementById('layer');
    layer.setAttribute('data-open', 'false');
    layer.innerHTML = '';
    setInert(false);
    document.removeEventListener('keydown', ctx.onKey, true);
    if (ctx.opener && document.contains(ctx.opener)) { try { ctx.opener.focus(); } catch (e) { /* ignore */ } }
    if (!silent && ctx.onClose) ctx.onClose();
  }
  function openSheet(opt) {
    if (sheetCtx) closeSheet(true);
    var layer = document.getElementById('layer');
    var id = 'sheet-title-' + Date.now();
    layer.innerHTML =
      '<div class="scrim' + (opt.clear ? ' scrim--clear' : '') + '" data-sheet-close></div>' +
      '<div class="sheet' + (opt.dark ? ' sheet--dark on-dark' : '') + (opt.cls ? ' ' + opt.cls : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '">' +
      '<div class="sheet-head"><h2 class="sheet-title" id="' + id + '">' + opt.title + '</h2>' +
      '<button class="icon-btn" type="button" data-sheet-close aria-label="Close">' + Icon('close', 22) + '</button></div>' +
      '<div class="sheet-body">' + opt.html + '</div></div>';
    layer.setAttribute('data-open', 'true');
    var sheet = layer.querySelector('.sheet');
    hydrateIcons(sheet);
    setInert(true);
    var ctx = { opener: document.activeElement, onClose: opt.onClose, sheet: sheet };
    ctx.onKey = function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); return; }
      if (e.key === 'Tab') {
        var f = $$(FOCUSABLE, sheet).filter(function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!sheet.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', ctx.onKey, true);
    layer.onclick = function (e) { if (e.target.closest('[data-sheet-close]')) closeSheet(); };
    sheetCtx = ctx;
    var focusTarget = opt.focus ? $(opt.focus, sheet) : $('.icon-btn', sheet);
    setTimeout(function () { (focusTarget || sheet).focus && (focusTarget || sheet).focus(); }, 30);
    if (opt.onOpen) opt.onOpen(sheet);
    return { el: sheet, close: closeSheet };
  }

  var toastTimer = null;
  function toast(text) {
    var app = document.getElementById('app');
    var old = $('.toast', app); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text;
    app.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.remove(); }, 3200);
  }

  /* Decode every image in a list before a camera move, so no frame is blank. */
  function preload(urls) {
    return Promise.all(urls.map(function (u) {
      return new Promise(function (res) {
        var im = new Image(); im.src = u;
        if (im.decode) { im.decode().then(res, res); } else { im.onload = im.onerror = res; }
      });
    }));
  }

  function topbar(o) {
    return '<header class="topbar">' +
      (o.back ? '<button class="icon-btn" type="button" data-back="' + o.back + '" aria-label="Back">' + Icon('arrow-left', 24) + '</button>' : '<span class="topbar-gap"></span>') +
      '<h1 class="topbar-title t-caption">' + o.title + '</h1></header>';
  }

  /* Read a picked photo into a small JPEG data URL (longest side max px), so it fits in browser storage.
     Resolves '' when there is no file or it cannot be read. */
  function readPhoto(file, max) {
    return new Promise(function (resolve) {
      if (!file || !/^image\//.test(file.type || '')) { resolve(''); return; }
      var fr = new FileReader();
      fr.onerror = function () { resolve(''); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { resolve(''); };
        img.onload = function () {
          var m = max || 480, k = Math.min(1, m / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          try { resolve(c.toDataURL('image/jpeg', 0.72)); } catch (e) { resolve(''); }
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  window.Core = {
    state: state, save: save, reset: reset, reduced: reduced, $: $, $$: $$, rupee: rupee, wait: wait,
    hydrateIcons: hydrateIcons, buildCoords: buildCoords, openSheet: openSheet, closeSheet: closeSheet,
    sheetOpen: function () { return !!sheetCtx; }, toast: toast, preload: preload, topbar: topbar, readPhoto: readPhoto
  };
})();
