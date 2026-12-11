/* Owned by builder A (nursery operations).
   The nursery owner's app: sign in, today, orders, shop, delivery, offers, walk-in sales, more, model, credits.
   Shares one store with the buyer app (js/bus.js). Demo only: nothing is sent, charged or called. */
(function () {
  var D = window.HD, S = Core.state, rupee = Core.rupee, $ = Core.$, $$ = Core.$$;

  /* ---------- Small helpers ---------- */
  function nid() { return S.nursery || 'n1'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tot(o) { return (o.sub || 0) + (o.fee || 0) - (o.discount || 0); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function dm(d) { return d.getDate() + ' ' + MON[d.getMonth()]; }
  function clock(d) { var h = d.getHours(), m = d.getMinutes(); return ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'am' : 'pm'); }
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function when(iso) {
    var d = new Date(iso), now = new Date(), mins = Math.round((now - d) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + ' min ago';
    if (sameDay(d, now)) return clock(d);
    var y = new Date(now); y.setDate(y.getDate() - 1);
    if (sameDay(d, y)) return 'Yesterday, ' + clock(d);
    return DAY[d.getDay()] + ' ' + dm(d);
  }
  function isToday(iso) { return sameDay(new Date(iso), new Date()); }

  /* Extra icons (this file owns them; the shared icon set is not changed). */
  var XI = {
    chart: '<path d="M5 20v-8M12 20V5M19 20v-5"/>',
    bell: '<path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/>',
    dots: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    tag: '<path d="M3.5 12V4.5H11l9.5 9.5-6.5 6.5z"/><circle cx="8" cy="9" r="1.2"/>',
    out: '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/>'
  };
  function ic(name, size) {
    if (!XI[name]) return Icon(name, size);
    size = size || 24;
    return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + XI[name] + '</svg>';
  }

  /* ---------- The nursery and its shop (base data + what the owner changed on the Bus) ---------- */
  function nursery() { return D.nurseryById(nid()); }
  function shop() { return Bus.shop(nid()); }
  function items() {
    var n = nursery(), sh = shop(), seen = {}, out = [];
    n.items.forEach(function (b) {
      var o = (sh.items || {})[b.id] || {};
      seen[b.id] = true;
      out.push({ id: b.id, nursery: b.nursery, plant: b.plant, size: b.size, pot: b.pot,
        price: o.price != null ? o.price : b.price,
        best: o.best != null ? !!o.best : (o.bestseller != null ? !!o.bestseller : b.best),
        soldOut: o.soldOut != null ? !!o.soldOut : b.soldOut, added: !!o.added });
    });
    Object.keys(sh.items || {}).forEach(function (id) {
      var o = sh.items[id];
      if (!o.added || seen[id] || !D.plants[o.plant]) return;
      out.push({ id: id, nursery: n.id, plant: o.plant, size: o.size, pot: o.pot, price: o.price, best: !!(o.best || o.bestseller), soldOut: !!o.soldOut, added: true });
    });
    return out;
  }
  function itemMap() { var m = {}; items().forEach(function (it) { m[it.id] = it; }); return m; }
  function plantName(it) { return D.plants[it.plant].name; }
  function plantPhoto(it) { return D.plants[it.plant].photo; }
  function salesOrders() { return Bus.orders(nid()); }
  function ruleOf() { return shop().rule || nursery().rule; }
  function isOpen() { return shop().isOpen !== false; }
  function hours() { return shop().hours || { from: '9:00 am', to: '8:00 pm' }; }
  function photoDate() { return shop().photoDate || nursery().photoDate; }
  function photoAge() {
    var m = /(\d+)\s+(\w{3})/.exec(photoDate() || ''); if (!m) return 0;
    var mi = MON.indexOf(m[2]), now = new Date(), d = new Date(now.getFullYear(), mi, +m[1]);
    if (d > now) d.setFullYear(d.getFullYear() - 1);
    return Math.max(0, Math.round((now - d) / 86400000));
  }
  function ruleSentence(r) {
    if (r.type === 'flat') return 'Flat ' + rupee(r.fee) + ' delivery';
    return 'Free delivery above ' + rupee(r.min) + ' within ' + r.radius + ' km · ' + rupee(r.fee) + ' otherwise';
  }
  function buyerKm(o) { return (D.sellerAreaKm && D.sellerAreaKm[o.area]) || 1.5; }
  function newOrders() { return salesOrders().filter(function (o) { return o.status === 'new'; }); }
  function bucket(o) {
    if (o.status === 'new') return 'new';
    if (o.status === 'rejected') return 'done';
    if ((o.step || 0) >= 3) return 'done';
    return (o.step || 0) >= 2 ? 'way' : 'prep';
  }
  var STEPS = ['Accepted', 'Packed', 'Out for delivery', 'Delivered'];
  function statusText(o) {
    if (o.status === 'new') return 'Waiting for you';
    if (o.status === 'rejected') return 'Not taken';
    if (o.source === 'walkin') return 'Walk-in sale';
    return STEPS[Math.min(3, o.step || 0)];
  }
  function payText(o) {
    if (o.pay === 'cod') return 'Cash on delivery';
    if (o.pay === 'cash') return 'Paid in cash at the counter';
    if (o.pay === 'upi' && o.source === 'walkin') return 'Paid by UPI at the counter';
    return 'Paid online';
  }
  function buyerLabel(o) { return o.source === 'walkin' ? 'Walk-in sale' : 'Buyer · ' + (o.area || 'Nearby'); }
  function lineInfo(l, map) {
    var it = map[l.id];
    return { name: it ? plantName(it) : 'Plant', size: it ? it.size : '', pot: it ? it.pot : '', photo: it ? plantPhoto(it) : nursery().photo, qty: l.qty, price: l.price != null ? l.price : (it ? it.price : 0) };
  }

  /* ---------- Exported contract ---------- */
  var TABS = [['today', 'Today', 'home'], ['orders', 'Orders', 'bag'], ['shop', 'Shop', 'store'], ['insights', 'Insights', 'chart'], ['more', 'More', 'dots']];
  function tabbar(active) {
    var n = newOrders().length;
    return '<nav class="stabs" aria-label="Nursery app">' + TABS.map(function (t) {
      var on = t[0] === active;
      return '<button class="stab" type="button" data-go="' + t[0] + '"' + (on ? ' aria-current="page"' : '') + '>' +
        '<span class="stab-ic">' + ic(t[2], 24) + (t[0] === 'orders' ? '<span class="stab-badge" data-badge' + (n ? '' : ' hidden') + '>' + (n || '') + '</span>' : '') + '</span>' +
        '<span class="stab-l">' + t[1] + '</span></button>';
    }).join('') + '</nav>';
  }
  window.Seller = { nursery: nursery, tabbar: tabbar, items: items, salesOrders: salesOrders,
    /* extras, for the other builders and the checks */
    shop: shop, ruleOf: ruleOf, isOpen: isOpen, newOrders: newOrders, orderTotal: tot };

  /* ---------- Screen frame, live repaint, announcements ---------- */
  var pendingRefresh = false;
  function head(title, sub) {
    return '<header class="s-head"><h1 class="t-display-l s-title">' + title + '</h1>' + (sub ? '<p class="s-sub">' + sub + '</p>' : '') + '</header>';
  }
  function tabScreen(cls, active, title, sub, body, foot) {
    return '<section class="scr scr--s ' + cls + '">' + head(title, sub) + '<div class="scr-body s-body">' + body + '</div>' +
      '<p class="sr-only" id="sLive" role="status" aria-live="polite"></p>' + (foot ? '<div class="s-foot">' + foot + '</div>' : '') + tabbar(active) + '</section>';
  }
  function subScreen(cls, back, bar, body, foot) {
    return '<section class="scr scr--s ' + cls + '">' + Core.topbar({ back: back, title: bar }) + '<div class="scr-body s-body">' + body + '</div>' +
      '<p class="sr-only" id="sLive" role="status" aria-live="polite"></p>' + (foot ? '<div class="scr-foot">' + foot + '</div>' : '') + '</section>';
  }
  function signedInGate(host) {
    if (S.signedIn) return false;
    host.innerHTML = '<section class="scr"></section>';
    Router.go('signin');
    return true;
  }
  function notify(msg) { Core.toast(msg); }
  function say(msg) { var n = $('#sLive'); if (n) n.textContent = ''; setTimeout(function () { var m = $('#sLive'); if (m) m.textContent = msg; }, 60); }

  function refresh() {
    var def = Router.screens[Router.current()];
    if (!def || !def.live) return;
    if (Core.sheetOpen()) { pendingRefresh = true; return; }
    pendingRefresh = false;
    var host = document.getElementById('screen'), sb = host.querySelector('.scr-body'), top = sb ? sb.scrollTop : 0;
    var fk = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-fk');
    def.render(host); Core.hydrateIcons(host);
    var nb = host.querySelector('.scr-body'); if (nb) nb.scrollTop = top;
    var back = fk && host.querySelector('[data-fk="' + fk + '"]');
    var scr = host.querySelector('.scr');
    if (scr) scr.setAttribute('tabindex', '-1');
    if (back) back.focus({ preventScroll: true });
  }
  function flush() { if (pendingRefresh) refresh(); }
  function sheet(opt) {
    var o = Object.assign({}, opt), done = opt.onClose;
    o.onClose = function () { if (done) done(); flush(); };
    return Core.openSheet(o);
  }
  function closeSheet() { Core.closeSheet(true); flush(); var sc = document.querySelector('#screen .scr'); if (sc && !document.activeElement.closest('#screen')) sc.focus({ preventScroll: true }); }

  function updateBadge() {
    var n = newOrders().length;
    $$('[data-badge]').forEach(function (b) { b.textContent = n || ''; b.hidden = !n; });
    document.title = (n ? '(' + n + ') ' : '') + 'Hariyali for nurseries. Investor demo';
  }
  /* A new order from the buyer tab: tell the owner once. */
  function checkNew(silent) {
    var seen = S.seen || [], fresh = newOrders().filter(function (o) { return seen.indexOf(o.id) < 0; });
    if (!fresh.length) return;
    fresh.forEach(function (o) { seen.push(o.id); });
    S.seen = seen; Core.save();
    if (silent || !S.signedIn) return;
    var o = fresh[0], msg = 'New order: ' + rupee(tot(o)) + ' from ' + (o.area || 'a buyer nearby') + '.';
    notify(msg); say(msg);
  }
  function onBus() {
    var b = Bus.read();
    if (!b.seeded && window.SellerSeed) window.SellerSeed();
    refresh(); updateBadge(); checkNew(false);
  }
  window.SellerLive = { onBus: onBus, checkNew: checkNew, updateBadge: updateBadge };

  /* ---------- Sheet building blocks ---------- */
  function radios(name, opts, sel, labelId) {
    return '<div class="s-radios" role="radiogroup" aria-labelledby="' + labelId + '">' + opts.map(function (o) {
      return '<button class="s-opt" type="button" role="radio" aria-checked="' + (o.v === sel) + '" data-' + name + '="' + o.v + '"><span class="s-radio" aria-hidden="true"></span>' +
        '<span class="row-main"><span class="row-title">' + o.t + '</span>' + (o.s ? '<span class="row-sub">' + o.s + '</span>' : '') + '</span></button>';
    }).join('') + '</div>';
  }
  function bindRadios(root, name, fn) {
    $$('[data-' + name + ']', root).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-' + name + ']', root).forEach(function (o) { o.setAttribute('aria-checked', o === b ? 'true' : 'false'); });
        fn(b.getAttribute('data-' + name));
      });
    });
  }
  function sw(id, on, label, key) {
    return '<button class="switch" type="button" role="switch" id="' + id + '" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + label + '"' + (key ? ' data-fk="' + key + '"' : '') + '></button>';
  }
  function setSw(b, on) { b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  function swOn(b) { return b.getAttribute('aria-checked') === 'true'; }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }

  function callSheet(o) {
    sheet({ title: 'Call the buyer',
      html: '<p class="t-body-l">Hariyali connects you to the buyer. Their phone number stays hidden, and so does yours.</p>' +
        '<p class="label s-demo-note">' + Icon('info', 16) + 'Demo: no call is made.</p>' +
        '<button class="btn btn--block s-sheet-go" type="button" data-sheet-close>Done</button>' });
  }

  function declineSheet(id) {
    var reason = 'stock';
    var R = [{ v: 'stock', t: 'Out of stock' }, { v: 'today', t: 'Can\'t deliver today' }, { v: 'closing', t: 'Shop is closing' }];
    var names = { stock: 'Out of stock', today: 'Can\'t deliver today', closing: 'Shop is closing' };
    var sh = sheet({ title: 'Why can\'t you take it?',
      html: '<p class="row-sub s-sheet-lede" id="dcLabel">Pick one. The buyer is told, and the refund starts by itself (demo).</p>' + radios('reason', R, reason, 'dcLabel') +
        '<button class="btn btn--block s-sheet-go" type="button" id="dcGo">Tell the buyer</button>' });
    bindRadios(sh.el, 'reason', function (v) { reason = v; });
    sh.el.querySelector('#dcGo').addEventListener('click', function () {
      Bus.updateOrder(id, { status: 'rejected', reason: names[reason], rejectReason: names[reason], rejectedAt: new Date().toISOString() });
      closeSheet(); notify('Order declined. The buyer is told (demo).');
      if (Router.current() === 'order') Router.go('orders');
    });
  }

  function acceptOrder(id) {
    Bus.updateOrder(id, { status: 'accepted', step: 0, acceptedAt: new Date().toISOString() });
    notify('Order accepted. Start packing.');
  }

  /* ===================== 1. Sign in ===================== */
  Router.register('signin', {
    tone: 'dark', back: null,
    render: function (host) {
      var n = nursery();
      host.innerHTML =
        '<section class="scr dark scr--s scr--signin"><div class="scr-body s-body">' +
          '<div class="s-brand">' + Logo({ variant: 'lockup', tone: 'dark', size: 32 }) + '</div>' +
          '<h1 class="t-display-xl s-signin-h">Hariyali for nurseries.</h1>' +
          '<p class="t-body-l s-signin-lede">Take orders, set your own prices and see what sells. No commission on plant sales (proposed).</p>' +
          '<div class="s-who"><img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + ', demo photo"><div class="row-main"><p class="row-title">' + n.name + '</p><p class="row-sub">' + n.area + ' · demo nursery</p></div></div>' +
          '<div class="s-form"><label class="field"><span class="field-label">Mobile number (demo)</span><input class="input" id="siPhone" type="text" inputmode="numeric" value="+91 00000 00000" autocomplete="off"></label>' +
          '<label class="field"><span class="field-label">One-time code (demo)</span><input class="input" id="siOtp" type="text" inputmode="numeric" value="123456" autocomplete="off"></label>' +
          '<p class="label s-demo-note">' + Icon('info', 16) + 'Demo: no SMS is sent. The nursery is fictional.</p></div>' +
        '</div><div class="scr-foot"><button class="btn btn--leaf btn--block" type="button" id="siGo">Sign in to ' + n.name + '</button></div></section>';
      host.querySelector('#siGo').addEventListener('click', function () {
        S.signedIn = true; Core.save(); checkNew(true); Router.go('today');
      });
    }
  });

  /* ===================== 2. Today ===================== */
  function alertCard(o) {
    var map = itemMap(), ls = o.lines.map(function (l) { return lineInfo(l, map); });
    var shown = ls.slice(0, 3).map(function (l) { return '<li><span class="num">' + l.qty + ' ×</span> ' + esc(l.name) + ' <span class="s-alert-sz">' + esc(l.size) + '</span></li>'; }).join('');
    var more = ls.length > 3 ? '<li class="s-alert-sz">and ' + (ls.length - 3) + ' more</li>' : '';
    return '<article class="s-alert" aria-label="New order from ' + esc(o.area || 'a buyer') + '">' +
      '<div class="s-alert-top"><span class="s-alert-tag"><span class="s-pulse" aria-hidden="true"></span>New order</span><span class="s-alert-when">' + when(o.placedAt) + '</span></div>' +
      '<p class="s-alert-amt num">' + rupee(tot(o)) + '</p>' +
      '<p class="s-alert-meta">' + plural(o.count, 'plant', 'plants') + ' · ' + esc(buyerLabel(o)) + ' · ' + buyerKm(o) + ' km</p>' +
      '<ul class="s-alert-lines">' + shown + more + '</ul>' +
      '<div class="s-alert-acts"><button class="btn btn--leaf s-big" type="button" data-accept="' + o.id + '" data-fk="acc-' + o.id + '">Accept order</button>' +
      '<button class="btn btn--ghost-dark" type="button" data-decline="' + o.id + '">Can\'t take it</button></div>' +
      '<button class="s-alert-open" type="button" data-order="' + o.id + '">See the whole order' + Icon('chevron', 16) + '</button>' +
      '<p class="s-alert-note">Buyers are waiting. Please answer within 5 minutes (proposed).</p></article>';
  }
  function attention(todayOrders) {
    var rows = [], map = itemMap();
    salesOrders().filter(function (o) { return o.report && !o.report.reply; }).forEach(function (o) {
      rows.push('<button class="s-att" type="button" data-order="' + o.id + '"><span class="s-att-ic s-att-ic--warn">' + Icon('chat', 20) + '</span>' +
        '<span class="row-main"><span class="row-title">A buyer reported a problem</span><span class="row-sub">' + esc(o.report.items.join(', ')) + ' · ' + esc(o.report.issue) + '. Reply now.</span></span>' + Icon('chevron', 18) + '</button>');
    });
    var out = items().filter(function (it) { return it.soldOut; });
    if (out.length) rows.push('<button class="s-att" type="button" data-go="shop"><span class="s-att-ic">' + Icon('leaf', 20) + '</span>' +
      '<span class="row-main"><span class="row-title">' + plural(out.length, 'plant is', 'plants are') + ' sold out</span><span class="row-sub">' + esc(out.map(plantName).join(', ')) + '. Back in stock? Switch it on.</span></span>' + Icon('chevron', 18) + '</button>');
    var age = photoAge();
    if (age > 7) rows.push('<div class="s-att s-att--static"><span class="s-att-ic">' + Icon('camera', 20) + '</span>' +
      '<span class="row-main"><span class="row-title">Photos are ' + age + ' days old</span><span class="row-sub">Buyers see the date. Fresh photos build trust.</span></span>' +
      '<button class="btn btn--small" type="button" id="tdPhotos">Update photos</button></div>');
    return rows.length ? '<div class="s-atts">' + rows.join('') + '</div>' :
      '<p class="label label--leaf s-allgood">' + Icon('check', 18) + 'Nothing needs you right now.</p>';
  }
  function todayNumbers() {
    var all = salesOrders().filter(function (o) { return o.status === 'accepted' && isToday(o.placedAt); });
    var app = all.filter(function (o) { return o.source !== 'walkin'; }).length;
    var wk = all.filter(function (o) { return o.source === 'walkin'; }).length;
    var sum = all.reduce(function (s, o) { return s + tot(o); }, 0);
    return '<div class="s-today"><p class="s-today-k">Sold today</p><p class="s-today-n num">' + rupee(sum) + '</p>' +
      '<dl class="s-stats"><div><dt>App orders</dt><dd class="num">' + app + '</dd></div><div><dt>Walk-in sales</dt><dd class="num">' + wk + '</dd></div></dl>' +
      '<p class="label s-sample">' + Icon('info', 16) + 'Sample data, plus the orders you take in this demo.</p></div>';
  }
  Router.register('today', {
    tone: 'light', back: null, live: true,
    render: function (host) {
      if (signedInGate(host)) return;
      var n = nursery(), open = isOpen(), hr = hours(), now = new Date();
      var alerts = newOrders();
      var body =
        '<div class="s-cols"><div class="s-col s-col--a">' +
        (alerts.length ? '<div class="s-alerts" aria-label="New orders">' + alerts.map(alertCard).join('') + '</div>' : '') +
        '<div class="section s-sect"><h2 class="section-title">Needs attention</h2>' + attention() + '</div></div>' +
        '<div class="s-col s-col--b"><div class="s-shopsw' + (open ? '' : ' is-closed') + '"><div class="row-main"><p class="s-shopsw-t">' + (open ? 'Shop is open' : 'Shop is closed') + '</p>' +
          '<p class="row-sub">' + (open ? 'Open till ' + hr.to + '. Buyers can order.' : 'Buyers can\'t order right now.') + '</p></div>' +
          sw('swOpen', open, 'Shop is open', 'open') + '</div>' +
        todayNumbers() + '</div></div>' +
        '<div class="s-walk"><div class="row-main"><p class="row-title">Someone at the counter?</p><p class="row-sub">Record the sale in a few taps.</p></div>' +
          '<button class="btn' + (alerts.length ? ' btn--ghost' : '') + ' btn--small" type="button" data-go="walkin">Walk-in sale</button></div>';
      host.innerHTML = tabScreen('scr--today', 'today', n.name, DAY[now.getDay()] + ' ' + dm(now) + ' · ' + n.area, body);
      var root = host.querySelector('.scr');
      var swOpen = root.querySelector('#swOpen');
      swOpen.addEventListener('click', function () {
        var on = !swOn(swOpen);
        Bus.setShop(nid(), on ? { isOpen: true, closed: null } : { isOpen: false, closed: 'Closed for now' });
        notify(on ? 'Shop is open. Buyers can order.' : 'Shop is closed. Buyers can\'t order.');
      });
      root.addEventListener('click', function (e) {
        var a = e.target.closest('[data-accept]'), d = e.target.closest('[data-decline]'), od = e.target.closest('[data-order]');
        if (a) { acceptOrder(a.getAttribute('data-accept')); return; }
        if (d) { declineSheet(d.getAttribute('data-decline')); return; }
        if (e.target.closest('#tdPhotos')) { updatePhotos(); return; }
        if (od) { S.orderId = od.getAttribute('data-order'); Core.save(); Router.go('order'); }
      });
    }
  });
  function updatePhotos() {
    var d = new Date(); Bus.setShop(nid(), { photoDate: dm(d) });
    notify('Photos updated today. Buyers see ' + dm(d) + '.');
  }

  /* ===================== 3. Orders ===================== */
  var TABSET = [['new', 'New'], ['prep', 'Preparing'], ['way', 'On the way'], ['done', 'Done'], ['problems', 'Problems']];
  function ocard(o, map) {
    var l = lineInfo(o.lines[0], map), names = o.lines.map(function (x) { return lineInfo(x, map).name; });
    var cls = o.status === 'new' ? 's-pill--new' : (o.status === 'rejected' ? 's-pill--off' : (o.report && !o.report.reply ? 's-pill--warn' : ''));
    var st = o.report && !o.report.reply ? 'Problem reported' : statusText(o);
    return '<li><button class="ocard" type="button" data-order="' + o.id + '" data-fk="o-' + o.id + '">' +
      '<img class="thumb thumb--lg" src="' + l.photo + '" alt="' + esc(l.name) + '" loading="lazy">' +
      '<span class="ocard-main"><span class="ocard-top"><span class="ocard-amt num">' + rupee(tot(o)) + '</span><span class="ocard-when">' + when(o.placedAt) + '</span></span>' +
        '<span class="row-title ocard-who">' + esc(buyerLabel(o)) + '</span>' +
        '<span class="row-sub ocard-lines">' + plural(o.count, 'plant', 'plants') + ': ' + esc(names.join(', ')) + '</span>' +
        '<span class="s-pill ' + cls + '"><span class="dot" aria-hidden="true"></span>' + st + '</span></span>' + Icon('chevron', 18) + '</button></li>';
  }
  var EMPTY = { new: ['No new orders.', 'New orders appear here by themselves.'], prep: ['Nothing to pack.', 'Accepted orders wait here until they go out.'],
    way: ['Nothing on the road.', 'Orders you send out show here until delivered.'], done: ['No finished orders yet.', ''], problems: ['No problems reported.', 'If a buyer reports one, it shows here.'] };
  Router.register('orders', {
    tone: 'light', back: null, live: true,
    render: function (host) {
      if (signedInGate(host)) return;
      var all = salesOrders(), map = itemMap(), tab = S.orderTab || 'new';
      var by = { new: [], prep: [], way: [], done: [], problems: [] };
      all.forEach(function (o) { by[bucket(o)].push(o); if (o.report) by.problems.push(o); });
      by.problems.sort(function (a, b) { return (a.report.reply ? 1 : 0) - (b.report.reply ? 1 : 0); });
      var cnt = { new: by.new.length, prep: by.prep.length, way: by.way.length, done: by.done.length, problems: by.problems.filter(function (o) { return !o.report.reply; }).length };
      var list = by[tab] || [], note = '';
      if (tab === 'done' && list.length > 15) { list = list.slice(0, 15); note = '<p class="label s-listnote">Showing the latest 15.</p>'; }
      var body =
        '<div class="s-tabs" role="tablist" aria-label="Order groups">' + TABSET.map(function (t) {
          return '<button class="s-tab" type="button" role="tab" id="ot-' + t[0] + '" aria-selected="' + (t[0] === tab) + '" aria-controls="ordPanel" data-tab="' + t[0] + '">' + t[1] + ' <span class="s-tab-n num">' + cnt[t[0]] + '</span></button>';
        }).join('') + '</div>' +
        '<div id="ordPanel" role="tabpanel" aria-labelledby="ot-' + tab + '">' +
        (list.length ? '<ul class="s-olist">' + list.map(function (o) { return ocard(o, map); }).join('') + '</ul>' + note :
          '<div class="empty s-empty"><h2 class="t-title">' + EMPTY[tab][0] + '</h2>' + (EMPTY[tab][1] ? '<p class="muted">' + EMPTY[tab][1] + '</p>' : '') + '</div>') +
        '</div>' +
        (tab === 'new' ? '<p class="label s-tip">' + Icon('info', 16) + 'Tip: open the buyer app next to this one and place an order. It arrives here.</p>' : '');
      host.innerHTML = tabScreen('scr--orders', 'orders', 'Orders', 'From buyers nearby and from your counter.', body);
      var root = host.querySelector('.scr');
      root.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tab]'), od = e.target.closest('[data-order]');
        if (t) { S.orderTab = t.getAttribute('data-tab'); Core.save(); refresh2(); return; }
        if (od) { S.orderId = od.getAttribute('data-order'); Core.save(); Router.go('order'); }
      });
    }
  });
  function refresh2() { var h = document.getElementById('screen'); Router.screens[Router.current()].render(h); Core.hydrateIcons(h); var t = h.querySelector('[role="tab"][aria-selected="true"]'); if (t) t.focus({ preventScroll: true }); }

  /* ===================== 4. One order ===================== */
  function packSheet(o) {
    var map = itemMap(), l = lineInfo(o.lines[0], map);
    var sh = sheet({ title: 'Photo of the packed plants',
      html: '<p class="t-body-l">A photo of the packed plants helps if the buyer reports a problem later.</p>' +
        '<div class="rp-ph s-packph"><img class="thumb thumb--lg" src="' + l.photo + '" alt="Stand-in photo of the packed plants"><span class="row-sub">Stand-in photo for the demo. No camera is used.</span></div>' +
        '<button class="btn btn--block s-sheet-go" type="button" id="pkPhoto">' + Icon('camera', 20) + 'Use this photo and mark packed</button>' +
        '<button class="btn btn--block btn--ghost" type="button" id="pkSkip">Mark packed without a photo</button>' });
    function go(photo) { Bus.updateOrder(o.id, { step: 1, packPhoto: photo, packedAt: new Date().toISOString() }); closeSheet(); notify('Packed. Next: send it out.'); }
    sh.el.querySelector('#pkPhoto').addEventListener('click', function () { go(true); });
    sh.el.querySelector('#pkSkip').addEventListener('click', function () { go(false); });
  }
  function courierSheet(o) {
    var who = 'staff';
    var sh = sheet({ title: 'Who is delivering?',
      html: '<p class="row-sub s-sheet-lede" id="cwLabel">Your choice. Hariyali does not deliver; the nursery does.</p>' +
        radios('who', [{ v: 'staff', t: 'Our own staff' }, { v: 'courier', t: 'A local courier', s: 'You book and pay the courier.' }], who, 'cwLabel') +
        '<button class="btn btn--block s-sheet-go" type="button" id="cwGo">Out for delivery</button>' });
    bindRadios(sh.el, 'who', function (v) { who = v; });
    sh.el.querySelector('#cwGo').addEventListener('click', function () {
      Bus.updateOrder(o.id, { step: 2, deliveredBy: who, outAt: new Date().toISOString() }); closeSheet(); notify('Out for delivery. The buyer is told.');
    });
  }
  function reply(o, kind) {
    var r = Object.assign({}, o.report, { reply: kind, repliedAt: new Date().toISOString() });
    Bus.updateOrder(o.id, { report: r });
    notify(kind === 'replace' ? 'You are sending a replacement. The buyer is told.' : (kind === 'refund' ? 'Refund started (demo). The buyer is told.' : 'Marked: you will call the buyer.'));
    if (kind === 'call') callSheet(o);
  }
  var REPLIES = { replace: 'You are sending a replacement.', refund: 'You started a refund (demo).', call: 'You are calling the buyer.' };
  Router.register('order', {
    tone: 'light', back: 'orders', live: true,
    render: function (host) {
      if (signedInGate(host)) return;
      var o = Bus.order(S.orderId);
      if (!o) { host.innerHTML = '<section class="scr"></section>'; Router.go('orders'); return; }
      var map = itemMap(), walk = o.source === 'walkin', st = o.step || 0;
      var lines = o.lines.map(function (l) { return lineInfo(l, map); });
      var title = walk ? 'Walk-in sale' : 'Order ' + o.id;
      var stateLabel = statusText(o);
      var tracker = (o.status === 'accepted' && !walk) ?
        '<ol class="trk s-trk" aria-label="Order progress">' + STEPS.map(function (s, k) { return '<li class="' + (k < st ? 'is-done' : (k === st ? 'is-now' : '')) + '"' + (k === st ? ' aria-current="step"' : '') + '><span class="trk-l">' + s + '</span></li>'; }).join('') + '</ol>' : '';
      var items = '<ul class="s-lines">' + lines.map(function (l) {
        return '<li><img class="thumb thumb--lg" src="' + l.photo + '" alt="' + esc(l.name) + '"><span class="row-main"><span class="row-title">' + esc(l.name) + '</span><span class="row-sub">' + esc(l.size) + (l.pot ? ' · ' + esc(l.pot) : '') + '</span></span>' +
          '<span class="s-line-r"><span class="s-line-q num">' + l.qty + ' × ' + rupee(l.price) + '</span><span class="s-line-t num">' + rupee(l.qty * l.price) + '</span></span></li>';
      }).join('') + '</ul>';
      var bill = '<table class="bill s-bill"><tbody><tr><th scope="row">Plants</th><td class="num">' + rupee(o.sub) + '</td></tr>' +
        (walk ? '' : '<tr><th scope="row">Delivery fee<span class="row-sub">The fee you set for this order</span></th><td class="num">' + (o.fee ? rupee(o.fee) : '<span class="free">Free</span>') + '</td></tr>') +
        (o.discount ? '<tr><th scope="row">Your offer</th><td class="num">−' + rupee(o.discount) + '</td></tr>' : '') +
        '<tr class="s-bill-tot"><th scope="row">Total</th><td class="num">' + rupee(tot(o)) + '</td></tr></tbody></table>';
      var buyer = walk ? '' :
        '<div class="section s-sect"><h2 class="section-title">The buyer</h2><ul class="s-facts">' +
          '<li>' + Icon('pin', 20) + '<span><b>' + esc(o.area || 'Nearby') + '</b><span class="row-sub">' + buyerKm(o) + ' km from your nursery. The full address shows when you send it out (demo).</span></span></li>' +
          '<li>' + Icon('wallet', 20) + '<span><b>' + payText(o) + '</b><span class="row-sub">' + (o.pay === 'cod' ? 'Collect ' + rupee(tot(o)) + ' when you hand over the plants.' : 'Nothing to collect.') + '</span></span></li>' +
          (o.deliveredBy ? '<li>' + Icon('truck', 20) + '<span><b>' + (o.deliveredBy === 'courier' ? 'A local courier delivers' : 'Your own staff deliver') + '</b></span></li>' : '') +
          (o.packPhoto ? '<li>' + Icon('camera', 20) + '<span><b>Packing photo saved</b><span class="row-sub">Stand-in photo, kept in case of a problem report.</span></span></li>' : '') +
          (o.status === 'rejected' ? '<li>' + Icon('cross', 20) + '<span><b>You declined: ' + esc(o.reason || 'no reason given') + '</b><span class="row-sub">The buyer\'s refund started (demo).</span></span></li>' : '') +
          '</ul><button class="btn btn--ghost btn--small s-callbtn" type="button" id="odCall">' + Icon('phone', 18) + 'Call the buyer (through Hariyali, demo)</button></div>';
      var rep = '';
      if (o.report) {
        var r = o.report;
        rep = '<div class="section s-sect"><h2 class="section-title">Problem reported</h2><div class="s-report" id="odReport" tabindex="-1">' +
          '<p class="row-title">' + esc(r.issue) + '</p><p class="row-sub">' + esc(r.items.join(', ')) + ' · the buyer wants: ' + esc(r.want) + ' · request ' + esc(r.id) + '</p>' +
          (r.photo ? '<img class="thumb thumb--lg s-report-ph" src="' + r.photoSrc + '" alt="Photo the buyer attached to the report">' : '') +
          (r.reply ? '<p class="label label--leaf s-replied">' + Icon('check', 16) + REPLIES[r.reply] + '</p>' :
            '<div class="s-replies"><button class="btn' + (/refund/i.test(r.want) ? ' btn--ghost' : '') + '" type="button" data-reply="replace" data-fk="rp-replace">Send a replacement</button>' +
            '<button class="btn' + (/refund/i.test(r.want) ? '' : ' btn--ghost') + '" type="button" data-reply="refund">Refund</button>' +
            '<button class="btn btn--ghost" type="button" data-reply="call">Call the buyer</button></div>') +
          '<p class="label s-policy">' + Icon('info', 16) + 'Who pays for replacements is still being decided (proposed policy). Demo: no money moves.</p></div></div>';
      }
      var foot = '';
      if (o.status === 'new') foot = '<button class="btn btn--block s-big" type="button" id="odAccept">Accept order</button><button class="btn btn--block btn--ghost" type="button" id="odDecline">Can\'t take it</button>';
      else if (o.status === 'accepted' && !walk) {
        if (st === 0) foot = '<button class="btn btn--block s-big" type="button" id="odPack">Mark packed</button>';
        else if (st === 1) foot = '<button class="btn btn--block s-big" type="button" id="odOut">' + Icon('truck', 20) + 'Out for delivery</button>';
        else if (st === 2) foot = '<button class="btn btn--block s-big" type="button" id="odDone">Mark delivered</button>';
      }
      var body =
        '<div class="s-ohead"><div><h2 class="t-display-l s-otitle">' + rupee(tot(o)) + '</h2><p class="row-sub">' + esc(buyerLabel(o)) + ' · ' + when(o.placedAt) + '</p></div>' +
          '<span class="s-pill ' + (o.status === 'new' ? 's-pill--new' : (o.status === 'rejected' ? 's-pill--off' : '')) + '"><span class="dot" aria-hidden="true"></span>' + stateLabel + '</span></div>' +
        '<div class="s-cols s-cols--order"><div class="s-col s-col--b">' + tracker + buyer + rep + '</div>' +
        '<div class="s-col s-col--a"><div class="section s-sect"><h2 class="section-title">' + plural(o.count, 'plant', 'plants') + '</h2>' + items + bill + '</div></div></div>';
      host.innerHTML = subScreen('scr--order', 'orders', title, body, foot);
      var root = host.querySelector('.scr');
      function on(id, fn) { var b = root.querySelector(id); if (b) b.addEventListener('click', fn); }
      on('#odAccept', function () { acceptOrder(o.id); });
      on('#odDecline', function () { declineSheet(o.id); });
      on('#odPack', function () { packSheet(o); });
      on('#odOut', function () { courierSheet(o); });
      on('#odDone', function () { Bus.updateOrder(o.id, { step: 3, deliveredAt: new Date().toISOString() }); notify(o.pay === 'cod' ? 'Delivered. Cash collected (demo).' : 'Delivered. Well done.'); });
      on('#odCall', function () { callSheet(o); });
      $$('[data-reply]', root).forEach(function (b) { b.addEventListener('click', function () { reply(o, b.getAttribute('data-reply')); }); });
    }
  });

  /* ===================== 5. Shop ===================== */
  var SIZES = ['Small · 25 cm', 'Medium · 40 cm', 'Large · 60 cm', 'Hanging · 30 cm trail', 'Floor · 120 cm'];
  var POTS = ['Nursery pot', 'Ceramic pot', 'Plastic basket'];
  Router.register('shop', {
    tone: 'light', back: null, live: true,
    render: function (host) {
      if (signedInGate(host)) return;
      var its = items(), age = photoAge(), promos = Bus.activePromos(nid()).length;
      var body =
        '<div class="s-photos' + (age > 7 ? ' is-old' : '') + '">' + Icon('camera', 24) + '<div class="row-main"><p class="row-title">Photos updated ' + esc(photoDate()) + '</p>' +
          '<p class="row-sub">' + (age > 7 ? age + ' days old. Buyers like fresh photos.' : 'Buyers see this date on every plant.') + '</p></div>' +
          '<button class="btn btn--small' + (age > 7 ? '' : ' btn--ghost') + '" type="button" id="shPhotos">Update now</button></div>' +
        '<ul class="s-links">' +
          '<li><button class="s-link" type="button" data-go="delivery">' + Icon('truck', 22) + '<span class="row-main"><span class="row-title">Your delivery rule</span><span class="row-sub">' + esc(ruleSentence(ruleOf())) + '</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" data-go="promos">' + ic('tag', 22) + '<span class="row-main"><span class="row-title">Your offers</span><span class="row-sub">' + (promos ? plural(promos, 'offer is', 'offers are') + ' on' : 'No offer is on') + '</span></span>' + Icon('chevron', 18) + '</button></li></ul>' +
        '<div class="section s-sect"><h2 class="section-title">Your plants · ' + its.length + '</h2><ul class="s-plants">' + its.map(function (it) {
          return '<li class="srow' + (it.soldOut ? ' is-out' : '') + '"><button class="srow-main" type="button" data-item="' + it.id + '" data-fk="it-' + it.id + '">' +
            '<img class="thumb thumb--lg" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '" loading="lazy"><span class="row-main">' +
            (it.best ? '<span class="mrow-best">' + Icon('star', 14) + 'Bestseller</span>' : '') +
            '<span class="row-title">' + esc(plantName(it)) + '</span><span class="row-sub">' + esc(it.size) + ' · ' + esc(it.pot) + '</span><span class="srow-price num">' + rupee(it.price) + '</span></span></button>' +
            '<span class="srow-sw">' + sw('st-' + it.id, !it.soldOut, 'In stock: ' + esc(plantName(it)) + ', ' + esc(it.size), 'st-' + it.id) + '<span class="srow-swl">' + (it.soldOut ? 'Sold out' : 'In stock') + '</span></span></li>';
        }).join('') + '</ul></div>' +
        '<a class="s-ext" href="index.html#shop" target="_blank" rel="noopener">' + ic('out', 18) + 'See my shop as buyers see it</a>';
      host.innerHTML = tabScreen('scr--shop', 'shop', 'Your shop', 'This is what buyers see. Your prices, your stock.', body,
        '<button class="btn btn--block" type="button" id="shAdd">' + Icon('plus', 20) + 'Add a plant</button>');
      var root = host.querySelector('.scr');
      root.querySelector('#shPhotos').addEventListener('click', updatePhotos);
      root.querySelector('#shAdd').addEventListener('click', addPlantSheet);
      $$('.srow-sw .switch', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.id.slice(3), now = swOn(b);   /* now = in stock; flip it */
          Bus.setItem(nid(), id, { soldOut: now });
          notify(now ? 'Marked sold out. Buyers can\'t add it.' : 'Back in stock. Buyers can add it.');
        });
      });
      root.addEventListener('click', function (e) {
        var it = e.target.closest('[data-item]');
        if (it) { S.itemId = it.getAttribute('data-item'); Core.save(); Router.go('item'); }
      });
    }
  });

  function addPlantSheet() {
    var st = { plant: '', size: SIZES[0], pot: POTS[0], price: '' };
    var sh = sheet({ title: 'Add a plant',
      html: '<h3 class="rp-h" id="apPlant">Which plant?</h3>' +
        '<div class="s-radios" role="radiogroup" aria-labelledby="apPlant">' + Object.keys(D.plants).map(function (k) {
          var p = D.plants[k];
          return '<button class="s-opt" type="button" role="radio" aria-checked="false" data-plant="' + k + '"><span class="s-radio" aria-hidden="true"></span><img class="thumb" src="' + p.photo + '" alt="' + esc(p.name) + '"><span class="row-main"><span class="row-title">' + esc(p.name) + '</span></span></button>';
        }).join('') + '</div>' +
        '<h3 class="rp-h" id="apSize">Size</h3><div class="chip-row" role="radiogroup" aria-labelledby="apSize">' + SIZES.map(function (v, i) { return '<button class="chip" type="button" role="radio" aria-checked="' + (i === 0) + '" data-size="' + v + '">' + v + '</button>'; }).join('') + '</div>' +
        '<h3 class="rp-h" id="apPot">Pot</h3><div class="chip-row" role="radiogroup" aria-labelledby="apPot">' + POTS.map(function (v, i) { return '<button class="chip" type="button" role="radio" aria-checked="' + (i === 0) + '" data-pot="' + v + '">' + v + '</button>'; }).join('') + '</div>' +
        '<label class="field s-pricefield"><span class="field-label">Price (₹)</span><input class="input s-input-big num" id="apPrice" type="text" inputmode="numeric" autocomplete="off" placeholder="For example 349"></label>' +
        '<button class="btn btn--block s-sheet-go" type="button" id="apGo" disabled>Add to my shop</button><p class="label rp-hint" id="apHint" aria-live="polite">Choose a plant and set a price.</p>' });
    var el = sh.el;
    function check() { var ok = st.plant && +st.price >= 1; el.querySelector('#apGo').disabled = !ok; el.querySelector('#apHint').hidden = !!ok; }
    bindRadios(el, 'plant', function (v) { st.plant = v; check(); });
    bindRadios(el, 'size', function (v) { st.size = v; });
    bindRadios(el, 'pot', function (v) { st.pot = v; });
    el.querySelector('#apPrice').addEventListener('input', function (e) { st.price = digits(e.target.value).slice(0, 5); e.target.value = st.price; check(); });
    el.querySelector('#apGo').addEventListener('click', function () {
      var k = 1, cur = shop().items || {};
      while (cur[nid() + '-x' + k]) k++;
      Bus.setItem(nid(), nid() + '-x' + k, { added: true, plant: st.plant, size: st.size, pot: st.pot, price: +st.price, soldOut: false, best: false, bestseller: false });
      closeSheet(); notify(D.plants[st.plant].name + ' added. Buyers can see it now.');
    });
  }

  /* ===================== 6. One plant ===================== */
  Router.register('item', {
    tone: 'light', back: 'shop',
    render: function (host) {
      if (signedInGate(host)) return;
      var it = itemMap()[S.itemId];
      if (!it) { host.innerHTML = '<section class="scr"></section>'; Router.go('shop'); return; }
      var st = { price: it.price, soldOut: it.soldOut, best: it.best };
      var body =
        '<div class="s-itemhead"><img class="s-itemph" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '"><div><h2 class="t-display-l s-otitle">' + esc(plantName(it)) + '</h2><p class="row-sub">' + esc(it.size) + ' · ' + esc(it.pot) + '</p></div></div>' +
        '<div class="section s-sect"><h2 class="section-title" id="itPriceL">Price</h2><div class="s-price">' +
          '<button class="icon-btn s-pm" type="button" id="itMinus" aria-label="Lower the price by 10 rupees">' + Icon('minus', 24) + '</button>' +
          '<label class="s-price-in"><span class="sr-only">Price in rupees</span><span class="s-rs" aria-hidden="true">₹</span><input class="input s-input-big num" id="itPrice" type="text" inputmode="numeric" autocomplete="off" value="' + st.price + '"></label>' +
          '<button class="icon-btn s-pm" type="button" id="itPlus" aria-label="Raise the price by 10 rupees">' + Icon('plus', 24) + '</button></div>' +
          '<p class="row-sub" id="itHint" aria-live="polite">Buyers will see ' + rupee(st.price) + '.</p></div>' +
        '<ul class="s-toggles"><li class="row"><div class="row-main"><p class="row-title">In stock</p><p class="row-sub">Off means buyers see "Sold out".</p></div>' + sw('itStock', !st.soldOut, 'In stock') + '</li>' +
          '<li class="row"><div class="row-main"><p class="row-title">Bestseller tag</p><p class="row-sub">Shows a star tag on this plant.</p></div>' + sw('itBest', st.best, 'Bestseller tag') + '</li></ul>';
      host.innerHTML = subScreen('scr--item', 'shop', 'Edit plant', body,
        '<button class="btn btn--block s-big" type="button" id="itSave">Save changes</button>');
      var root = host.querySelector('.scr'), inp = root.querySelector('#itPrice'), hint = root.querySelector('#itHint'), save = root.querySelector('#itSave');
      function valid() { return +st.price >= 1 && +st.price <= 99999; }
      function paint() { hint.textContent = valid() ? 'Buyers will see ' + rupee(st.price) + '.' : 'Enter a price from ₹1 to ₹99,999.'; save.disabled = !valid(); }
      inp.addEventListener('input', function () { st.price = digits(inp.value).slice(0, 5); inp.value = st.price; paint(); });
      root.querySelector('#itMinus').addEventListener('click', function () { st.price = Math.max(1, (+st.price || 0) - 10); inp.value = st.price; paint(); });
      root.querySelector('#itPlus').addEventListener('click', function () { st.price = Math.min(99999, (+st.price || 0) + 10); inp.value = st.price; paint(); });
      var sStock = root.querySelector('#itStock'), sBest = root.querySelector('#itBest');
      sStock.addEventListener('click', function () { st.soldOut = swOn(sStock); setSw(sStock, !swOn(sStock)); });
      sBest.addEventListener('click', function () { st.best = !swOn(sBest); setSw(sBest, st.best); });
      save.addEventListener('click', function () {
        if (!valid()) return;
        Bus.setItem(nid(), it.id, { price: +st.price, soldOut: st.soldOut, best: st.best, bestseller: st.best });
        notify('Saved. Buyers see ' + rupee(st.price) + '.'); Router.go('shop');
      });
    }
  });

  /* ===================== 7. Delivery rule ===================== */
  Router.register('delivery', {
    tone: 'light', back: 'shop',
    render: function (host) {
      if (signedInGate(host)) return;
      var r = ruleOf();
      var st = { kind: r.type, fee: r.fee, min: r.min || 1000, radius: r.radius || 2, maxKm: r.maxKm || '' };
      function field(id, label, val, presets, hintId) {
        return '<div class="s-fieldrow"><label class="field"><span class="field-label">' + label + '</span><input class="input s-input-big num" id="' + id + '" type="text" inputmode="numeric" autocomplete="off" value="' + val + '"' + (hintId ? ' aria-describedby="' + hintId + '"' : '') + '></label>' +
          (presets ? '<div class="chip-row s-presets" role="group" aria-label="Quick picks for ' + label + '">' + presets.map(function (v) { return '<button class="chip" type="button" data-set="' + id + ':' + v + '">' + v + '</button>'; }).join('') + '</div>' : '') + '</div>';
      }
      var body =
        '<h2 class="t-display-l s-otitle s-pagetitle">How do you charge for delivery?</h2><p class="row-sub s-lede">You deliver your own plants, so you decide. Hariyali does not set it.</p>' +
        '<div class="s-sentence" aria-live="polite"><p class="label">' + Icon('eye', 16) + 'Buyers will read</p><p class="s-sentence-t" id="dlText"></p><p class="row-sub" id="dlText2"></p><p class="label label--warn s-err" id="dlErr" hidden></p></div>' +
        '<div class="s-radios s-kind" role="radiogroup" aria-label="Delivery rule">' +
          '<button class="s-opt" type="button" role="radio" aria-checked="' + (st.kind === 'flat') + '" data-kind="flat"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title">The same fee for every order</span></span></button>' +
          '<button class="s-opt" type="button" role="radio" aria-checked="' + (st.kind === 'threshold') + '" data-kind="threshold"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title">Free above an amount</span><span class="row-sub">Free nearby when the basket is big enough. A fee otherwise.</span></span></button></div>' +
        field('dlFee', 'Delivery fee (₹)', st.fee, [40, 60, 80, 100]) +
        '<div id="dlThr">' + field('dlMin', 'Free above (₹)', st.min, [500, 1000, 1500]) + field('dlRad', 'Free within (km)', st.radius, [1, 2, 3, 5]) + '</div>' +
        '<div id="dlMaxWrap">' + field('dlMax', 'Farthest you deliver (km, optional)', st.maxKm, [3, 5, 8], 'dlMaxHint') + '<p class="row-sub" id="dlMaxHint">Leave empty for no limit. Beyond this, buyers can\'t order.</p></div>';
      host.innerHTML = subScreen('scr--delivery', 'shop', 'Delivery', body, '<button class="btn btn--block s-big" type="button" id="dlSave">Save my delivery rule</button>');
      var root = host.querySelector('.scr');
      function rule() {
        if (st.kind === 'flat') return { type: 'flat', fee: +st.fee };
        var o = { type: 'threshold', min: +st.min, radius: +st.radius, fee: +st.fee };
        if (+st.maxKm) o.maxKm = +st.maxKm;
        return o;
      }
      function err() {
        if (!(+st.fee >= 0 && String(st.fee) !== '')) return 'Enter a delivery fee. Use 0 for free.';
        if (st.kind === 'threshold') {
          if (!(+st.min >= 100)) return 'Free above must be at least ₹100.';
          if (!(+st.radius >= 1)) return 'Free within must be at least 1 km.';
          if (+st.maxKm && +st.maxKm < +st.radius) return 'The farthest you deliver can\'t be less than the free distance.';
        }
        return '';
      }
      function paint() {
        root.querySelector('#dlThr').hidden = st.kind !== 'threshold';
        var e = err(), r = rule();
        var main = r.type === 'flat' ? 'Flat ' + rupee(r.fee || 0) + ' delivery' : 'Free delivery above ' + rupee(r.min || 0) + ' within ' + r.radius + ' km';
        root.querySelector('#dlText').textContent = main;
        root.querySelector('#dlText2').textContent = (r.type === 'threshold' ? rupee(r.fee || 0) + ' otherwise. ' : '') + (r.maxKm ? 'No delivery beyond ' + r.maxKm + ' km.' : '');
        var eb = root.querySelector('#dlErr'); eb.hidden = !e; eb.textContent = e;
        root.querySelector('#dlSave').disabled = !!e;
      }
      bindRadios(root, 'kind', function (v) { st.kind = v; paint(); });
      var map = { dlFee: 'fee', dlMin: 'min', dlRad: 'radius', dlMax: 'maxKm' };
      Object.keys(map).forEach(function (id) {
        var inp = root.querySelector('#' + id);
        inp.addEventListener('input', function () { st[map[id]] = digits(inp.value).slice(0, 4); inp.value = st[map[id]]; paint(); });
      });
      $$('[data-set]', root).forEach(function (b) {
        b.addEventListener('click', function () { var p = b.getAttribute('data-set').split(':'); st[map[p[0]]] = p[1]; root.querySelector('#' + p[0]).value = p[1]; paint(); });
      });
      root.querySelector('#dlSave').addEventListener('click', function () {
        if (err()) return;
        Bus.setShop(nid(), { rule: rule() });
        notify('Saved. Buyers now read: ' + ruleSentence(rule())); Router.go('shop');
      });
      paint();
    }
  });

  /* ===================== 8. Offers ===================== */
  function promoTitle(kind, value, min) {
    if (kind === 'percent') return (value || 0) + '% off above ' + rupee(min || 0);
    if (kind === 'flat') return rupee(value || 0) + ' off above ' + rupee(min || 0);
    return 'Free delivery above ' + rupee(min || 0);
  }
  function featuredSheet() {
    var sh = sheet({ title: 'Feature my shop',
      html: '<p class="t-body-l">Your shop is shown at the top of the list for 7 days. Buyers still see your own prices.</p>' +
        '<p class="s-price-prop num">₹299 <span class="row-sub">for 7 days</span></p>' +
        '<p class="label s-demo-note">' + Icon('info', 16) + 'Proposed price, to be tested. Demo: nothing is charged.</p>' +
        '<button class="btn btn--block s-sheet-go" type="button" id="ftGo">Book 7 days (demo)</button>' });
    sh.el.querySelector('#ftGo').addEventListener('click', function () { S.featured = true; Core.save(); closeSheet(); notify('Demo: featured for 7 days. Nothing was charged.'); refreshNow(); });
  }
  function refreshNow() { var d = Router.screens[Router.current()]; if (d && d.live && !Core.sheetOpen()) refresh(); }
  Router.register('promos', {
    tone: 'light', back: 'shop', live: true,
    render: function (host) {
      if (signedInGate(host)) return;
      var list = shop().promos || [];
      var body =
        '<h2 class="t-display-l s-otitle s-pagetitle">Your offers</h2><p class="row-sub s-lede">Buyers see an offer on your shop card and at checkout. <b>You pay for the discount.</b> Hariyali takes no cut of the sale.</p>' +
        (list.length ? '<ul class="s-promos">' + list.map(function (p) {
          return '<li class="s-promo' + (p.active === false ? ' is-off' : '') + '"><button class="s-promo-main" type="button" data-promo="' + esc(p.id) + '" data-fk="pr-' + esc(p.id) + '"><span class="s-promo-t">' + esc(p.title) + '</span>' +
            '<span class="row-sub">' + (p.items && p.items.length ? 'Only on ' + plural(p.items.length, 'plant', 'plants') : 'On all your plants') + ' · ' + (p.active === false ? 'Off' : 'On, buyers see it') + '</span></button>' +
            sw('pw-' + esc(p.id), p.active !== false, 'Offer on: ' + esc(p.title), 'pw-' + esc(p.id)) + '</li>';
        }).join('') + '</ul>' : '<div class="empty s-empty"><h2 class="t-title">No offers yet.</h2><p class="muted">An offer can bring buyers who are deciding between nurseries.</p></div>') +
        '<div class="s-paid"><p class="label">' + Icon('star', 16) + 'Proposed, paid option</p><h3 class="s-paid-t">Feature my shop at the top of the list for 7 days: ₹299</h3>' +
          '<p class="row-sub">Proposed price, to be tested. Nothing is charged in this demo.</p>' +
          (S.featured ? '<p class="label label--leaf s-replied">' + Icon('check', 16) + 'Booked for 7 days (demo)</p>' : '<button class="btn btn--ghost btn--small" type="button" id="prFeat">See how it works</button>') + '</div>';
      host.innerHTML = subScreen('scr--promos', 'shop', 'Offers', body, '<button class="btn btn--block s-big" type="button" id="prNew">' + Icon('plus', 20) + 'Create an offer</button>');
      var root = host.querySelector('.scr');
      root.querySelector('#prNew').addEventListener('click', function () { S.promoId = null; Core.save(); Router.go('promo'); });
      var f = root.querySelector('#prFeat'); if (f) f.addEventListener('click', featuredSheet);
      $$('.s-promo .switch', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.id.slice(3), p = list.filter(function (x) { return x.id === id; })[0], on = !swOn(b);
          Bus.savePromo(nid(), Object.assign({}, p, { active: on }));
          notify(on ? 'Offer is on. Buyers see it now.' : 'Offer is off.');
        });
      });
      root.addEventListener('click', function (e) {
        var p = e.target.closest('[data-promo]');
        if (p) { S.promoId = p.getAttribute('data-promo'); Core.save(); Router.go('promo'); }
      });
    }
  });

  Router.register('promo', {
    tone: 'light', back: 'promos',
    render: function (host) {
      if (signedInGate(host)) return;
      var draft = S.promoDraft; if (draft) { S.promoDraft = null; S.promoId = null; Core.save(); }
      var ex = draft ? null : (shop().promos || []).filter(function (p) { return p.id === S.promoId; })[0];
      var src = draft || ex || {};
      var its = items(), st = {
        kind: src.kind || 'percent', value: src.value != null ? src.value : (src.kind === 'flat' ? 50 : 10), min: src.min != null ? src.min : 800,
        some: !!(src.items && src.items.length), pick: (src.items || []).slice(), title: src.title || '', touched: !!src.title && !!(ex || draft)
      };
      if (st.kind === 'freeDelivery') st.value = 0;
      var KINDS = [{ v: 'percent', t: 'Percent off', s: 'For example 10% off above ₹800' }, { v: 'flat', t: 'Rupees off', s: 'For example ₹50 off above ₹800' }, { v: 'freeDelivery', t: 'Free delivery', s: 'Delivery is free above an amount' }];
      var n = nursery();
      var body =
        '<h2 class="t-display-l s-otitle s-pagetitle">' + (ex ? 'Edit your offer' : 'Create an offer') + '</h2>' +
        '<p class="label s-youpay">' + Icon('wallet', 16) + 'You pay for the discount. Hariyali takes no cut.</p>' +
        '<div class="s-prev" aria-label="What buyers will see"><div class="ncard-media s-prev-media"><img class="' + n.crop + '" src="' + n.photo + '" alt="' + esc(n.name) + ', demo photo"><div class="ncard-shade"></div><p class="ncard-offer" id="pmPrev"></p></div>' +
          '<p class="label s-prev-l">' + Icon('eye', 16) + 'This is the badge buyers see on your shop card</p></div>' +
        '<h3 class="rp-h" id="pmKindL">What kind of offer?</h3>' + radios('kind', KINDS, st.kind, 'pmKindL') +
        '<div id="pmValWrap" class="s-fieldrow"><label class="field"><span class="field-label" id="pmValL">Percent off</span><input class="input s-input-big num" id="pmVal" type="text" inputmode="numeric" autocomplete="off" value="' + st.value + '"></label></div>' +
        '<div class="s-fieldrow"><label class="field"><span class="field-label">When the basket is above (₹)</span><input class="input s-input-big num" id="pmMin" type="text" inputmode="numeric" autocomplete="off" value="' + st.min + '"></label>' +
          '<div class="chip-row s-presets" role="group" aria-label="Quick picks for basket amount">' + [500, 800, 1000, 1500].map(function (v) { return '<button class="chip" type="button" data-min="' + v + '">' + v + '</button>'; }).join('') + '</div></div>' +
        '<ul class="s-toggles"><li class="row"><div class="row-main"><p class="row-title">Only on some plants</p><p class="row-sub">Off means all your plants.</p></div>' + sw('pmSome', st.some, 'Only on some plants') + '</li></ul>' +
        '<ul class="s-pickplants" id="pmPick" hidden>' + its.map(function (it) {
          return '<li><button class="opt-row s-chk" type="button" role="checkbox" aria-checked="' + (st.pick.indexOf(it.id) >= 0) + '" data-pick="' + it.id + '"><span class="opt-box" aria-hidden="true"></span><span class="row-main"><span class="row-title">' + esc(plantName(it)) + '</span><span class="row-sub">' + esc(it.size) + ' · ' + rupee(it.price) + '</span></span></button></li>';
        }).join('') + '</ul>' +
        '<label class="field s-fieldrow"><span class="field-label">Offer name buyers see</span><input class="input" id="pmTitle" type="text" maxlength="40" autocomplete="off"></label>' +
        '<p class="label label--warn s-err" id="pmErr" role="status" hidden></p>' +
        (ex ? '<button class="link-btn s-del" type="button" id="pmDel">Delete this offer</button>' : '');
      host.innerHTML = subScreen('scr--promo', 'promos', ex ? 'Edit offer' : 'New offer', body, '<button class="btn btn--block s-big" type="button" id="pmSave">' + (ex ? 'Save offer' : 'Start the offer') + '</button>');
      var root = host.querySelector('.scr'), tIn = root.querySelector('#pmTitle'), vIn = root.querySelector('#pmVal'), mIn = root.querySelector('#pmMin');
      function auto() { return promoTitle(st.kind, +st.value, +st.min); }
      function err() {
        if (st.kind === 'percent' && !(+st.value >= 1 && +st.value <= 90)) return 'Percent off must be from 1 to 90.';
        if (st.kind === 'flat' && !(+st.value >= 1)) return 'Enter how many rupees off.';
        if (!(+st.min >= 100)) return 'The basket amount must be at least ₹100.';
        if (st.some && !st.pick.length) return 'Choose at least one plant, or switch off "Only on some plants".';
        if (!String(st.title).trim()) return 'Give the offer a name.';
        return '';
      }
      function paint() {
        if (!st.touched) { st.title = auto(); tIn.value = st.title; }
        root.querySelector('#pmPrev').textContent = st.title || auto();
        root.querySelector('#pmValWrap').hidden = st.kind === 'freeDelivery';
        root.querySelector('#pmValL').textContent = st.kind === 'percent' ? 'Percent off' : 'Rupees off (₹)';
        root.querySelector('#pmPick').hidden = !st.some;
        var e = err(), eb = root.querySelector('#pmErr'); eb.hidden = !e; eb.textContent = e;
        root.querySelector('#pmSave').disabled = !!e;
      }
      bindRadios(root, 'kind', function (v) { st.kind = v; if (v === 'freeDelivery') st.value = 0; else if (!+st.value) st.value = v === 'percent' ? 10 : 50; vIn.value = st.value; paint(); });
      vIn.addEventListener('input', function () { st.value = digits(vIn.value).slice(0, 4); vIn.value = st.value; paint(); });
      mIn.addEventListener('input', function () { st.min = digits(mIn.value).slice(0, 5); mIn.value = st.min; paint(); });
      tIn.addEventListener('input', function () { st.title = tIn.value; st.touched = true; paint(); });
      $$('[data-min]', root).forEach(function (b) { b.addEventListener('click', function () { st.min = b.getAttribute('data-min'); mIn.value = st.min; paint(); }); });
      var some = root.querySelector('#pmSome');
      some.addEventListener('click', function () { st.some = !swOn(some); setSw(some, st.some); paint(); });
      $$('[data-pick]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-pick'), i = st.pick.indexOf(id);
          if (i >= 0) st.pick.splice(i, 1); else st.pick.push(id);
          b.setAttribute('aria-checked', i < 0 ? 'true' : 'false'); paint();
        });
      });
      root.querySelector('#pmSave').addEventListener('click', function () {
        if (err()) return;
        Bus.savePromo(nid(), { id: ex ? ex.id : 'pr-' + Date.now().toString(36), title: String(st.title).trim(), kind: st.kind, value: st.kind === 'freeDelivery' ? 0 : +st.value,
          min: +st.min, items: st.some ? st.pick.slice() : null, active: ex ? ex.active !== false : true });
        notify('Offer saved. Buyers see it now.'); Router.go('promos');
      });
      var del = root.querySelector('#pmDel');
      if (del) del.addEventListener('click', function () {
        var sh = sheet({ title: 'Delete this offer?', html: '<p class="t-body-l">Buyers will stop seeing "' + esc(ex.title) + '".</p><button class="btn btn--block s-sheet-go" type="button" id="dxGo">Delete offer</button><button class="btn btn--block btn--ghost" type="button" data-sheet-close>Keep it</button>' });
        sh.el.querySelector('#dxGo').addEventListener('click', function () { Bus.removePromo(nid(), ex.id); closeSheet(); notify('Offer deleted.'); Router.go('promos'); });
      });
      tIn.value = st.title; paint();
    }
  });

  /* ===================== 9. Walk-in sale ===================== */
  Router.register('walkin', {
    tone: 'light', back: 'today',
    render: function (host) {
      if (signedInGate(host)) return;
      var its = items(), qty = {}, pay = 'cash', saved = null;
      function sum() { var s = 0, c = 0; its.forEach(function (it) { var q = qty[it.id] || 0; s += q * it.price; c += q; }); return { sum: s, count: c }; }
      function paintDone() {
        var o = saved;
        host.innerHTML = subScreen('scr--walkin', 'today', 'Walk-in sale',
          '<div class="s-saved"><div class="placed-mark" aria-hidden="true">' + Icon('check', 34) + '</div><h2 class="t-display-l s-otitle">Saved. ' + rupee(tot(o)) + '</h2>' +
          '<p class="t-body-l muted">' + plural(o.count, 'plant', 'plants') + ' · ' + (o.pay === 'upi' ? 'UPI' : 'Cash') + '. This sale is now part of your history and your insights.</p>' +
          '<button class="btn btn--ghost btn--block s-billbtn" type="button" id="wkBill">' + Icon('chat', 20) + 'Send the bill on WhatsApp (demo)</button></div>',
          '<button class="btn btn--block" type="button" id="wkAgain">Record another sale</button><button class="btn btn--block btn--ghost" type="button" data-go="today">Back to today</button>');
        var r = host.querySelector('.scr');
        r.querySelector('#wkAgain').addEventListener('click', function () { Router.go('walkin', { force: true }); });
        r.querySelector('#wkBill').addEventListener('click', function () {
          var map = itemMap();
          sheet({ title: 'Bill on WhatsApp (demo)', html: '<p class="label s-demo-note">' + Icon('info', 16) + 'Demo: nothing is sent.</p><div class="s-billprev"><p class="row-title">' + esc(nursery().name) + '</p>' +
            o.lines.map(function (l) { var x = lineInfo(l, map); return '<p class="row-sub">' + l.qty + ' × ' + esc(x.name) + ' · ' + rupee(l.qty * l.price) + '</p>'; }).join('') +
            '<p class="row-title num">Total ' + rupee(tot(o)) + '</p><p class="row-sub">Thank you for shopping with us.</p></div><button class="btn btn--block s-sheet-go" type="button" data-sheet-close>Close</button>' });
        });
      }
      var body =
        '<h2 class="t-display-l s-otitle s-pagetitle">Record a walk-in sale.</h2>' +
        '<p class="label s-youpay">' + ic('chart', 16) + 'Recording walk-in sales makes your insights cover your whole shop, not just app orders.</p>' +
        '<ul class="s-wlist">' + its.map(function (it) {
          return '<li class="s-wrow' + (it.soldOut ? ' is-out' : '') + '"><img class="thumb thumb--lg" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '" loading="lazy"><span class="row-main"><span class="row-title">' + esc(plantName(it)) + '</span><span class="row-sub">' + esc(it.size) + '</span><span class="srow-price num">' + rupee(it.price) + '</span></span>' +
            (it.soldOut ? '<span class="label label--warn">Sold out</span>' :
              '<span class="stepper s-step" data-step="' + it.id + '"><button type="button" data-m="-1" aria-label="One less ' + esc(plantName(it)) + '">' + Icon('minus', 18) + '</button><span class="num" data-q aria-live="polite">0</span><button type="button" data-m="1" aria-label="One more ' + esc(plantName(it)) + '">' + Icon('plus', 18) + '</button></span>') + '</li>';
        }).join('') + '</ul>' +
        '<div class="s-wside"><div class="s-wbill" aria-label="This sale"><h3 class="section-title">This sale</h3><ul class="s-wb-lines" id="wkLines"></ul><p class="s-wb-tot"><span>Total</span><span class="num" id="wkTot2">' + rupee(0) + '</span></p></div>' +
        '<div class="s-payblock"><h3 class="rp-h" id="wkPayL">How did they pay?</h3><div class="chip-row s-payrow" role="radiogroup" aria-labelledby="wkPayL">' +
          '<button class="chip s-paychip" type="button" role="radio" aria-checked="true" data-pay="cash">Cash</button><button class="chip s-paychip" type="button" role="radio" aria-checked="false" data-pay="upi">UPI</button></div></div></div>';
      host.innerHTML = subScreen('scr--walkin', 'today', 'Walk-in sale', body,
        '<button class="btn btn--block btn--split s-big" type="button" id="wkSave" disabled><span class="num" id="wkTot">' + rupee(0) + '</span><span>Save sale' + Icon('check', 20) + '</span></button>');
      var root = host.querySelector('.scr'), saveBtn = root.querySelector('#wkSave');
      function paint() {
        var t = sum(); root.querySelector('#wkTot').textContent = rupee(t.sum); saveBtn.disabled = !t.count;
        root.querySelector('#wkTot2').textContent = rupee(t.sum);
        root.querySelector('#wkLines').innerHTML = its.filter(function (it) { return qty[it.id]; }).map(function (it) {
          return '<li><span>' + qty[it.id] + ' × ' + esc(plantName(it)) + '</span><span class="num">' + rupee(qty[it.id] * it.price) + '</span></li>';
        }).join('') || '<li class="row-sub">Nothing added yet.</li>';
      }
      paint();
      $$('[data-step]', root).forEach(function (s) {
        var id = s.getAttribute('data-step');
        s.addEventListener('click', function (e) {
          var b = e.target.closest('[data-m]'); if (!b) return;
          qty[id] = Math.max(0, Math.min(99, (qty[id] || 0) + (+b.getAttribute('data-m'))));
          s.querySelector('[data-q]').textContent = qty[id]; paint();
        });
      });
      bindRadios(root, 'pay', function (v) { pay = v; });
      saveBtn.addEventListener('click', function () {
        var t = sum(); if (!t.count) return;
        var id = 'WK-' + Date.now().toString(36).toUpperCase();
        var lines = its.filter(function (it) { return qty[it.id]; }).map(function (it) { return { id: it.id, qty: qty[it.id], price: it.price }; });
        saved = { id: id, orderId: id, ref: 'W', n: nid(), source: 'walkin', lines: lines, count: t.count, sub: t.sum, fee: 0, discount: 0, pay: pay, area: null,
          placedAt: new Date().toISOString(), status: 'accepted', step: 3, report: null };
        Bus.addOrder(saved); paintDone();
        var sc = host.querySelector('.scr'); if (sc) { sc.setAttribute('tabindex', '-1'); sc.focus({ preventScroll: true }); }
        notify('Sale saved: ' + rupee(tot(saved)));
      });
    }
  });

  /* ===================== 10. More ===================== */
  var HFROM = ['7:00 am', '8:00 am', '9:00 am', '10:00 am'], HTO = ['6:00 pm', '7:00 pm', '7:30 pm', '8:00 pm', '9:00 pm'];
  function hoursSheet() {
    var h = hours(), st = { from: h.from, to: h.to };
    function sel(id, label, list, cur) {
      return '<label class="field s-fieldrow"><span class="field-label">' + label + '</span><select class="input" id="' + id + '">' + list.map(function (v) { return '<option' + (v === cur ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></label>';
    }
    var sh = sheet({ title: 'Opening hours', html: sel('hrFrom', 'Opens at', HFROM, st.from) + sel('hrTo', 'Closes at', HTO, st.to) + '<button class="btn btn--block s-sheet-go" type="button" id="hrGo">Save hours</button>' });
    sh.el.querySelector('#hrGo').addEventListener('click', function () {
      var f = sh.el.querySelector('#hrFrom').value, t = sh.el.querySelector('#hrTo').value;
      Bus.setShop(nid(), { hours: { from: f, to: t }, open: 'Open till ' + t });
      closeSheet(); notify('Hours saved: ' + f + ' to ' + t + '.');
      var d = Router.screens[Router.current()]; if (d && Router.current() === 'more') { d.render(document.getElementById('screen')); Core.hydrateIcons(document.getElementById('screen')); }
    });
  }
  function helpSheet() {
    sheet({ title: 'Help from Hariyali', html: '<p class="t-body-l">A person at Hariyali answers questions about orders, prices and the app. In the real product this is a call or a WhatsApp chat.</p>' +
      '<p class="label s-demo-note">' + Icon('info', 16) + 'Demo: no call or message is made.</p><button class="btn btn--block s-sheet-go" type="button" data-sheet-close>Done</button>' });
  }
  function resetSheet() {
    var sh = sheet({ title: 'Reset the demo?', html: '<p class="t-body-l">This clears the demo orders, prices and offers in this browser, and starts again from sign in. Both apps are reset.</p>' +
      '<button class="btn btn--block s-sheet-go" type="button" id="rsGo">Reset the demo</button><button class="btn btn--block btn--ghost" type="button" data-sheet-close>Keep going</button>' });
    sh.el.querySelector('#rsGo').addEventListener('click', function () {
      Core.closeSheet(true); Core.reset(); Bus.reset();
      document.documentElement.setAttribute('data-reduce', 'false');
      if (window.Presenter) Presenter.setChapter(1, false);
      checkNew(true); updateBadge(); Router.go('signin', { force: true });
    });
  }
  function payoutRows() {
    var d = new Date(), back = (d.getDay() + 6) % 7 || 7, amts = [8460, 6215, 7380, 5940], out = [];
    for (var i = 0; i < 4; i++) { var m = new Date(d); m.setDate(d.getDate() - back - i * 7); out.push([DAY[m.getDay()] + ' ' + dm(m), amts[i]]); }
    return out;
  }
  Router.register('more', {
    tone: 'light', back: null,
    render: function (host) {
      if (signedInGate(host)) return;
      var n = nursery(), hr = hours();
      var body =
        '<div class="s-profile"><img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + ', demo photo"><div class="row-main"><p class="row-title">' + n.name + '</p><p class="row-sub">' + n.area + ' · demo nursery</p></div></div>' +
        '<ul class="s-links">' +
          '<li><button class="s-link" type="button" id="mrHours">' + Icon('clock', 22) + '<span class="row-main"><span class="row-title">Opening hours</span><span class="row-sub">' + hr.from + ' to ' + hr.to + '</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" data-go="walkin">' + Icon('bag', 22) + '<span class="row-main"><span class="row-title">Record a walk-in sale</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" data-go="model">' + Icon('rupee', 22) + '<span class="row-main"><span class="row-title">How Hariyali earns</span><span class="row-sub">No commission on plant sales (proposed)</span></span>' + Icon('chevron', 18) + '</button></li></ul>' +
        '<div class="section s-sect"><h2 class="section-title">Payouts</h2><div class="s-payout"><p class="s-payout-t">No commission. App sales reach your bank every Monday (proposed).</p>' +
          '<ul class="s-paylist">' + payoutRows().map(function (r) { return '<li><span>' + r[0] + '</span><span class="num">' + rupee(r[1]) + '</span></li>'; }).join('') + '</ul>' +
          '<p class="label s-sample">' + Icon('info', 16) + 'Sample data. Nothing is paid in this demo.</p></div></div>' +
        '<div class="section s-sect"><h2 class="section-title" id="lgL">Language</h2><div class="s-radios" role="radiogroup" aria-labelledby="lgL">' +
          '<button class="s-opt" type="button" role="radio" aria-checked="true"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title">English</span></span></button>' +
          '<button class="s-opt is-soon" type="button" role="radio" aria-checked="false" aria-disabled="true"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title" lang="kn">ಕನ್ನಡ · Kannada</span><span class="row-sub">Coming. Needs a native speaker\'s check first.</span></span></button>' +
          '<button class="s-opt is-soon" type="button" role="radio" aria-checked="false" aria-disabled="true"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title" lang="hi">हिन्दी · Hindi</span><span class="row-sub">Coming. Needs a native speaker\'s check first.</span></span></button></div></div>' +
        '<ul class="s-links s-links--end">' +
          '<li><button class="s-link" type="button" id="mrHelp">' + Icon('chat', 22) + '<span class="row-main"><span class="row-title">Help</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><a class="s-link" href="index.html" target="_blank" rel="noopener">' + Icon('user', 22) + '<span class="row-main"><span class="row-title">Open the buyer app</span><span class="row-sub">Opens in a new tab. Place an order to see it here.</span></span>' + ic('out', 18) + '</a></li>' +
          '<li><button class="s-link" type="button" data-go="credits">' + Icon('info', 22) + '<span class="row-main"><span class="row-title">About this demo and credits</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" id="mrReset">' + Icon('refresh', 22) + '<span class="row-main"><span class="row-title">Reset the demo</span></span></button></li></ul>';
      host.innerHTML = tabScreen('scr--more', 'more', 'More', 'Your shop, payouts and help.', body);
      var root = host.querySelector('.scr');
      root.querySelector('#mrHours').addEventListener('click', hoursSheet);
      root.querySelector('#mrHelp').addEventListener('click', helpSheet);
      root.querySelector('#mrReset').addEventListener('click', resetSheet);
    }
  });

  /* ===================== 11. How Hariyali earns ===================== */
  Router.register('model', {
    tone: 'light', back: 'more',
    render: function (host) {
      if (signedInGate(host)) return;
      var body =
        '<h2 class="t-display-xl s-model-h">No commission on plant sales.</h2>' +
        '<p class="t-body-l s-lede">Hariyali recommends. The nursery decides. Everything below is proposed, to be tested with the first 3 to 5 nurseries.</p>' +
        '<div class="section s-sect"><h2 class="section-title">Free for every nursery</h2><ul class="s-yes">' +
          ['Your own shop, prices and stock', 'Orders from buyers nearby', 'Walk-in sale records', 'Your delivery rule and your offers'].map(function (t) { return '<li>' + Icon('check', 20) + '<span>' + t + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="section s-sect"><h2 class="section-title">Nurseries may pay for</h2><ul class="s-paidlist">' +
          '<li><p class="row-title">Insights <span class="label">Proposed ₹499 a month, price to be tested</span></p><p class="row-sub">What buyers nearby look for, a season preview, a stock planner, your prices against the area.</p></li>' +
          '<li><p class="row-title">Featured placement <span class="label">Proposed ₹299 for 7 days</span></p><p class="row-sub">Your shop at the top of the buyer list. Nothing is charged in this demo.</p></li></ul></div>' +
        '<div class="section s-sect"><h2 class="section-title">What Hariyali does not do</h2><ul class="s-yes s-no">' +
          ['Take a cut of your plant price', 'Set your prices or your delivery fee', 'Deliver your plants for you'].map(function (t) { return '<li>' + Icon('cross', 20) + '<span>' + t + '</span></li>'; }).join('') + '</ul></div>' +
        '<p class="label s-sample">' + Icon('info', 16) + 'Proposed, not final. Numbers are for testing.</p>';
      host.innerHTML = subScreen('scr--model', 'more', 'How Hariyali earns', body, '<button class="btn btn--block" type="button" data-go="insights">See Insights</button>');
    }
  });

  /* ===================== 12. Credits ===================== */
  Router.register('credits', {
    tone: 'light', back: 'more',
    render: function (host) {
      host.innerHTML = subScreen('scr--credits', 'more', 'About this demo',
        '<h2 class="t-display-l s-otitle s-pagetitle">This is a demo.</h2>' +
        '<ul class="about-light">' +
          '<li><span data-icon="leaf" data-size="20"></span><span>Hasiru Thota Nursery and everything about it are fictional.</span></li>' +
          '<li><span data-icon="info" data-size="20"></span><span>Orders, numbers and payouts are sample data, plus what you do in this demo. No money, SMS, call or WhatsApp message is sent.</span></li>' +
          '<li><span data-icon="camera" data-size="20"></span><span>Nursery photos are of real nurseries, used for illustration. They are not Hariyali partners.</span></li>' +
          '<li><span data-icon="rupee" data-size="20"></span><span>Prices for Hariyali\'s own plans are proposed and to be tested.</span></li></ul>' +
        '<div class="section"><h2 class="section-title">Photo credits</h2><ul class="credits">' +
          D.credits.map(function (c) {
            return '<li><p class="row-title">' + c.title + '</p><p class="row-sub">By ' + c.author + '. ' + (c.licenseUrl ? '<a href="' + c.licenseUrl + '" target="_blank" rel="noopener">' + c.license + '</a>' : c.license) + '. <a href="' + c.source + '" target="_blank" rel="noopener">Source</a>' + (c.mod ? '. ' + c.mod.charAt(0).toUpperCase() + c.mod.slice(1) + '.' : '.') + '</p>' + (c.note ? '<p class="row-sub">' + c.note + '</p>' : '') + '</li>';
          }).join('') + '</ul></div>' +
        '<div class="section"><h2 class="section-title">Fonts</h2><ul class="credits">' + D.fonts.map(function (f) { return '<li><p class="row-title">' + f[0] + '</p><p class="row-sub">' + f[1] + '. Self-hosted.</p></li>'; }).join('') + '</ul></div>',
        '<button class="btn btn--block" type="button" data-go="today">Back to today</button>');
    }
  });
})();
