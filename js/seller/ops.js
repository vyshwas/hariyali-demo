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
      var units = o.units != null ? +o.units : b.units;
      out.push({ id: b.id, nursery: b.nursery, plant: b.plant, kind: b.kind, size: b.size, pot: b.pot,
        price: o.price != null ? o.price : b.price,
        best: o.best != null ? !!o.best : (o.bestseller != null ? !!o.bestseller : b.best),
        soldOut: units === 0 || (o.soldOut != null ? !!o.soldOut : b.soldOut), units: units, photo: o.photo || null, added: !!o.added });
    });
    Object.keys(sh.items || {}).forEach(function (id) {
      var o = sh.items[id];
      if (!o.added || seen[id] || !D.plants[o.plant]) return;
      var u = o.units != null ? +o.units : 10;
      out.push({ id: id, nursery: n.id, plant: o.plant, kind: D.plants[o.plant].kind || 'plant', size: o.size, pot: o.pot, price: o.price, best: !!(o.best || o.bestseller), soldOut: u === 0 || !!o.soldOut, units: u, photo: o.photo || null, added: true });
    });
    return out;
  }
  function itemMap() { var m = {}; items().forEach(function (it) { m[it.id] = it; }); return m; }
  function plantName(it) { return D.plants[it.plant].name; }
  function plantPhoto(it) { return it.photo || D.plants[it.plant].photo; }
  function unitsText(it) { return it.soldOut ? 'Sold out' : plural(it.units, 'unit', 'units') + ' in stock'; }
  /* Take units out of stock for a sale (app order accepted, or walk-in). At 0 the item shows as sold out to buyers. */
  function takeStock(lines) {
    var map = itemMap(), gone = [];
    (lines || []).forEach(function (l) {
      var it = map[l.id]; if (!it || it.units == null) return;
      var left = Math.max(0, it.units - (l.qty || 0));
      Bus.setItem(nid(), it.id, left === 0 ? { units: 0, soldOut: true } : { units: left });
      if (left === 0) gone.push(plantName(it));
    });
    return gone;
  }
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
    return { name: it ? plantName(it) : 'Item', size: it ? it.size : '', pot: it ? it.pot : '', photo: it ? plantPhoto(it) : nursery().photo, qty: l.qty, price: l.price != null ? l.price : (it ? it.price : 0) };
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
    document.title = (n ? '(' + n + ') ' : '') + 'Hariyali for nurseries';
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
        '<button class="btn btn--block s-sheet-go" type="button" data-sheet-close>' + Icon('phone', 20) + 'Call ' + esc((o.buyer && o.buyer.name) || 'the buyer') + '</button>' });
  }

  function declineSheet(id) {
    var reason = 'stock';
    var R = [{ v: 'stock', t: 'Out of stock' }, { v: 'today', t: 'Can\'t deliver today' }, { v: 'closing', t: 'Shop is closing' }];
    var names = { stock: 'Out of stock', today: 'Can\'t deliver today', closing: 'Shop is closing' };
    var sh = sheet({ title: 'Why can\'t you take it?',
      html: '<p class="row-sub s-sheet-lede" id="dcLabel">Pick one. The buyer is told, and the refund starts by itself.</p>' + radios('reason', R, reason, 'dcLabel') +
        '<button class="btn btn--block s-sheet-go" type="button" id="dcGo">Tell the buyer</button>' });
    bindRadios(sh.el, 'reason', function (v) { reason = v; });
    sh.el.querySelector('#dcGo').addEventListener('click', function () {
      Bus.updateOrder(id, { status: 'rejected', reason: names[reason], rejectReason: names[reason], rejectedAt: new Date().toISOString() });
      closeSheet(); notify('Order declined. The buyer is told.');
      if (Router.current() === 'order') Router.go('orders');
    });
  }

  function acceptOrder(id) {
    var o = Bus.order(id);
    Bus.updateOrder(id, { status: 'accepted', step: 0, acceptedAt: new Date().toISOString() });
    var gone = o ? takeStock(o.lines) : [];
    notify('Order accepted. Start packing.' + (gone.length ? ' ' + gone.join(', ') + ' is now sold out.' : ''));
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
          '<p class="t-body-l s-signin-lede">Take orders, set your own prices and see what sells. No commission on plant sales.</p>' +
          '<div class="s-who"><img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + '"><div class="row-main"><p class="row-title">' + n.name + '</p><p class="row-sub">' + n.area + '</p></div></div>' +
          '<div class="s-form"><label class="field"><span class="field-label">Mobile number</span><input class="input" id="siPhone" type="text" inputmode="numeric" value="+91 00000 00000" autocomplete="off"></label>' +
          '<label class="field"><span class="field-label">One-time code</span><input class="input" id="siOtp" type="text" inputmode="numeric" value="123456" autocomplete="off"></label>' +
          '</div>' +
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
      '<button class="s-alert-open" type="button" data-order="' + o.id + '">See the whole order' + Icon('chevron', 16) + '</button></article>';
  }
  function attention(todayOrders) {
    var rows = [], map = itemMap();
    salesOrders().filter(function (o) { return o.report && !o.report.reply; }).forEach(function (o) {
      rows.push('<button class="s-att" type="button" data-order="' + o.id + '"><span class="s-att-ic s-att-ic--warn">' + Icon('chat', 20) + '</span>' +
        '<span class="row-main"><span class="row-title">A buyer reported a problem</span><span class="row-sub">' + esc(o.report.items.join(', ')) + ' · ' + esc(o.report.issue) + '. Reply now.</span></span>' + Icon('chevron', 18) + '</button>');
    });
    var out = items().filter(function (it) { return it.soldOut; });
    if (out.length) rows.push('<button class="s-att" type="button" data-go="shop"><span class="s-att-ic">' + Icon('leaf', 20) + '</span>' +
      '<span class="row-main"><span class="row-title">' + plural(out.length, 'item is', 'items are') + ' sold out</span><span class="row-sub">' + esc(out.map(plantName).join(', ')) + '. Back in stock? Update the count.</span></span>' + Icon('chevron', 18) + '</button>');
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
      '<p class="label s-sample">' + Icon('info', 16) + 'Sample data, plus the orders you take here.</p></div>';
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
  /* The owner's own photos. Each upload replaces the catalogue photo buyers see for that item. */
  function updatePhotos() {
    var its = items(), pick = null;
    var sh = sheet({ title: 'Your photos',
      html: '<p class="t-body-l">Photograph what you have on the bench today. Buyers see your photo instead of a catalogue one.</p>' +
        '<input class="sr-only" id="phFile" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">' +
        '<ul class="s-phlist">' + its.map(function (it) {
          return '<li class="s-phrow"><img class="thumb thumb--lg" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '" data-phimg="' + it.id + '">' +
            '<span class="row-main"><span class="row-title">' + esc(plantName(it)) + '</span><span class="row-sub">' + esc(it.size) + ' · <span data-phst="' + it.id + '">' + (it.photo ? 'Your photo' : 'Catalogue photo') + '</span></span></span>' +
            '<button class="btn btn--small btn--ghost" type="button" data-phup="' + it.id + '">' + Icon('camera', 16) + 'Upload</button></li>';
        }).join('') + '</ul>' +
        '<button class="btn btn--block s-sheet-go" type="button" data-sheet-close>Done</button>' });
    var el = sh.el;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-phup]'); if (!b) return;
      pick = b.getAttribute('data-phup'); el.querySelector('#phFile').value = ''; el.querySelector('#phFile').click();
    });
    el.querySelector('#phFile').addEventListener('change', function (e) {
      var id = pick;
      Core.readPhoto(e.target.files && e.target.files[0], 480).then(function (src) {
        if (!src || !id) { if (id) notify('That file is not a photo we can read.'); return; }
        var d = new Date();
        if (Bus.setItem(nid(), id, { photo: src }) === false) { notify('No space left for more photos in this browser. Start over in More to clear old ones.'); return; }
        Bus.setShop(nid(), { photoDate: dm(d) });
        var im = el.querySelector('[data-phimg="' + id + '"]'); if (im) im.src = src;
        var stt = el.querySelector('[data-phst="' + id + '"]'); if (stt) stt.textContent = 'Your photo';
        notify('Photo saved. Buyers see it now.');
      });
    });
    return sh;
  }
  /* Quick refresh: the owner confirms today's bench matches the photos (sets the date buyers see). */
  function markPhotosToday() { var d = new Date(); Bus.setShop(nid(), { photoDate: dm(d) }); notify('Photos marked as of today, ' + dm(d) + '.'); }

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
    var map = itemMap(), l = lineInfo(o.lines[0], map), shot = '';
    var sh = sheet({ title: 'Photo before it ships',
      html: '<p class="t-body-l">Take a photo of the packed order. The buyer sees it before it arrives, and it helps if they report a problem later.</p>' +
        '<input class="sr-only" id="pkFile" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">' +
        '<div class="rp-ph s-packph" id="pkPrev" hidden><img class="s-packimg" id="pkImg" src="" alt="Your photo of the packed order"></div>' +
        '<button class="btn btn--block s-sheet-go" type="button" id="pkPhoto">' + Icon('camera', 20) + '<span id="pkPhotoL">Take a photo</span></button>' +
        '<button class="btn btn--block btn--leaf" type="button" id="pkSend" hidden>Send photo and mark packed</button>' +
        '<button class="link-btn s-pk-sample" type="button" id="pkSample">No camera here? Use the catalogue photo</button>' +
        '<button class="btn btn--block btn--ghost" type="button" id="pkSkip">Mark packed without a photo</button>' });
    function go(photo) {
      Bus.updateOrder(o.id, { step: 1, packPhoto: photo, packedAt: new Date().toISOString() });
      if (!Bus.saved() && photo) { Bus.updateOrder(o.id, { step: 1, packPhoto: true, packedAt: new Date().toISOString() }); }
      closeSheet(); notify(photo ? 'Packed. The buyer can see your photo.' : 'Packed. Next: send it out.');
    }
    function show(src) {
      if (!src) { notify('That file is not a photo we can read.'); return; }
      shot = src; sh.el.querySelector('#pkImg').src = src; sh.el.querySelector('#pkPrev').hidden = false;
      sh.el.querySelector('#pkSend').hidden = false; sh.el.querySelector('#pkPhotoL').textContent = 'Take another photo';
      sh.el.querySelector('#pkSend').focus();
    }
    sh.el.querySelector('#pkPhoto').addEventListener('click', function () { sh.el.querySelector('#pkFile').click(); });
    sh.el.querySelector('#pkFile').addEventListener('change', function (e) { Core.readPhoto(e.target.files && e.target.files[0], 560).then(show); });
    sh.el.querySelector('#pkSample').addEventListener('click', function () { show(l.photo); });
    sh.el.querySelector('#pkSend').addEventListener('click', function () { go(shot || true); });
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
    notify(kind === 'replace' ? 'You are sending a replacement. The buyer is told.' : (kind === 'refund' ? 'Refund started. The buyer is told.' : 'Marked: you will call the buyer.'));
    if (kind === 'call') callSheet(o);
  }
  var REPLIES = { replace: 'You are sending a replacement.', refund: 'You started a refund.', call: 'You are calling the buyer.' };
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
          (o.buyer && o.buyer.name ? '<li>' + Icon('user', 20) + '<span><b>' + esc(o.buyer.name) + '</b><span class="row-sub">' + esc(o.buyer.phone || '') + ' · number hidden, calls go through Hariyali</span></span></li>' : '') +
          '<li>' + Icon('pin', 20) + '<span><b>' + esc(o.area || 'Nearby') + '</b><span class="row-sub">' + buyerKm(o) + ' km from your nursery. ' + (o.buyer && o.buyer.address ? esc(o.buyer.address) : 'The full address shows when you send it out.') + '</span></span></li>' +
          '<li>' + Icon('wallet', 20) + '<span><b>' + payText(o) + '</b><span class="row-sub">' + (o.pay === 'cod' ? 'Collect ' + rupee(tot(o)) + ' when you hand over the plants.' : 'Nothing to collect.') + '</span></span></li>' +
          (o.deliveredBy ? '<li>' + Icon('truck', 20) + '<span><b>' + (o.deliveredBy === 'courier' ? 'A local courier delivers' : 'Your own staff deliver') + '</b></span></li>' : '') +
          (o.packPhoto ? '<li class="s-packli">' + (typeof o.packPhoto === 'string' ? '<img class="thumb thumb--lg" src="' + o.packPhoto + '" alt="Your photo of the packed order">' : Icon('camera', 20)) + '<span><b>Photo sent to the buyer</b><span class="row-sub">Kept in case of a problem report.</span></span></li>' : '') +
          (o.status === 'rejected' ? '<li>' + Icon('cross', 20) + '<span><b>You declined: ' + esc(o.reason || 'no reason given') + '</b><span class="row-sub">The buyer\'s refund started.</span></span></li>' : '') +
          '</ul><button class="btn btn--ghost btn--small s-callbtn" type="button" id="odCall">' + Icon('phone', 18) + 'Call the buyer through Hariyali</button></div>';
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
          '</div></div>';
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
      on('#odDone', function () { Bus.updateOrder(o.id, { step: 3, deliveredAt: new Date().toISOString() }); notify(o.pay === 'cod' ? 'Delivered. Cash collected.' : 'Delivered. Well done.'); });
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
        '<div class="s-photos' + (age > 7 ? ' is-old' : '') + '">' + Icon('camera', 24) + '<div class="row-main"><p class="row-title">Your photos · updated ' + esc(photoDate()) + '</p>' +
          '<p class="row-sub">' + its.filter(function (x) { return x.photo; }).length + ' of ' + its.length + ' items use your own photo. ' + (age > 7 ? age + ' days old.' : '') + '</p></div>' +
          '<div class="s-photos-acts"><button class="btn btn--small" type="button" id="shUpload">' + Icon('camera', 16) + 'Upload photos</button>' +
          '<button class="link-btn" type="button" id="shPhotos">Still the same today</button></div></div>' +
        '<ul class="s-links">' +
          '<li><button class="s-link" type="button" data-go="delivery">' + Icon('truck', 22) + '<span class="row-main"><span class="row-title">Your delivery rule</span><span class="row-sub">' + esc(ruleSentence(ruleOf())) + '</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" data-go="promos">' + ic('tag', 22) + '<span class="row-main"><span class="row-title">Your offers</span><span class="row-sub">' + (promos ? plural(promos, 'offer is', 'offers are') + ' on' : 'No offer is on') + '</span></span>' + Icon('chevron', 18) + '</button></li></ul>' +
        '<div class="section s-sect"><h2 class="section-title">Your stock · ' + its.length + ' items · ' + its.reduce(function (a, x) { return a + (x.soldOut ? 0 : x.units); }, 0) + ' units</h2><ul class="s-plants">' + its.map(function (it) {
          return '<li class="srow' + (it.soldOut ? ' is-out' : '') + '"><button class="srow-main" type="button" data-item="' + it.id + '" data-fk="it-' + it.id + '">' +
            '<img class="thumb thumb--lg" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '" loading="lazy"><span class="row-main">' +
            (it.best ? '<span class="mrow-best">' + Icon('star', 14) + 'Bestseller</span>' : '') +
            '<span class="row-title">' + esc(plantName(it)) + '</span><span class="row-sub">' + esc(it.size) + ' · ' + esc(it.pot) + '</span><span class="srow-price num">' + rupee(it.price) + '</span></span></button>' +
            '<span class="srow-sw">' + sw('st-' + it.id, !it.soldOut, 'In stock: ' + esc(plantName(it)) + ', ' + esc(it.size), 'st-' + it.id) + '<span class="srow-swl">' + (it.soldOut ? 'Sold out' : 'In stock') + '</span>' +
            '<span class="srow-units num' + (!it.soldOut && it.units <= 5 ? ' is-low' : '') + '">' + (it.soldOut ? '0 units' : plural(it.units, 'unit', 'units')) + '</span></span></li>';
        }).join('') + '</ul></div>' +
        '<a class="s-ext" href="index.html#shop" target="_blank" rel="noopener">' + ic('out', 18) + 'See my shop as buyers see it</a>';
      host.innerHTML = tabScreen('scr--shop', 'shop', 'Your shop', 'This is what buyers see. Your prices, your stock.', body,
        '<button class="btn btn--block" type="button" id="shAdd">' + Icon('plus', 20) + 'Add an item</button>');
      var root = host.querySelector('.scr');
      root.querySelector('#shPhotos').addEventListener('click', markPhotosToday);
      root.querySelector('#shUpload').addEventListener('click', updatePhotos);
      root.querySelector('#shAdd').addEventListener('click', addPlantSheet);
      $$('.srow-sw .switch', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.id.slice(3), now = swOn(b);   /* now = in stock; flip it */
          var cur = itemMap()[id], patch = { soldOut: now };
          if (!now && cur && !cur.units) patch.units = 10;
          Bus.setItem(nid(), id, patch);
          notify(now ? 'Marked sold out. Buyers can\'t add it.' : 'Back in stock' + (patch.units ? ' with 10 units. Change the count on the item.' : '. Buyers can add it.'));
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
    var sh = sheet({ title: 'Add an item',
      html: '<h3 class="rp-h" id="apPlant">What are you adding?</h3>' +
        '<div class="s-radios" role="radiogroup" aria-labelledby="apPlant">' + Object.keys(D.plants).map(function (k) {
          var p = D.plants[k];
          return '<button class="s-opt" type="button" role="radio" aria-checked="false" data-plant="' + k + '"><span class="s-radio" aria-hidden="true"></span><img class="thumb" src="' + p.photo + '" alt="' + esc(p.name) + '"><span class="row-main"><span class="row-title">' + esc(p.name) + '</span></span></button>';
        }).join('') + '</div>' +
        '<h3 class="rp-h" id="apSize">Size</h3><div class="chip-row" role="radiogroup" aria-labelledby="apSize">' + SIZES.map(function (v, i) { return '<button class="chip" type="button" role="radio" aria-checked="' + (i === 0) + '" data-size="' + v + '">' + v + '</button>'; }).join('') + '</div>' +
        '<h3 class="rp-h" id="apPot">Pot</h3><div class="chip-row" role="radiogroup" aria-labelledby="apPot">' + POTS.map(function (v, i) { return '<button class="chip" type="button" role="radio" aria-checked="' + (i === 0) + '" data-pot="' + v + '">' + v + '</button>'; }).join('') + '</div>' +
        '<label class="field s-pricefield"><span class="field-label">Price (₹)</span><input class="input s-input-big num" id="apPrice" type="text" inputmode="numeric" autocomplete="off" placeholder="For example 349"></label>' +
        '<button class="btn btn--block s-sheet-go" type="button" id="apGo" disabled>Add to my shop</button><p class="label rp-hint" id="apHint" aria-live="polite">Choose an item and set a price.</p>' });
    var el = sh.el;
    function check() { var ok = st.plant && +st.price >= 1; el.querySelector('#apGo').disabled = !ok; el.querySelector('#apHint').hidden = !!ok; }
    bindRadios(el, 'plant', function (v) { st.plant = v; check(); });
    bindRadios(el, 'size', function (v) { st.size = v; });
    bindRadios(el, 'pot', function (v) { st.pot = v; });
    el.querySelector('#apPrice').addEventListener('input', function (e) { st.price = digits(e.target.value).slice(0, 5); e.target.value = st.price; check(); });
    el.querySelector('#apGo').addEventListener('click', function () {
      var k = 1, cur = shop().items || {};
      while (cur[nid() + '-x' + k]) k++;
      Bus.setItem(nid(), nid() + '-x' + k, { added: true, plant: st.plant, size: st.size, pot: st.pot, price: +st.price, units: 10, soldOut: false, best: false, bestseller: false });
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
      var st = { price: it.price, soldOut: it.soldOut, best: it.best, units: it.units || 0, photo: it.photo || null };
      var body =
        '<div class="s-itemhead"><img class="s-itemph" id="itPh" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '"><div><h2 class="t-display-l s-otitle">' + esc(plantName(it)) + '</h2><p class="row-sub">' + esc(it.size) + ' · ' + esc(it.pot) + '</p>' +
          '<input class="sr-only" id="itFile" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">' +
          '<button class="btn btn--small btn--ghost s-itemup" type="button" id="itUp">' + Icon('camera', 16) + (it.photo ? 'Change photo' : 'Upload your photo') + '</button></div></div>' +
        '<div class="section s-sect"><h2 class="section-title" id="itUnitsL">Units in stock</h2><div class="s-price">' +
          '<button class="icon-btn s-pm" type="button" id="itUMinus" aria-label="One unit less">' + Icon('minus', 24) + '</button>' +
          '<label class="s-price-in"><span class="sr-only">Units in stock</span><input class="input s-input-big num" id="itUnits" type="text" inputmode="numeric" autocomplete="off" value="' + st.units + '"></label>' +
          '<button class="icon-btn s-pm" type="button" id="itUPlus" aria-label="One unit more">' + Icon('plus', 24) + '</button></div>' +
          '<p class="row-sub" id="itUHint" aria-live="polite"></p></div>' +
        '<div class="section s-sect"><h2 class="section-title" id="itPriceL">Price</h2><div class="s-price">' +
          '<button class="icon-btn s-pm" type="button" id="itMinus" aria-label="Lower the price by 10 rupees">' + Icon('minus', 24) + '</button>' +
          '<label class="s-price-in"><span class="sr-only">Price in rupees</span><span class="s-rs" aria-hidden="true">₹</span><input class="input s-input-big num" id="itPrice" type="text" inputmode="numeric" autocomplete="off" value="' + st.price + '"></label>' +
          '<button class="icon-btn s-pm" type="button" id="itPlus" aria-label="Raise the price by 10 rupees">' + Icon('plus', 24) + '</button></div>' +
          '<p class="row-sub" id="itHint" aria-live="polite">Buyers will see ' + rupee(st.price) + '.</p></div>' +
        '<ul class="s-toggles"><li class="row"><div class="row-main"><p class="row-title">In stock</p><p class="row-sub">Off means buyers see "Sold out". At 0 units it switches off by itself.</p></div>' + sw('itStock', !st.soldOut, 'In stock') + '</li>' +
          '<li class="row"><div class="row-main"><p class="row-title">Bestseller tag</p><p class="row-sub">Shows a star tag on this plant.</p></div>' + sw('itBest', st.best, 'Bestseller tag') + '</li></ul>';
      host.innerHTML = subScreen('scr--item', 'shop', 'Edit item', body,
        '<button class="btn btn--block s-big" type="button" id="itSave">Save changes</button>');
      var root = host.querySelector('.scr'), inp = root.querySelector('#itPrice'), hint = root.querySelector('#itHint'), save = root.querySelector('#itSave');
      function valid() { return +st.price >= 1 && +st.price <= 99999; }
      function paint() { hint.textContent = valid() ? 'Buyers will see ' + rupee(st.price) + '.' : 'Enter a price from ₹1 to ₹99,999.'; save.disabled = !valid(); }
      inp.addEventListener('input', function () { st.price = digits(inp.value).slice(0, 5); inp.value = st.price; paint(); });
      root.querySelector('#itMinus').addEventListener('click', function () { st.price = Math.max(1, (+st.price || 0) - 10); inp.value = st.price; paint(); });
      root.querySelector('#itPlus').addEventListener('click', function () { st.price = Math.min(99999, (+st.price || 0) + 10); inp.value = st.price; paint(); });
      var uIn = root.querySelector('#itUnits'), uHint = root.querySelector('#itUHint');
      function paintU() { uIn.value = st.units; uHint.textContent = st.units ? 'Buyers can order up to ' + st.units + '.' + (st.units <= 5 ? ' They see "Only ' + st.units + ' left".' : '') : 'At 0, buyers see "Sold out".'; }
      paintU();
      uIn.addEventListener('input', function () { st.units = Math.min(9999, +digits(uIn.value).slice(0, 4) || 0); paintU(); });
      root.querySelector('#itUMinus').addEventListener('click', function () { st.units = Math.max(0, st.units - 1); paintU(); });
      root.querySelector('#itUPlus').addEventListener('click', function () { st.units = Math.min(9999, st.units + 1); paintU(); });
      root.querySelector('#itUp').addEventListener('click', function () { root.querySelector('#itFile').click(); });
      root.querySelector('#itFile').addEventListener('change', function (e) {
        Core.readPhoto(e.target.files && e.target.files[0], 480).then(function (src) {
          if (!src) { notify('That file is not a photo we can read.'); return; }
          st.photo = src; root.querySelector('#itPh').src = src; notify('Photo ready. Save to show it to buyers.');
        });
      });
      var sStock = root.querySelector('#itStock'), sBest = root.querySelector('#itBest');
      sStock.addEventListener('click', function () { st.soldOut = swOn(sStock); setSw(sStock, !swOn(sStock)); });
      sBest.addEventListener('click', function () { st.best = !swOn(sBest); setSw(sBest, st.best); });
      save.addEventListener('click', function () {
        if (!valid()) return;
        var patch = { price: +st.price, soldOut: st.soldOut || st.units === 0, best: st.best, bestseller: st.best, units: st.units };
        if (st.photo && st.photo !== it.photo) patch.photo = st.photo;
        if (Bus.setItem(nid(), it.id, patch) === false) { notify('Could not save: no space left in this browser. Try without the photo.'); return; }
        if (patch.photo) Bus.setShop(nid(), { photoDate: dm(new Date()) });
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
        '<div id="dlMaxWrap">' + field('dlMax', 'Farthest you deliver (km)', st.maxKm, [2, 3, 5, 8], 'dlMaxHint') + '<p class="row-sub" id="dlMaxHint">Buyers farther than this don\'t see your shop. Deliver 5 km or more and buyers outside their distance filter still see you.</p></div>';
      host.innerHTML = subScreen('scr--delivery', 'shop', 'Delivery', body, '<button class="btn btn--block s-big" type="button" id="dlSave">Save my delivery rule</button>');
      var root = host.querySelector('.scr');
      function rule() {
        var o = st.kind === 'flat' ? { type: 'flat', fee: +st.fee } : { type: 'threshold', min: +st.min, radius: +st.radius, fee: +st.fee };
        if (+st.maxKm) o.maxKm = +st.maxKm;
        return o;
      }
      function err() {
        if (!(+st.fee >= 0 && String(st.fee) !== '')) return 'Enter a delivery fee. Use 0 for free.';
        if (!(+st.maxKm >= 1)) return 'Enter how far you deliver, at least 1 km.';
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
        '<p class="s-price-prop num">₹299 <span class="row-sub">for 7 days</span></p><p class="row-sub">Nothing is charged yet. Payment starts once the first nurseries agree the price.</p>' +
        '<button class="btn btn--block s-sheet-go" type="button" id="ftGo">Book 7 days</button>' });
    sh.el.querySelector('#ftGo').addEventListener('click', function () { S.featured = true; Core.save(); closeSheet(); notify('Your shop is featured for 7 days.'); refreshNow(); });
  }
  /* Ready-made offers for the coming season. Hariyali drafts them; the nursery reviews and starts them. */
  var SEASONS = [
    { id: 'xmas', name: 'Christmas', from: [11, 18], why: 'Peace lilies and aglaonema are bought as gifts this week.', title: 'Christmas: 10% off above ₹600', kind: 'percent', value: 10, min: 600, plants: ['peacelily', 'aglaonema'] },
    { id: 'newyear', name: 'New Year', from: [11, 28], why: 'People refresh their homes for the new year.', title: 'New Year: free delivery above ₹800', kind: 'freeDelivery', value: 0, min: 800, plants: null },
    { id: 'sankranti', name: 'Sankranti', from: [0, 10], why: 'Homes are cleaned and decorated for the festival.', title: 'Sankranti: ₹75 off above ₹750', kind: 'flat', value: 75, min: 750, plants: null },
    { id: 'valentine', name: 'Valentine\'s Day', from: [1, 7], why: 'A flowering plant is a gift that lasts.', title: 'Valentine\'s: 15% off flowering plants', kind: 'percent', value: 15, min: 300, plants: ['peacelily'] },
    { id: 'summer', name: 'Summer', from: [2, 15], why: 'Hot months: buyers look for plants that need little water.', title: 'Summer: 10% off easy-care plants', kind: 'percent', value: 10, min: 400, plants: ['snake', 'zz'] }
  ];
  /* Days until a season starts; a season that started up to a week ago counts as on now. */
  function daysTo(md) {
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var d = new Date(now.getFullYear(), md[0], md[1]);
    if ((d - today) / 86400000 < -7) d.setFullYear(d.getFullYear() + 1);
    return Math.round((d - today) / 86400000);
  }
  function seasonItems(x) { return x.plants ? items().filter(function (it) { return x.plants.indexOf(it.plant) >= 0; }).map(function (it) { return it.id; }) : null; }
  function seasonCards() {
    var have = (shop().promos || []).map(function (p) { return p.id; });
    var list = SEASONS.map(function (x) { return { x: x, d: daysTo(x.from) }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
    return '<div class="section s-sect"><h2 class="section-title">Ready-made for the season</h2><p class="row-sub s-lede">Hariyali sets these up from what sells nearby. Review one, then start it.</p>' +
      '<ul class="s-seasons">' + list.map(function (r) {
        var x = r.x, on = have.indexOf('pr-season-' + x.id) >= 0, ids = seasonItems(x);
        return '<li class="s-season"><p class="s-season-when">' + (r.d <= 0 ? 'On now' : 'In ' + plural(r.d, 'day', 'days')) + ' · ' + x.name + '</p>' +
          '<p class="s-season-t">' + esc(x.title) + '</p><p class="row-sub">' + esc(x.why) + (ids ? ' On ' + plural(ids.length, 'item', 'items') + ' in your shop.' : ' On everything in your shop.') + '</p>' +
          (on ? '<p class="label label--leaf">' + Icon('check', 16) + 'Set up</p>' :
            '<button class="btn btn--small" type="button" data-season="' + x.id + '">Set it up' + Icon('arrow-right', 16) + '</button>') + '</li>';
      }).join('') + '</ul></div>';
  }
  function useSeason(id) {
    var x = SEASONS.filter(function (y) { return y.id === id; })[0]; if (!x) return;
    var ids = seasonItems(x);
    S.promoDraft = { seasonId: 'pr-season-' + x.id, title: x.title, kind: x.kind, value: x.value, min: x.min, items: ids && ids.length ? ids : null };
    Core.save(); Router.go('promo');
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
            '<span class="row-sub">' + (p.items && p.items.length ? 'Only on ' + plural(p.items.length, 'item', 'items') : 'On everything in your shop') + ' · ' + (p.active === false ? 'Off' : 'On, buyers see it') + '</span></button>' +
            sw('pw-' + esc(p.id), p.active !== false, 'Offer on: ' + esc(p.title), 'pw-' + esc(p.id)) + '</li>';
        }).join('') + '</ul>' : '<div class="empty s-empty"><h2 class="t-title">No offers yet.</h2><p class="muted">An offer can bring buyers who are deciding between nurseries.</p></div>') +
        seasonCards() +
        '<div class="s-paid"><p class="label">' + Icon('star', 16) + 'Paid option</p><h3 class="s-paid-t">Feature my shop at the top of the list for 7 days: ₹299</h3>' +
          '<p class="row-sub">Hariyali helps you put it up when buyers are looking, like before a festival.</p>' +
          (S.featured ? '<p class="label label--leaf s-replied">' + Icon('check', 16) + 'Booked for 7 days</p>' : '<button class="btn btn--ghost btn--small" type="button" id="prFeat">See how it works</button>') + '</div>';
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
        if (p) { S.promoId = p.getAttribute('data-promo'); Core.save(); Router.go('promo'); return; }
        var se = e.target.closest('[data-season]');
        if (se) useSeason(se.getAttribute('data-season'));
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
        '<div class="s-prev" aria-label="What buyers will see"><div class="ncard-media s-prev-media"><img class="' + n.crop + '" src="' + n.photo + '" alt="' + esc(n.name) + '"><div class="ncard-shade"></div><p class="ncard-offer" id="pmPrev"></p></div>' +
          '<p class="label s-prev-l">' + Icon('eye', 16) + 'This is the badge buyers see on your shop card</p></div>' +
        '<h3 class="rp-h" id="pmKindL">What kind of offer?</h3>' + radios('kind', KINDS, st.kind, 'pmKindL') +
        '<div id="pmValWrap" class="s-fieldrow"><label class="field"><span class="field-label" id="pmValL">Percent off</span><input class="input s-input-big num" id="pmVal" type="text" inputmode="numeric" autocomplete="off" value="' + st.value + '"></label></div>' +
        '<div class="s-fieldrow"><label class="field"><span class="field-label">When the basket is above (₹)</span><input class="input s-input-big num" id="pmMin" type="text" inputmode="numeric" autocomplete="off" value="' + st.min + '"></label>' +
          '<div class="chip-row s-presets" role="group" aria-label="Quick picks for basket amount">' + [500, 800, 1000, 1500].map(function (v) { return '<button class="chip" type="button" data-min="' + v + '">' + v + '</button>'; }).join('') + '</div></div>' +
        '<ul class="s-toggles"><li class="row"><div class="row-main"><p class="row-title">Only on some items</p><p class="row-sub">Off means everything in your shop.</p></div>' + sw('pmSome', st.some, 'Only on some items') + '</li></ul>' +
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
        if (st.some && !st.pick.length) return 'Choose at least one item, or switch off "Only on some items".';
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
        Bus.savePromo(nid(), { id: ex ? ex.id : (draft && draft.seasonId) || 'pr-' + Date.now().toString(36), title: String(st.title).trim(), kind: st.kind, value: st.kind === 'freeDelivery' ? 0 : +st.value,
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
          '<p class="t-body-l muted">' + plural(o.count, 'item', 'items') + ' · ' + (o.pay === 'upi' ? 'UPI' : 'Cash') + '. Taken out of your stock, and part of your history and insights.</p>' +
          '<button class="btn btn--ghost btn--block s-billbtn" type="button" id="wkBill">' + Icon('chat', 20) + 'Send the bill on WhatsApp</button></div>',
          '<button class="btn btn--block" type="button" id="wkAgain">Record another sale</button><button class="btn btn--block btn--ghost" type="button" data-go="today">Back to today</button>');
        var r = host.querySelector('.scr');
        r.querySelector('#wkAgain').addEventListener('click', function () { Router.go('walkin', { force: true }); });
        r.querySelector('#wkBill').addEventListener('click', function () {
          var map = itemMap();
          sheet({ title: 'Bill on WhatsApp', html: '<div class="s-billprev"><p class="row-title">' + esc(nursery().name) + '</p>' +
            o.lines.map(function (l) { var x = lineInfo(l, map); return '<p class="row-sub">' + l.qty + ' × ' + esc(x.name) + ' · ' + rupee(l.qty * l.price) + '</p>'; }).join('') +
            '<p class="row-title num">Total ' + rupee(tot(o)) + '</p><p class="row-sub">Thank you for shopping with us.</p></div><button class="btn btn--block s-sheet-go" type="button" data-sheet-close>' + Icon('chat', 20) + 'Send</button>' });
        });
      }
      var body =
        '<h2 class="t-display-l s-otitle s-pagetitle">Record a walk-in sale.</h2>' +
        '<p class="label s-youpay">' + ic('chart', 16) + 'Recording walk-in sales makes your insights cover your whole shop, not just app orders.</p>' +
        '<ul class="s-wlist">' + its.map(function (it) {
          return '<li class="s-wrow' + (it.soldOut ? ' is-out' : '') + '"><img class="thumb thumb--lg" src="' + plantPhoto(it) + '" alt="' + esc(plantName(it)) + '" loading="lazy"><span class="row-main"><span class="row-title">' + esc(plantName(it)) + '</span><span class="row-sub">' + esc(it.size) + ' · ' + unitsText(it) + '</span><span class="srow-price num">' + rupee(it.price) + '</span></span>' +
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
          var cap = (itemMap()[id] || {}).units || 99;
          qty[id] = Math.max(0, Math.min(cap, (qty[id] || 0) + (+b.getAttribute('data-m'))));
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
        Bus.addOrder(saved); var gone = takeStock(lines); paintDone();
        if (gone.length) setTimeout(function () { notify(gone.join(', ') + ' is now sold out.'); }, 1800);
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
    sheet({ title: 'Help from Hariyali', html: '<p class="t-body-l">A person at Hariyali answers questions about orders, prices and the app, on a call or WhatsApp.</p>' +
      '<button class="btn btn--block s-sheet-go" type="button" data-sheet-close>' + Icon('chat', 20) + 'Chat with Hariyali</button>' });
  }
  function resetSheet() {
    var sh = sheet({ title: 'Start over?', html: '<p class="t-body-l">This clears the orders, prices, photos and offers in this browser, and starts again from sign in. Both apps start over.</p>' +
      '<button class="btn btn--block s-sheet-go" type="button" id="rsGo">Start over</button><button class="btn btn--block btn--ghost" type="button" data-sheet-close>Keep going</button>' });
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
        '<div class="s-profile"><img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + '"><div class="row-main"><p class="row-title">' + n.name + '</p><p class="row-sub">' + n.area + '</p></div></div>' +
        '<ul class="s-links">' +
          '<li><button class="s-link" type="button" id="mrHours">' + Icon('clock', 22) + '<span class="row-main"><span class="row-title">Opening hours</span><span class="row-sub">' + hr.from + ' to ' + hr.to + '</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" data-go="walkin">' + Icon('bag', 22) + '<span class="row-main"><span class="row-title">Record a walk-in sale</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" data-go="model">' + Icon('rupee', 22) + '<span class="row-main"><span class="row-title">How Hariyali earns</span><span class="row-sub">No commission on plant sales</span></span>' + Icon('chevron', 18) + '</button></li></ul>' +
        '<div class="section s-sect"><h2 class="section-title">Payouts</h2><div class="s-payout"><p class="s-payout-t">No commission. App sales reach your bank every Monday.</p>' +
          '<ul class="s-paylist">' + payoutRows().map(function (r) { return '<li><span>' + r[0] + '</span><span class="num">' + rupee(r[1]) + '</span></li>'; }).join('') + '</ul>' +
          '<p class="label s-sample">' + Icon('info', 16) + 'Sample data</p></div></div>' +
        '<div class="section s-sect"><h2 class="section-title" id="lgL">Language</h2><div class="s-radios" role="radiogroup" aria-labelledby="lgL">' +
          '<button class="s-opt" type="button" role="radio" aria-checked="true"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title">English</span></span></button>' +
          '<button class="s-opt is-soon" type="button" role="radio" aria-checked="false" aria-disabled="true"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title" lang="kn">ಕನ್ನಡ · Kannada</span><span class="row-sub">Coming. Needs a native speaker\'s check first.</span></span></button>' +
          '<button class="s-opt is-soon" type="button" role="radio" aria-checked="false" aria-disabled="true"><span class="s-radio" aria-hidden="true"></span><span class="row-main"><span class="row-title" lang="hi">हिन्दी · Hindi</span><span class="row-sub">Coming. Needs a native speaker\'s check first.</span></span></button></div></div>' +
        '<ul class="s-links s-links--end">' +
          '<li><button class="s-link" type="button" id="mrHelp">' + Icon('chat', 22) + '<span class="row-main"><span class="row-title">Help</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><a class="s-link" href="index.html" target="_blank" rel="noopener">' + Icon('user', 22) + '<span class="row-main"><span class="row-title">Open the buyer app</span><span class="row-sub">Opens in a new tab. Place an order to see it here.</span></span>' + ic('out', 18) + '</a></li>' +
          '<li><button class="s-link" type="button" data-go="credits">' + Icon('info', 22) + '<span class="row-main"><span class="row-title">About this prototype and credits</span></span>' + Icon('chevron', 18) + '</button></li>' +
          '<li><button class="s-link" type="button" id="mrReset">' + Icon('refresh', 22) + '<span class="row-main"><span class="row-title">Start over</span></span></button></li></ul>';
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
        '<p class="t-body-l s-lede">Hariyali recommends. The nursery decides.</p>' +
        '<div class="section s-sect"><h2 class="section-title">Free for every nursery</h2><ul class="s-yes">' +
          ['Your own shop, prices, photos and stock', 'Orders from buyers nearby', 'Walk-in sale records', 'Your delivery rule and your offers', 'Ready-made seasonal offers'].map(function (t) { return '<li>' + Icon('check', 20) + '<span>' + t + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="section s-sect"><h2 class="section-title">Nurseries may pay for</h2><ul class="s-paidlist">' +
          '<li><p class="row-title">Insights <span class="label">₹499 a month</span></p><p class="row-sub">What buyers nearby look for, a season preview, a stock planner, your prices against the area.</p></li>' +
          '<li><p class="row-title">Featured placement <span class="label">₹299 for 7 days</span></p><p class="row-sub">Your shop at the top of the buyer list.</p></li></ul></div>' +
        '<div class="section s-sect"><h2 class="section-title">What Hariyali does not do</h2><ul class="s-yes s-no">' +
          ['Take a cut of your plant price', 'Set your prices or your delivery fee', 'Deliver your plants for you'].map(function (t) { return '<li>' + Icon('cross', 20) + '<span>' + t + '</span></li>'; }).join('') + '</ul></div>';
      host.innerHTML = subScreen('scr--model', 'more', 'How Hariyali earns', body, '<button class="btn btn--block" type="button" data-go="insights">See Insights</button>');
    }
  });

  /* ===================== 12. Credits ===================== */
  Router.register('credits', {
    tone: 'light', back: 'more',
    render: function (host) {
      host.innerHTML = subScreen('scr--credits', 'more', 'About this prototype',
        '<h2 class="t-display-l s-otitle s-pagetitle">This is a prototype.</h2>' +
        '<ul class="about-light">' +
          '<li><span data-icon="leaf" data-size="20"></span><span>Hasiru Thota Nursery and everything about it are fictional.</span></li>' +
          '<li><span data-icon="info" data-size="20"></span><span>Orders, numbers and payouts are sample data, plus what you do here. No money, SMS, call or WhatsApp message is sent.</span></li>' +
          '<li><span data-icon="camera" data-size="20"></span><span>Nursery photos are of real nurseries, used for illustration. They are not Hariyali partners.</span></li>' +
          '<li><span data-icon="rupee" data-size="20"></span><span>Prices for Hariyali\'s own plans are still to be tested with the first nurseries.</span></li></ul>' +
        '<div class="section"><h2 class="section-title">Photo credits</h2><ul class="credits">' +
          D.credits.map(function (c) {
            return '<li><p class="row-title">' + c.title + '</p><p class="row-sub">By ' + c.author + '. ' + (c.licenseUrl ? '<a href="' + c.licenseUrl + '" target="_blank" rel="noopener">' + c.license + '</a>' : c.license) + '. <a href="' + c.source + '" target="_blank" rel="noopener">Source</a>' + (c.mod ? '. ' + c.mod.charAt(0).toUpperCase() + c.mod.slice(1) + '.' : '.') + '</p>' + (c.note ? '<p class="row-sub">' + c.note + '</p>' : '') + '</li>';
          }).join('') + '</ul></div>' +
        '<div class="section"><h2 class="section-title">Fonts</h2><ul class="credits">' + D.fonts.map(function (f) { return '<li><p class="row-title">' + f[0] + '</p><p class="row-sub">' + f[1] + '. Self-hosted.</p></li>'; }).join('') + '</ul></div>',
        '<button class="btn btn--block" type="button" data-go="today">Back to today</button>');
    }
  });
})();
