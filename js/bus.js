/* Bus: the shared store between the buyer app and the nursery app.
   Both apps run on the same site, so they share localStorage. An order placed in the buyer tab
   appears in the nursery tab; a nursery's prices, sold-out switches and offers appear in the buyer tab.
   Demo only: in a real product this is a server. Load after core.js in both apps. */
(function () {
  var KEY = 'hariyali-bus-v1';
  var listeners = [];

  function blank() { return { orders: [], shops: {}, seeded: false, v: 1 }; }
  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.v === 1) { s.orders = s.orders || []; s.shops = s.shops || {}; return s; }
    } catch (e) { /* fall through */ }
    return blank();
  }
  /* Returns false when the browser would not save (storage full, e.g. too many photos, or private mode). */
  var lastOk = true;
  function write(s, why) {
    lastOk = true;
    try { localStorage.setItem(KEY, JSON.stringify(s)); lastSeen = localStorage.getItem(KEY); } catch (e) { lastOk = false; }
    emit({ why: why || 'change', local: true });
    return lastOk;
  }
  function emit(ev) { listeners.slice().forEach(function (fn) { try { fn(ev); } catch (e) { /* keep others */ } }); }

  /* Other tabs: the browser fires "storage" there, not in the tab that wrote. */
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) emit({ why: 'remote', local: false }); });
  /* Phones pause background tabs and can drop those events: catch up when the tab is shown again. */
  var lastSeen = null; try { lastSeen = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    var now = null; try { now = localStorage.getItem(KEY); } catch (e) { return; }
    if (now !== lastSeen) { lastSeen = now; emit({ why: 'remote', local: false }); }
  });
  window.addEventListener('storage', function () { try { lastSeen = localStorage.getItem(KEY); } catch (e) { /* ignore */ } });

  function shopOf(s, nid) {
    if (!s.shops[nid]) s.shops[nid] = { items: {}, rule: null, promos: [], photoDate: null };
    var sh = s.shops[nid]; sh.items = sh.items || {}; sh.promos = sh.promos || [];
    return sh;
  }

  /* ---------- Orders ----------
     One record per nursery part of a buyer order:
     { id:'HY-3121-A', orderId:'HY-3121', ref:'A', n:'n1', source:'app'|'walkin',
       lines:[{ id:'n1-0', qty:1, price:499 }], count, sub, fee, discount, pay:'upi'|'cod'|'cash',
       area:'HSR Layout', placedAt: ISO string,
       status:'new'|'accepted'|'rejected', step: 0..3 (0 Accepted, 1 Packed, 2 Out for delivery, 3 Delivered),
       report: null | { id, items:[names], issue, want, photo, photoSrc, reply: null | 'replace'|'refund'|'call' } } */
  function orders(nid) {
    var list = read().orders.filter(function (o) { return !nid || o.n === nid; });
    return list.sort(function (a, b) { return (b.placedAt || '').localeCompare(a.placedAt || ''); });
  }
  function order(id) { return read().orders.filter(function (o) { return o.id === id; })[0] || null; }
  function addOrder(o) {
    var s = read();
    s.orders = s.orders.filter(function (x) { return x.id !== o.id; });
    s.orders.push(o); write(s, 'order');
    return o;
  }
  function updateOrder(id, patch) {
    var s = read(), hit = null;
    s.orders.forEach(function (o) { if (o.id === id) { Object.keys(patch).forEach(function (k) { o[k] = patch[k]; }); hit = o; } });
    if (hit) write(s, 'order');
    return hit;
  }

  /* ---------- Shops: what each nursery has changed about its own shop ---------- */
  function shop(nid) { return shopOf(read(), nid); }
  function setItem(nid, itemId, patch) {
    var s = read(), sh = shopOf(s, nid);
    sh.items[itemId] = sh.items[itemId] || {};
    Object.keys(patch).forEach(function (k) { sh.items[itemId][k] = patch[k]; });
    return write(s, 'shop');
  }
  function setShop(nid, patch) {
    var s = read(), sh = shopOf(s, nid);
    Object.keys(patch).forEach(function (k) { sh[k] = patch[k]; });
    return write(s, 'shop');
  }
  /* promo: { id, title, kind:'percent'|'flat'|'freeDelivery', value, min, items: null|[itemIds], active } */
  function savePromo(nid, p) {
    var s = read(), sh = shopOf(s, nid);
    sh.promos = sh.promos.filter(function (x) { return x.id !== p.id; }); sh.promos.push(p);
    write(s, 'shop');
  }
  function removePromo(nid, pid) {
    var s = read(), sh = shopOf(s, nid);
    sh.promos = sh.promos.filter(function (x) { return x.id !== pid; });
    write(s, 'shop');
  }
  function activePromos(nid) { return shop(nid).promos.filter(function (p) { return p.active !== false; }); }

  /* Seed once (the nursery app's order history). Never overwrites orders the buyer placed. */
  function seed(list, shopsPatch) {
    var s = read(); if (s.seeded) return false;
    var have = {}; s.orders.forEach(function (o) { have[o.id] = true; });
    list.forEach(function (o) { if (!have[o.id]) s.orders.push(o); });
    if (shopsPatch) Object.keys(shopsPatch).forEach(function (nid) { var sh = shopOf(s, nid); Object.keys(shopsPatch[nid]).forEach(function (k) { sh[k] = shopsPatch[nid][k]; }); });
    s.seeded = true; write(s, 'seed'); return true;
  }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } emit({ why: 'reset', local: true }); }
  function on(fn) { listeners.push(fn); return function off() { listeners = listeners.filter(function (f) { return f !== fn; }); }; }

  window.Bus = { KEY: KEY, read: read, orders: orders, order: order, addOrder: addOrder, updateOrder: updateOrder,
    saved: function () { return lastOk; }, shop: shop, setItem: setItem, setShop: setShop, savePromo: savePromo, removePromo: removePromo, activePromos: activePromos,
    seed: seed, reset: reset, on: on };
})();
