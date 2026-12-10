/* World: the clinic photo with plants composited in. One transform (the camera) moves everything.
   Used by Seat View (interactive), the Welcome hero and Handover (static). */
(function () {
  var W_AR = 1600 / 1067;

  function html(o) {
    o = o || {};
    var D = HD;
    var finish = o.finish || (D.bundles.filter(function (b) { return b.id === Core.state.bundle; })[0] || D.bundles[1]).finish;
    var interactive = !!o.interactive;
    var plants = D.placements.map(function (p) {
      var alt = p.aria + (interactive ? '. Tap for details.' : '.');
      var inner = '<span class="plant-body"><img class="plant-leaf' + (p.mirror ? ' is-mirrored' : '') + ' grade-' + p.grade + (p.wrap ? ' has-wrap' : '') + '" src="' + p.cut + '" alt="' + alt + '" draggable="false">' +
        '<span class="plant-potwrap"><span class="plant-shadow"></span>' + Planter(finish) + '</span></span>';
      return interactive
        ? '<button class="plant p-' + p.id + '" type="button" data-plant="' + p.id + '">' + inner + '</button>'
        : '<span class="plant p-' + p.id + '">' + inner + '</span>';
    }).join('');
    return '<div class="wv" data-finish="' + finish + '" data-plants="on">' +
      '<div class="world">' +
      '<img class="world-photo" src="assets/photos/space-clinic.jpg" alt="Reception of a clinic in HSR Layout: a curved wooden counter, a glass consult room behind it, and a window at the back" draggable="false">' +
      plants + '</div>' +
      '<span class="grain"></span><span class="vignette"></span></div>';
  }

  function cameraFor(seatId, boxW, boxH, override) {
    var D = HD;
    var seat = D.seats.filter(function (s) { return s.id === seatId; })[0] || D.seats[4];
    var z = D.seatRowZoom[seat.row];
    var W = boxH * W_AR;
    var crop = override && override.crop != null ? override.crop : D.seatCols[seat.col];
    var tx = -(crop / 100) * W;
    // Right-edge privacy clamp: the visible edge never passes maxRight% of the image width.
    var m = D.maxRight / 100 * W;
    var maxTx = boxW - (m - W / 2) * z - W / 2;
    if (tx < maxTx) tx = maxTx;
    var minTx = (W / 2) * (z - 1); // left edge must not pass x=0
    if (tx > minTx) tx = minTx;
    return { tx: tx, z: z, W: W, col: seat.col };
  }

  function attach(root, opt) {
    opt = opt || {};
    var wv = root.querySelector('.wv');
    var world = wv.querySelector('.world');
    var plantEls = Core.$$('.plant', wv);
    // Plants flagged `cover` sit over things in the source photo (the clinic's own plant, a privacy blur),
    // so they are present from the first frame instead of growing in.
    var coverIds = (HD.placements || []).filter(function (p) { return p.cover; }).map(function (p) { return 'p-' + p.id; });
    function isCover(el) { return coverIds.some(function (c) { return el.classList.contains(c); }); }
    var growEls = plantEls.filter(function (el) { return !isCover(el); });
    var D = HD;
    var ctl = { wv: wv, world: world, seat: opt.seat || D.defaultSeat, cam: null };

    function paintCamera(seatId, animate) {
      var boxW = wv.clientWidth, boxH = wv.clientHeight;
      var cam = cameraFor(seatId, boxW, boxH, opt.override);
      ctl.cam = cam;
      wv.setAttribute('data-anim', animate && !Core.reduced() ? 'true' : 'false');
      if (animate && Core.reduced()) { wv.setAttribute('data-anim', 'fade'); }
      if (!animate) { /* make sure no transition applies to the first paint */ void world.offsetWidth; }
      world.style.transform = 'translateX(' + cam.tx.toFixed(1) + 'px) scale(' + cam.z + ')';
      plantEls.forEach(function (el) {
        var id = el.className.match(/p-(\w+)/)[1];
        var p = D.placements.filter(function (q) { return q.id === id; })[0];
        var par = (cam.col - 1) * (p.depth - 1) * 40;
        el.style.setProperty('--par', par.toFixed(1) + 'px');
      });
      ctl.seat = seatId;
    }
    ctl.setSeat = function (id, animate) { paintCamera(id, animate); };
    ctl.setPlants = function (on) { wv.setAttribute('data-plants', on ? 'on' : 'off'); };
    ctl.visible = function () {
      var cam = ctl.cam; var W = cam.W;
      var boxW = wv.clientWidth;
      return D.placements.filter(function (p) {
        var x = p.x / 100 * W;
        var sx = cam.tx + W / 2 + (x - W / 2) * cam.z;
        return sx > boxW * 0.04 && sx < boxW * 0.96;
      });
    };
    ctl.growIn = function () {
      if (Core.reduced()) return Promise.resolve();
      var ordered = growEls.slice().sort(function (a, b) {
        var da = parseFloat(getComputedStyle(a).getPropertyValue('--depth')) || 1;
        var db = parseFloat(getComputedStyle(b).getPropertyValue('--depth')) || 1;
        return da - db;
      });
      var last = Promise.resolve();
      ordered.forEach(function (el, i) {
        var body = el.querySelector('.plant-body');
        var shadow = el.querySelector('.plant-shadow');
        var a = body.animate([{ transform: 'translateY(12px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
          { duration: 520, delay: i * 80, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
        var s = shadow.animate([{ opacity: 0 }, { opacity: 0.5 }],
          { duration: 360, delay: i * 80 + 310, easing: 'ease-out', fill: 'both' });
        last = a.finished.then(function () { try { a.cancel(); } catch (e) { /* ignore */ } });
        s.finished.then(function () { try { s.cancel(); } catch (e) { /* ignore */ } });
      });
      return last.catch(function () { /* animation cancelled */ });
    };
    ctl.hidePlantsForGrow = function () {
      growEls.forEach(function (el) { el.querySelector('.plant-body').style.opacity = '0'; });
    };
    ctl.showPlants = function () {
      plantEls.forEach(function (el) { el.querySelector('.plant-body').style.opacity = ''; });
    };
    ctl.refresh = function () { paintCamera(ctl.seat, false); };
    paintCamera(ctl.seat, false);
    return ctl;
  }

  /* Static hero: crops to the plants in view. Used by Welcome and Handover. */
  window.World = { html: html, attach: attach, cameraFor: cameraFor };
})();
