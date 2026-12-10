/* Nursery Walk + Inspection proof. Signature interaction 2.
   HSR Layout street -> nursery -> path -> bench, then tap a plant to see its 10-point check. */
(function () {
  var D = HD;
  var IMG = { hsr: 'assets/photos/hsr-street.jpg', street: 'assets/photos/nursery-street.jpg', path: 'assets/photos/nursery-path.jpg', bench: 'assets/photos/extra-nursery-kolkata.jpg' };
  var N = { token: 0, anims: [], mode: 'walking', pan: 0, card: null, keyFn: null, drag: null, cleanup: [] };
  var BENCH_H = 600, BENCH_TOP = 96, BENCH_AR = 1600 / 900, VIEW_W = 390;
  var PAN_MIN_X = 0.12;                    // keep the left-edge ornament out of view
  var CROP_Y0 = 0.25;                      // bench crop removes the people at the top
  var HERO = {
    H1: { x: 0.605, y: 0.285, size: 360, ev: [[0.605, 0.255], [0.60, 0.315], [0.625, 0.355]] },
    H2: { x: 0.395, y: 0.395, size: 380, ev: [[0.395, 0.35], [0.40, 0.42], [0.405, 0.48]] },
    H3: { x: 0.262, y: 0.312, size: 500, ev: [[0.258, 0.305], [0.270, 0.330], [0.245, 0.325]] }
  };

  function hs(id) { return D.hotspots.filter(function (h) { return h.id === id; })[0]; }
  function benchW() { return BENCH_H * BENCH_AR; }
  function clampPan(p) { return Math.max(-(benchW() - VIEW_W), Math.min(-(PAN_MIN_X * benchW()), p)); }
  function px(h) { return { x: h.x / 100 * benchW(), y: h.y / 100 * BENCH_H }; }

  /* Hero and evidence crops are background crops of the bench photo (no extra image files). */
  function cropCss(cls, cx, cy, size, aspect) {
    var iw = size / 100, ih = iw * 0.75 * aspect; // image size in units of container width/height
    var px_ = (cx * iw - 0.5) / (iw - 1) * 100;
    var py_ = (cy * ih - 0.5) / (ih - 1) * 100;
    return '.' + cls + '{background-size:' + size + '% auto;background-position:' + px_.toFixed(2) + '% ' + py_.toFixed(2) + '%}\n';
  }
  function buildCropCss() {
    var css = '';
    D.hotspots.forEach(function (h) {
      var c = HERO[h.id];
      css += cropCss('hero-' + h.id, c.x, c.y, c.size, 16 / 10);
      c.ev.forEach(function (pt, idx) {
        css += cropCss('ev-' + h.id + '-' + (idx + 1), pt[0], pt[1], 620, 1);
      });
    });
    var st = document.getElementById('coords-nursery');
    if (!st) { st = document.createElement('style'); st.id = 'coords-nursery'; document.head.appendChild(st); }
    st.textContent = css;
  }

  function app() { return document.getElementById('app'); }
  function setState(s) { N.mode = s; app().setAttribute('data-state', s); }
  function A(el, kf, opt) { var a = el.animate(kf, opt); N.anims.push(a); return a; }
  function clearAnims() { N.anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } }); N.anims = []; }

  function listHtml() {
    return D.hotspots.map(function (h) {
      var fail = h.result === 'fail';
      return '<li class="nu-row' + (fail ? ' is-fail' : '') + '" data-row="' + h.id + '">' +
        '<button class="nu-row-main" type="button" data-pan="' + h.id + '">' +
          '<span class="nu-num' + (fail ? ' is-fail' : '') + '">' + h.n + '</span>' +
          '<span class="nu-row-text"><span class="nu-row-name">' + h.name + ' <span class="tab muted">' + h.tag + '</span></span>' +
          '<span class="nu-row-status">' + (fail ? Icon('cross', 14) + 'Rejected ' + h.time + '. Swapped, passed 10:47' : Icon('check', 14) + 'Passed ' + h.time) + '</span></span></button>' +
        '<button class="btn btn--small nu-open" type="button" data-open="' + h.id + '" aria-label="See the check for ' + h.name + ' ' + h.tag + '">See check</button></li>';
    }).join('');
  }

  function render(host, opts) {
    opts = opts || {};
    buildCropCss();
    var st = D.nurseryStatus;
    N.token++; N.pan = clampPan(-254); N.card = null;
    host.innerHTML =
      '<section class="scr scr--nu dark on-dark">' +
        '<div class="nu-stage" id="nuStage">' +
          '<div class="nu-shot nu-hsr" id="nuHsr"><div class="nu-cam"><img src="' + IMG.hsr + '" alt="A tree-lined residential street in HSR Layout, Sector 3, Bengaluru" draggable="false"></div></div>' +
          '<div class="nu-shot nu-street" id="nuStreet"><div class="nu-cam"><img src="' + IMG.street + '" alt="The street outside a Bengaluru plant nursery, with a green shade-net roof behind a fence and trees" draggable="false"></div></div>' +
          '<div class="nu-shot nu-path" id="nuPath"><div class="nu-cam"><img src="' + IMG.path + '" alt="The path along the nursery fence, lined with potted plants" draggable="false"></div></div>' +
          '<div class="nu-bench" id="nuBench" tabindex="0" role="group" aria-label="Nursery bench A. Drag or use the left and right arrow keys to look along the bench.">' +
            '<div class="nu-world" id="nuWorld">' +
              '<div class="nu-bench-clip"><img class="nu-bench-img" src="' + IMG.bench + '" alt="A nursery bench of potted plants: pink-leaf aglaonema, snake plants, succulents and cacti" draggable="false"></div>' +
              D.hotspots.map(function (h) {
                var fail = h.result === 'fail';
                return '<button class="hs hs-' + h.id + (fail ? ' is-fail' : '') + '" type="button" data-hs="' + h.id + '" aria-label="' + h.name + ' ' + h.tag + ', ' + (fail ? 'rejected, then swapped' : 'passed') + '. See the check.">' +
                  '<span class="hs-ring">' + h.n + '</span></button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<span class="grain"></span><span class="vignette"></span>' +
        '</div>' +
        '<header class="nu-head" id="nuHead">' +
          '<button class="view-back" type="button" data-back="order" aria-label="Back to your order">' + Icon('arrow-left', 22) + '</button>' +
          '<ol class="nu-trail" aria-label="Where you are"><li data-loc="hsr" aria-current="location">HSR</li><li data-loc="street">Nursery</li><li data-loc="path">Path</li><li data-loc="bench">Bench</li></ol>' +
        '</header>' +
        '<button class="btn btn--ghost-dark btn--small nu-skip" type="button" id="nuSkip">Skip to the bench</button>' +
        '<p class="nu-reserved label" id="nuReserved" hidden><span data-icon="leaf"></span>Reserved for you: 5 on this bench</p>' +
        '<div class="nu-panel" id="nuPanel" hidden>' +
          '<div class="nu-panel-head"><p class="t-title">Ravi is checking your plants</p>' +
          '<p class="label label--leaf"><span class="dot"></span>Live · updated ' + st.updated + '</p></div>' +
          '<div class="nu-progress"><p class="t-caption"><span class="tab">' + st.checked + ' of ' + st.total + '</span> done · ' + st.passedFirst + ' passed first time, ' + st.rejected + ' rejected</p>' +
            '<div class="bar" role="img" aria-label="' + st.checked + ' of ' + st.total + ' plants checked"><div class="bar-fill bar-p75"></div></div></div>' +
          '<ul class="nu-list">' + listHtml() + '</ul>' +
          '<p class="nu-note t-caption">Nursery photographed once per partner; inspection photos are taken on the day.</p>' +
        '</div>' +
        '<p class="micro-credit nu-credit">Photos: Devender Goyal (CC BY-SA 4.0), Amol.Gaitonde (CC BY-SA 3.0), Billjones94 (CC0). Nurseries are not Hariyali partners. Cropped, colour-graded.</p>' +
        '<div class="sr-only" role="status" aria-live="polite" id="nuLive"></div>' +
      '</section>';
    var root = host.querySelector('.scr');
    bind(root);
    setWorld(N.pan, false);
    if (opts.skipWalk || opts.open) {
      showBench(root, true).then(function () { if (opts.open) openCard(opts.open, true); });
    } else {
      walk(root);
    }
  }

  function setWorld(pan, animate, scale, ty) {
    var w = document.getElementById('nuWorld'); if (!w) return;
    w.setAttribute('data-anim', animate ? 'true' : 'false');
    scale = scale || 1;
    var y = (ty == null) ? BENCH_TOP : ty;
    w.style.transform = 'translate(' + pan.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + scale + ')';
  }

  function setLoc(loc) {
    Core.$$('.nu-trail li', document).forEach(function (li) {
      if (li.getAttribute('data-loc') === loc) li.setAttribute('aria-current', 'location'); else li.removeAttribute('aria-current');
    });
    var live = document.getElementById('nuLive'); if (live) live.textContent = loc === 'bench' ? 'Bench A.' : (loc === 'path' ? 'Path.' : (loc === 'hsr' ? 'HSR Layout, Sector 3.' : 'Nursery entrance.'));
  }

  async function walk(root) {
    var my = N.token;
    setState('walking');
    var hsr = root.querySelector('#nuHsr'), street = root.querySelector('#nuStreet'), path = root.querySelector('#nuPath'), bench = root.querySelector('#nuBench');
    street.style.opacity = '0'; path.style.opacity = '0'; bench.style.opacity = '0';
    await Core.preload([IMG.hsr, IMG.street, IMG.path, IMG.bench]);
    if (my !== N.token) return;
    if (Core.reduced()) { await showBench(root, false); return; }
    var push = function (el, dur) { return A(el.querySelector('.nu-cam'), [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }], { duration: dur, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }); };
    setLoc('hsr');
    push(hsr, 1300);
    await Core.wait(800); if (my !== N.token || N.mode !== 'walking') return;
    A(street, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
    push(street, 1300);
    await Core.wait(150); if (my !== N.token || N.mode !== 'walking') return;
    setLoc('street');
    await Core.wait(650); if (my !== N.token || N.mode !== 'walking') return;
    A(path, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
    push(path, 1300);
    await Core.wait(150); if (my !== N.token || N.mode !== 'walking') return;
    setLoc('path');
    await Core.wait(650); if (my !== N.token || N.mode !== 'walking') return;
    root.querySelector('#nuSkip').hidden = true;
    setLoc('bench');
    A(bench, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    await Core.wait(450); if (my !== N.token || N.mode !== 'walking') return;
    await showBench(root, false);
  }

  async function showBench(root, instant) {
    var my = N.token;
    var hsr = root.querySelector('#nuHsr'), street = root.querySelector('#nuStreet'), path = root.querySelector('#nuPath'), bench = root.querySelector('#nuBench');
    if (instant === true) await Core.preload([IMG.bench]);
    if (my !== N.token) return;
    clearAnims();
    hsr.hidden = true; street.hidden = true; path.hidden = true;
    bench.style.opacity = '1'; bench.style.transform = '';
    if (!instant) { A(bench, [{ opacity: Core.reduced() ? 0 : 1 }, { opacity: 1 }], { duration: Core.reduced() ? 180 : 1 }); }
    setLoc('bench');
    root.querySelector('#nuSkip').hidden = true;
    var panel = root.querySelector('#nuPanel'), rs = root.querySelector('#nuReserved');
    panel.hidden = false; rs.hidden = false;
    if (!Core.reduced()) A(panel, [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
    setState('bench');
  }

  function skip() {
    var root = document.querySelector('.scr--nu'); if (!root || N.mode !== 'walking') return;
    N.token++; clearAnims();
    showBench(root, true);
  }

  function panTo(pan, animate) {
    N.pan = clampPan(pan);
    setWorld(N.pan, animate && !Core.reduced());
  }
  function centerOn(id, animate) {
    var p = px(hs(id));
    panTo(VIEW_W / 2 - p.x, animate);
    Core.$$('.hs', document).forEach(function (b) { b.classList.toggle('is-picked', b.getAttribute('data-hs') === id); });
  }

  function bind(root) {
    var bench = root.querySelector('#nuBench');
    root.querySelector('#nuSkip').addEventListener('click', skip);
    root.querySelector('#nuStage').addEventListener('click', function (e) { if (N.mode === 'walking' && !e.target.closest('button')) skip(); });
    // drag to pan
    var moved = 0;
    bench.addEventListener('pointerdown', function (e) {
      if (N.mode !== 'bench') return;
      N.drag = { x: e.clientX, pan: N.pan, scale: bench.getBoundingClientRect().width / VIEW_W };
      moved = 0;
      document.getElementById('nuWorld').setAttribute('data-anim', 'false');
    });
    var mv = function (e) {
      if (!N.drag) return;
      var dx = (e.clientX - N.drag.x) / N.drag.scale;
      moved = Math.max(moved, Math.abs(dx));
      N.pan = clampPan(N.drag.pan + dx); setWorld(N.pan, false);
    };
    var up = function () { N.drag = null; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    N.cleanup.push(function () { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); });
    bench.addEventListener('keydown', function (e) {
      if (N.mode !== 'bench') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); panTo(N.pan + 90, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); panTo(N.pan - 90, true); }
    });
    bench.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hs]');
      if (b && N.mode === 'bench' && moved < 6) openCard(b.getAttribute('data-hs'));
    });
    root.querySelector('#nuPanel').addEventListener('click', function (e) {
      var o = e.target.closest('[data-open]'); if (o) { openCard(o.getAttribute('data-open')); return; }
      var p = e.target.closest('[data-pan]'); if (p) centerOn(p.getAttribute('data-pan'), true);
    });
  }

  /* ---------- Inspection card ---------- */
  function checkRow(i, name, fail) {
    return '<li class="chk' + (fail ? ' is-fail' : '') + '"><span class="chk-mark">' + Icon(fail ? 'cross' : 'check', 14) + '</span><span class="chk-name"><span class="tab chk-n">' + (i + 1) + '</span>' + name + '</span></li>';
  }
  function cardHtml(h) {
    var fail = h.result === 'fail';
    var rows = D.checks.map(function (c, i) { return checkRow(i, c, h.fail.indexOf(i) >= 0); }).join('');
    return '<div class="ins">' +
      '<div class="ins-herowrap"><div class="ins-hero hero-' + h.id + '" role="img" aria-label="Crop of the bench photo at ' + h.name + ' ' + h.tag + '"></div><span class="ins-badge ' + (fail ? 'is-fail' : 'is-pass') + '">' + Icon(fail ? 'cross' : 'check', 16) + (fail ? 'Rejected' : 'Passed') + '</span></div>' +
      '<p class="t-caption muted ins-note">' + h.note + '</p>' +
      '<dl class="ins-meta">' +
        '<div><dt>Checked by</dt><dd>' + D.gardener.name + '</dd></div>' +
        '<div><dt>Where</dt><dd>Partner nursery A (demo)</dd></div>' +
        '<div><dt>Time</dt><dd class="tab">' + h.time + ', today</dd></div></dl>' +
      '<div class="ins-ev"><p class="section-title">Photo evidence: ' + h.photos + '</p><ul class="ins-thumbs">' +
        [1, 2, 3].map(function (i) { return '<li class="ins-thumb ev-' + h.id + '-' + i + '" role="img" aria-label="Evidence photo ' + i + ' of ' + h.photos + ', cropped from the bench photo"></li>'; }).join('') + '</ul></div>' +
      '<div class="ins-checks"><p class="section-title">10-point check</p><ol class="chk-list" id="chkList">' + rows + '</ol></div>' +
      (fail ?
        '<div class="ins-fail"><p class="ins-fail-title">' + Icon('cross', 18) + 'Failed checks 5 and 6</p><p class="t-body-l">' + h.reason + '</p>' +
          '<p class="ins-swap">' + Icon('swap', 18) + h.swap + '</p></div>' :
        '<p class="ins-pass">' + Icon('check', 18) + 'Passed all 10 checks at ' + h.time + '.</p>') +
      '<p class="ins-promise t-body-l">Every plant gets this check. Plants that fail are never sent.</p>' +
      '<button class="btn btn--block" type="button" data-go="order">Back to the order</button>' +
      '<button class="link-btn ins-back" type="button" id="insClose">Back to the bench</button>' +
      '</div>';
  }

  function openCard(id, instant) {
    if (N.mode === 'inspection') return;
    var h = hs(id), fail = h.result === 'fail';
    setState('inspection');
    var root = document.querySelector('.scr--nu');
    root.querySelector('#nuPanel').setAttribute('data-away', 'true');
    // camera: zoom toward the hotspot, in the strip above the card
    var p = px(h), s = 2;
    var tx = VIEW_W / 2 - s * p.x, ty = 165 - s * p.y;
    var world = document.getElementById('nuWorld');
    world.style.willChange = 'transform';
    setWorld(tx, !instant && !Core.reduced(), s, ty);
    var sheet = Core.openSheet({
      title: h.name + ' <span class="tab muted">' + h.tag + '</span>', cls: 'sheet--card', clear: true,
      html: cardHtml(h),
      onClose: function () { closeCard(); },
      onOpen: function (el) {
        var list = el.querySelector('#chkList');
        if (!Core.reduced()) {
          Core.$$('.chk', list).forEach(function (li, i) {
            li.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 350 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
          });
        }
        var back = el.querySelector('#insClose'); if (back) back.addEventListener('click', function () { Core.closeSheet(); });
        var goBtn = el.querySelector('[data-go]'); if (goBtn) goBtn.addEventListener('click', function () { Core.closeSheet(true); N.mode = 'bench'; Router.go('order'); });
      }
    });
    N.card = sheet;
    var live = document.getElementById('nuLive'); if (live) live.textContent = 'Inspection card for ' + h.name + ' ' + h.tag + ', ' + (fail ? 'rejected then swapped' : 'passed') + '.';
  }

  function closeCard() {
    if (N.mode !== 'inspection') return;
    var root = document.querySelector('.scr--nu'); if (!root) return;
    N.card = null;
    root.querySelector('#nuPanel').removeAttribute('data-away');
    setWorld(N.pan, !Core.reduced());
    setTimeout(function () { var w = document.getElementById('nuWorld'); if (w) w.style.willChange = ''; }, 800);
    setState('bench');
  }

  function destroy() {
    N.token++; clearAnims();
    N.cleanup.forEach(function (f) { f(); }); N.cleanup = [];
    N.drag = null; N.mode = 'walking';
  }

  Router.register('nursery', { tone: 'dark', back: 'order', render: function (h) { render(h, {}); }, destroy: destroy });
  Router.register('inspection', { tone: 'dark', back: 'order', render: function (h) { render(h, { open: 'H3' }); }, destroy: destroy });
  window.Nursery = { state: N };
})();
