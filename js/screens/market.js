/* User flow 1: location -> nearby nurseries -> nursery page -> one cart across nurseries -> checkout -> placed.
   Pattern taken from Swiggy and Zomato, with one change: the cart keeps plants from several nurseries
   (no "replace cart" dialog). Each nursery sets its own delivery rule; Hariyali does not deliver. */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee;

  /* ---------------- Cart helpers (shared with finder.js) ---------------- */
  function qty(id) { return (S.cart && S.cart[id]) || 0; }
  function setQty(id, n) {
    var c = Object.assign({}, S.cart || {});
    var was = (S.cart && S.cart[id]) || 0;
    if (n <= 0) delete c[id]; else c[id] = n;
    S.cart = c; Core.save();
    try { var it = D.itemById(id); track(n > was ? 'add_to_cart' : 'remove_from_cart', { item: id, nursery: it && it.nursery, qty: n }); } catch (e) { /* ignore */ }
  }
  function groups() {
    var out = {};
    Object.keys(S.cart || {}).forEach(function (id) {
      var it = D.itemById(id); if (!it) return;
      (out[it.nursery] = out[it.nursery] || []).push({ item: it, qty: S.cart[id] });
    });
    return D.nurseriesM.filter(function (n) { return out[n.id]; }).map(function (n) {
      var lines = out[n.id];
      var sub = lines.reduce(function (s, l) { return s + l.item.price * l.qty; }, 0);
      var count = lines.reduce(function (s, l) { return s + l.qty; }, 0);
      var del = delivery(n, sub), of = offerFor(n, lines, del);
      return { n: n, lines: lines, sub: sub, count: count, del: del, offer: of.applied, hint: of.hint, discount: of.applied ? of.applied.d : 0 };
    });
  }
  function totals() {
    var g = groups();
    var items = g.reduce(function (s, x) { return s + x.sub; }, 0);
    var fees = g.reduce(function (s, x) { return s + x.del.fee; }, 0);
    var disc = g.reduce(function (s, x) { return s + x.discount; }, 0);
    var count = g.reduce(function (s, x) { return s + x.count; }, 0);
    return { g: g, items: items, fees: fees, discount: disc, pay: items + fees - disc, count: count, nurseries: g.length };
  }

  /* Offers a nursery runs (set in the nursery app, read from the Bus). One offer applies per nursery: the best one.
     promo: { id, title, kind:'percent'|'flat'|'freeDelivery', value, min, items:null|[itemIds] } */
  function promoText(p) {
    if (p.title) return p.title;
    var min = +p.min || 0, on = min ? ' above ' + rupee(min) : '';
    if (p.kind === 'percent') return p.value + '% off' + on;
    if (p.kind === 'flat') return rupee(p.value) + ' off' + on;
    return 'Free delivery' + on;
  }
  function offerFor(n, lines, del) {
    var applied = null, hint = null;
    D.promos(n.id).forEach(function (p) {
      var elig = lines.filter(function (l) { return !p.items || p.items.indexOf(l.item.id) >= 0; });
      var esub = elig.reduce(function (s, l) { return s + l.item.price * l.qty; }, 0);
      var min = +p.min || 0;
      if (!esub) return;
      if (esub >= min) {
        var d = p.kind === 'percent' ? Math.round(esub * (+p.value || 0) / 100) : (p.kind === 'flat' ? Math.min(+p.value || 0, esub) : del.fee);
        if (d > 0 && (!applied || d > applied.d)) applied = { p: p, d: d, text: promoText(p) };
      } else if (!hint || min - esub < hint.short) {
        hint = { p: p, short: min - esub, text: promoText(p) };
      }
    });
    return { applied: applied, hint: applied ? null : hint };
  }
  function offerBadge(n) {
    var ps = D.promos(n.id);
    if (!ps.length) return '';
    return '<span class="ncard-promo">' + Icon('rupee', 14) + '<span>' + promoText(ps[0]) + (ps.length > 1 ? ' +' + (ps.length - 1) + ' more' : '') + '</span></span>';
  }

  /* A nursery's own delivery rule, applied to its own part of the cart. */
  function ruleText(n) {
    var r = n.rule;
    if (r.type === 'flat') return 'Flat ' + rupee(r.fee) + ' delivery';
    return 'Free delivery above ' + rupee(r.min) + ' within ' + r.radius + ' km';
  }
  function delivery(n, sub) {
    var r = n.rule;
    if (r.type === 'flat') return { fee: r.fee, kind: 'flat', text: 'Flat ' + rupee(r.fee) + ' delivery, whatever the basket size' };
    if (n.km > r.radius) return { fee: r.fee, kind: 'outside', text: rupee(r.fee) + ' delivery. Free delivery is only within ' + r.radius + ' km; you are ' + n.km + ' km away.' };
    if (sub >= r.min) return { fee: 0, kind: 'free', text: 'Free delivery unlocked' };
    return { fee: r.fee, kind: 'nudge', short: r.min - sub, p: sub / r.min,
      text: 'Add ' + rupee(r.min - sub) + ' more for free delivery. ' + rupee(r.fee) + ' until then.' };
  }

  function plantOf(it) { return D.plants[it.plant]; }

  /* Can this nursery deliver to the buyer's area at all? Only nurseries with rule.maxKm can say no. */
  function delivers(n) { return !n.rule.maxKm || n.km <= n.rule.maxKm; }
  /* Why a nursery cannot take orders right now: its closing note, or the delivery-area note. Empty when it can. */
  function nurseryOff(n) {
    if (n.closed) return n.closed;
    if (!delivers(n)) return 'Doesn\'t deliver to ' + loc().area;
    return '';
  }
  /* Why a single item cannot be ordered: the nursery is closed, does not deliver here, or the item is sold out. */
  function unavailable(it) {
    var n = D.nurseryById(it.nursery);
    if (n.closed) return 'Closed';
    if (!delivers(n)) return 'Not deliverable';
    if (it.soldOut) return 'Sold out';
    return '';
  }
  function addCtl(it) {
    var q = qty(it.id), nm = plantOf(it).name, why = unavailable(it);
    if (why) return '<span class="add add--off">' + why + '</span>';
    if (!q) return '<button class="add" type="button" data-add="' + it.id + '" aria-label="Add ' + nm + ', ' + it.size + '">Add<span class="add-plus">' + Icon('plus', 14) + '</span></button>';
    return '<div class="stepper" role="group" aria-label="' + nm + ' quantity">' +
      '<button type="button" data-dec="' + it.id + '" aria-label="Remove one ' + nm + '">' + Icon('minus', 16) + '</button>' +
      '<span class="num" aria-live="polite">' + q + '</span>' +
      '<button type="button" data-inc="' + it.id + '" aria-label="Add one more ' + nm + '"' + (q >= D.stockOf(it) ? ' aria-disabled="true" class="is-max"' : '') + '>' + Icon('plus', 16) + '</button></div>';
  }
  /* Delegated add / + / - for any screen; repaints each control and calls back. */
  function bindCart(root, after) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add],[data-inc],[data-dec]'); if (!b) return;
      var id = b.getAttribute('data-add') || b.getAttribute('data-inc') || b.getAttribute('data-dec');
      var wasEmpty = !Object.keys(S.cart || {}).length;
      if (!b.hasAttribute('data-dec')) {
        var left = D.stockOf(D.itemById(id));
        if (qty(id) + 1 > left) { Core.toast('Only ' + left + ' in stock at this nursery.'); return; }
      }
      setQty(id, qty(id) + (b.hasAttribute('data-dec') ? -1 : 1));
      Core.$$('[data-ctl="' + id + '"]', root).forEach(function (slot) {
        slot.innerHTML = addCtl(D.itemById(id));
        var again = slot.querySelector('[data-inc],[data-add]'); if (again && document.activeElement === document.body) again.focus();
      });
      if (wasEmpty && b.hasAttribute('data-add')) Core.toast('Added. You can add from other nurseries to the same cart.');
      if (after) after(id);
    });
  }
  function cartBar() {
    var t = totals();
    if (!t.count) return '';
    return '<button class="cartbar" type="button" data-go="cart">' +
      '<span class="cartbar-l"><span class="cartbar-n">' + t.count + (t.count === 1 ? ' item' : ' items') + ' · ' + rupee(t.items) + '</span>' +
      '<span class="cartbar-s">From ' + t.nurseries + (t.nurseries === 1 ? ' nursery' : ' nurseries') + '</span></span>' +
      '<span class="cartbar-r">View cart' + Icon('bag', 18) + '</span></button>';
  }
  function paintBar(root) { var h = root.querySelector('#cartbarSlot'); if (h) { h.innerHTML = cartBar(); } }

  function ratingPill(n) { return '<span class="rate">' + Icon('star', 12) + '<span class="num">' + n.rating.toFixed(1) + '</span></span>'; }
  function loc() { return S.loc || D.demoArea; }

  /* Demo contact sheet: no real numbers, no wa.me links. kind is 'call' or 'whatsapp'. */
  function contactSheet(kind, who) {
    var wa = kind === 'whatsapp';
    Core.openSheet({
      title: (wa ? 'WhatsApp ' : 'Call ') + who,
      html: '<p class="t-body-l">' + (wa ? 'Chat with ' + who + ' on WhatsApp about your order.' : 'Call ' + who + ' about your order.') + '</p>' +
        '<p class="label contact-note">' + Icon('shield', 16) + 'Hariyali connects you. Your number stays private, and so does theirs.</p>' +
        '<button class="btn btn--block" type="button" data-sheet-close>' + (wa ? 'Open WhatsApp' : 'Call now') + '</button>',
      focus: '.btn'
    });
  }
  /* One delegated handler for every [data-contact="call|whatsapp"][data-who="name"] button. */
  function bindContact(root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-contact]'); if (!b) return;
      contactSheet(b.getAttribute('data-contact'), b.getAttribute('data-who'));
    });
  }
  function contactBtns(kind, who, label) {
    return '<button class="btn btn--ghost btn--small" type="button" data-contact="' + kind + '" data-who="' + who + '">' + Icon(kind === 'call' ? 'phone' : 'chat', 18) + label + '</button>';
  }

  /* ---------------- Location sheet (manual entry / change) ---------------- */
  function locationSheet(msg) {
    Core.openSheet({
      title: 'Choose your area',
      html: (msg ? '<p class="label label--warn loc-msg"><span data-icon="info"></span>' + msg + '</p>' : '') +
        '<div class="field"><label class="field-label" for="locSearch">Search for area or street</label>' +
        '<input class="input" id="locSearch" type="search" placeholder="For example, HSR Layout" autocomplete="off"></div>' +
        '<button class="loc-row loc-row--gps" type="button" id="locGps">' + Icon('target', 20) + '<span><span class="row-title">Use my current location</span><span class="row-sub">Uses your phone\'s location</span></span></button>' +
        '<p class="section-title loc-sub">Areas we serve</p>' +
        '<ul class="loc-list" id="locList">' + D.manualAreas.map(function (a, i) {
          var soon = a.serving === false;
          return '<li><button class="loc-row" type="button" data-area="' + i + '">' + Icon('pin', 20) + '<span><span class="row-title">' + a.area + (soon ? ' <span class="loc-soon">Coming soon</span>' : '') + '</span><span class="row-sub">' + a.line + '</span></span></button></li>';
        }).join('') + '</ul>' +
        '<ul class="loc-list" id="locNone" hidden><li><button class="loc-row" type="button" id="locNoneBtn" data-track-mask>' + Icon('pin', 20) + '<span><span class="row-title" id="locNoneT"></span><span class="row-sub">Tell us you want Hariyali there</span></span></button></li></ul>',
      focus: '#locSearch',
      onOpen: function (sheet) {
        var input = sheet.querySelector('#locSearch');
        input.addEventListener('input', function () {
          var q = input.value.trim().toLowerCase();
          var shown = 0;
          Core.$$('[data-area]', sheet).forEach(function (b) { var h = !!q && b.textContent.toLowerCase().indexOf(q) < 0; b.parentNode.hidden = h; if (!h) shown++; });
          var none = sheet.querySelector('#locNone');
          none.hidden = !(q && !shown);
          if (!none.hidden) sheet.querySelector('#locNoneT').textContent = 'We\'re not in ' + input.value.trim().slice(0, 40) + ' yet';
        });
        sheet.addEventListener('click', function (e) {
          var a = e.target.closest('[data-area]');
          if (a) {
            var m = D.manualAreas[+a.getAttribute('data-area')];
            if (m.serving === false) { track('location', { result: 'manual-soon', area: m.area }); S.outside = { km: null, area: m.area }; Core.save(); Core.closeSheet(true); Router.go('outside', { force: true }); return; }
            track('location', { result: 'manual', area: m.area });
            setLoc({ area: m.area, line: m.line, source: 'manual' }); Core.closeSheet(true); Router.go('home', { force: Router.current() === 'home' });
          }
          if (e.target.closest('#locNoneBtn')) {
            var tx = input.value.trim().slice(0, 40);
            track('location', { result: 'manual-none' });
            S.outside = { km: null, area: tx, typed: true }; Core.save(); Core.closeSheet(true); Router.go('outside', { force: true });
          }
          if (e.target.closest('#locGps')) { Core.closeSheet(true); detect(); }
        });
      }
    });
  }
  function setLoc(l) { S.loc = l; Core.save(); }
  /* Safe wrapper: tracking can never break the app. */
  function track(n, p) { try { if (window.Track) Track.event(n, p); } catch (e) { /* ignore */ } }
  var FAR_LIMIT_KM = 15;   /* farther than this from HSR Layout, the demo says it is not in your area yet */

  /* Real geolocation. Distances in the demo stay fixed around HSR Layout; we say so if you are elsewhere. */
  function distKm(a, b, c, d) {
    var R = 6371, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
    var h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function detect() {
    var status = document.getElementById('locStatus');
    var btn = document.getElementById('locDetect');
    function say(t) { if (status) status.textContent = t; }
    if (!navigator.geolocation) { locationSheet('This browser cannot share your location. Pick your area instead.'); return; }
    if (btn) { btn.disabled = true; btn.querySelector('.btn-label').textContent = 'Finding you'; }
    document.getElementById('app').setAttribute('data-state', 'locating');
    say('Finding your location');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var c = pos.coords, A = D.demoArea;
      var km = distKm(c.latitude, c.longitude, A.lat, A.lng);
      if (km <= 6) {
        track('location', { result: 'in-area' });
        setLoc({ area: A.area, line: 'Near you · ' + A.line, source: 'gps' });
        Router.go('home');
      } else if (km <= FAR_LIMIT_KM) {
        track('location', { result: 'far', km: Math.round(km) });
        setLoc({ area: A.area, line: A.line, source: 'gps-far' });
        Router.go('home');
      } else {
        track('location', { result: 'far', km: Math.round(km) });
        S.outside = { km: Math.round(km), area: '' }; Core.save();
        Router.go('outside', { force: true });
      }
    }, function (err) {
      if (btn) { btn.disabled = false; btn.querySelector('.btn-label').textContent = 'Use my current location'; }
      document.getElementById('app').setAttribute('data-state', 'ready');
      say('');
      track('location', { result: err && err.code === 1 ? 'denied' : 'error' });
      locationSheet(err && err.code === 1 ? 'Location is turned off for this page. No problem, pick your area.' : 'We could not find your location. Pick your area instead.');
    }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 });
  }

  /* ---------------- Screen: locate ---------------- */
  Router.register('locate', {
    tone: 'dark', title: 'Your location',
    render: function (host) {
      host.innerHTML =
        '<section class="scr scr--locate dark on-dark">' +
        '<div class="loc-hero" aria-hidden="true">' +
          '<span class="loc-ring r1"></span><span class="loc-ring r2"></span><span class="loc-ring r3"></span>' +
          '<span class="loc-dot d1"></span><span class="loc-dot d2"></span><span class="loc-dot d3"></span><span class="loc-dot d4"></span><span class="loc-dot d5"></span>' +
          '<span class="loc-pin">' + Icon('pin', 40) + '</span>' +
        '</div>' +
        '<div class="loc-body">' +
          Logo({ variant: 'lockup', tone: 'dark', size: 24 }) +
          '<h1 class="t-display-xl loc-h1">Plant nurseries near you, in one app.</h1>' +
          '<p class="t-body-l muted loc-lede">Share your location to see the nurseries that deliver to you. Order from one, or from several in one cart.</p>' +
          '<button class="btn btn--leaf btn--block" type="button" id="locDetect">' + Icon('target', 20) + '<span class="btn-label">Use my current location</span></button>' +
          '<button class="link-btn loc-manual" type="button" id="locManual">Enter location manually</button>' +
          '<p class="label loc-status" id="locStatus" role="status" aria-live="polite"></p>' +
        '</div></section>';
      host.querySelector('#locDetect').addEventListener('click', detect);
      host.querySelector('#locManual').addEventListener('click', function () { locationSheet(); });
    }
  });

  /* ---------------- Screen: outside (GPS or typed area is outside the demo area) ---------------- */
  Router.register('outside', {
    tone: 'dark', title: 'Not in your area yet',
    render: function (host) {
      var o = S.outside || {}, km = o.km, A = D.demoArea;
      var lede = km ? 'We\'re starting in ' + A.area + ', Bengaluru. You\'re about ' + km + ' km away.' : 'We\'re starting in ' + A.area + ', Bengaluru' + (o.area ? ', not in ' + o.area + ' yet' : '') + '.';
      host.innerHTML =
        '<section class="scr scr--locate scr--outside dark on-dark">' +
        '<div class="loc-hero" aria-hidden="true"><span class="loc-ring r1"></span><span class="loc-ring r2"></span><span class="loc-ring r3"></span><span class="loc-pin">' + Icon('pin', 40) + '</span></div>' +
        '<div class="loc-body">' +
          Logo({ variant: 'lockup', tone: 'dark', size: 24 }) +
          '<h1 class="t-display-xl loc-h1">Hariyali isn\'t in your area yet</h1>' +
          '<p class="t-body-l muted loc-lede">' + lede + (km ? ' Your location stays on this phone.' : '') + '</p>' +
          '<div class="out-act">' +
            '<button class="btn btn--leaf btn--block" type="button" id="outNotify">Notify me when you\'re here</button>' +
            '<button class="btn btn--ghost-dark btn--block" type="button" id="outLook">Look around HSR Layout anyway</button>' +
          '</div>' +
          '<p class="label loc-status" id="outStatus" role="status" aria-live="polite"></p>' +
          '<button class="link-btn loc-manual" type="button" id="outChange">Choose a different area</button>' +
        '</div></section>';
      function paintDone() {
        host.querySelector('#outNotify').hidden = true;
        var counted = false; try { counted = !!window.Track && Track.consent() === 'ok'; } catch (e) { /* ignore */ }
        host.querySelector('#outStatus').textContent = counted ? 'Noted, thank you. We\'ve counted your area. This test collects no contact details, so there is nothing more to fill in.' : 'Thank you. This test collects no contact details, so check back on this page as we add areas.';
      }
      if (S.waitlisted) paintDone();
      host.querySelector('#outNotify').addEventListener('click', function () {
        S.waitlisted = true; Core.save();
        track('waitlist', { km: km || null, area: o.typed ? null : (o.area || null) });   /* typed text is never sent */
        paintDone(); host.querySelector('#outLook').focus();
      });
      host.querySelector('#outLook').addEventListener('click', function () {
        track('demo_visit', { km: km || null });
        setLoc({ area: A.area, line: A.line, source: 'demo-visit' });
        Router.go('home');
      });
      host.querySelector('#outChange').addEventListener('click', function () { locationSheet(); });
    }
  });

  /* ---------------- Screen: home (nursery list) ---------------- */
  var FILTERS = [
    ['free', 'Free delivery', function (n) { return n.rule.type === 'threshold' && n.km <= n.rule.radius && delivers(n); }],
    ['top', 'Rating 4.5+', function (n) { return n.rating >= 4.5; }],
    ['open', 'Open now', function (n) { return !n.closed; }]
  ];
  /* Distance filter: 100 m to 2 km. Nurseries farther than that are listed only if they deliver 5 km or more. */
  var DIST_MIN = 100, DIST_MAX = 2000, FAR_KM = 5;
  function distM() { var v = +S.distM; return v >= DIST_MIN && v <= DIST_MAX ? v : DIST_MAX; }
  function distText(m) { return m < 1000 ? m + ' m' : (m / 1000).toFixed(m % 1000 ? 1 : 0) + ' km'; }
  var PLACE = ['‘snake plant’', '‘low light plants’', '‘peace lily’', '‘terracotta pot’', '‘potting mix’'];
  var placeTimer = null;

  function nurseryCard(n, far) {
    var fav = (S.favs || []).indexOf(n.id) >= 0;
    var offer = n.rule.type === 'flat' ? 'Flat ' + rupee(n.rule.fee) + ' delivery' : 'Free delivery above ' + rupee(n.rule.min);
    var off = nurseryOff(n);
    return '<article class="ncard' + (off ? ' is-closed' : '') + '">' +
      '<a class="ncard-link" href="#shop" data-shop="' + n.id + '" aria-label="' + n.name + ', rated ' + n.rating + ', ' + n.km + ' km' + (off ? ', ' + off : '') + (D.promos(n.id).length && !off ? ', offer: ' + promoText(D.promos(n.id)[0]) : '') + '"></a>' +
      '<div class="ncard-media"><img class="' + n.crop + '" src="' + n.photo + '" alt="' + n.name + '" loading="lazy">' +
        '<span class="ncard-shade"></span>' +
        (off ? '<span class="ncard-closed">' + off + '</span>' : '<span class="ncard-offer">' + offer + '</span>' + offerBadge(n)) +
        '<button class="ncard-fav" type="button" data-fav="' + n.id + '" aria-pressed="' + fav + '" aria-label="Save ' + n.name + '">' + Icon('heart', 20) + '</button>' +
      '</div>' +
      '<div class="ncard-body">' +
        '<h3 class="ncard-name">' + n.name + '</h3>' +
        '<p class="ncard-meta">' + ratingPill(n) + '<span class="tab">(' + n.count + ')</span><span class="sep">·</span><span class="tab">' + (n.closed ? 'Closed' : n.eta) + '</span><span class="sep">·</span><span class="tab">' + n.km + ' km</span></p>' +
        '<p class="ncard-sub">' + n.kinds + '</p>' +
        '<p class="ncard-sub">' + n.area + (far ? ' · <b class="ncard-far">Delivers up to ' + n.rule.maxKm + ' km</b>' : '') + '</p>' +
      '</div></article>';
  }
  /* "Not sure what to buy?" Two ways to find plants without knowing names. Sits inside the list, after two nurseries. */
  function discoverHtml() {
    return '<section class="discover" aria-labelledby="discH"><h2 class="home-h" id="discH">Not sure what to buy?</h2><div class="discover-row">' +
      '<button class="disc-card disc-card--soft" type="button" data-go="finder"><span class="disc-ic">' + Icon('sliders', 22) + '</span>' +
        '<span class="disc-t">Answer 6 quick questions</span><span class="disc-s">Light, care, size, budget. No plant names needed.</span></button>' +
      '<button class="disc-card" type="button" data-go="snap"><span class="disc-ic">' + Icon('camera', 22) + '</span>' +
        '<span class="disc-t">Find plants from a photo</span><span class="disc-s">A photo of your room, or an AI picture you like.</span></button>' +
      '</div></section>';
  }
  /* A placed order that is still on its way: a way back to it (and to the nursery's contact buttons). */
  var NUDGE_ART = '<svg class="nudge-art" viewBox="0 0 132 96" aria-hidden="true" focusable="false">' +'<circle class="ha-ring" cx="74" cy="52" r="40"/><circle class="ha-ring2" cx="74" cy="52" r="26"/>' +'<path class="ha-leaf" d="M30 62c-2-16 0-30 6-40 3 12 2 26-2 40z"/><path class="ha-leaf2" d="M36 62c2-13 7-23 15-29-1 11-6 21-12 29z"/><path class="ha-leaf2" d="M28 62c-5-10-6-19-4-27 5 7 7 16 7 27z"/>' +'<path class="ha-terra" d="M20 60h30l-4 26H24z"/><rect class="ha-terra-rim" x="18" y="58" width="34" height="6" rx="2"/>' +'<circle class="ha-leaf" cx="78" cy="40" r="10"/><circle class="ha-leaf2" cx="66" cy="48" r="9"/><circle class="ha-leaf2" cx="90" cy="49" r="9"/><circle class="ha-leaf" cx="79" cy="55" r="8"/>' +'<path class="ha-ivory" d="M62 62h34l-4 26H66z"/>' +'<path class="ha-leaf2" d="M112 70c-6-6-8-12-7-18 5 4 8 10 7 18zM114 70c1-8 5-13 11-15-1 6-5 11-11 15z"/>' +'<path class="ha-char" d="M104 68h20l-3 18h-14z"/>' +'<path class="ha-pin" d="M78 4c-6 0-10 4-10 10 0 7 10 16 10 16s10-9 10-16c0-6-4-10-10-10z"/><circle class="ha-pin-dot" cx="78" cy="14" r="3.5"/>' +'</svg>' + '';

  /* The nudge on top of home: one reason to act now, picked in this order:
     1. a nursery's basket in the cart is close to free delivery, 2. an offer a nursery nearby runs,
     3. the next season (Christmas, New Year...) within 3 weeks. Nothing to say: no nudge. */
  function nudgeData(near) {
    var cart = cartByNursery();
    for (var i = 0; i < cart.length; i++) {
      var g = cart[i], r = g.n.rule;
      if (r.type === 'threshold' && g.n.km <= r.radius && g.sub < r.min && r.min - g.sub <= 600)
        return { tag: 'Almost free delivery', t: 'Add ' + rupee(r.min - g.sub) + ' more for free delivery', s: 'From ' + g.n.name + '. You save the ' + rupee(r.fee) + ' fee.', cta: 'Open the shop', act: 'shop:' + g.n.id };
    }
    var off = near.filter(function (n) { return !nurseryOff(n) && D.promos(n.id).length; })[0];
    if (off) return { tag: 'Offer near you', t: promoText(D.promos(off.id)[0]), s: 'At ' + off.name + ', ' + off.km + ' km away. The nursery runs this offer.', cta: 'See the shop', act: 'shop:' + off.id };
    /* Shown from 3 weeks before buying starts until the day itself; the count is to the day (Christmas = 25 Dec). */
    var next = (D.seasons || []).map(function (x) { return { x: x, s: D.daysTo(x.from), d: x.on ? D.daysTo(x.on) : null }; })
      .filter(function (r) { return r.s <= 21 && (r.d === null ? r.s >= -7 : r.d >= 0); }).sort(function (a, b) { return a.s - b.s; })[0];
    if (next) {
      var pick = next.x.plants || next.x.pick || [];
      var from = null;
      near.forEach(function (n) { n.items.forEach(function (it) { if (pick.indexOf(it.plant) >= 0 && !it.soldOut && (from === null || it.price < from)) from = it.price; }); });
      var when = next.d === null ? (next.s <= 0 ? ' · on now' : ' · in ' + next.s + (next.s === 1 ? ' day' : ' days')) : (next.d === 0 ? ' · today' : ' · in ' + next.d + (next.d === 1 ? ' day' : ' days'));
      return { tag: next.x.name + when, t: next.x.buyer,
        s: from ? 'From ' + rupee(from) + ' at nurseries near you.' : 'At nurseries near you.', cta: next.x.cta, act: 'season:' + next.x.id };
    }
    return null;
  }
  function nudgeHtml(near) {
    var d = nudgeData(near);
    if (!d) return '';
    return '<section class="nudge" aria-labelledby="nudgeT">' +
      '<div class="nudge-txt"><p class="nudge-tag">' + d.tag + '</p><h1 class="nudge-t" id="nudgeT">' + d.t + '</h1><p class="nudge-s">' + d.s + '</p>' +
      '<button class="nudge-go" type="button" data-nudge="' + d.act + '">' + d.cta + Icon('arrow-right', 16) + '</button></div>' +
      NUDGE_ART + '</section>';
  }
  function cartByNursery() {
    var by = {};
    Object.keys(S.cart || {}).forEach(function (id) {
      var it = D.itemById ? D.itemById(id) : null; if (!it) return;
      var n = D.nurseryById(it.n || id.split('-')[0]); if (!n) return;
      by[n.id] = by[n.id] || { n: n, sub: 0 }; by[n.id].sub += it.price * S.cart[id];
    });
    return Object.keys(by).map(function (k) { return by[k]; });
  }
  function distSheet(root, setDist, countFor) {
    var v = distM();
    var sh = Core.openSheet({ title: 'How far should nurseries be?', cls: 'sheet--dist', html:
      '<div class="dist" role="group" aria-labelledby="distL">' +
        '<div class="dist-top"><span class="dist-l" id="distL">Distance</span><output class="dist-v num" id="distV" for="distIn">Within ' + distText(v) + '</output></div>' +
        '<input class="dist-in" id="distIn" type="range" min="' + DIST_MIN + '" max="' + DIST_MAX + '" step="100" value="' + v + '" aria-label="Show nurseries within this distance" aria-valuetext="Within ' + distText(v) + '">' +
        '<div class="dist-ends" aria-hidden="true"><span>100 m</span><span>2 km</span></div>' +
      '</div>' +
      '<p class="row-sub dist-note">Nurseries farther away still show below the list if they deliver 5 km or more.</p>' +
      '<button class="btn btn--block dist-go" type="button" id="distGo"></button>', focus: '#distIn' });
    var el = sh && sh.el ? sh.el : document.querySelector('.sheet');
    var dIn = el.querySelector('#distIn'), dV = el.querySelector('#distV'), go = el.querySelector('#distGo');
    function paint(val) {
      dV.textContent = 'Within ' + distText(val); dIn.setAttribute('aria-valuetext', 'Within ' + distText(val));
      dIn.style.setProperty('--fill', ((val - DIST_MIN) / (DIST_MAX - DIST_MIN) * 100).toFixed(1) + '%');
      var c = countFor(val); go.textContent = c ? 'Show ' + c + (c === 1 ? ' nursery' : ' nurseries') : 'Show nurseries farther away';
    }
    paint(v);
    dIn.addEventListener('input', function () { paint(+dIn.value); setDist(+dIn.value, true); });
    go.addEventListener('click', function () { Core.closeSheet(); });
  }

  function liveOrderChip() {
    var o = S.lastOrder;
    if (!o || !o.parts) return '';
    var open = o.parts.filter(function (p) { return (p.status || 'accepted') !== 'rejected' && !((p.status || 'accepted') === 'accepted' && (p.step || 0) >= 3); }).length;
    if (!open) return '';
    return '<button class="live-order" type="button" data-go="placed">' + Icon('truck', 18) + '<span>Order ' + o.id + ' is on its way</span>' + Icon('chevron', 16) + '</button>';
  }

  Router.register('home', {
    tone: 'light', title: 'Nurseries near you',
    render: function (host) {
      if (!S.loc) { S.loc = { area: D.demoArea.area, line: D.demoArea.line, source: 'default' }; Core.save(); }
      var L = loc();
      var on = S.homeFilters || [];
      var dm = distM();
      host.innerHTML =
        '<section class="scr scr--home">' +
        ((L.source === 'demo-visit' || L.source === 'gps-far') ?
          '<div class="area-strip" role="note"><span class="area-strip-t">You\'re browsing HSR Layout, Bengaluru. Hariyali doesn\'t deliver to you yet.</span> <button class="area-strip-b" type="button" data-go="locate">Change</button></div>' : '') +
        '<header class="home-head">' +
          '<button class="addr" type="button" id="addrBtn" aria-label="Delivery location: ' + L.area + '. Change">' +
            '<span class="addr-pin">' + Icon('pin', 22) + '</span>' +
            '<span class="addr-txt"><span class="addr-area">' + L.area + Icon('chevron-down', 18) + '</span><span class="addr-line">' + L.line + '</span></span></button>' +
        '</header>' +
        '<div class="scr-body home-body" id="homeBody">' +
          liveOrderChip() +
          '<div id="nudgeSlot"></div>' +
          '<form class="search" id="searchForm" role="search">' +
            '<label class="sr-only" for="q">Search plants, pots or soil</label>' +
            '<span class="search-ic">' + Icon('search', 20) + '</span>' +
            '<input class="search-in" id="q" type="search" autocomplete="off" placeholder="Search for ' + PLACE[0] + '">' +
            '<button class="search-dist" type="button" id="distChip" aria-label="Change distance">' + Icon('sliders', 16) + '<span class="num" id="distChipV">' + distText(dm) + '</span></button>' +
          '</form>' +
          '<h2 class="home-h home-h--first">What are you looking for?</h2>' +
          '<ul class="shortcuts">' + D.shortcuts.map(function (s) {
            return '<li><button class="sc" type="button" data-sc="' + s.id + '"><img src="' + s.photo + '" alt="' + s.name + ' example plant" loading="lazy"><span>' + s.name + '</span></button></li>';
          }).join('') + '</ul>' +
          '<div class="filters" role="group" aria-label="Filter nurseries">' +
            '<button class="fchip fchip--dist" type="button" id="distF" aria-haspopup="dialog">' + Icon('pin', 14) + '<span class="num" id="distFV">Within ' + distText(dm) + '</span>' + Icon('chevron-down', 14) + '</button>' + FILTERS.map(function (f) {
            var p = on.indexOf(f[0]) >= 0;
            return '<button class="fchip" type="button" data-f="' + f[0] + '" aria-pressed="' + p + '">' + f[1] + (p ? Icon('close', 14) : '') + '</button>';
          }).join('') + '</div>' +
          '<div class="list-head"><div><h2 class="home-h home-count" id="homeCount" aria-live="polite"></h2><p class="list-sub" id="homeSub"></p></div></div>' +
          '<div id="nlist"></div>' +
          (D.spaceSetup ? '<button class="biz-card" type="button" data-go="welcome">' +
            '<span><span class="row-title">Set up a space</span><span class="row-sub">A café, clinic or office: plants chosen for the space, and cared for after.</span></span>' +
            Icon('arrow-right', 20) + '</button>' : '') +
        '</div>' +
        '<div class="cartbar-slot" id="cartbarSlot"></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      function paintList() {
        var act = S.homeFilters || [], km = distM() / 1000;
        var pass = D.nurseriesM.filter(function (n) {
          return delivers(n) && FILTERS.every(function (f) { return act.indexOf(f[0]) < 0 || f[2](n); });
        });
        var near = pass.filter(function (n) { return n.km <= km; });
        var far = pass.filter(function (n) { return n.km > km && n.rule.maxKm >= FAR_KM; });
        var byOpen = function (a, b) { return (a.closed ? 1 : 0) - (b.closed ? 1 : 0) || a.km - b.km; };
        near.sort(byOpen); far.sort(byOpen);
        var openN = near.filter(function (n) { return !n.closed; }).length;
        var offN = near.filter(function (n) { return D.promos(n.id).length; }).length;
        var itemN = near.reduce(function (s, n) { return s + (n.menu || []).filter(function (it) { return !it.soldOut; }).length; }, 0);
        root.querySelector('#homeSub').textContent = near.length ? 'Within ' + distText(distM()) + ' · ' + itemN + ' items' + (offN ? ' · ' + offN + (offN === 1 ? ' offer' : ' offers') : '') : '';
        root.querySelector('#nudgeSlot').innerHTML = nudgeHtml(near);
        root.querySelector('#homeCount').textContent = near.length ?
          openN + (openN === 1 ? ' nursery delivers' : ' nurseries deliver') + ' to ' + L.area :
          'No nursery within ' + distText(distM());
        var cards = near.map(function (n) { return nurseryCard(n, false); });
        var html = '<div class="nlist">' + cards.slice(0, 2).join('') + '</div>' + discoverHtml() +
          (cards.length > 2 ? '<div class="nlist">' + cards.slice(2).join('') + '</div>' : '');
        if (!near.length) html = '<div class="empty"><p class="row-title">' + (act.length ? 'No nursery nearby matches these filters.' : 'Nothing this close yet.') + '</p>' +
          (act.length ? '<button class="link-btn" type="button" id="clearF">Clear filters</button>' : '<button class="link-btn" type="button" id="widen">Show nurseries within 2 km</button>') + '</div>' + discoverHtml();
        if (far.length) html += '<h2 class="home-h home-far">Farther away, and they deliver to you</h2><div class="nlist">' + far.map(function (n) { return nurseryCard(n, true); }).join('') + '</div>';
        root.querySelector('#nlist').innerHTML = html;
        Core.hydrateIcons(root);
      }
      paintList(); paintBar(root);
      function setDist(v, repaint) {
        S.distM = v; Core.save();
        root.querySelector('#distChipV').textContent = distText(v); root.querySelector('#distFV').textContent = 'Within ' + distText(v);
        if (repaint) paintList();
      }
      function countFor(v) {
        var act = S.homeFilters || [];
        return D.nurseriesM.filter(function (n) { return delivers(n) && n.km <= v / 1000 && !n.closed && FILTERS.every(function (f) { return act.indexOf(f[0]) < 0 || f[2](n); }); }).length;
      }
      setDist(dm, false);
      root.addEventListener('click', function (e) {
        var fav = e.target.closest('[data-fav]');
        if (fav) {
          e.preventDefault();
          var id = fav.getAttribute('data-fav'), f = (S.favs || []).slice(), i = f.indexOf(id);
          if (i >= 0) f.splice(i, 1); else f.push(id);
          S.favs = f; Core.save(); fav.setAttribute('aria-pressed', i < 0);
          return;
        }
        if (e.target.closest('#distChip') || e.target.closest('#distF')) { distSheet(root, setDist, countFor); return; }
        var ng = e.target.closest('[data-nudge]');
        if (ng) {
          var a2 = ng.getAttribute('data-nudge').split(':');
          if (a2[0] === 'shop') { S.shop = a2[1]; Core.save(); Router.go('shop', { force: true }); return; }
          var x = (D.seasons || []).filter(function (y) { return y.id === a2[1]; })[0];
          if (x) { S.search = { label: x.name + ' picks', preset: { plants: x.plants || x.pick } }; Core.save(); Router.go('results', { force: true }); }
          return;
        }
        var sh = e.target.closest('[data-shop]');
        if (sh) { e.preventDefault(); S.shop = sh.getAttribute('data-shop'); Core.save(); Router.go('shop', { force: true }); return; }
        var fc = e.target.closest('[data-f]');
        if (fc) {
          var k = fc.getAttribute('data-f'), a = (S.homeFilters || []).slice(), j = a.indexOf(k);
          if (j >= 0) a.splice(j, 1); else a.push(k);
          S.homeFilters = a; Core.save();
          fc.setAttribute('aria-pressed', j < 0);
          fc.innerHTML = FILTERS.filter(function (x) { return x[0] === k; })[0][1] + (j < 0 ? Icon('close', 14) : '');
          paintList(); return;
        }
        if (e.target.closest('#clearF')) {
          S.homeFilters = []; Core.save();
          Core.$$('[data-f]', root).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.innerHTML = FILTERS.filter(function (x) { return x[0] === b.getAttribute('data-f'); })[0][1]; });
          paintList(); return;
        }
        if (e.target.closest('#widen')) { setDist(DIST_MAX, true); return; }
        var sc = e.target.closest('[data-sc]');
        if (sc) {
          var s = D.shortcuts.filter(function (x) { return x.id === sc.getAttribute('data-sc'); })[0];
          S.search = { label: s.name, preset: s.preset }; Core.save(); Router.go('results', { force: true }); return;
        }
        if (e.target.closest('#addrBtn')) locationSheet();
      });
      root.querySelector('#searchForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = root.querySelector('#q').value.trim();
        if (!v) { root.querySelector('#q').focus(); return; }
        S.search = { label: '"' + v + '"', preset: { q: v } }; Core.save(); Router.go('results', { force: true });
      });
      clearInterval(placeTimer);
      if (!Core.reduced()) {
        var k = 0;
        placeTimer = setInterval(function () {
          var q = document.getElementById('q'); if (!q || q.value) return;
          k = (k + 1) % PLACE.length; q.setAttribute('placeholder', 'Search for ' + PLACE[k]);
        }, 2600);
      }
    },
    destroy: function () { clearInterval(placeTimer); }
  });

  /* ---------------- Screen: shop (one nursery) ---------------- */
  /* Sort and filter for one nursery's list. Care and light only apply to plants. */
  var SHOP_F = [
    { key: 'sort', label: 'Sort', opts: [['', 'Recommended'], ['low', 'Price: low to high'], ['high', 'Price: high to low']] },
    { key: 'price', label: 'Price', opts: [['', 'Any price'], ['u300', 'Under ₹300'], ['m', '₹300 to ₹700'], ['o700', 'Above ₹700']] },
    { key: 'care', label: 'Care', opts: [['', 'Any care'], ['easy', 'Easy care'], ['some', 'Some care']] },
    { key: 'light', label: 'Light', opts: [['', 'Any light'], ['low', 'Low light'], ['medium', 'Medium light'], ['bright', 'Bright light']] }
  ];
  function shopFilters() { return S.shopF || {}; }
  function passShopF(it, f) {
    if (f.price === 'u300' && !(it.price < 300)) return false;
    if (f.price === 'm' && !(it.price >= 300 && it.price <= 700)) return false;
    if (f.price === 'o700' && !(it.price > 700)) return false;
    var t = D.traits[it.plant];
    if (f.care && !(t && (t.care === f.care || (f.care === 'some' && t.care === 'easy')))) return false;
    if (f.light && !(t && t.light.indexOf(f.light) >= 0)) return false;
    return true;
  }
  function activeF(f) { return SHOP_F.filter(function (g) { return f[g.key]; }); }
  function optLabel(key, v) { var g = SHOP_F.filter(function (x) { return x.key === key; })[0]; var o = g.opts.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : ''; }
  function filterSheet(done) {
    var f = Object.assign({}, shopFilters());
    var sheet = Core.openSheet({
      title: 'Sort and filter',
      html: SHOP_F.map(function (g) {
        return '<h3 class="rp-h" id="sf-' + g.key + '">' + g.label + '</h3><div class="chip-row" role="radiogroup" aria-labelledby="sf-' + g.key + '">' + g.opts.map(function (o) {
          return '<button class="chip" type="button" role="radio" aria-checked="' + ((f[g.key] || '') === o[0]) + '" data-sf="' + g.key + '" data-v="' + o[0] + '">' + o[1] + '</button>';
        }).join('') + '</div>';
      }).join('') +
      '<p class="label sf-note">' + Icon('info', 16) + 'Care and light apply to plants only.</p>' +
      '<div class="sf-acts"><button class="btn btn--ghost" type="button" id="sfClear">Clear all</button><button class="btn" type="button" id="sfGo">Show results</button></div>',
      focus: '#sfGo'
    });
    sheet.el.addEventListener('click', function (e) {
      var c = e.target.closest('[data-sf]');
      if (c) {
        var k = c.getAttribute('data-sf'); f[k] = c.getAttribute('data-v');
        Core.$$('[data-sf="' + k + '"]', sheet.el).forEach(function (o) { o.setAttribute('aria-checked', o === c); });
        return;
      }
      if (e.target.closest('#sfClear')) { f = {}; Core.$$('[data-sf]', sheet.el).forEach(function (o) { o.setAttribute('aria-checked', o.getAttribute('data-v') === ''); }); return; }
      if (e.target.closest('#sfGo')) { S.shopF = f; Core.save(); Core.closeSheet(true); done(); }
    });
  }
  function stockNote(it) {
    var u = D.stockOf(it);
    if (it.soldOut) return '';
    return u <= 5 ? '<p class="mrow-stock is-low">Only ' + u + ' left</p>' : '<p class="mrow-stock">In stock</p>';
  }
  function itemRow(it) {
    var p = plantOf(it), t = D.traits[it.plant], n = D.nurseryById(it.nursery);
    var tags = t ? '<p class="mrow-tags"><span>' + Icon('sun', 14) + p.light + '</span><span>' + Icon('drop', 14) + D.careLabel[t.care] + '</span></p>' :
      '<p class="mrow-tags"><span>' + Icon(it.kind === 'soil' ? 'leaf' : 'home', 14) + (it.kind === 'soil' ? 'Soil and feed' : 'Planter') + '</span></p>';
    return '<li class="mrow' + (it.soldOut ? ' is-out' : '') + '">' +
      '<a class="mrow-link" href="#product" data-item="' + it.id + '" aria-label="' + p.name + ', ' + it.size + ', ' + rupee(it.price) + '. See details"></a>' +
      '<div class="mrow-txt">' +
        (it.best ? '<p class="mrow-best">' + Icon('star', 12) + 'Bestseller</p>' : '') +
        '<h3 class="mrow-name">' + p.name + '</h3>' +
        '<p class="mrow-price num">' + rupee(it.price) + '</p>' +
        '<p class="mrow-sub">' + it.size + ' · ' + it.pot + '</p>' +
        tags + stockNote(it) +
        (it.soldOut ? '<p class="mrow-out">Sold out · back in stock soon</p>' : '') +
      '</div>' +
      '<div class="mrow-media"><span class="mrow-photo"><img src="' + D.photoOf(it) + '" alt="' + p.name + ' at ' + n.name + '" loading="lazy"></span>' +
        '<span class="mrow-ctl" data-ctl="' + it.id + '">' + addCtl(it) + '</span></div>' +
      '</li>';
  }
  function openItem(id) { S.item = id; Core.save(); Router.go('product', { force: true }); }

  Router.register('shop', {
    tone: 'light', back: 'home',
    render: function (host) {
      var n = D.nurseryById(S.shop) || D.nurseriesM[0];
      track('nursery_open', { nursery: n.id });
      if (S.shopSeen !== n.id) { S.shopSeen = n.id; S.shopCat = 'all'; S.shopF = {}; Core.save(); }
      var r = n.rule;
      host.innerHTML =
        '<section class="scr scr--shop">' + Core.topbar({ back: 'home', title: '' }) +
        '<div class="scr-body">' +
          '<div class="shop-head">' +
            '<h1 class="t-display-l shop-name">' + n.name + '</h1>' +
            '<p class="ncard-meta">' + ratingPill(n) + '<span class="tab">(' + n.count + ' ratings)</span><span class="sep">·</span><span>' + n.kinds + '</span></p>' +
            '<ul class="shop-facts">' +
              '<li>' + Icon('pin', 18) + '<span><b class="tab">' + n.km + ' km</b> · ' + n.area + '</span></li>' +
              '<li>' + Icon('clock', 18) + '<span>' + (n.closed ? '<b>Closed.</b> ' + n.closed : '<b class="tab">' + n.eta + '</b> · ' + n.open) + '</span></li>' +
              (delivers(n) ?
                '<li>' + Icon('truck', 18) + '<span><b>' + ruleText(n) + '</b>' + (r.type === 'threshold' ? ' · ' + rupee(r.fee) + ' otherwise' : '') + '<span class="row-sub shop-own">' + (r.maxKm ? 'Delivers up to ' + r.maxKm + ' km. ' : '') + 'The nursery sets this and delivers your order itself.</span></span></li>' :
                '<li class="is-warn">' + Icon('truck', 18) + '<span><b>Doesn\'t deliver to ' + loc().area + '.</b> It delivers within ' + r.maxKm + ' km only.</span></li>') +
            '</ul>' +
            D.promos(n.id).map(function (p) {
              return '<p class="shop-offer">' + Icon('rupee', 18) + '<span><b>Offer from ' + n.name + '</b>' + promoText(p) + (p.items ? ' · on selected items' : '') + '</span></p>';
            }).join('') +
          '</div>' +
          '<div class="cats" role="radiogroup" aria-label="What to show" id="cats"></div>' +
          '<div class="shopf" id="shopF"></div>' +
          '<ul class="menu" id="menu"></ul>' +
          '<button class="other-n" type="button" data-go="home">' + Icon('store', 20) + '<span><span class="row-title">Add from another nursery</span><span class="row-sub">It goes into the same cart.</span></span>' + Icon('chevron', 18) + '</button>' +
        '</div>' +
        '<div class="cartbar-slot" id="cartbarSlot"></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      /* Category icons drawn here: the shared set has no pot or soil. */
      var CAT_SVG = {
        all: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
        plant: '<path d="M12 20v-7M12 13c0-4 3-7 7-7 0 4-3 7-7 7zM12 15c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z"/>',
        planter: '<path d="M4.5 9h15l-2 11h-11zM3.5 6h17v3h-17z"/>',
        soil: '<path d="M7 4h10l2 4v12H5V8zM5 8h14M9 13h.01M13 15h.01M15 12h.01M11 17h.01"/>'
      };
      function catIcon(id) { return '<svg class="icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + CAT_SVG[id] + '</svg>'; }
      function paintMenu() {
        var cat = S.shopCat || 'all', f = shopFilters();
        root.querySelector('#cats').innerHTML = D.categories.map(function (c) {
          var cnt = n.items.filter(function (it) { return c.id === 'all' || it.kind === c.id; }).length;
          if (!cnt && c.id !== 'all') return '';
          return '<button class="cat" type="button" role="radio" data-cat="' + c.id + '" aria-checked="' + (cat === c.id) + '"><span class="cat-ic">' + catIcon(c.id) + '</span><span class="cat-l">' + c.name + '</span><span class="cat-n num">' + cnt + '</span></button>';
        }).join('');
        var act = activeF(f);
        root.querySelector('#shopF').innerHTML = '<button class="fchip fchip--icon" type="button" id="openF" aria-haspopup="dialog">' + Icon('sliders', 16) + 'Sort and filter' + (act.length ? ' <span class="num">(' + act.length + ')</span>' : '') + '</button>' +
          act.map(function (g) { return '<button class="fchip" type="button" aria-pressed="true" data-unf="' + g.key + '">' + optLabel(g.key, f[g.key]) + Icon('close', 14) + '</button>'; }).join('');
        var items = n.items.filter(function (it) { return (cat === 'all' || it.kind === cat) && passShopF(it, f); });
        if (f.sort === 'low') items.sort(function (a, b) { return a.price - b.price; });
        else if (f.sort === 'high') items.sort(function (a, b) { return b.price - a.price; });
        else items.sort(function (a, b) { return (a.soldOut ? 1 : 0) - (b.soldOut ? 1 : 0); });
        root.querySelector('#menu').innerHTML = items.length ? items.map(itemRow).join('') :
          '<li class="empty"><p class="row-title">Nothing matches here.</p><p class="row-sub">Change a filter, or try another nursery.</p></li>';
        Core.hydrateIcons(root);
      }
      paintMenu(); paintBar(root);
      bindCart(root, function () { paintBar(root); });
      root.addEventListener('click', function (e) {
        var c = e.target.closest('[data-cat]');
        if (c) { S.shopCat = c.getAttribute('data-cat'); Core.save(); paintMenu(); var nb = root.querySelector('[data-cat="' + S.shopCat + '"]'); if (nb) nb.focus(); return; }
        if (e.target.closest('#openF')) { filterSheet(paintMenu); return; }
        var u = e.target.closest('[data-unf]');
        if (u) { var f = Object.assign({}, shopFilters()); delete f[u.getAttribute('data-unf')]; S.shopF = f; Core.save(); paintMenu(); return; }
        var it = e.target.closest('[data-item]');
        if (it) { e.preventDefault(); openItem(it.getAttribute('data-item')); }
      });
    }
  });

  /* ---------------- Screen: cart (grouped by nursery) ---------------- */
  function deliveryBox(g) {
    var d = g.del;
    if (d.kind === 'nudge') {
      return '<div class="dbox dbox--nudge"><p>' + Icon('truck', 18) + '<span>' + d.text + '</span></p>' +
        '<div class="bar" role="img" aria-label="' + Math.round(d.p * 100) + '% of the way to free delivery"><div class="bar-fill" style="--p:' + d.p.toFixed(3) + '"></div></div></div>';
    }
    var cls = d.kind === 'free' ? 'dbox--free' : (d.kind === 'outside' ? 'dbox--warn' : '');
    return '<div class="dbox ' + cls + '"><p>' + Icon(d.kind === 'free' ? 'check' : 'truck', 18) + '<span>' + d.text + '</span></p></div>';
  }
  function offerBox(g) {
    if (g.offer) return '<div class="dbox dbox--free"><p>' + Icon('check', 18) + '<span>Offer from ' + g.n.name + ': ' + g.offer.text + '. You save ' + rupee(g.offer.d) + '.</span></p></div>';
    if (g.hint) return '<div class="dbox dbox--nudge"><p>' + Icon('rupee', 18) + '<span>Offer from ' + g.n.name + ': ' + g.hint.text + '. Add ' + rupee(g.hint.short) + ' more to get it.</span></p></div>';
    return '';
  }
  function cartGroup(g) {
    var n = g.n;
    return '<section class="cgroup" aria-label="From ' + n.name + '">' +
      '<header class="cgroup-head"><img class="thumb ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + '" loading="lazy">' +
        '<div class="row-main"><h2 class="row-title">' + n.name + '</h2><p class="row-sub tab">' + n.km + ' km · ' + n.eta + ' · ' + ruleText(n) + '</p></div></header>' +
      '<ul class="clines">' + g.lines.map(function (l) {
        var p = plantOf(l.item);
        return '<li class="cline"><img class="thumb" src="' + p.photo + '" alt="' + p.name + '" loading="lazy">' +
          '<div class="row-main"><p class="cline-name">' + p.name + '</p><p class="row-sub">' + l.item.size + ' · ' + l.item.pot + '</p></div>' +
          '<span data-ctl="' + l.item.id + '">' + addCtl(l.item) + '</span>' +
          '<span class="cline-amt num">' + rupee(l.item.price * l.qty) + '</span></li>';
      }).join('') + '</ul>' +
      deliveryBox(g) + offerBox(g) +
      '<button class="link-btn cgroup-more" type="button" data-shop="' + n.id + '">' + Icon('plus', 16) + 'Add more from ' + n.name + '</button>' +
      '</section>';
  }
  function billRows(t) {
    return '<table class="quote bill"><tbody>' +
      '<tr><th scope="row">Item total</th><td class="num">' + rupee(t.items) + '</td></tr>' +
      t.g.map(function (g) {
        return '<tr><th scope="row">Delivery · ' + g.n.name + '<span class="row-sub">' + g.n.km + ' km · ' + (g.del.fee ? 'set by the nursery' : 'free') + '</span></th><td class="num">' + (g.del.fee ? rupee(g.del.fee) : '<span class="free">Free</span>') + '</td></tr>';
      }).join('') +
      t.g.filter(function (g) { return g.offer; }).map(function (g) {
        return '<tr class="bill-disc"><th scope="row">Offer from ' + g.n.name + '<span class="row-sub">' + g.offer.text + '</span></th><td class="num">−' + rupee(g.offer.d) + '</td></tr>';
      }).join('') +
      '<tr class="quote-total"><th scope="row">To pay</th><td class="num">' + rupee(t.pay) + '</td></tr>' +
      '</tbody></table>';
  }

  Router.register('cart', {
    tone: 'light', back: 'home',
    render: function (host) {
      try { var t0 = totals(); track('cart_open', { items: t0.count, nurseries: t0.nurseries }); } catch (e) { /* ignore */ }
      host.innerHTML = '<section class="scr scr--cart">' + Core.topbar({ back: 'home', title: 'Cart' }) +
        '<div class="scr-body" id="cartBody"></div><div class="scr-foot" id="cartFoot"></div></section>';
      var root = host.querySelector('.scr');
      function paint() {
        var t = totals(), L = loc();
        var body = root.querySelector('#cartBody'), foot = root.querySelector('#cartFoot');
        if (!t.count) {
          body.innerHTML = '<div class="empty empty--cart">' + Icon('bag', 40) + '<h1 class="t-title">Your cart is empty.</h1><p class="row-sub">Add plants from one nursery or from several. They all go in here.</p></div>';
          foot.innerHTML = '<button class="btn btn--block" type="button" data-go="home">See nurseries near you</button>';
          return;
        }
        body.innerHTML =
          '<h1 class="t-display-l scr-title">' + t.count + (t.count === 1 ? ' plant' : ' plants') + ' from ' + t.nurseries + (t.nurseries === 1 ? ' nursery' : ' nurseries') + '.</h1>' +
          (t.nurseries > 1 ? '<p class="label label--leaf cart-split"><span data-icon="truck"></span>' + t.nurseries + ' separate deliveries. Each nursery packs and delivers its own plants.</p>' : '') +
          '<div class="two-col"><div class="two-main">' + t.g.map(cartGroup).join('') +
          '<button class="other-n" type="button" data-go="home">' + Icon('store', 20) + '<span><span class="row-title">Add plants from another nursery</span><span class="row-sub">Same cart, one payment.</span></span>' + Icon('chevron', 18) + '</button></div>' +
          '<div class="two-side"><div class="section"><h2 class="section-title">Bill details</h2>' + billRows(t) +
          '<p class="label bill-note"><span data-icon="info"></span>Each nursery sets its own prices and delivery charges.</p></div>' +
          '<div class="section"><div class="addr-row">' + Icon('home', 20) + '<div class="row-main"><p class="row-title">Deliver to ' + L.area + '</p><p class="row-sub">' + L.line + '</p></div>' +
          '<button class="link-btn" type="button" id="cartAddr">Change</button></div></div></div></div>';
        foot.innerHTML = '<button class="btn btn--block btn--split" type="button" data-go="checkout"><span class="num">' + rupee(t.pay) + '</span><span>Go to checkout' + Icon('arrow-right', 20) + '</span></button>';
        Core.hydrateIcons(body);
      }
      paint();
      bindCart(root, function () { paint(); });
      root.addEventListener('click', function (e) {
        var sh = e.target.closest('[data-shop]');
        if (sh) { S.shop = sh.getAttribute('data-shop'); S.tier = 'all'; Core.save(); Router.go('shop', { force: true }); }
        if (e.target.closest('#cartAddr')) locationSheet();
      });
    }
  });

  /* ---------------- Screen: checkout ---------------- */
  var PAY = [['upi', 'UPI', 'Google Pay, PhonePe, Paytm or any UPI app'], ['card', 'Debit or credit card', 'Visa, Mastercard, RuPay'], ['cod', 'Cash on delivery', 'Pay in cash when your order arrives']];
  var UPI_APPS = [['gpay', 'Google Pay'], ['phonepe', 'PhonePe'], ['paytm', 'Paytm'], ['bhim', 'BHIM'], ['other', 'Another UPI app']];
  var payTimers = [];
  function clearPay() { payTimers.forEach(clearTimeout); payTimers = []; }
  /* Next order number: above anything already in the shared store, so it never collides with the nursery's history. */
  function nextOrderId() {
    var max = 3200;
    if (window.Bus) Bus.read().orders.forEach(function (o) { var m = /^HY-(\d+)/.exec(o.id || ''); if (m) max = Math.max(max, +m[1]); });
    return 'HY-' + (max + 1);
  }
  function recId(o, p) { return o.id + '-' + p.ref; }
  /* Buyer details collected at checkout. Phone is required; email and address are optional in this prototype. */
  function contactOf() { return Object.assign({ name: '', phone: '', email: '', address: '' }, S.contact || {}); }
  function cleanPhone(v) { var d = String(v || '').replace(/\D/g, ''); if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2); return d; }
  function contactErrors(c) {
    var e = {};
    if (!String(c.name).trim()) e.name = 'Enter your name.';
    if (!/^[6-9]\d{9}$/.test(cleanPhone(c.phone))) e.phone = 'Enter a 10-digit mobile number.';
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) e.email = 'Check the email address.';
    return e;
  }
  function maskPhone(p) { p = cleanPhone(p); return p ? '+91 ' + p.slice(0, 2) + '••• ••' + p.slice(-3) : ''; }
  /* If a Google Sheet web app is set (D.sheetUrl), post the order there. Off by default; never blocks the order. */
  function sendToSheet(o) {
    if (!D.sheetUrl || !window.fetch) return;
    try {
      fetch(D.sheetUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ order: o.id, placedAt: o.placedAt, name: o.buyer.name, phone: o.buyer.phone, email: o.buyer.email, address: o.buyer.address,
          area: loc().area, method: o.method, total: o.pay, nurseries: o.parts.map(function (p) { return D.nurseryById(p.n).name; }).join(', ') }) }).catch(function () {});
    } catch (e) { /* the order still goes through */ }
  }
  /* An order is saved in this browser tab (S.lastOrder) and sent to the shared store, where the nursery app reads it. */
  function placeOrder(t) {
    var method = S.pay || 'upi', now = new Date().toISOString(), area = loc().area, c = contactOf();
    var buyer = { name: String(c.name).trim(), phone: cleanPhone(c.phone), email: String(c.email || '').trim(), address: String(c.address || '').trim() };
    S.lastOrder = {
      id: nextOrderId(), placedAt: now,
      pay: t.pay, method: method, buyer: buyer,
      parts: t.g.map(function (g, i) {
        return { n: g.n.id, count: g.count, sub: g.sub, fee: g.del.fee, discount: g.discount, ref: String.fromCharCode(65 + i), step: 0, status: 'new', report: null,
          lines: g.lines.map(function (l) { return { id: l.item.id, qty: l.qty, price: l.item.price }; }) };
      })
    };
    S.cart = {}; Core.save();
    if (window.Bus) S.lastOrder.parts.forEach(function (p) {
      Bus.addOrder({ id: recId(S.lastOrder, p), orderId: S.lastOrder.id, ref: p.ref, n: p.n, source: 'app', lines: p.lines.map(function (l) { return { id: l.id, qty: l.qty, price: l.price }; }),
        count: p.count, sub: p.sub, fee: p.fee, discount: p.discount, pay: method === 'cod' ? 'cod' : 'upi', area: area, placedAt: now, status: 'new', step: 0, report: null,
        buyer: { name: buyer.name, phone: maskPhone(buyer.phone), address: buyer.address } });
    });
    sendToSheet(S.lastOrder);
    track('order_placed', { total: t.pay, nurseries: t.g.length, method: method });
  }
  function openPay(t) {
    clearPay();
    var card = (S.pay || 'upi') === 'card';
    var sheet = Core.openSheet({
      title: 'Pay ' + rupee(t.pay),
      html: '<div id="payStep">' + (card ?
        '<p class="t-body-l">You enter your card details on your bank\'s secure page.</p><button class="btn btn--block" type="button" data-upi="card">Pay ' + rupee(t.pay) + ' by card</button>' :
        '<p class="section-title pay-h" id="upiL">Pay with a UPI app</p><ul class="upi-list" aria-labelledby="upiL">' + UPI_APPS.map(function (a) {
          return '<li><button class="upi-row" type="button" data-upi="' + a[0] + '"><span class="upi-mark" aria-hidden="true">' + a[1].charAt(0) + '</span><span class="row-title">' + a[1] + '</span>' + Icon('chevron', 18) + '</button></li>';
        }).join('') + '</ul>') +
        '<p class="label pay-wait" id="payWait" role="status" aria-live="polite"></p></div>',
      focus: '[data-upi]', onClose: clearPay
    });
    sheet.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-upi]'); if (!b || b.disabled) return;
      Core.$$('[data-upi]', sheet.el).forEach(function (x) { x.disabled = true; });
      var app = UPI_APPS.filter(function (a) { return a[0] === b.getAttribute('data-upi'); })[0];
      sheet.el.querySelector('#payWait').textContent = card ? 'Opening your bank\'s page' : 'Opening ' + (app ? app[1] : 'your UPI app');
      payTimers.push(setTimeout(function () { placeOrder(t); clearPay(); Core.closeSheet(true); Router.go('placed'); }, Core.reduced() ? 200 : 1100));
    });
  }

  Router.register('checkout', {
    tone: 'light', back: 'cart',
    render: function (host) {
      var t = totals(), L = loc();
      if (!t.count) { host.innerHTML = '<section class="scr">' + Core.topbar({ back: 'home', title: 'Checkout' }) + '<div class="scr-body"><div class="empty empty--cart">' + Icon('bag', 40) + '<h1 class="t-title">Nothing to check out.</h1></div></div><div class="scr-foot"><button class="btn btn--block" type="button" data-go="home">See nurseries near you</button></div></section>'; return; }
      track('checkout_start', { total: t.pay, nurseries: t.nurseries, items: t.count });
      var method = S.pay || 'upi', c = contactOf();
      function field(id, key, label, type, extra, val, opt) {
        return '<div class="field co-field"><label class="field-label" for="' + id + '">' + label + (opt ? ' <span class="co-opt">(optional)</span>' : '') + '</label>' +
          '<input class="input" id="' + id + '" data-c="' + key + '" type="' + type + '" value="' + String(val || '').replace(/"/g, '&quot;') + '" ' + extra + ' aria-describedby="' + id + 'E">' +
          '<p class="co-err" id="' + id + 'E" hidden></p></div>';
      }
      host.innerHTML =
        '<section class="scr scr--checkout">' + Core.topbar({ back: 'cart', title: 'Checkout' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Review your order.</h1>' +
          '<div class="two-col"><div class="two-main">' +
          '<div class="section"><h2 class="section-title">Your details</h2>' +
            '<p class="row-sub co-why">The nursery uses your number to deliver. Order updates come on WhatsApp.</p>' +
            '<div class="co-grid">' +
            field('coName', 'name', 'Name', 'text', 'autocomplete="name" maxlength="60"', c.name) +
            field('coPhone', 'phone', 'Mobile number', 'tel', 'autocomplete="tel-national" inputmode="numeric" maxlength="14" placeholder="10 digits"', c.phone) +
            field('coEmail', 'email', 'Email', 'email', 'autocomplete="email" maxlength="80"', c.email, true) +
            field('coAddr', 'address', 'House, street, landmark', 'text', 'autocomplete="street-address" maxlength="120"', c.address, true) +
            '</div></div>' +
          '<div class="section"><h2 class="section-title">Delivering to</h2><div class="addr-row">' + Icon('home', 20) + '<div class="row-main"><p class="row-title">' + L.area + '</p><p class="row-sub">' + L.line + '</p></div>' +
            '<button class="link-btn" type="button" id="coAddrChange">Change</button></div></div>' +
          '<div class="section"><h2 class="section-title">' + (t.nurseries > 1 ? t.nurseries + ' deliveries' : '1 delivery') + '</h2>' +
            '<ol class="dlist">' + t.g.map(function (g, i) {
              return '<li><span class="dlist-n num">' + (i + 1) + '</span><div class="row-main"><p class="row-title">' + g.n.name + '</p>' +
                '<p class="row-sub tab">' + g.count + (g.count === 1 ? ' item' : ' items') + ' · ' + rupee(g.sub) + ' · delivery ' + (g.del.fee ? rupee(g.del.fee) : 'free') + (g.offer ? ' · offer −' + rupee(g.offer.d) : '') + '</p>' +
                '<p class="row-sub tab">Arrives in about ' + g.n.eta + ', by the nursery\'s own delivery</p></div></li>';
            }).join('') + '</ol></div>' +
          '<div class="section"><h2 class="section-title" id="payLabel">Pay with</h2>' +
            '<div class="pay-opts" role="radiogroup" aria-labelledby="payLabel">' + PAY.map(function (p) {
              return '<button class="opt-row pay-opt" type="button" role="radio" aria-checked="' + (method === p[0]) + '" data-pay="' + p[0] + '"><span class="cmp-radio" aria-hidden="true"></span>' +
                '<span class="row-main"><span class="row-title">' + p[1] + '</span><span class="row-sub">' + p[2] + '</span></span></button>';
            }).join('') + '</div></div></div>' +
          '<div class="two-side"><div class="section"><h2 class="section-title">Bill details</h2>' + billRows(t) + '</div></div></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block btn--split" type="button" id="coPay"><span class="num">' + rupee(t.pay) + '</span><span id="coPayLabel">' + (method === 'cod' ? 'Place order' : 'Pay and place order') + Icon('arrow-right', 20) + '</span></button></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      var shown = false;
      function showErrors(focus) {
        var e = contactErrors(contactOf()), first = null;
        Core.$$('[data-c]', root).forEach(function (inp) {
          var k = inp.getAttribute('data-c'), m = root.querySelector('#' + inp.id + 'E');
          m.hidden = !e[k]; m.textContent = e[k] || '';
          if (e[k]) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
          if (e[k] && !first) first = inp;
        });
        if (focus && first) first.focus();
        return !first;
      }
      Core.$$('[data-c]', root).forEach(function (inp) {
        inp.addEventListener('input', function () {
          var c2 = contactOf(); c2[inp.getAttribute('data-c')] = inp.value; S.contact = c2; Core.save();
          if (shown) showErrors(false);
        });
      });
      Core.$$('[data-pay]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          S.pay = b.getAttribute('data-pay'); Core.save();
          Core.$$('[data-pay]', root).forEach(function (o) { o.setAttribute('aria-checked', o === b); });
          root.querySelector('#coPayLabel').innerHTML = (S.pay === 'cod' ? 'Place order' : 'Pay and place order') + Icon('arrow-right', 20);
        });
      });
      root.querySelector('#coAddrChange').addEventListener('click', function () { locationSheet(); });
      root.querySelector('#coPay').addEventListener('click', function () {
        shown = true;
        if (!showErrors(true)) { Core.toast('Add your name and mobile number to place the order.'); return; }
        if ((S.pay || 'upi') === 'cod') { placeOrder(t); Router.go('placed'); }
        else openPay(t);
      });
    },
    destroy: clearPay
  });

  /* ---------------- Screen: placed (order status, one card per nursery part) ---------------- */
  var STEPS = ['Accepted by the nursery', 'Packed', 'Out for delivery, by the nursery', 'Delivered'];
  var STEP_SHORT = ['Accepted', 'Packed', 'Out for delivery', 'Delivered'];
  var ISSUES = ['Arrived damaged', 'Looks unhealthy', 'Wrong plant or size', 'Missing', 'Pot broken'];
  var WANTS = ['Replacement', 'Refund'];
  var REPLIES = {
    replace: 'The nursery is sending a replacement.',
    refund: 'The nursery has started a refund.',
    call: 'The nursery will call you about this.'
  };
  function stepOf(p) { return Math.min(3, p.step || 0); }
  /* Orders saved before nursery accept existed have no status: treat them as accepted. */
  function statusOf(p) { return p.status || 'accepted'; }
  function partTotal(p) { return p.sub + p.fee - (p.discount || 0); }
  function partLines(p) { return (p.lines || []).map(function (l) { return D.itemById(l.id); }).filter(Boolean); }

  /* Copy what the nursery did (accepted, rejected, packed..., a reply to a problem) from the shared store into this order. */
  function syncOrder(o) {
    if (!window.Bus) return;
    var before = JSON.stringify(o.parts);
    o.parts.forEach(function (p) {
      var r = Bus.order(recId(o, p)); if (!r) return;
      p.status = r.status || 'new'; p.step = r.step || 0; p.report = r.report || null; p.packPhoto = r.packPhoto || null;
      p.reason = r.reason || r.rejectReason || r.note || p.reason || '';
    });
    if (JSON.stringify(o.parts) !== before) Core.save();
  }
  function snapshot(o) { return o.parts.map(function (p) { return statusOf(p) + '|' + stepOf(p) + '|' + (p.report && p.report.reply || '') + '|' + (p.packPhoto ? 1 : 0); }); }
  function stateText(p) {
    var n = D.nurseryById(p.n);
    if (statusOf(p) === 'new') return 'waiting for ' + n.name + ' to accept';
    if (statusOf(p) === 'rejected') return 'could not take this order';
    return STEP_SHORT[stepOf(p)].toLowerCase();
  }

  function trackerHtml(p) {
    var s = stepOf(p);
    return '<ol class="trk" aria-label="Order progress">' + STEP_SHORT.map(function (label, k) {
      return '<li class="' + (k < s ? 'is-done' : (k === s ? 'is-now' : '')) + '"' + (k === s ? ' aria-current="step"' : '') + '><span class="trk-l">' + label + '</span></li>';
    }).join('') + '</ol>';
  }
  function reportHtml(p) {
    var r = p.report;
    if (!r) return stepOf(p) === 3 ? '<p class="label opart-hint">' + Icon('info', 16) + 'Delivered. If a plant arrived with a problem, tell the nursery.</p>' : '';
    return '<div class="opart-rep" tabindex="-1"><p class="row-title">Problem reported · request ' + r.id + (r.reply ? ' · the nursery has replied' : ' · the nursery replies within 48 hours') + '</p>' +
      '<p class="row-sub">' + r.want + ' · ' + r.issue + ' · ' + r.items.join(', ') + '</p>' +
      (r.reply ? '<p class="row-sub opart-reply"><b>' + (REPLIES[r.reply] || 'The nursery has replied.') + '</b></p>' : '') +
      (r.photo ? '<img class="thumb thumb--lg opart-rep-ph" src="' + r.photoSrc + '" alt="Photo attached to the report">' : '') + '</div>';
  }
  /* The photo the nursery took of the packed order, before it ships. true (older orders) means a catalogue stand-in. */
  function packPhotoHtml(p) {
    if (!p.packPhoto || statusOf(p) !== 'accepted') return '';
    var n = D.nurseryById(p.n), first = partLines(p)[0];
    var src = typeof p.packPhoto === 'string' ? p.packPhoto : (first ? D.photoOf(first) : n.photo);
    return '<figure class="opart-pack"><img src="' + src + '" alt="Your order, photographed by ' + n.name + ' before it left"><figcaption><span class="row-title">Photo from ' + n.name + '</span><span class="row-sub">Your order, packed, before it left the nursery.</span></figcaption></figure>';
  }
  function partHtml(o, p, i) {
    var n = D.nurseryById(p.n), s = stepOf(p), st = statusOf(p);
    var status;
    if (st === 'new') {
      status = '<p class="label opart-wait"><span class="dot"></span>Waiting for ' + n.name + ' to accept</p>' +
        '<p class="row-sub">It shows up here the moment the nursery replies. Nothing is packed until then.</p>';
    } else if (st === 'rejected') {
      status = '<div class="opart-rej"><p class="row-title">' + n.name + ' couldn\'t take this order' + (p.reason ? ': ' + p.reason : '') + '.</p>' +
        '<p class="row-sub">' + (o.method === 'cod' ? 'You have not paid anything for this part.' : 'Your ' + rupee(partTotal(p)) + ' refund has started.') + '</p></div>';
    } else {
      status = trackerHtml(p) + '<p class="label label--leaf opart-now"><span class="dot"></span>' + STEPS[s] + (s < 3 ? ' · arrives in about ' + n.eta : '') + '</p>' + packPhotoHtml(p) + reportHtml(p);
    }
    return '<li class="opart' + (st === 'rejected' ? ' is-rejected' : '') + '" data-part="' + i + '" data-status="' + st + '">' +
      '<div class="opart-head"><img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + '" loading="lazy">' +
        '<div class="row-main"><p class="row-title">' + n.name + '</p>' +
        '<p class="row-sub tab">Order ' + o.id + '-' + p.ref + ' · ' + p.count + (p.count === 1 ? ' plant' : ' plants') + ' · ' + rupee(partTotal(p)) + '</p></div></div>' +
      status +
      '<div class="opart-acts">' + contactBtns('call', n.name, 'Call nursery') + contactBtns('whatsapp', n.name, 'WhatsApp nursery') +
        (p.report || st !== 'accepted' ? '' : '<button class="btn btn--small' + (s === 3 ? '' : ' btn--ghost') + '" type="button" data-report="' + i + '">Report a problem</button>') + '</div>' +
      '</li>';
  }

  /* Report a problem: pick plants, an issue, an optional stand-in photo, and what you want. Saved on the order part and sent to the nursery. */
  function reportSheet(i, done) {
    var o = S.lastOrder, p = o.parts[i], n = D.nurseryById(p.n), lines = partLines(p);
    var st = { issue: '', want: '', photo: false };
    function chips(group, list, key) {
      return '<div class="chip-row" role="radiogroup" aria-labelledby="' + group + '">' + list.map(function (v) {
        return '<button class="chip" type="button" role="radio" aria-checked="false" data-' + key + '="' + v + '">' + v + '</button>';
      }).join('') + '</div>';
    }
    var sheet = Core.openSheet({
      title: 'Report a problem',
      html: '<h3 class="rp-h" id="rpPlants">Which plants? <span class="rp-from">From ' + n.name + '</span></h3>' +
        '<div class="rp-list" role="group" aria-labelledby="rpPlants">' + lines.map(function (it) {
          return '<label class="rp-pick"><input type="checkbox" value="' + it.id + '"' + (lines.length === 1 ? ' checked' : '') + '><span class="row-main"><span class="row-title">' + plantOf(it).name + '</span><span class="row-sub">' + it.size + ' · ' + it.pot + '</span></span></label>';
        }).join('') + '</div>' +
        '<h3 class="rp-h" id="rpIssue">What went wrong?</h3>' + chips('rpIssue', ISSUES, 'issue') +
        '<h3 class="rp-h">Photo</h3>' +
        '<button class="btn btn--ghost btn--small" type="button" id="rpPhoto">' + Icon('camera', 18) + '<span>Add a photo</span></button>' +
        '<input class="sr-only" id="rpFile" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">' +
        '<div class="rp-ph" id="rpPh" hidden><img class="thumb thumb--lg" id="rpPhImg" src="" alt="Photo attached to your report"><span class="row-sub">Attached.</span></div>' +
        '<h3 class="rp-h" id="rpWant">What do you want?</h3>' + chips('rpWant', WANTS, 'want') +
        '<button class="btn btn--block rp-go" type="button" id="rpGo" disabled>Send report</button>' +
        '<p class="label rp-hint" id="rpHint" aria-live="polite">Choose a plant, what went wrong and what you want.</p>',
      focus: '.rp-pick input, #rpIssue + .chip-row .chip'
    });
    var el = sheet.el;
    function picks() { return Core.$$('.rp-pick input:checked', el).map(function (c) { return c.value; }); }
    function check() {
      var ok = picks().length && st.issue && st.want;
      el.querySelector('#rpGo').disabled = !ok;
      el.querySelector('#rpHint').hidden = !!ok;
    }
    el.addEventListener('change', function (e) {
      if (e.target.id === 'rpFile') {
        Core.readPhoto(e.target.files && e.target.files[0], 480).then(function (src) {
          if (!src) return;
          st.photo = true; el.querySelector('#rpPhImg').src = src;
          el.querySelector('#rpPh').hidden = false; el.querySelector('#rpPhoto span').textContent = 'Remove photo';
        });
        return;
      }
      check();
    });
    el.addEventListener('click', function (e) {
      var c = e.target.closest('[data-issue],[data-want]');
      if (c) {
        var key = c.hasAttribute('data-issue') ? 'issue' : 'want';
        st[key] = c.getAttribute('data-' + key);
        Core.$$('[data-' + key + ']', el).forEach(function (o2) { o2.setAttribute('aria-checked', o2 === c); });
        check(); return;
      }
      if (e.target.closest('#rpPhoto')) {
        if (st.photo) { st.photo = false; el.querySelector('#rpPh').hidden = true; el.querySelector('#rpPhoto span').textContent = 'Add a photo'; return; }
        el.querySelector('#rpFile').click();
        return;
      }
      if (e.target.closest('#rpGo') && !el.querySelector('#rpGo').disabled) {
        var ids = picks();
        p.report = { id: 'RQ-' + o.id.slice(3) + '-' + p.ref, items: ids.map(function (id) { return plantOf(D.itemById(id)).name; }),
          issue: st.issue, want: st.want, photo: st.photo, photoSrc: st.photo ? el.querySelector('#rpPhImg').getAttribute('src') : '', reply: null };
        Core.save();
        if (window.Bus) Bus.updateOrder(recId(o, p), { report: p.report });
        Core.closeSheet(true); done(i);
      }
    });
  }

  var offBus = null;
  Router.register('placed', {
    tone: 'light', back: 'home',
    render: function (host) {
      var o = S.lastOrder;
      if (!o) { Router.go('home'); host.innerHTML = '<section class="scr"></section>'; return; }
      var many = o.parts.length > 1;
      host.innerHTML =
        '<section class="scr scr--placed">' +
        '<div class="scr-body">' +
          '<div class="placed-mark" aria-hidden="true">' + Icon('check', 34) + '</div>' +
          '<h1 class="t-display-l scr-title placed-h">Order placed.</h1>' +
          '<p class="t-body-l muted">' + (many ? o.parts.length + ' nurseries each pack and deliver their own part.' : 'The nursery packs and delivers your plants itself.') +
            ' ' + (o.method === 'cod' ? 'Pay in cash when your order arrives.' : 'Paid ' + rupee(o.pay) + '.') + '</p>' +
          '<p class="label label--leaf placed-wa">' + Icon('chat', 16) + (o.buyer && o.buyer.phone ? 'Updates also go to ' + maskPhone(o.buyer.phone) + ' on WhatsApp.' : 'You also get these updates on WhatsApp.') + '</p>' +
          '<p class="sr-only" id="ordLive" role="status" aria-live="polite"></p>' +
          '<ol class="placed-list" id="oList"></ol>' +
          '<div class="help-row"><span class="row-main"><span class="row-title">Need help with the whole order?</span><span class="row-sub">A person at Hariyali, on WhatsApp.</span></span>' +
            contactBtns('whatsapp', 'Hariyali help', 'Hariyali help') + '</div>' +
          '<div class="demo-bar"><button class="link-btn" type="button" id="nextUpd">Play the nursery\'s next step</button></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" data-go="home">Back to nurseries</button></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      var list = root.querySelector('#oList'), next = root.querySelector('#nextUpd'), live = root.querySelector('#ordLive');
      var seen = null;
      function paint() {
        syncOrder(o);
        list.innerHTML = o.parts.map(function (p, i) { return partHtml(o, p, i); }).join('');
        Core.hydrateIcons(list);
        var open = o.parts.filter(function (p) { return statusOf(p) !== 'rejected' && !(statusOf(p) === 'accepted' && stepOf(p) === 3); }).length;
        next.disabled = !open;
        next.hidden = !open;
        next.textContent = o.parts.some(function (p) { return statusOf(p) === 'new'; }) ? 'Play the nursery accepting' : 'Play the nursery\'s next step';
      }
      /* Say out loud what changed, and toast it when the nursery did it in the other tab. */
      function announce(remote) {
        var now = snapshot(o);
        if (seen) {
          var msgs = [];
          o.parts.forEach(function (p, i) {
            if (now[i] === seen[i]) return;
            var n = D.nurseryById(p.n);
            var was = seen[i].split('|');
            msgs.push(n.name + ': ' + (p.report && p.report.reply && was[2] !== p.report.reply ? 'replied to your problem report' : (p.packPhoto && was[3] !== '1' && stepOf(p) === 1 ? 'packed your order and sent a photo' : stateText(p))));
          });
          if (msgs.length) { live.textContent = msgs.join('. '); if (remote) Core.toast(msgs[0]); }
        }
        seen = now;
      }
      paint(); announce(false);
      bindContact(root);
      if (offBus) offBus();
      offBus = Bus.on(function (ev) {
        if (Router.current() !== 'placed' || !list.isConnected) return;
        if (ev.why === 'reset') return;
        paint(); announce(!ev.local);
      });
      next.addEventListener('click', function () {
        o.parts.forEach(function (p, i) {
          var st = statusOf(p), patch;
          if (st === 'rejected') return;
          if (st === 'new') patch = { status: 'accepted', step: 0 };
          else { var to = Math.min(3, stepOf(p) + 1); patch = { step: to }; if (to === 1 && !p.packPhoto) patch.packPhoto = true; }
          Object.assign(p, patch);
          if (window.Bus) Bus.updateOrder(recId(o, p), patch);
        });
        Core.save(); paint(); announce(false);
      });
      root.addEventListener('click', function (e) {
        var r = e.target.closest('[data-report]');
        if (!r) return;
        reportSheet(+r.getAttribute('data-report'), function (i) {
          paint();
          Core.toast('Problem reported. The nursery replies within 48 hours.');
          var rep = list.querySelector('[data-part="' + i + '"] .opart-rep'); if (rep) rep.focus();
        });
      });
    },
    destroy: function () { if (offBus) { offBus(); offBus = null; } }
  });

  /* ---------------- Live link to the nursery app ----------------
     The nursery app changes prices, sold-out switches, delivery rules, offers and photo dates in the shared store.
     Apply them to the nurseries here and redraw the screen, unless a dialog is open (then once it closes). */
  var REDRAW = { home: 1, shop: 1, cart: 1, checkout: 1, results: 1, product: 1 };
  var shopSig = '', redrawWait = null;
  function sigNow() { try { return JSON.stringify(Bus.read().shops); } catch (e) { return ''; } }
  function pruneCart() {
    var gone = [], keep = {};
    Object.keys(S.cart || {}).forEach(function (id) {
      var it = D.itemById(id);
      if (it && !it.soldOut && !D.nurseryById(it.nursery).closed) keep[id] = Math.min(S.cart[id], D.stockOf(it)); else if (it) gone.push(plantOf(it).name + ' at ' + D.nurseryById(it.nursery).name);
    });
    if (gone.length) { S.cart = keep; Core.save(); Core.toast('No longer available (sold out or shop closed), taken out of your cart: ' + gone.join(', ') + '.'); }
  }
  /* Redraw the current screen in place, keeping the scroll position. If the router was busy with a move and
     skipped it (the old screen is still there), try again shortly. */
  function redraw(tries) {
    var id = Router.current();
    if (!REDRAW[id]) return;
    if (Core.sheetOpen()) { onShopChange(); return; }
    var old = document.querySelector('#screen .scr'), sc = document.querySelector('#screen .scr-body'), top = sc ? sc.scrollTop : 0;
    Router.go(id, { force: true, instant: true }).then(function () {
      if (old && old.isConnected && (tries || 0) < 20) { setTimeout(function () { redraw((tries || 0) + 1); }, 300); return; }
      var b = document.querySelector('#screen .scr-body'); if (b) b.scrollTop = top;
    });
  }
  function onShopChange() {
    var id = Router.current();
    if (!REDRAW[id]) return;
    if (!Core.sheetOpen()) { redraw(); return; }
    if (redrawWait) return;
    redrawWait = setInterval(function () { if (Core.sheetOpen()) return; clearInterval(redrawWait); redrawWait = null; redraw(); }, 400);
  }
  if (window.Bus) {
    D.applyShops(); shopSig = sigNow();
    Bus.on(function () {
      var sig = sigNow(); if (sig === shopSig) return;
      shopSig = sig; D.applyShops(); pruneCart(); onShopChange();
    });
  }

  window.Market = { qty: qty, addCtl: addCtl, delivers: delivers, nurseryOff: nurseryOff, bindCart: bindCart, cartBar: cartBar, paintBar: paintBar, ruleText: ruleText, ratingPill: ratingPill, totals: totals,
    promoText: promoText, loc: loc, stockNote: stockNote, openItem: openItem };
})();
