/* Seat View: pick a seat on the floor plan; the camera drops into that seat and shows the
   reception from there, with plants composited in. Signature interaction 1. */
(function () {
  var D = HD;
  var S = { ctl: null, mode: 'plan', seat: null, latchedOff: false, anims: [], keyFn: null, token: 0 };

  function bundle() { return D.bundles.filter(function (b) { return b.id === Core.state.bundle; })[0] || D.bundles[1]; }

  function planSvg() {
    return '<svg class="pl-svg" viewBox="0 0 390 590" aria-hidden="true" focusable="false">' +
      /* walls */
      '<path class="pl-wall" d="M16 574 V24 H374 V574 H352 M300 574 H16"/>' +
      /* window on the back wall */
      '<path class="pl-window" d="M170 24 H300"/>' +
      '<text class="pl-text pl-label" x="235" y="16" text-anchor="middle">Window (frosted)</text>' +
      /* glass consult room, left */
      '<rect class="pl-glass" x="16" y="24" width="134" height="228"/>' +
      '<text class="pl-text pl-label" x="83" y="140" text-anchor="middle">Consult room</text>' +
      '<text class="pl-text pl-label pl-sub" x="83" y="156" text-anchor="middle">glass wall</text>' +
      /* cabinet wall, right */
      '<rect class="pl-cabinet" x="326" y="150" width="48" height="150"/>' +
      '<path class="pl-hatch" d="M326 180 L374 166 M326 215 L374 201 M326 250 L374 236 M326 285 L374 271"/>' +
      '<text class="pl-text pl-label" x="350" y="142" text-anchor="middle">Cabinets</text>' +
      /* inner desk by the window */
      '<rect class="pl-desk" x="190" y="74" width="92" height="24" rx="3"/>' +
      /* curved reception counter */
      '<path class="pl-counter-fill" d="M104 338 C128 288 228 278 296 316 S352 376 372 386"/>' +
      '<path class="pl-counter" d="M104 338 C128 288 228 278 296 316 S352 376 372 386"/>' +
      '<text class="pl-text pl-label" x="252" y="336" text-anchor="middle">Reception counter</text>' +
      /* ceiling AC vent */
      '<rect class="pl-vent" x="196" y="172" width="38" height="18" rx="2"/><path class="pl-vent-lines" d="M202 177 H228 M202 181 H228 M202 185 H228"/>' +
      '<circle class="pl-vent-zone" cx="215" cy="181" r="44"/>' +
      '<text class="pl-text pl-label pl-warn" x="215" y="238" text-anchor="middle">AC draught</text>' +
      /* door */
      '<text class="pl-text pl-label" x="326" y="566" text-anchor="middle">Door</text>' +
      '</svg>';
  }

  function spotsHtml() {
    return Object.keys(D.planSpots).map(function (k) {
      var s = D.spots[k];

      return '<div class="plan-spot ps-' + k + ' band-' + s.band + '">' +
        '<span class="ring"></span>' +
        '<span class="lux pl-label"><span class="swatch"></span><span class="spot-name">' + s.name + '</span>' +
        '<span class="spot-val tab">' + s.lux.toLocaleString('en-IN') + ' lx · ' + D.bands[s.band].label.replace(' light', '') + '</span></span></div>';
    }).join('');
  }

  function seatsHtml() {
    return D.seats.map(function (s) {
      return '<button class="seat seat-' + s.id + '" type="button" data-seat="' + s.id + '" aria-pressed="false" aria-label="Seat ' + s.id + '">' +
        '<span class="seat-id">' + s.id + '</span></button>';
    }).join('');
  }

  function render(host) {
    var b = bundle();
    S.mode = 'plan'; S.latchedOff = false; S.seat = null; S.token++;
    host.innerHTML =
      '<section class="scr scr--sv dark on-dark">' +
      '<div class="sv-stage" id="svStage">' +
        '<header class="sv-head" id="svHead">' +
          '<button class="icon-btn" type="button" data-back="bundles" aria-label="Back to your bundles">' + Icon('arrow-left', 24) + '</button>' +
          '<h1 class="topbar-title t-caption">Seat view</h1>' +
        '</header>' +
        '<p class="sv-hint" id="svHint"><span class="t-title">Pick a seat to see the reception from there.</span></p>' +
        '<div class="sv-planbox" id="svPlanbox">' + planSvg() + spotsHtml() + seatsHtml() + '</div>' +
        '<footer class="sv-legend" id="svLegend">' +
          '<ul class="legend-row">' +
            '<li><span class="swatch swatch--low"></span>Low light</li>' +
            '<li><span class="swatch swatch--medium"></span>Medium light</li>' +
            '<li><span class="swatch swatch--bright"></span>Bright light</li>' +
            '<li><span class="legend-vent">' + Icon('vent', 16) + '</span>AC draught</li>' +
          '</ul>' +
          '<p class="legend-note t-caption">Not in this view: Entrance 1,800 lx, Waiting corner 240 lx. Rows A and B face the counter; A is nearer.</p>' +
        '</footer>' +
      '</div>' +
      '<div class="sv-view" id="svView" hidden>' +
        World.html({ interactive: true, finish: b.finish }) +
        '<div class="sv-top">' +
          '<button class="view-back" type="button" id="svBack" aria-label="Back to the floor plan">' + Icon('arrow-left', 22) + '</button>' +
          '<div class="sv-top-text">' +
            '<p class="view-caption t-title" id="svCaption">From seat B2</p>' +
            '<p class="view-sub t-caption">What your patients see</p>' +
          '</div>' +
          '<p class="view-label label"><span data-icon="info"></span>Representative plants. Your gardener confirms each spot with a light meter.</p>' +
          '<div class="seat-chips" role="group" aria-label="Choose a seat">' +
            D.seats.map(function (s) { return '<button class="seat-chip" type="button" data-chip="' + s.id + '" aria-pressed="false">' + s.id + '</button>'; }).join('') +
          '</div>' +
        '</div>' +
        '<div class="sv-bottom" id="svBottom">' +
          '<button class="ba-btn" type="button" id="svBA" aria-pressed="false"><span data-icon="layers" data-size="20"></span><span class="ba-text"><span class="ba-label">Before / After</span><span class="ba-state" id="svBAState">Showing after</span></span></button>' +
          '<button class="btn btn--leaf" type="button" data-go="confirm">Book the site check</button>' +
          '<p class="micro-credit">Photo: Archivelens, CC0. Composite CC BY-SA 4.0. Cropped, colour-graded.</p>' +
        '</div>' +
        '<div class="sr-only" role="status" aria-live="polite" id="svLive"></div>' +
      '</div>' +
      '</section>';

    var root = host.querySelector('.scr');
    S.ctl = World.attach(root.querySelector('#svView'), { seat: Core.state.seat || D.defaultSeat });
    bind(root);
    root.closest('#app').setAttribute('data-state', 'plan');
  }

  function app() { return document.getElementById('app'); }
  function setState(s) { S.mode = s; app().setAttribute('data-state', s); }
  function A(el, kf, opt) { var a = el.animate(kf, opt); S.anims.push(a); return a; }
  function clearAnims() { S.anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } }); S.anims = []; }

  function bind(root) {
    var $ = function (s) { return root.querySelector(s); };
    root.querySelector('#svPlanbox').addEventListener('click', function (e) {
      var b = e.target.closest('[data-seat]'); if (b && S.mode === 'plan') enter(b.getAttribute('data-seat'));
    });
    root.querySelector('.seat-chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-chip]'); if (b && S.mode === 'view') switchSeat(b.getAttribute('data-chip'));
    });
    $('#svBack').addEventListener('click', function () { if (S.mode === 'view') leave(); });
    root.querySelector('#svView').addEventListener('click', function (e) {
      var p = e.target.closest('[data-plant]'); if (p && S.mode === 'view') showPlant(p.getAttribute('data-plant'));
    });
    // before / after
    var ba = $('#svBA'), holdStart = 0, prev = false, pointerDone = false;
    function apply(off) {
      S.ctl.setPlants(!off);
      ba.setAttribute('aria-pressed', S.latchedOff ? 'true' : 'false');
      $('#svBAState').textContent = off ? 'Showing before' : 'Showing after';
    }
    ba.addEventListener('pointerdown', function () { holdStart = Date.now(); prev = S.latchedOff; apply(true); });
    ba.addEventListener('pointerup', function () {
      if (Date.now() - holdStart > 350) { S.latchedOff = prev; } else { S.latchedOff = !prev; }
      apply(S.latchedOff); pointerDone = true;
    });
    ba.addEventListener('pointercancel', function () { apply(S.latchedOff); });
    ba.addEventListener('click', function () {
      if (pointerDone) { pointerDone = false; return; }
      S.latchedOff = !S.latchedOff; apply(S.latchedOff);
    });
    S.keyFn = function (e) {
      if (Core.sheetOpen() || Router.current() !== 'seatview') return;
      if (e.key === 'Escape' && S.mode === 'view') { e.preventDefault(); leave(); }
      else if (e.code === 'Space' && S.mode === 'view' && (document.activeElement === document.body || document.activeElement === root || document.activeElement.classList.contains('scr'))) {
        e.preventDefault(); S.latchedOff = !S.latchedOff; apply(S.latchedOff);
      }
    };
    document.addEventListener('keydown', S.keyFn);
  }

  function updateChips(id) {
    Core.$$('.seat-chip', document).forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-chip') === id ? 'true' : 'false'); });
  }
  function announce(id) {
    var n = S.ctl.visible().length;
    var cap = document.getElementById('svCaption');
    if (cap) cap.textContent = 'From seat ' + id;
    var live = document.getElementById('svLive');
    if (live) live.textContent = 'Seat ' + id + '. ' + n + (n === 1 ? ' plant' : ' plants') + ' in view.';
  }

  async function enter(id) {
    var my = ++S.token;
    var root = document.querySelector('.scr--sv');
    var plan = root.querySelector('#svPlanbox'), view = root.querySelector('#svView');
    var stage = root.querySelector('#svStage');
    var seatBtn = root.querySelector('[data-seat="' + id + '"]');
    S.seat = id; Core.state.seat = id; Core.save();
    setState('entering');
    plan.setAttribute('inert', '');
    await Core.preload(['assets/photos/space-clinic.jpg', 'assets/cutouts/snake.png', 'assets/cutouts/aglaonema.png']);
    if (my !== S.token) return;
    view.hidden = false;
    S.ctl.setSeat(id, false);
    S.ctl.setPlants(!S.latchedOff);
    updateChips(id);
    var ui = Core.$$('.sv-top-text, .view-label, .seat-chips, .sv-bottom', root);
    var reduced = Core.reduced();

    if (reduced) {
      S.ctl.hidePlantsForGrow(); S.ctl.showPlants();
      A(stage, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      var a = A(view, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'forwards' });
      await a.finished.catch(function () {});
    } else {
      // 0-140ms: seat press; other seats dim
      seatBtn.setAttribute('aria-pressed', 'true');
      root.classList.add('is-picking');
      A(seatBtn, [{ transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 140, easing: 'ease-out' });
      // 120-720ms: plan tilts back and scales up around the seat
      var sx = seatBtn.offsetLeft + seatBtn.offsetWidth / 2, sy = seatBtn.offsetTop + seatBtn.offsetHeight / 2;
      plan.style.transformOrigin = sx + 'px ' + sy + 'px';
      var planTop = plan.getBoundingClientRect().top - root.getBoundingClientRect().top;
      var scaleApp = root.getBoundingClientRect().height / 844;
      var dy = (844 * 0.88) - (planTop / scaleApp + sy);
      plan.style.willChange = 'transform';
      var pa = A(plan, [{ transform: 'rotateX(0deg) scale(1)' }, { transform: 'translateY(' + dy + 'px) rotateX(52deg) scale(1.9)' }],
        { duration: 600, delay: 120, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'forwards' });
      Core.$$('.pl-label, .sv-hint, .sv-legend, .sv-head', root).forEach(function (n) { A(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 120, fill: 'forwards' }); });
      // 420-1120ms: the world fades in and settles into the seat's camera
      S.ctl.hidePlantsForGrow();
      A(view, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 420, easing: 'ease-out', fill: 'both' });
      A(view.querySelector('.wv'), [{ transform: 'scale(1.1) translateY(3%)' }, { transform: 'scale(1) translateY(0)' }],
        { duration: 700, delay: 420, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'both' });
      ui.forEach(function (n) { A(n, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 260, delay: 1300, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }); });
      await Core.wait(900);
      if (my !== S.token) return;
      S.ctl.showPlants();
      var g = S.ctl.growIn();
      await Core.wait(400);
      await pa.finished.catch(function () {});
      await g;
      await Core.wait(120);
    }
    if (my !== S.token) return;
    plan.style.willChange = '';
    plan.hidden = true; stage.hidden = true;
    clearAnims();
    view.style.opacity = '1';
    root.classList.remove('is-picking');
    announce(id);
    setState('view');
    var chip = root.querySelector('[data-chip="' + id + '"]'); if (chip) chip.focus({ preventScroll: true });
  }

  function switchSeat(id) {
    if (id === S.seat) return;
    S.seat = id; Core.state.seat = id; Core.save();
    S.ctl.setSeat(id, true);
    updateChips(id);
    announce(id);
  }

  async function leave() {
    var my = ++S.token;
    var root = document.querySelector('.scr--sv');
    var plan = root.querySelector('#svPlanbox'), view = root.querySelector('#svView'), stage = root.querySelector('#svStage');
    setState('leaving');
    view.setAttribute('inert', '');
    stage.hidden = false; plan.hidden = false;
    var reduced = Core.reduced();
    var seatBtn = root.querySelector('[data-seat="' + S.seat + '"]');
    if (reduced) {
      A(stage, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'both' });
      var a = A(view, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      await a.finished.catch(function () {});
    } else {
      var sx = seatBtn.offsetLeft + seatBtn.offsetWidth / 2, sy = seatBtn.offsetTop + seatBtn.offsetHeight / 2;
      plan.style.transformOrigin = sx + 'px ' + sy + 'px';
      var planTop = plan.getBoundingClientRect().top - root.getBoundingClientRect().top;
      var scaleApp = root.getBoundingClientRect().height / 844;
      var dy = (844 * 0.88) - (planTop / scaleApp + sy);
      plan.style.willChange = 'transform';
      A(plan, [{ transform: 'translateY(' + dy + 'px) rotateX(52deg) scale(1.9)' }, { transform: 'rotateX(0deg) scale(1)' }], { duration: 600, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'both' });
      A(view, [{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-in', fill: 'forwards' });
      Core.$$('.pl-label, .sv-hint, .sv-legend, .sv-head', root).forEach(function (n) { A(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 340, fill: 'both' }); });
      await Core.wait(660);
    }
    if (my !== S.token) return;
    plan.style.willChange = '';
    clearAnims();
    view.hidden = true; view.removeAttribute('inert'); view.style.opacity = '';
    plan.removeAttribute('inert');
    Core.$$('.seat', root).forEach(function (s) { s.setAttribute('aria-pressed', 'false'); });
    root.classList.remove('is-picking');
    setState('plan');
    var sb = root.querySelector('[data-seat="' + S.seat + '"]'); if (sb) sb.focus({ preventScroll: true });
  }

  function showPlant(pid) {
    var p = D.placements.filter(function (q) { return q.id === pid; })[0];
    var plant = D.plants[p.plant], spot = D.spots[p.spot];
    Core.openSheet({
      title: p.label, dark: false,
      html: '<div class="plant-sheet"><img class="thumb thumb--lg" src="' + plant.photo + '" alt="' + plant.name + ', catalogue photo">' +
        '<div><p class="t-body-l">' + spot.name + '</p><p class="label"><span data-icon="sun"></span><span class="tab">' + spot.lux.toLocaleString('en-IN') + ' lx</span> · ' + D.bands[spot.band].label + '</p></div></div>' +
        '<p class="t-body-l sheet-line">' + plant.why + '</p>' +
        '<p class="label sheet-line"><span data-icon="info"></span>Representative plant. Your gardener measures the light here before anything is bought.</p>',
      focus: '.icon-btn'
    });
  }

  function destroy() {
    S.token++;
    clearAnims();
    if (S.keyFn) { document.removeEventListener('keydown', S.keyFn); S.keyFn = null; }
  }

  window.SeatView = { render: render, destroy: destroy, enter: enter, state: S };
  Router.register('seatview', { tone: 'dark', back: 'bundles', render: render, destroy: destroy });
})();
