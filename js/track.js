/* Usability tracking for the Hariyali test builds (buyer app and nursery app).
   Records where people tap and which screens they visit, so the owner can improve the app.
   NEVER records what a person types: no input, textarea or select values, and no text inside them.
   Nothing is recorded until the visitor presses OK on the notice.
   Every public call is wrapped: a tracking error can never break the app.
   Set trackUrl (the Google Apps Script address) and, optionally, clarityId below. Steps: docs/USABILITY-TRACKING.md */
(function () {
  var CONFIG = {
    trackUrl: '',        /* Apps Script web app URL. Empty = events stay on this device only. */
    clarityId: '',       /* Optional Microsoft Clarity project id (heatmaps, recordings). Empty = off. */
    appVersion: '2026-12-13'
  };

  var K = { consent: 'hy-track-consent', vid: 'hy-track-vid', log: 'hy-track-log', queue: 'hy-track-queue', sid: 'hy-track-sid', n: 'hy-track-n' };
  var CAP = 2000, FLUSH_MS = 10000, CHUNK = 100;
  var BAD_KEYS = /^(name|phone|mobile|email|address|value|text|query|q|search|otp|code|password|message|note|contact|street|house)$/i;

  var OFF = /[?&]notrack/.test(location.search);   /* the usability report loads the app with ?notrack=1 */
  var memory = { log: [], queue: [], fresh: [] };   /* fallback when localStorage is blocked */
  var state = { consent: null, app: 'buyer', vid: '', sid: '', n: 0, screen: '', screenAt: 0, maxScroll: 0, started: false, clicks: [], lastRage: 0, lastErr: {}, timer: null, persistT: null, loaded: false };

  function safe(fn) { return function () { try { return fn.apply(this, arguments); } catch (e) { return undefined; } }; }

  /* ---------- storage helpers ---------- */
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function readList(k) { try { var a = JSON.parse(lsGet(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return memory[k === K.log ? 'log' : 'queue'].slice(); } }
  function writeList(k, a) {
    if (a.length > CAP) a = a.slice(a.length - CAP);
    if (!lsSet(k, JSON.stringify(a))) { memory[k === K.log ? 'log' : 'queue'] = a; }
  }
  function rid(len) {
    var s = '';
    try { var b = new Uint8Array(len); window.crypto.getRandomValues(b); for (var i = 0; i < len; i++) s += (b[i] % 36).toString(36); return s; } catch (e) { /* fall through */ }
    while (s.length < len) s += Math.random().toString(36).slice(2);
    return s.slice(0, len);
  }

  /* ---------- identity ---------- */
  function ids() {
    state.app = /\/seller(\/|$)/.test(location.pathname) || document.body && document.body.classList.contains('seller') ? 'seller' : 'buyer';
    state.vid = lsGet(K.vid) || ''; if (!state.vid) { state.vid = 'v' + rid(12); lsSet(K.vid, state.vid); }
    state.sid = ssGet(K.sid) || ''; if (!state.sid) { state.sid = 's' + rid(10); ssSet(K.sid, state.sid); ssSet(K.n, '0'); }
    state.n = parseInt(ssGet(K.n) || '0', 10) || 0;
    var c = lsGet(K.consent); state.consent = (c === 'ok' || c === 'no') ? c : null;
  }

  /* ---------- core: event() ---------- */
  function clean(props) {
    var out = {}; if (!props || typeof props !== 'object') return out;
    Object.keys(props).forEach(function (k) {
      if (BAD_KEYS.test(k)) return;
      var v = props[k];
      if (typeof v === 'string') out[k] = v.slice(0, 120);
      else if (typeof v === 'number') out[k] = isFinite(v) ? Math.round(v * 1000) / 1000 : null;
      else if (typeof v === 'boolean' || v === null) out[k] = v;
    });
    return out;
  }
  function currentScreen() { var a = document.getElementById('app'); return a ? (a.getAttribute('data-screen') || '') : ''; }

  function push(ev) {
    memory.fresh.push(ev);
    if (!state.persistT) state.persistT = setTimeout(persist, 800);
  }
  function persist() {
    state.persistT = null;
    var f = memory.fresh; if (!f.length) return;
    memory.fresh = [];
    writeList(K.log, readList(K.log).concat(f));
    if (CONFIG.trackUrl) writeList(K.queue, readList(K.queue).concat(f));
  }

  function event(name, props, opts) {
    if (OFF) return;
    if (state.consent !== 'ok') return;
    if (!state.vid) ids();
    state.n += 1; ssSet(K.n, String(state.n));
    var ev = { id: state.sid + '-' + state.n, t: new Date().toISOString(), app: state.app, sid: state.sid, name: String(name).slice(0, 40),
      screen: currentScreen(), p: clean(props) };
    ev.vid = state.vid;
    push(ev);
  }

  /* ---------- environment ---------- */
  function browserOs() {
    var ua = navigator.userAgent || '', b = 'Other', o = 'Other';
    if (/Edg\//.test(ua)) b = 'Edge'; else if (/OPR\/|Opera/.test(ua)) b = 'Opera'; else if (/SamsungBrowser/.test(ua)) b = 'Samsung Internet';
    else if (/Firefox\/|FxiOS/.test(ua)) b = 'Firefox'; else if (/Chrome\/|CriOS/.test(ua)) b = 'Chrome'; else if (/Safari\//.test(ua)) b = 'Safari';
    if (/Android/.test(ua)) o = 'Android'; else if (/iPhone|iPad|iPod/.test(ua)) o = 'iOS'; else if (/Windows/.test(ua)) o = 'Windows';
    else if (/Mac OS X|Macintosh/.test(ua)) o = 'macOS'; else if (/CrOS/.test(ua)) o = 'ChromeOS'; else if (/Linux/.test(ua)) o = 'Linux';
    return { browser: b, os: o };
  }
  function refHost() { try { return document.referrer ? new URL(document.referrer).host : ''; } catch (e) { return ''; } }
  function sessionStart() {
    if (state.started) return; state.started = true;
    var bo = browserOs(), tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* ignore */ }
    event('session_start', {
      vw: window.innerWidth, vh: window.innerHeight, dpr: window.devicePixelRatio || 1,
      touch: ('ontouchstart' in window) || (navigator.maxTouchPoints > 0), browser: bo.browser, os: bo.os,
      lang: navigator.language || '', ref: refHost(), tz: tz, version: CONFIG.appVersion
    });
    screenChanged(true);
  }

  /* ---------- screens and scroll ---------- */
  function emitScroll() {
    if (state.maxScroll > 0 && state.screen) event('scroll_depth', { pct: Math.round(state.maxScroll * 20) * 5, of: state.screen });
    state.maxScroll = 0;
  }
  function screenChanged(first) {
    var s = currentScreen(); if (!s || (s === state.screen && !first)) return;
    var now = Date.now(), prev = state.screen;
    if (prev) emitScroll();
    event('screen_view', { screen: s, from: prev || null, prev_ms: prev ? now - state.screenAt : null });
    state.screen = s; state.screenAt = now; state.maxScroll = 0;
  }
  function onScroll(e) {
    var t = e.target; if (!t || t === document) t = document.scrollingElement || document.documentElement;
    if (!t || !t.scrollHeight || t.scrollHeight <= t.clientHeight + 8) return;
    var d = (t.scrollTop + t.clientHeight) / t.scrollHeight;
    if (d > state.maxScroll) state.maxScroll = Math.min(1, d);
  }

  /* ---------- clicks ---------- */
  var INTERACTIVE = 'a[href],button,input,select,textarea,summary,label,[role="button"],[role="radio"],[role="switch"],[role="tab"],[role="checkbox"],[role="link"],[tabindex]:not([tabindex="-1"]),[data-go],[data-back],[data-sheet-close],[onclick]';
  function interactiveOf(el) {
    var i = el.closest ? el.closest(INTERACTIVE) : null; if (i) return i;
    try { if (window.getComputedStyle(el).cursor === 'pointer') return el; } catch (e) { /* ignore */ }
    return null;
  }
  function selectorOf(el) {
    if (!el || el.nodeType !== 1) return '';
    var tag = el.tagName.toLowerCase(), s = tag;
    if (el.id && el.id.length < 40) s += '#' + el.id;
    else {
      var data = [];
      for (var i = 0; i < el.attributes.length && data.length < 2; i++) {
        var a = el.attributes[i];
        if (/^data-/.test(a.name) && a.name !== 'data-screen' && a.name !== 'data-state' && a.name !== 'data-tone') data.push('[' + a.name + (a.value ? '="' + a.value.slice(0, 24) + '"' : '') + ']');
      }
      s += data.join('');
      if (!data.length && el.classList && el.classList.length) s += '.' + Array.prototype.slice.call(el.classList, 0, 3).join('.');
      if (!data.length && !(el.classList && el.classList.length) && el.parentElement) {
        var p = el.parentElement; s = p.tagName.toLowerCase() + (p.id ? '#' + p.id : (p.classList && p.classList.length ? '.' + p.classList[0] : '')) + ' > ' + s;
      }
    }
    return s.slice(0, 120);
  }
  function labelOf(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.matches('input,textarea,select') || el.isContentEditable || el.querySelector('input,textarea,select')) return '';
    if (el.closest('[data-track-mask]')) return '';   /* elements that echo typed text */
    var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) t = (el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    return t.slice(0, 60);
  }
  function onClick(e) {
    if (state.consent !== 'ok') return;
    var t = e.target; if (!t || t.nodeType !== 1) return;
    if (t.closest && t.closest('#hyTrackBanner')) return;
    var app = document.getElementById('app'); if (!app) return;
    var r = app.getBoundingClientRect();
    var kbd = e.detail === 0 && !e.clientX && !e.clientY;
    var hit = interactiveOf(t), el = hit || t;
    var props = {
      sel: selectorOf(el), label: hit ? labelOf(hit) : '', interactive: !!hit,
      x: kbd || !r.width ? null : Math.round(((e.clientX - r.left) / r.width) * 1000) / 1000,
      y: kbd || !r.height ? null : Math.round(((e.clientY - r.top) / r.height) * 1000) / 1000,
      px: kbd ? null : Math.round(e.clientX), py: kbd ? null : Math.round(e.clientY), kbd: kbd
    };
    event('click', props);
    if (!hit) event('dead_click', { sel: props.sel, x: props.x, y: props.y, px: props.px, py: props.py });
    if (!kbd) {
      var now = Date.now();
      state.clicks.push({ t: now, x: e.clientX, y: e.clientY });
      state.clicks = state.clicks.filter(function (c) { return now - c.t <= 700; });
      var near = state.clicks.filter(function (c) { return Math.abs(c.x - e.clientX) <= 30 && Math.abs(c.y - e.clientY) <= 30; });
      if (near.length >= 3 && now - state.lastRage > 1000) {
        state.lastRage = now;
        event('rage_click', { sel: props.sel, count: near.length, x: props.x, y: props.y, px: props.px, py: props.py });
      }
    }
  }

  /* ---------- form errors: field id/name only, never the value ---------- */
  function watchErrors(app) {
    if (!window.MutationObserver) return;
    new MutationObserver(safe(function (list) {
      list.forEach(function (m) {
        var el = m.target;
        if (!el || el.getAttribute('aria-invalid') !== 'true') return;
        var f = el.id || el.getAttribute('name') || el.getAttribute('data-c') || el.tagName.toLowerCase();
        var key = state.screen + '|' + f, now = Date.now();
        if (state.lastErr[key] && now - state.lastErr[key] < 1000) return;
        state.lastErr[key] = now;
        event('form_error', { field: String(f).slice(0, 40) });
      });
    })).observe(app, { subtree: true, attributes: true, attributeFilter: ['aria-invalid'] });
  }

  /* ---------- transport ---------- */
  function send(batch) {
    var body = JSON.stringify({ events: batch }), url = CONFIG.trackUrl;
    try { if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return true; } catch (e) { /* fall back */ }
    try { fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }).catch(function () {}); return true; } catch (e) { return false; }
  }
  function flush() {
    persist();
    if (!CONFIG.trackUrl || state.consent !== 'ok' && !readList(K.queue).length) return;
    var q = readList(K.queue); if (!q.length) return;
    var sent = {};
    for (var i = 0; i < q.length; i += CHUNK) {
      var part = q.slice(i, i + CHUNK);
      if (!send(part)) break;
      part.forEach(function (e) { sent[e.id] = 1; });
    }
    writeList(K.queue, readList(K.queue).filter(function (e) { return !sent[e.id]; }));
  }
  function leaving() {
    if (state.consent === 'ok' && state.started) { emitScroll(); event('session_end', { on: state.screen, ms: Date.now() - state.screenAt }); }
    flush();
  }

  /* ---------- Microsoft Clarity (optional) ---------- */
  function loadClarity() {
    if (!CONFIG.clarityId || state.consent !== 'ok' || window.__hyClarity) return;
    window.__hyClarity = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CONFIG.clarityId);
  }

  /* ---------- consent notice (non-blocking: the screen above it shrinks, nothing is covered) ---------- */
  function injectCss() {
    var st = document.createElement('style');
    st.textContent =
      '.screen{bottom:var(--track-h,0px)}' +
      '.hy-track{position:absolute;left:0;right:0;bottom:0;z-index:30;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));background:var(--paper);color:var(--ink);border-top:1px solid var(--mist);font:var(--fs-caption)/1.35 var(--font-text)}' +
      '.hy-track p{margin:0;flex:1 1 220px}' +
      '.hy-track-b{display:flex;gap:8px;flex:0 0 auto}' +
      '.hy-track-b button{min-height:40px;padding:0 16px;border-radius:var(--r-pill);border:1.5px solid var(--shadenet);font:inherit;font-weight:620;cursor:pointer;background:transparent;color:var(--shadenet-deep)}' +
      '.hy-track-b button.hy-ok{background:var(--shadenet);color:var(--paper)}' +
      '.hy-track-b button:focus-visible{outline:3px solid var(--sun);outline-offset:2px}';
    document.head.appendChild(st);
  }
  function banner() {
    var app = document.getElementById('app'); if (!app || document.getElementById('hyTrackBanner')) return;
    injectCss();
    var b = document.createElement('div');
    b.id = 'hyTrackBanner'; b.className = 'hy-track'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Usability test notice');
    b.innerHTML = '<p>This test version records where you tap and which screens you visit, to improve the app. It never records what you type.</p>' +
      '<div class="hy-track-b"><button type="button" class="hy-ok" data-hy="ok">OK</button><button type="button" data-hy="no">No thanks</button></div>';
    app.insertBefore(b, app.firstChild);
    var h = function () { document.documentElement.style.setProperty('--track-h', b.offsetHeight + 'px'); };
    h(); window.addEventListener('resize', h);
    b._h = h;
    b.addEventListener('click', function (e) {
      var x = e.target.closest('[data-hy]'); if (!x) return;
      choose(x.getAttribute('data-hy'));
    });
  }
  function choose(v) {
    state.consent = v === 'ok' ? 'ok' : 'no'; lsSet(K.consent, state.consent);
    var b = document.getElementById('hyTrackBanner');
    if (b) { window.removeEventListener('resize', b._h); b.remove(); }
    document.documentElement.style.removeProperty('--track-h');
    if (state.consent === 'ok') { sessionStart(); loadClarity(); }
  }

  /* ---------- download the local log ---------- */
  function download() {
    persist();
    var data = { exportedAt: new Date().toISOString(), app: state.app, version: CONFIG.appVersion, consent: state.consent, events: readList(K.log).concat(memory.log) };
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'hariyali-usability-' + state.app + '-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    return data.events.length;
  }

  /* ---------- start ---------- */
  function init() {
    ids();
    var app = document.getElementById('app'); if (!app || OFF) return;
    document.addEventListener('click', safe(onClick), true);
    document.addEventListener('scroll', safe(onScroll), true);
    if (window.MutationObserver) new MutationObserver(safe(function () { screenChanged(false); })).observe(app, { attributes: true, attributeFilter: ['data-screen'] });
    watchErrors(app);
    window.addEventListener('pagehide', safe(leaving));
    document.addEventListener('visibilitychange', safe(function () { if (document.visibilityState === 'hidden') flush(); }));
    state.timer = setInterval(safe(flush), FLUSH_MS);
    if (state.consent === 'ok') { sessionStart(); loadClarity(); }
    else if (state.consent === null) banner();
  }

  window.Track = {
    event: safe(event), download: safe(download), flush: safe(flush),
    consent: function () { return state.consent; }, config: CONFIG, ids: function () { return { vid: state.vid, sid: state.sid, app: state.app }; }
  };
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safe(init)); else safe(init)();
  } catch (e) { /* never break the app */ }
})();
