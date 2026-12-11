/* User flow 1: location -> nearby nurseries -> nursery page -> one cart across nurseries -> checkout -> placed.
   Pattern taken from Swiggy and Zomato, with one change: the cart keeps plants from several nurseries
   (no "replace cart" dialog). Each nursery sets its own delivery rule; Hariyali does not deliver. */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee;

  /* ---------------- Cart helpers (shared with finder.js) ---------------- */
  function qty(id) { return (S.cart && S.cart[id]) || 0; }
  function setQty(id, n) {
    var c = Object.assign({}, S.cart || {});
    if (n <= 0) delete c[id]; else c[id] = n;
    S.cart = c; Core.save();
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
      '<button type="button" data-inc="' + it.id + '" aria-label="Add one more ' + nm + '">' + Icon('plus', 16) + '</button></div>';
  }
  /* Delegated add / + / - for any screen; repaints each control and calls back. */
  function bindCart(root, after) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add],[data-inc],[data-dec]'); if (!b) return;
      var id = b.getAttribute('data-add') || b.getAttribute('data-inc') || b.getAttribute('data-dec');
      var wasEmpty = !Object.keys(S.cart || {}).length;
      setQty(id, qty(id) + (b.hasAttribute('data-dec') ? -1 : 1));
      Core.$$('[data-ctl="' + id + '"]', root).forEach(function (slot) {
        slot.innerHTML = addCtl(D.itemById(id));
        var again = slot.querySelector('[data-inc],[data-add]'); if (again && document.activeElement === document.body) again.focus();
      });
      if (wasEmpty && b.hasAttribute('data-add')) Core.toast('Added. You can add plants from other nurseries to the same cart.');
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
      html: '<p class="t-body-l">' + (wa ? 'Opens WhatsApp with ' + who + '.' : 'Starts a phone call to ' + who + '.') + '</p>' +
        '<p class="label contact-note">' + Icon('info', 16) + 'Demo: number hidden. Nothing is dialled or sent.</p>' +
        '<button class="btn btn--block" type="button" data-sheet-close>Got it</button>',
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
        '<p class="section-title loc-sub">Areas with demo nurseries</p>' +
        '<ul class="loc-list" id="locList">' + D.manualAreas.map(function (a, i) {
          return '<li><button class="loc-row" type="button" data-area="' + i + '">' + Icon('pin', 20) + '<span><span class="row-title">' + a.area + '</span><span class="row-sub">' + a.line + '</span></span></button></li>';
        }).join('') + '</ul>',
      focus: '#locSearch',
      onOpen: function (sheet) {
        var input = sheet.querySelector('#locSearch');
        input.addEventListener('input', function () {
          var q = input.value.trim().toLowerCase();
          Core.$$('[data-area]', sheet).forEach(function (b) { b.parentNode.hidden = !!q && b.textContent.toLowerCase().indexOf(q) < 0; });
        });
        sheet.addEventListener('click', function (e) {
          var a = e.target.closest('[data-area]');
          if (a) { var m = D.manualAreas[+a.getAttribute('data-area')]; setLoc({ area: m.area, line: m.line, source: 'manual' }); Core.closeSheet(true); Router.go('home', { force: Router.current() === 'home' }); }
          if (e.target.closest('#locGps')) { Core.closeSheet(true); detect(); }
        });
      }
    });
  }
  function setLoc(l) { S.loc = l; Core.save(); }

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
        setLoc({ area: A.area, line: 'Near you · ' + A.line, source: 'gps' });
        Router.go('home');
      } else {
        setLoc({ area: A.area, line: A.line, source: 'gps-far' });
        Router.go('home');
        setTimeout(function () { Core.toast('You are ' + Math.round(km) + ' km from the demo area. Showing demo nurseries around HSR Layout, Bengaluru.'); }, 400);
      }
    }, function (err) {
      if (btn) { btn.disabled = false; btn.querySelector('.btn-label').textContent = 'Use my current location'; }
      document.getElementById('app').setAttribute('data-state', 'ready');
      say('');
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

  /* ---------------- Screen: home (nursery list) ---------------- */
  var FILTERS = [
    ['free', 'Free delivery', function (n) { return n.rule.type === 'threshold' && n.km <= n.rule.radius && delivers(n); }],
    ['near', 'Within 2 km', function (n) { return n.km <= 2; }],
    ['top', 'Rating 4.5+', function (n) { return n.rating >= 4.5; }],
    ['open', 'Open now', function (n) { return !n.closed; }]
  ];
  var PLACE = ['‘snake plant’', '‘low light plants’', '‘peace lily’', '‘hanging plants’', '‘floor plants’'];
  var placeTimer = null;

  function nurseryCard(n) {
    var fav = (S.favs || []).indexOf(n.id) >= 0;
    var offer = n.rule.type === 'flat' ? 'Flat ' + rupee(n.rule.fee) + ' delivery' : 'Free delivery above ' + rupee(n.rule.min);
    var off = nurseryOff(n);
    return '<article class="ncard' + (off ? ' is-closed' : '') + '">' +
      '<a class="ncard-link" href="#shop" data-shop="' + n.id + '" aria-label="' + n.name + ', rated ' + n.rating + ', ' + n.km + ' km' + (off ? ', ' + (n.closed ? 'closed, ' : '') + off : '') + (D.promos(n.id).length && !off ? ', offer: ' + promoText(D.promos(n.id)[0]) : '') + '"></a>' +
      '<div class="ncard-media"><img class="' + n.crop + '" src="' + n.photo + '" alt="' + n.name + ', demo photo" loading="lazy">' +
        '<span class="ncard-shade"></span>' +
        (off ? '<span class="ncard-closed">' + off + '</span>' : '<span class="ncard-offer">' + offer + '</span>' + offerBadge(n)) +
        '<button class="ncard-fav" type="button" data-fav="' + n.id + '" aria-pressed="' + fav + '" aria-label="Save ' + n.name + '">' + Icon('heart', 20) + '</button>' +
      '</div>' +
      '<div class="ncard-body">' +
        '<h3 class="ncard-name">' + n.name + '</h3>' +
        '<p class="ncard-meta">' + ratingPill(n) + '<span class="tab">(' + n.count + ')</span><span class="sep">·</span><span class="tab">' + (n.closed ? 'Closed' : (off ? 'Not deliverable' : n.eta)) + '</span><span class="sep">·</span><span class="tab">' + n.km + ' km</span></p>' +
        '<p class="ncard-sub">' + n.kinds + '</p>' +
        '<p class="ncard-sub">' + n.area + '</p>' +
      '</div></article>';
  }

  Router.register('home', {
    tone: 'light', title: 'Nurseries near you',
    render: function (host) {
      if (!S.loc) { S.loc = { area: D.demoArea.area, line: D.demoArea.line, source: 'default' }; Core.save(); }
      var L = loc();
      var on = S.homeFilters || [];
      host.innerHTML =
        '<section class="scr scr--home">' +
        '<header class="home-head">' +
          '<button class="addr" type="button" id="addrBtn" aria-label="Delivery location: ' + L.area + '. Change">' +
            '<span class="addr-pin">' + Icon('pin', 22) + '</span>' +
            '<span class="addr-txt"><span class="addr-area">' + L.area + Icon('chevron-down', 18) + '</span><span class="addr-line">' + L.line + '</span></span></button>' +
        '</header>' +
        '<div class="scr-body home-body" id="homeBody">' +
          '<form class="search" id="searchForm" role="search">' +
            '<label class="sr-only" for="q">Search plants or nurseries</label>' +
            '<span class="search-ic">' + Icon('search', 20) + '</span>' +
            '<input class="search-in" id="q" type="search" autocomplete="off" placeholder="Search for ' + PLACE[0] + '">' +
            '<button class="search-finder" type="button" data-go="finder" aria-label="Plant finder: answer 6 questions">' + Icon('sliders', 20) + '<span>Finder</span></button>' +
          '</form>' +
          '<button class="finder-banner" type="button" data-go="finder">' +
            '<span class="fb-txt"><span class="fb-t">Don\'t know the plant\'s name?</span><span class="fb-s">Answer 6 quick questions. We find it at nurseries near you.</span></span>' +
            '<span class="fb-go">' + Icon('arrow-right', 20) + '</span></button>' +
          '<h2 class="home-h">What are you looking for?</h2>' +
          '<ul class="shortcuts">' + D.shortcuts.map(function (s) {
            return '<li><button class="sc" type="button" data-sc="' + s.id + '"><img src="' + s.photo + '" alt="' + s.name + ' example plant" loading="lazy"><span>' + s.name + '</span></button></li>';
          }).join('') + '</ul>' +
          '<div class="filters" role="group" aria-label="Filter nurseries">' + FILTERS.map(function (f) {
            var p = on.indexOf(f[0]) >= 0;
            return '<button class="fchip" type="button" data-f="' + f[0] + '" aria-pressed="' + p + '">' + f[1] + (p ? Icon('close', 14) : '') + '</button>';
          }).join('') + '</div>' +
          '<h2 class="home-h home-count" id="homeCount"></h2>' +
          '<div class="nlist" id="nlist"></div>' +
          '<p class="label demo-note"><span data-icon="info"></span>Demo: these nurseries are fictional, with sample prices and delivery terms.</p>' +
          '<button class="biz-card" type="button" data-go="welcome">' +
            '<span><span class="row-title">Setting up a café, clinic or office?</span><span class="row-sub">Plants chosen for your space, checked at the nursery and cared for after.</span></span>' +
            Icon('arrow-right', 20) + '</button>' +
        '</div>' +
        '<div class="cartbar-slot" id="cartbarSlot"></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      function paintList() {
        var act = S.homeFilters || [];
        var list = D.nurseriesM.filter(function (n) {
          return FILTERS.every(function (f) { return act.indexOf(f[0]) < 0 || f[2](n); });
        });
        list.sort(function (a, b) { return (nurseryOff(a) ? 1 : 0) - (nurseryOff(b) ? 1 : 0); });
        var openN = list.filter(function (n) { return !nurseryOff(n); }).length;
        root.querySelector('#homeCount').textContent = openN + (openN === 1 ? ' nursery delivers' : ' nurseries deliver') + ' to ' + L.area;
        root.querySelector('#nlist').innerHTML = list.length ? list.map(nurseryCard).join('') :
          '<div class="empty"><p class="row-title">No nursery matches these filters.</p><button class="link-btn" type="button" id="clearF">Clear filters</button></div>';
        Core.hydrateIcons(root);
      }
      paintList(); paintBar(root);
      root.addEventListener('click', function (e) {
        var fav = e.target.closest('[data-fav]');
        if (fav) {
          e.preventDefault();
          var id = fav.getAttribute('data-fav'), f = (S.favs || []).slice(), i = f.indexOf(id);
          if (i >= 0) f.splice(i, 1); else f.push(id);
          S.favs = f; Core.save(); fav.setAttribute('aria-pressed', i < 0);
          return;
        }
        var sh = e.target.closest('[data-shop]');
        if (sh) { e.preventDefault(); S.shop = sh.getAttribute('data-shop'); S.tier = 'all'; Core.save(); Router.go('shop', { force: true }); return; }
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
  /* Sheet shared by every menu row: the plant photo, the nursery bench, what the photos mean. */
  function photoSheet(it) {
    var n = D.nurseryById(it.nursery), p = plantOf(it);
    Core.openSheet({
      title: 'Photos from ' + n.name,
      html: '<figure class="pho"><img class="pho-img" src="' + p.photo + '" alt="' + p.name + ', stand-in photo"><figcaption class="row-sub">' + p.name + ' · ' + it.size + ' · ' + it.pot + '</figcaption></figure>' +
        '<figure class="pho"><img class="pho-img ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + ' bench, stand-in photo"><figcaption class="row-sub">The bench at ' + n.name + ', ' + n.photoDate + '</figcaption></figure>' +
        '<p class="t-body-l pho-text">This nursery photographs the plants it has now, every week. Your plant comes from this batch.</p>' +
        '<p class="label label--warn pho-demo">' + Icon('info', 16) + 'Demo: stand-in photos until partner nurseries send their own.</p>'
    });
  }

  function itemRow(it) {
    var p = plantOf(it), t = D.traits[it.plant], n = D.nurseryById(it.nursery);
    return '<li class="mrow' + (it.soldOut ? ' is-out' : '') + '">' +
      '<div class="mrow-txt">' +
        (it.best ? '<p class="mrow-best">' + Icon('star', 12) + 'Bestseller</p>' : '') +
        '<h3 class="mrow-name">' + p.name + '</h3>' +
        '<p class="mrow-price num">' + rupee(it.price) + '</p>' +
        '<p class="mrow-sub">' + it.size + ' · ' + it.pot + '</p>' +
        '<p class="mrow-tags"><span>' + Icon('sun', 14) + p.light + '</span><span>' + Icon('drop', 14) + D.careLabel[t.care] + '</span></p>' +
        (it.soldOut ? '<p class="mrow-out">Sold out · back in stock soon (the nursery updates this)</p>' : '') +
      '</div>' +
      '<div class="mrow-media"><button class="mrow-photo" type="button" data-photo="' + it.id + '" aria-label="See photos from ' + n.name + ': ' + p.name + '">' +
          '<img src="' + p.photo + '" alt="' + p.name + '" loading="lazy"><span class="mrow-tag">Nursery photo · ' + n.photoDate + '</span></button>' +
        '<span class="mrow-ctl" data-ctl="' + it.id + '">' + addCtl(it) + '</span></div>' +
      '</li>';
  }

  Router.register('shop', {
    tone: 'light', back: 'home',
    render: function (host) {
      var n = D.nurseryById(S.shop) || D.nurseriesM[0];
      var tier = S.tier || 'all';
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
                '<li>' + Icon('truck', 18) + '<span><b>' + ruleText(n) + '</b>' + (r.type === 'threshold' ? ' · ' + rupee(r.fee) + ' otherwise' : '') + '<span class="row-sub shop-own">The nursery sets this and delivers your plants itself.</span></span></li>' :
                '<li class="is-warn">' + Icon('truck', 18) + '<span><b>Doesn\'t deliver to ' + loc().area + '.</b> It delivers within ' + r.maxKm + ' km only.<span class="row-sub shop-own">Choose another nursery, or visit this one in person.</span></span></li>') +
            '</ul>' +
            D.promos(n.id).map(function (p) {
              return '<p class="shop-offer">' + Icon('rupee', 18) + '<span><b>Offer from ' + n.name + '</b>' + promoText(p) + (p.items ? ' · on selected plants' : '') + '</span></p>';
            }).join('') +
            '<div class="shop-contact">' + contactBtns('call', n.name, 'Call') + contactBtns('whatsapp', n.name, 'WhatsApp') + '</div>' +
          '</div>' +
          '<div class="filters tiers" role="radiogroup" aria-label="Range">' +
            [['all', 'All']].concat(D.tiers.map(function (t) { return [t.id, t.name]; })).map(function (t) {
              return '<button class="fchip" type="button" role="radio" data-tier="' + t[0] + '" aria-checked="' + (tier === t[0]) + '">' + t[1] + '</button>';
            }).join('') + '</div>' +
          '<p class="tier-note label" id="tierNote"></p>' +
          '<ul class="menu" id="menu"></ul>' +
          '<button class="other-n" type="button" data-go="home">' + Icon('store', 20) + '<span><span class="row-title">Add plants from another nursery</span><span class="row-sub">They go into the same cart.</span></span>' + Icon('chevron', 18) + '</button>' +
        '</div>' +
        '<div class="cartbar-slot" id="cartbarSlot"></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      var NOTES = { all: '', essential: 'Essentials: under ₹400.', signature: 'Signature: ₹400 to ₹999.', statement: 'Statement: ₹1,000 and up.' };
      function paintMenu() {
        var t = S.tier || 'all', tt = D.tiers.filter(function (x) { return x.id === t; })[0];
        var items = n.items.filter(function (it) { return !tt || tt.test(it.price); });
        root.querySelector('#tierNote').textContent = NOTES[t];
        root.querySelector('#menu').innerHTML = items.length ? items.map(itemRow).join('') :
          '<li class="empty"><p class="row-title">Nothing in this range here.</p><p class="row-sub">Try another range or another nursery.</p></li>';
      }
      paintMenu(); paintBar(root);
      bindCart(root, function () { paintBar(root); });
      bindContact(root);
      root.addEventListener('click', function (e) {
        var ph = e.target.closest('[data-photo]');
        if (ph) photoSheet(D.itemById(ph.getAttribute('data-photo')));
      });
      Core.$$('[data-tier]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          S.tier = b.getAttribute('data-tier'); Core.save();
          Core.$$('[data-tier]', root).forEach(function (o) { o.setAttribute('aria-checked', o === b); });
          paintMenu();
        });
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
      '<header class="cgroup-head"><img class="thumb ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + ', demo photo" loading="lazy">' +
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
  var PAY = [['upi', 'UPI', 'Google Pay, PhonePe, Paytm or any UPI app'], ['card', 'Debit or credit card', 'Visa, Mastercard, RuPay'], ['cod', 'Cash on delivery', 'Pay each nursery when its plants arrive']];
  var payTimers = [];
  function clearPay() { payTimers.forEach(clearTimeout); payTimers = []; }
  /* Next order number: above anything already in the shared store, so it never collides with the nursery's history. */
  function nextOrderId() {
    var max = 3200;
    if (window.Bus) Bus.read().orders.forEach(function (o) { var m = /^HY-(\d+)/.exec(o.id || ''); if (m) max = Math.max(max, +m[1]); });
    return 'HY-' + (max + 1);
  }
  function recId(o, p) { return o.id + '-' + p.ref; }
  /* An order is saved in this browser tab (S.lastOrder) and sent to the shared store, where the nursery app reads it. */
  function placeOrder(t) {
    var method = S.pay || 'upi', now = new Date().toISOString(), area = loc().area;
    S.lastOrder = {
      id: nextOrderId(), placedAt: now,
      pay: t.pay, method: method,
      parts: t.g.map(function (g, i) {
        return { n: g.n.id, count: g.count, sub: g.sub, fee: g.del.fee, discount: g.discount, ref: String.fromCharCode(65 + i), step: 0, status: 'new', report: null,
          lines: g.lines.map(function (l) { return { id: l.item.id, qty: l.qty, price: l.item.price }; }) };
      })
    };
    S.cart = {}; Core.save();
    if (window.Bus) S.lastOrder.parts.forEach(function (p) {
      Bus.addOrder({ id: recId(S.lastOrder, p), orderId: S.lastOrder.id, ref: p.ref, n: p.n, source: 'app', lines: p.lines.map(function (l) { return { id: l.id, qty: l.qty, price: l.price }; }),
        count: p.count, sub: p.sub, fee: p.fee, discount: p.discount, pay: method === 'cod' ? 'cod' : 'upi', area: area, placedAt: now, status: 'new', step: 0, report: null });
    });
  }
  function openPay(t) {
    clearPay();
    var sheet = Core.openSheet({
      title: 'Pay ' + rupee(t.pay),
      html: '<div id="payStep"><p class="t-body-l">One payment. Hariyali passes each nursery its share.</p>' +
        '<div class="field pay-field"><label class="field-label" for="upiId">UPI ID</label><input class="input" id="upiId" type="text" value="you@demo" autocomplete="off" inputmode="email"></div>' +
        '<p class="label pay-note"><span data-icon="info"></span>Demo payment. No money moves.</p>' +
        '<button class="btn btn--block" type="button" id="payBtn">Pay ' + rupee(t.pay) + '</button></div>',
      focus: '#payBtn', onClose: clearPay
    });
    sheet.el.querySelector('#payBtn').addEventListener('click', function () {
      var b = sheet.el.querySelector('#payBtn'); b.disabled = true; b.textContent = 'Processing';
      payTimers.push(setTimeout(function () { placeOrder(t); clearPay(); Core.closeSheet(true); Router.go('placed'); }, Core.reduced() ? 200 : 900));
    });
  }

  Router.register('checkout', {
    tone: 'light', back: 'cart',
    render: function (host) {
      var t = totals(), L = loc();
      if (!t.count) { host.innerHTML = '<section class="scr">' + Core.topbar({ back: 'home', title: 'Checkout' }) + '<div class="scr-body"><div class="empty empty--cart">' + Icon('bag', 40) + '<h1 class="t-title">Nothing to check out.</h1></div></div><div class="scr-foot"><button class="btn btn--block" type="button" data-go="home">See nurseries near you</button></div></section>'; return; }
      var method = S.pay || 'upi';
      host.innerHTML =
        '<section class="scr scr--checkout">' + Core.topbar({ back: 'cart', title: 'Checkout' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Check and pay.</h1>' +
          '<div class="two-col"><div class="two-main">' +
          '<div class="section"><h2 class="section-title">Delivering to</h2><div class="addr-row">' + Icon('home', 20) + '<div class="row-main"><p class="row-title">' + L.area + '</p><p class="row-sub">' + L.line + '</p></div>' +
            '<button class="link-btn" type="button" id="coAddr">Change</button></div></div>' +
          '<div class="section"><h2 class="section-title">' + (t.nurseries > 1 ? t.nurseries + ' deliveries' : '1 delivery') + '</h2>' +
            '<ol class="dlist">' + t.g.map(function (g, i) {
              return '<li><span class="dlist-n num">' + (i + 1) + '</span><div class="row-main"><p class="row-title">' + g.n.name + '</p>' +
                '<p class="row-sub tab">' + g.count + (g.count === 1 ? ' plant' : ' plants') + ' · ' + rupee(g.sub) + ' · delivery ' + (g.del.fee ? rupee(g.del.fee) : 'free') + (g.offer ? ' · offer −' + rupee(g.offer.d) : '') + '</p>' +
                '<p class="row-sub tab">Arrives in about ' + g.n.eta + ', by the nursery\'s own delivery</p></div></li>';
            }).join('') + '</ol></div>' +
          '<div class="section"><h2 class="section-title" id="payLabel">Pay with</h2>' +
            '<div class="pay-opts" role="radiogroup" aria-labelledby="payLabel">' + PAY.map(function (p) {
              return '<button class="opt-row pay-opt" type="button" role="radio" aria-checked="' + (method === p[0]) + '" data-pay="' + p[0] + '"><span class="cmp-radio" aria-hidden="true"></span>' +
                '<span class="row-main"><span class="row-title">' + p[1] + '</span><span class="row-sub">' + p[2] + '</span></span></button>';
            }).join('') + '</div></div></div>' +
          '<div class="two-side"><div class="section"><h2 class="section-title">Bill details</h2>' + billRows(t) +
            '<p class="label bill-note">' + Icon('info', 16) + 'Arrival promise (proposed): report a damaged plant within 48 hours of delivery for a replacement or refund.</p></div></div></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block btn--split" type="button" id="coPay"><span class="num">' + rupee(t.pay) + '</span><span id="coPayLabel">' + (method === 'cod' ? 'Place order' : 'Pay and place order') + Icon('arrow-right', 20) + '</span></button></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      Core.$$('[data-pay]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          S.pay = b.getAttribute('data-pay'); Core.save();
          Core.$$('[data-pay]', root).forEach(function (o) { o.setAttribute('aria-checked', o === b); });
          root.querySelector('#coPayLabel').innerHTML = (S.pay === 'cod' ? 'Place order' : 'Pay and place order') + Icon('arrow-right', 20);
        });
      });
      root.querySelector('#coAddr').addEventListener('click', function () { locationSheet(); });
      root.querySelector('#coPay').addEventListener('click', function () {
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
    replace: 'The nursery is sending a replacement. Demo: who pays for it is still being decided (proposed policy).',
    refund: 'The nursery has started a refund (demo).',
    call: 'The nursery will call you about this (demo).'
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
      p.status = r.status || 'new'; p.step = r.step || 0; p.report = r.report || null;
      p.reason = r.reason || r.rejectReason || r.note || p.reason || '';
    });
    if (JSON.stringify(o.parts) !== before) Core.save();
  }
  function snapshot(o) { return o.parts.map(function (p) { return statusOf(p) + '|' + stepOf(p) + '|' + (p.report && p.report.reply || ''); }); }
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
      (r.reply ? '<p class="row-sub opart-reply"><b>' + (REPLIES[r.reply] || 'The nursery has replied (demo).') + '</b></p>' : '') +
      '<p class="row-sub">Arrival promise (proposed). Demo only: the team has not decided who pays.</p>' +
      (r.photo ? '<img class="thumb thumb--lg opart-rep-ph" src="' + r.photoSrc + '" alt="Stand-in photo attached to the report">' : '') + '</div>';
  }
  function partHtml(o, p, i) {
    var n = D.nurseryById(p.n), s = stepOf(p), st = statusOf(p);
    var status;
    if (st === 'new') {
      status = '<p class="label opart-wait"><span class="dot"></span>Waiting for ' + n.name + ' to accept</p>' +
        '<p class="row-sub">It shows up here the moment the nursery replies. Nothing is packed until then.</p>';
    } else if (st === 'rejected') {
      status = '<div class="opart-rej"><p class="row-title">' + n.name + ' couldn\'t take this order' + (p.reason ? ': ' + p.reason : '') + '.</p>' +
        '<p class="row-sub">' + (o.method === 'cod' ? 'You have not paid anything for this part.' : 'Your ' + rupee(partTotal(p)) + ' refund has started (demo).') + '</p></div>';
    } else {
      status = trackerHtml(p) + '<p class="label label--leaf opart-now"><span class="dot"></span>' + STEPS[s] + (s < 3 ? ' · arrives in about ' + n.eta : '') + '</p>' + reportHtml(p);
    }
    return '<li class="opart' + (st === 'rejected' ? ' is-rejected' : '') + '" data-part="' + i + '" data-status="' + st + '">' +
      '<div class="opart-head"><img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + ', demo photo" loading="lazy">' +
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
      html: '<p class="label rp-promise">' + Icon('info', 16) + 'Arrival promise (proposed): report a damaged plant within 48 hours of delivery. The team is still deciding who pays for a replacement or refund.</p>' +
        '<h3 class="rp-h" id="rpPlants">Which plants? <span class="rp-from">From ' + n.name + '</span></h3>' +
        '<div class="rp-list" role="group" aria-labelledby="rpPlants">' + lines.map(function (it) {
          return '<label class="rp-pick"><input type="checkbox" value="' + it.id + '"' + (lines.length === 1 ? ' checked' : '') + '><span class="row-main"><span class="row-title">' + plantOf(it).name + '</span><span class="row-sub">' + it.size + ' · ' + it.pot + '</span></span></label>';
        }).join('') + '</div>' +
        '<h3 class="rp-h" id="rpIssue">What went wrong?</h3>' + chips('rpIssue', ISSUES, 'issue') +
        '<h3 class="rp-h">Photo</h3>' +
        '<button class="btn btn--ghost btn--small" type="button" id="rpPhoto">' + Icon('camera', 18) + '<span>Add a photo</span></button>' +
        '<div class="rp-ph" id="rpPh" hidden><img class="thumb thumb--lg" id="rpPhImg" src="" alt="Stand-in photo attached to your report"><span class="row-sub">Stand-in photo for the demo. No camera is used.</span></div>' +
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
    el.addEventListener('change', check);
    el.addEventListener('click', function (e) {
      var c = e.target.closest('[data-issue],[data-want]');
      if (c) {
        var key = c.hasAttribute('data-issue') ? 'issue' : 'want';
        st[key] = c.getAttribute('data-' + key);
        Core.$$('[data-' + key + ']', el).forEach(function (o2) { o2.setAttribute('aria-checked', o2 === c); });
        check(); return;
      }
      if (e.target.closest('#rpPhoto')) {
        st.photo = !st.photo;
        var first = D.itemById(picks()[0] || (lines[0] && lines[0].id));
        el.querySelector('#rpPhImg').src = first ? plantOf(first).photo : n.photo;
        el.querySelector('#rpPh').hidden = !st.photo;
        el.querySelector('#rpPhoto span').textContent = st.photo ? 'Remove photo' : 'Add a photo';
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
            ' ' + (o.method === 'cod' ? 'Pay each nursery in cash when its plants arrive.' : 'Paid ' + rupee(o.pay) + ' (demo).') + '</p>' +
          '<p class="label label--leaf placed-wa">' + Icon('chat', 16) + 'You also get these updates on WhatsApp.</p>' +
          '<div class="demo-bar"><button class="btn btn--small btn--ghost" type="button" id="nextUpd">Show next update (demo)</button>' +
            '<span class="label">Demo: plays the nursery\'s part. Or open the nursery app beside this one and accept it there.</span></div>' +
          '<p class="sr-only" id="ordLive" role="status" aria-live="polite"></p>' +
          '<ol class="placed-list" id="oList"></ol>' +
          '<div class="help-row"><span class="row-main"><span class="row-title">Need help with the whole order?</span><span class="row-sub">A person at Hariyali, on WhatsApp.</span></span>' +
            contactBtns('whatsapp', 'Hariyali help', 'Hariyali help') + '</div>' +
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
        next.textContent = open ? (o.parts.some(function (p) { return statusOf(p) === 'new'; }) ? 'Nursery accepts (demo)' : 'Show next update (demo)') :
          (o.parts.every(function (p) { return statusOf(p) === 'rejected'; }) ? 'No more updates (demo)' : 'All parts delivered (demo)');
      }
      /* Say out loud what changed, and toast it when the nursery did it in the other tab. */
      function announce(remote) {
        var now = snapshot(o);
        if (seen) {
          var msgs = [];
          o.parts.forEach(function (p, i) {
            if (now[i] === seen[i]) return;
            var n = D.nurseryById(p.n);
            msgs.push(n.name + ': ' + (p.report && p.report.reply && seen[i].split('|')[2] !== p.report.reply ? 'replied to your problem report' : stateText(p)));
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
          else patch = { step: Math.min(3, stepOf(p) + (i % 2 === 0 ? 2 : 1)) };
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
  var REDRAW = { home: 1, shop: 1, cart: 1, checkout: 1, results: 1 };
  var shopSig = '', redrawWait = null;
  function sigNow() { try { return JSON.stringify(Bus.read().shops); } catch (e) { return ''; } }
  function pruneCart() {
    var gone = [], keep = {};
    Object.keys(S.cart || {}).forEach(function (id) {
      var it = D.itemById(id);
      if (it && !it.soldOut && !D.nurseryById(it.nursery).closed) keep[id] = S.cart[id]; else if (it) gone.push(plantOf(it).name + ' at ' + D.nurseryById(it.nursery).name);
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

  window.Market = { qty: qty, addCtl: addCtl, delivers: delivers, nurseryOff: nurseryOff, bindCart: bindCart, cartBar: cartBar, paintBar: paintBar, ruleText: ruleText, ratingPill: ratingPill, totals: totals };
})();
