/* Router: screen registry, hash deep links, view transitions, navigation lock. */
(function () {
  var screens = {};
  var order = [];
  var current = null;      // { id, def }
  var locked = false;
  var listeners = [];
  var pendingId = null;
  var suppressHash = false;
  var fallback = 'home';

  function register(id, def) { def.id = id; screens[id] = def; order.push(id); }

  function appEl() { return document.getElementById('app'); }
  function screenEl() { return document.getElementById('screen'); }

  function mount(id, opts) {
    var def = screens[id];
    var host = screenEl();
    if (current && current.def.destroy) { try { current.def.destroy(); } catch (e) { /* keep going */ } }
    Core.closeSheet(true);
    host.innerHTML = '';
    var app = appEl();
    app.setAttribute('data-screen', id);
    app.setAttribute('data-state', 'loading');
    app.setAttribute('data-tone', def.tone || 'light');
    current = { id: id, def: def };
    def.render(host, opts || {});
    Core.hydrateIcons(host);
    if (app.getAttribute('data-state') === 'loading') app.setAttribute('data-state', 'ready');
    var h = host.querySelector('.scr'); if (h) { h.setAttribute('tabindex', '-1'); }
  }

  async function go(id, opts) {
    opts = opts || {};
    if (!screens[id]) id = screens[fallback] ? fallback : order[0];
    if (locked) { pendingId = id; return; }
    if (current && current.id === id && !opts.force) { return; }
    locked = true;
    var first = !current;
    var useVT = !first && !opts.instant && !Core.reduced() && typeof document.startViewTransition === 'function';
    try {
      if (useVT) {
        var vt = document.startViewTransition(function () { mount(id, opts); });
        vt.ready.catch(function () { /* skipped transition is fine */ });
        vt.finished.catch(function () { /* ignore */ });
        try { await vt.updateCallbackDone; } catch (e) { /* ignore */ }
        try { await vt.finished; } catch (e) { /* ignore */ }
      } else {
        mount(id, opts);
      }
    } finally {
      locked = false;
    }
    if (location.hash !== '#' + id) { suppressHash = true; location.hash = id; }
    listeners.forEach(function (fn) { fn(id); });
    var nxt = pendingId; pendingId = null;
    if (nxt && nxt !== id) go(nxt);
  }

  function onHash() {
    if (suppressHash) { suppressHash = false; return; }
    var id = location.hash.replace('#', '');
    if (id && screens[id]) go(id);
  }

  function init(defaultId, fallbackId) {
    fallback = fallbackId || (screens.home ? 'home' : defaultId);
    window.addEventListener('hashchange', onHash);
    var host = screenEl();
    host.addEventListener('click', function (e) {
      var g = e.target.closest('[data-go]');
      if (g) { e.preventDefault(); go(g.getAttribute('data-go')); return; }
      var b = e.target.closest('[data-back]');
      if (b) { e.preventDefault(); go(b.getAttribute('data-back')); }
    });
    var id = location.hash.replace('#', '');
    var explicit = !!(id && screens[id]);
    Router.bootedWithHash = explicit;
    go(explicit ? id : defaultId, { instant: true });
  }

  window.Router = {
    register: register, go: go, init: init, current: function () { return current && current.id; },
    onChange: function (fn) { listeners.push(fn); }, order: order, screens: screens, bootedWithHash: false
  };
})();
