/* Owned by builder B (insights).
   Insights for the nursery owner: overview, what buyers nearby looked for, season preview,
   stock planner, area prices, plans. Sample numbers are labelled "Sample data" on every screen. */
(function () {
  var D = window.HD, S = Core.state, rupee = Core.rupee, H = window.InsightsData;
  if (!D || !H) return;

  var period = 'w4';
  var areaSmall = false;           // demo switch: pretend the area group has only 3 nurseries
  var TRIAL_KEY = 'hariyali-insights-trial';

  /* ---------- Contract with builder A, with fallbacks so these screens still render alone ---------- */
  function nid() { return S.nursery || 'n1'; }
  function nursery() {
    if (window.Seller && Seller.nursery) { var n = Seller.nursery(); if (n) return n; }
    return D.nurseryById(nid()) || D.nurseryById('n1');
  }
  function items() {
    if (window.Seller && Seller.items) { var list = Seller.items(); if (list) return list; }
    var n = nursery(), ov = window.Bus ? Bus.shop(n.id).items : {};
    var out = n.items.map(function (it) { var o = Object.assign({}, it), p = ov[it.id] || {}; Object.keys(p).forEach(function (k) { o[k] = p[k]; }); return o; });
    Object.keys(ov).forEach(function (k) { if (ov[k] && ov[k].added && !n.items.some(function (i) { return i.id === k; })) out.push(Object.assign({ id: k, nursery: n.id }, ov[k])); });
    return out;
  }
  function tabbar() { return (window.Seller && Seller.tabbar) ? Seller.tabbar('insights') : ''; }
  function itemById(id) { return items().filter(function (i) { return i.id === id; })[0] || D.itemById(id) || null; }

  /* ---------- Small helpers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function pname(pid) { return D.plants[pid] ? D.plants[pid].name : 'Other plant'; }
  function fmtDate(d) { return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function sampleLabel(text) { return '<span class="label ins-sample">' + Icon('info', 16) + (text || 'Sample data') + '</span>'; }
  function planTag() { return '<p class="label ins-plantag">' + Icon('star', 16) + 'Insights plan</p>'; }
  function trialOn() { try { return sessionStorage.getItem(TRIAL_KEY) === '1'; } catch (e) { return false; } }

  function liveOrders(days) {
    if (!window.Bus) return [];
    var cut = Date.now() - days * 86400000;
    return Bus.orders(nid()).filter(function (o) {
      /* Seeded history is already inside the sample numbers; count only orders made in this demo. */
      return o.status !== 'rejected' && !o.seed && (!o.placedAt || new Date(o.placedAt).getTime() >= cut);
    });
  }
  function orderUnits(o) { return sum((o.lines || []).map(function (l) { return l.qty || 0; })); }
  function orderRev(o) { return sum((o.lines || []).map(function (l) { return (l.qty || 0) * (l.price || 0); })); }
  function slotOf(d) { var h = d.getHours(); return h < 12 ? 0 : (h < 16 ? 1 : 2); }
  function dayOf(d) { return (d.getDay() + 6) % 7; }
  function liveUnits(itemId, days) {
    var n = 0;
    liveOrders(days).forEach(function (o) { (o.lines || []).forEach(function (l) { if (l.id === itemId) n += l.qty || 0; }); });
    return n;
  }

  /* ---------- Overview numbers: sample history + live demo orders from the Bus ---------- */
  function stats(pk) {
    var P = H.periods[pk], f = P.factor;
    var byItem = {};
    Object.keys(H.unitsWeeks4).forEach(function (id) {
      var u = Math.round(H.unitsWeeks4[id] * f);
      byItem[id] = { units: u, rev: u * H.priceThen[id] };
    });
    var grid = H.grid4.map(function (r) { return r.map(function (v) { return Math.round(v * f); }); });
    var sampleOrders = sum(grid.map(sum));
    var walk = Math.round(H.split4.walkin * f);
    var app = sampleOrders - walk;
    var live = liveOrders(P.days);
    live.forEach(function (o) {
      if (o.source === 'walkin') walk++; else app++;
      var d = o.placedAt ? new Date(o.placedAt) : new Date();
      grid[dayOf(d)][slotOf(d)]++;
      (o.lines || []).forEach(function (l) {
        var b = byItem[l.id] || (byItem[l.id] = { units: 0, rev: 0 });
        b.units += l.qty || 0; b.rev += (l.qty || 0) * (l.price || 0);
      });
    });
    var byPlant = {};
    Object.keys(byItem).forEach(function (id) {
      var it = itemById(id), pid = it ? it.plant : 'other';
      var p = byPlant[pid] || (byPlant[pid] = { plant: pid, units: 0, rev: 0 });
      p.units += byItem[id].units; p.rev += byItem[id].rev;
    });
    var plants = Object.keys(byPlant).map(function (k) { return byPlant[k]; }).sort(function (a, b) { return b.units - a.units; });
    var orders = app + walk, units = sum(plants.map(function (p) { return p.units; })), rev = sum(plants.map(function (p) { return p.rev; }));
    var rep = H.repeat[pk];
    return {
      P: P, orders: orders, units: units, rev: rev, avg: orders ? Math.round(rev / orders) : 0, per: orders ? units / orders : 0,
      app: app, walk: walk, grid: grid, plants: plants, liveCount: live.length,
      repeatPct: Math.round(100 * rep.again / rep.buyers)
    };
  }

  /* ---------- Offer hand-off to builder A's promo screen ---------- */
  var drafts = {};
  var draftN = 0;
  function draftBtn(draft, label, extra) {
    var k = 'd' + (++draftN); drafts[k] = draft;
    return '<button class="btn btn--small btn--ghost ins-btn' + (extra ? ' ' + extra : '') + '" type="button" data-offer="' + k + '" data-keep="' + k + '">' + esc(label) + Icon('arrow-right', 18) + '</button>';
  }
  function goBtn(screen, label, extra) {
    return '<button class="btn btn--small btn--ghost ins-btn' + (extra ? ' ' + extra : '') + '" type="button" data-go="' + screen + '">' + esc(label) + Icon('arrow-right', 18) + '</button>';
  }
  function openOffer(key) {
    var d = drafts[key]; if (!d) return;
    S.promoDraft = d; Core.save();
    if (Router.screens.promo) Router.go('promo');
    else Core.toast('The offer screen is not available in this build.');
  }

  /* ---------- Stock planner ---------- */
  function planner() {
    var rows = items().map(function (it) {
      var samp = H.unitsWeeks4[it.id];
      var row = { it: it, plant: it.plant, name: pname(it.plant) };
      if (samp == null) { row.sug = 'new'; row.reason = 'New plant, no sales history yet. Watch it for two weeks before you decide.'; row.rate = 0; row.left = null; row.weeks = null; return row; }
      var rate = (samp + liveUnits(it.id, 28)) / 4;
      var left = it.soldOut ? 0 : (it.units != null ? it.units : H.stockLeft[it.id]);
      var weeks = rate ? left / rate : 99;
      var perWk = Math.max(1, Math.round(rate)), days = Math.floor(weeks * 7);
      row.rate = rate; row.perWk = perWk; row.left = left; row.weeks = weeks; row.days = days;
      row.oos = (H.oosDays28 || {})[it.id] || 0;
      var need = Math.max(0, Math.ceil(rate * 4 - left));
      if (left <= 0) { row.sug = 'more'; row.qty = need; row.reason = 'Out of stock. It sells about ' + perWk + ' a week, so buyers are going elsewhere. Order ' + need + ' to cover 4 weeks.'; }
      else if (weeks < 2) { row.sug = 'more'; row.qty = need; row.reason = left + ' left and about ' + perWk + ' sell a week, so it runs out in ' + plural(Math.max(1, days), 'day', 'days') + '. Order ' + need + ' to cover 4 weeks.'; }
      else if (weeks > 8) { row.sug = 'offer'; row.reason = left + ' left and only about ' + perWk + ' sell a week: more than ' + Math.floor(weeks) + ' weeks of supply. An offer can move it while it still looks fresh.'; }
      else { row.sug = 'hold'; row.reason = left + ' left and about ' + perWk + ' sell a week: ' + plural(Math.floor(weeks), 'week', 'weeks') + ' of supply. Enough for now.'; }
      return row;
    });
    var rank = { more: 0, offer: 1, hold: 2, 'new': 3 };
    return rows.sort(function (a, b) { return rank[a.sug] - rank[b.sug] || (a.weeks || 0) - (b.weeks || 0); });
  }
  var SUG = { more: ['plus', 'Order more'], hold: ['check', 'Hold'], offer: ['rupee', 'Put on offer'], 'new': ['eye', 'Watch'] };
  function itemLabel(it) { return pname(it.plant) + ' (' + it.size.split(' · ')[0].toLowerCase() + ')'; }

  /* ---------- Shared screen frame ---------- */
  function paintVars(root) {
    Core.$$('[data-vars]', root).forEach(function (el) {
      el.getAttribute('data-vars').split(';').forEach(function (kv) {
        var p = kv.split(':'); if (p.length === 2) el.style.setProperty('--' + p[0], p[1]);
      });
    });
  }
  function sec(kicker, sample, lead, chart, action, id) {
    return '<section class="ins-sec" aria-labelledby="' + id + '">' +
      '<div class="ins-kick"><h2 class="ins-kicker t-caption" id="' + id + '">' + kicker + '</h2>' + (sample ? sampleLabel(sample === true ? 'Sample data' : sample) : '') + '</div>' +
      '<p class="ins-lead">' + lead + '</p>' + (chart || '') + (action ? '<div class="ins-act">' + action + '</div>' : '') + '</section>';
  }

  function register(id, cfg) {
    var off = null, lastLive = null;
    Router.register(id, {
      tone: 'light', back: cfg.back,
      render: function (host) {
        drafts = {}; draftN = 0;
        host.innerHTML =
          '<section class="scr scr--ins scr--' + id + '" tabindex="-1">' + Core.topbar({ back: cfg.back, title: cfg.title }) +
          '<div class="scr-body ins-body"><div class="ins-main"></div></div>' +
          '<div class="sr-only" role="status" aria-live="polite" data-live></div>' + tabbar() + '</section>';
        var root = host.querySelector('.scr');
        paint(root, false);
        root.addEventListener('click', function (e) {
          var t = e.target.closest('[data-offer],[data-act]'); if (!t) return;
          if (t.hasAttribute('data-offer')) { openOffer(t.getAttribute('data-offer')); return; }
          if (cfg.act) cfg.act(t.getAttribute('data-act'), t, function () { paint(root, true); });
        });
        if (cfg.live && window.Bus) {
          off = Bus.on(function () { if (!Core.sheetOpen() && document.contains(root)) paint(root, true); });
        }
      },
      destroy: function () { if (off) { off(); off = null; } }
    });
    function paint(root, keep) {
      var main = root.querySelector('.ins-main'), body = root.querySelector('.ins-body');
      var top = body.scrollTop, fk = null, a = document.activeElement;
      if (keep && a && root.contains(a) && a.getAttribute) fk = a.getAttribute('data-keep');
      drafts = {}; draftN = 0;
      var v = cfg.view();
      main.innerHTML = v.html;
      paintVars(main);
      body.scrollTop = top;
      if (fk) { var n = main.querySelector('[data-keep="' + fk + '"]'); if (n) n.focus(); }
      if (v.live != null) {
        if (lastLive != null && v.live > lastLive) {
          var region = root.querySelector('[data-live]');
          setTimeout(function () { region.textContent = 'Numbers updated: a new order was added.'; }, 60);
        }
        lastLive = v.live;
      }
    }
  }

  function head(title, lede, paid) {
    return (paid ? planTag() : '') + '<h2 class="t-display-l ins-title">' + title + '</h2><p class="ins-lede t-body-l">' + lede + '</p>';
  }
  function navRows(skip) {
    var rows = [
      ['in-search', 'search', 'What buyers nearby looked for', 'Demand you can not see at your counter', true],
      ['in-season', 'calendar', 'Coming up', 'Next 6 to 8 weeks, to plan stock', true],
      ['in-stock', 'layers', 'Stock planner', 'What to order, hold or put on offer', true],
      ['in-area', 'target', 'Your prices against the area', 'Median of nurseries within 3 km', true],
      ['in-plan', 'star', 'Insights plans', 'Free, and the paid plan', false]
    ].filter(function (r) { return r[0] !== skip; });
    return '<ul class="rows ins-nav">' + rows.map(function (r) {
      return '<li><button class="row ins-navrow" type="button" data-go="' + r[0] + '">' + '<span class="ins-navic">' + Icon(r[1], 22) + '</span>' +
        '<span class="row-main"><span class="row-title">' + r[2] + '</span><span class="row-sub">' + r[3] + (r[4] ? ' · Insights plan' : '') + '</span></span>' + Icon('chevron', 18) + '</button></li>';
    }).join('') + '</ul>';
  }

  /* ================= 1. Overview ================= */
  function heatCell(v, max, peak) {
    var lv = v / max < .25 ? 1 : (v / max < .5 ? 2 : (v / max < .75 ? 3 : 4));
    return '<td class="heat-c lv' + lv + (peak ? ' is-peak' : '') + '"><span class="num heat-n">' + v + '</span>' + (peak ? '<span class="heat-flag">Busiest</span>' : '') + '</td>';
  }

  function overviewView() {
    var st = stats(period), P = st.P;
    var top = st.plants[0], maxU = top ? top.units : 1;
    var max = 0, pk = [0, 0]; st.grid.forEach(function (r, i) { r.forEach(function (v, j) { if (v > max) { max = v; pk = [i, j]; } }); });
    var dayTot = st.grid.map(sum), quiet = dayTot.indexOf(Math.min.apply(null, dayTot));
    var peakText = H.days[pk[0]] + ' ' + H.slots[pk[1]].label.toLowerCase();
    var splitW = st.orders ? Math.round(100 * st.walk / st.orders) : 0;
    var freeMin = Math.max(100, Math.ceil(st.avg * 1.5 / 100) * 100);

    var periodRow = '<div class="chip-row ins-period" role="group" aria-label="Time period">' + ['w4', 'm3'].map(function (k) {
      return '<button class="chip" type="button" aria-pressed="' + (period === k) + '" data-act="period" data-p="' + k + '" data-keep="p-' + k + '">' + H.periods[k].label + '</button>';
    }).join('') + '</div>';

    var liveLine = '<p class="ins-live t-caption">' + Icon('info', 16) + '<span><strong>Sample data</strong> plus <strong class="num" data-live-count>' + st.liveCount + '</strong> ' + (st.liveCount === 1 ? 'order' : 'orders') + ' recorded here. Place an order in the buyer app and these numbers move.</span></p>';

    /* What sells */
    var bars = '<ol class="ibars" aria-label="Plants by units sold">' + st.plants.map(function (p, i) {
      var pl = D.plants[p.plant];
      return '<li class="ibar-row"><img class="thumb" src="' + (pl ? pl.photo : '') + '" alt="' + esc(pname(p.plant)) + '">' +
        '<div class="ibar-main"><div class="ibar-top"><span class="row-title">' + pname(p.plant) + '</span><span class="num ibar-n">' + p.units + '</span></div>' +
        '<div class="ibar" aria-hidden="true"><div class="ibar-fill' + (i === 0 ? ' is-top' : '') + '" data-vars="p:' + (p.units / maxU).toFixed(3) + '"></div></div>' +
        '<span class="row-sub">' + p.units + ' sold · ' + rupee(p.rev) + '</span></div></li>';
    }).join('') + '</ol>';

    var s1 = sec('What sells', true, top ? pname(top.plant) + ' is your best seller: ' + top.units + ' of the ' + st.units + ' plants sold.' : 'No sales in this period yet.',
      bars, goBtn('in-stock', 'Check your stock'), 'ins-h-sells');

    /* When */
    var tbl = '<div class="heat-wrap"><table class="heat"><caption class="sr-only">Orders by weekday and time of day, ' + P.label.toLowerCase() + '. Busiest: ' + peakText + ', ' + max + ' orders.</caption>' +
      '<thead><tr><th scope="col"><span class="sr-only">Day</span></th>' + H.slots.map(function (s) { return '<th scope="col">' + s.label + '<span class="heat-hrs">' + s.hours + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
      st.grid.map(function (r, i) {
        return '<tr><th scope="row">' + H.days[i] + '</th>' + r.map(function (v, j) { return heatCell(v, max, i === pk[0] && j === pk[1]); }).join('') + '</tr>';
      }).join('') + '</tbody></table></div><p class="row-sub ins-note">Number in each box = orders. Darker means busier.</p>';
    var s2 = sec('When', true, 'Your busiest time is ' + peakText + ': ' + max + ' orders. ' + H.days[quiet] + ' is your quietest day.', tbl,
      draftBtn({ title: H.days[quiet] + ' offer', kind: 'percent', value: 10, min: 300, items: null }, 'Run an offer for ' + H.days[quiet]), 'ins-h-when');

    /* How much */
    var nums = '<div class="ins-nums"><div class="ins-num"><span class="num ins-big">' + rupee(st.avg) + '</span><span class="row-sub">average order</span></div>' +
      '<div class="ins-num"><span class="num ins-big">' + st.per.toFixed(1) + '</span><span class="row-sub">plants in an order</span></div>' +
      '<div class="ins-num"><span class="num ins-big">' + st.orders + '</span><span class="row-sub">orders in total</span></div></div>';
    var s3 = sec('How much', true, 'A typical order is ' + rupee(st.avg) + ' and has about ' + Math.round(st.per * 10) / 10 + ' plants.', nums,
      draftBtn({ title: 'Free delivery above ' + rupee(freeMin), kind: 'freeDelivery', value: 0, min: freeMin, items: null }, 'Try free delivery above ' + rupee(freeMin)), 'ins-h-much');

    /* App vs walk-in */
    var split = '<div class="split" role="img" aria-label="' + st.app + ' app orders and ' + st.walk + ' walk-in sales"><div class="split-bar" aria-hidden="true"><span class="split-app" data-vars="w:' + (100 - splitW) + '"></span><span class="split-walk" data-vars="w:' + splitW + '"></span></div>' +
      '<div class="split-key"><span><span class="split-sw split-sw--app" aria-hidden="true"></span>App orders <strong class="num">' + st.app + '</strong></span><span><span class="split-sw split-sw--walk" aria-hidden="true"></span>Walk-in sales <strong class="num">' + st.walk + '</strong></span></div></div>';
    var s4 = sec('App and walk-in', true, splitW + ' in every 100 orders were walk-in sales you recorded.', split + '<p class="row-sub ins-note">Record every walk-in sale and these numbers cover your whole shop, not only the app.</p>',
      goBtn('walkin', 'Record a walk-in sale'), 'ins-h-split');

    /* Repeat */
    var s5 = sec('Repeat buyers', 'Sample data. Not counted from live orders', st.repeatPct + ' in 100 app buyers ordered from you more than once.',
      '<div class="ins-nums ins-nums--one"><div class="ins-num"><span class="num ins-big">' + st.repeatPct + '%</span><span class="row-sub">came back for another order</span></div></div>',
      draftBtn({ title: 'Welcome back offer', kind: 'percent', value: 10, min: 400, items: null }, 'Run a come-back offer'), 'ins-h-rep');

    var html = head('Your shop in numbers', 'What sells, when, and how much. This summary is free.', false) + periodRow + liveLine + s1 + s2 + s3 + s4 + s5 +
      '<section class="ins-sec"><h2 class="ins-kicker t-caption" id="ins-h-more">More insights</h2>' + navRows('') + '</section>';
    return { html: html, live: st.liveCount };
  }

  register('insights', {
    title: 'Insights', back: null, live: true, view: overviewView,
    act: function (a, el, repaint) { if (a === 'period') { period = el.getAttribute('data-p'); repaint(); } }
  });

  /* ================= 2. What buyers near you looked for ================= */
  var OFFER_TITLE = { easy: 'Easy-care plants', lowlight: 'Low light plants', under300: 'Plants under ₹300', petsafe: 'Pet-safe plants', hanging: 'Hanging plants', flowering: 'Flowering plants' };
  function searchView() {
    var its = items();
    var rows = H.needs.map(function (nd) {
      var match = its.filter(function (it) { return nd.match(it, D); });
      var have = match.filter(function (it) { return !it.soldOut; });
      var status = have.length ? 'have' : (match.length ? 'out' : 'none');
      return { nd: nd, have: have, match: match, status: status };
    });
    var maxN = rows[0].nd.n;
    var gap = rows.filter(function (r) { return r.status !== 'have'; })[0];
    var lead = gap ? 'Biggest gap: ' + gap.nd.label + '. Asked ' + gap.nd.n + ' times in 4 weeks, and you can not offer it yet.' : 'You have a plant for everything buyers nearby asked about.';
    var STAT = { have: ['check', 'You stock it'], out: ['clock', 'Sold out right now'], none: ['cross', 'You do not stock it'] };
    var list = '<ol class="need-list">' + rows.map(function (r) {
      var nd = r.nd, s = STAT[r.status], act;
      if (r.status === 'have') {
        act = draftBtn({ title: OFFER_TITLE[nd.id] || 'Plants buyers ask for', kind: 'percent', value: 10, min: 300, items: r.have.map(function (i) { return i.id; }) }, 'Run an offer');
      } else if (r.status === 'out') act = goBtn('in-stock', 'See stock planner');
      else act = goBtn('shop', 'Add a plant');
      var detail = r.status === 'have' ? 'You stock ' + plural(r.have.length, 'plant', 'plants') + ' for this.' : (r.status === 'out' ? 'Your matching plant is sold out.' : 'Nothing in your shop answers this.');
      return '<li class="need"><div class="need-top"><span class="row-title need-name">' + nd.label + '</span><span class="num need-n">' + nd.n + '</span></div>' +
        '<div class="ibar" aria-hidden="true"><div class="ibar-fill ibar-fill--' + r.status + '" data-vars="p:' + (nd.n / maxN).toFixed(3) + '"></div></div>' +
        '<p class="row-sub need-src">' + (nd.from === 'finder' ? 'From the plant finder' : 'Typed in search') + ' · ' + nd.n + ' times</p>' +
        '<p class="need-stat need-stat--' + r.status + '">' + Icon(s[0], 18) + '<span><strong>' + s[1] + '.</strong> ' + detail + '</span></p>' +
        '<div class="ins-act">' + act + '</div></li>';
    }).join('') + '</ol>';
    var html = head('What buyers near you looked for', 'Buyers do not type plant names. They tell the plant finder what they need. Your counter never records that. Hariyali does.', true) +
      '<p class="ins-scope t-caption">' + sampleLabel('Sample data') + '<span>Within 3 km of your shop · last 4 weeks · times asked</span></p>' +
      sec('Your biggest gap', false, lead, '', '', 'ins-h-gap') +
      '<section class="ins-sec" aria-labelledby="ins-h-needs"><h2 class="ins-kicker t-caption" id="ins-h-needs">Most asked first</h2>' + list + '</section>';
    return { html: html };
  }
  register('in-search', { title: 'Buyer demand nearby', back: 'insights', live: true, view: searchView });

  /* ================= 3. Coming up ================= */
  function seasonWindow() {
    var now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), t1 = new Date(t0.getTime() + 56 * 86400000);
    var out = [];
    H.seasons.forEach(function (s) {
      for (var y = t0.getFullYear() - 1; y <= t0.getFullYear() + 1; y++) {
        var a = new Date(y, s.from[0] - 1, s.from[1]), b = new Date(y + (s.to[0] < s.from[0] ? 1 : 0), s.to[0] - 1, s.to[1], 23, 59);
        if (b >= t0 && a <= t1) { out.push({ s: s, a: a, b: b, t0: t0 }); break; }
      }
    });
    out.sort(function (x, y) { return x.a - y.a; });
    return { t0: t0, t1: t1, list: out };
  }
  function seasonView() {
    var w = seasonWindow(), t0 = w.t0, DAY = 86400000;
    var plan = planner();
    var weeks = '';
    for (var i = 0; i < 8; i++) weeks += '<span class="tl-wk">' + fmtDate(new Date(t0.getTime() + i * 7 * DAY)) + '</span>';
    var cards = w.list.map(function (e, k) {
      var s = e.s, from = Math.max(0, Math.floor((e.a - t0) / (7 * DAY))), to = Math.min(7, Math.floor((e.b - t0) / (7 * DAY)));
      var now = e.a <= t0;
      var when = now ? 'Running now, until ' + fmtDate(e.b) : 'Starts ' + fmtDate(e.a) + ', until ' + fmtDate(e.b);
      var ids = [], plantRows = plan.filter(function (r) { return s.plants.indexOf(r.plant) >= 0; });
      plantRows.forEach(function (r) { ids.push(r.it.id); });
      var chips = plantRows.map(function (r) {
        return '<li class="chip-like">' + Icon(SUG[r.sug][0], 16) + '<span>' + itemLabel(r.it) + ': <strong>' + SUG[r.sug][1].toLowerCase() + '</strong></span></li>';
      }).join('');
      return '<li class="season">' +
        '<div class="ins-kick"><h3 class="row-title season-name">' + s.name + '</h3>' + sampleLabel('Sample data') + '</div>' +
        '<p class="row-sub season-when">' + when + (s.moves ? ' · date moves every year' : '') + '</p>' +
        '<div class="tl" aria-hidden="true"><span class="tl-bar tl-c' + (from + 1) + ' tl-w' + (to - from + 1) + (now ? ' is-now' : '') + '"></span></div>' +
        '<p class="season-pattern">' + s.pattern + '</p>' +
        '<p class="row-sub">General pattern, not a statistic. In the sample history, a week like this brought about <strong class="num">' + s.lift.toFixed(1) + '×</strong> a normal week of orders.</p>' +
        (chips ? '<p class="season-plan-h t-caption">Your stock for this</p><ul class="chip-likes">' + chips + '</ul>' : '') +
        '<div class="ins-act">' + draftBtn({ title: s.offer, kind: 'percent', value: 10, min: 300, items: ids.length ? ids : null }, 'Run an offer: ' + s.offer) + '</div></li>';
    }).join('');
    var first = w.list[0];
    var lead = first ? (first.a <= t0 ? first.s.name + ' is on now. ' : 'First up: ' + first.s.name + ' from ' + fmtDate(first.a) + '. ') + plural(w.list.length, 'season or festival', 'seasons and festivals') + ' fall in the next 8 weeks.' : 'No big season in the next 8 weeks. A steady stretch: keep stock even.';
    var html = head('Coming up', 'A preview of the next 6 to 8 weeks in Bengaluru, so you can plan stock before the rush, not after.', true) +
      '<p class="ins-scope t-caption">' + sampleLabel('Sample data') + '<span>' + fmtDate(w.t0) + ' to ' + fmtDate(w.t1) + '</span></p>' +
      sec('Plan ahead', false, lead, '<p class="row-sub ins-note">Seasons are general patterns for Bengaluru, not promises. Festival dates that follow the moon change every year.</p>', goBtn('in-stock', 'Open the stock planner'), 'ins-h-ahead') +
      '<section class="ins-sec" aria-labelledby="ins-h-tl"><h2 class="ins-kicker t-caption" id="ins-h-tl">Week by week</h2><div class="tl-head" aria-hidden="true">' + weeks + '</div>' +
      (cards ? '<ol class="seasons">' + cards + '</ol>' : '') + '</section>';
    return { html: html };
  }
  register('in-season', { title: 'Coming up', back: 'insights', view: seasonView });

  /* ================= 4. Stock planner ================= */
  function stockView() {
    var rows = planner();
    var more = rows.filter(function (r) { return r.sug === 'more'; });
    var lead = more.length ? plural(more.length, 'item', 'items') + ' could run out within 2 weeks: ' + more.map(function (r) { return itemLabel(r.it); }).join(', ') + '.' : 'Nothing is about to run out. Your stock looks steady.';
    var known = rows.filter(function (r) { return r.weeks != null; });
    var oosNow = known.filter(function (r) { return r.left <= 0; }).length;
    var oosDays = known.reduce(function (a, r) { return a + r.oos; }, 0);
    var low = known.filter(function (r) { return r.left > 0 && r.weeks < 2; }).length;
    var metrics = '<dl class="stk-kpis">' +
      '<div><dt>Out of stock now</dt><dd class="num">' + oosNow + '</dd><dd class="row-sub">of ' + plural(known.length, 'item', 'items') + '</dd></div>' +
      '<div><dt>Under 2 weeks of supply</dt><dd class="num">' + low + '</dd><dd class="row-sub">' + (low === 1 ? 'item to reorder' : 'items to reorder') + '</dd></div>' +
      '<div><dt>Out-of-stock days</dt><dd class="num">' + oosDays + '</dd><dd class="row-sub">across all items, last 28 days</dd></div></dl>' +
      '<p class="row-sub ins-note"><b>Weeks of supply (WOS)</b>: how long what you have lasts at the current selling speed. <b>Out of stock (OOS)</b>: days an item could not be sold.</p>';
    var list = '<ol class="stk-list">' + rows.map(function (r) {
      var it = r.it, pl = D.plants[it.plant], sg = SUG[r.sug];
      var act = '';
      if (it.soldOut) act = '<button class="btn btn--small btn--ghost ins-btn" type="button" data-act="instock" data-id="' + it.id + '" data-keep="so-' + it.id + '">Mark back in stock</button>';
      else {
        act = draftBtn({ title: pname(it.plant) + ': 15% off', kind: 'percent', value: 15, min: 100, items: [it.id] }, r.sug === 'offer' ? 'Put on offer' : 'Offer', r.sug === 'offer' ? '' : 'ins-btn--quiet');
        if (r.sug === 'more') act = '<button class="btn btn--small btn--ghost ins-btn" type="button" data-act="soldout" data-id="' + it.id + '" data-keep="so-' + it.id + '">Mark sold out</button>' + act;
      }
      /* Weeks of supply (WOS): whole weeks; under one week it shows days, so there are no decimals. */
      var wosN = r.weeks == null ? '' : (r.left <= 0 ? '0' : (r.weeks >= 10 ? '10+' : (r.weeks < 1 ? String(Math.max(1, r.days)) : String(Math.floor(r.weeks)))));
      var wosU = r.left > 0 && r.weeks < 1 ? (r.days === 1 ? 'day of supply' : 'days of supply') : (wosN === '1' ? 'week of supply' : 'weeks of supply');
      var wk = r.weeks == null ? '' : '<div class="stk-wk"><span class="num stk-big">' + wosN + '</span><span class="row-sub">' + wosU + '</span></div>';
      return '<li class="stk">' +
        '<div class="stk-head"><img class="thumb thumb--lg" src="' + (pl ? pl.photo : '') + '" alt="' + esc(pname(it.plant)) + '">' +
        '<div class="row-main"><span class="row-title">' + pname(it.plant) + '</span><span class="row-sub">' + esc(it.size) + ' · ' + rupee(it.price) + '</span></div>' + wk + '</div>' +
        '<p class="stk-sug stk-sug--' + r.sug + '">' + Icon(sg[0], 18) + '<strong>' + sg[1] + '</strong></p>' +
        (r.rate ? '<p class="row-sub stk-facts"><span class="num">' + r.perWk + '</span> sold a week · <span class="num">' + r.left + '</span> in stock · out of stock <span class="num">' + r.oos + '</span> of the last 28 days</p>' : '') +
        '<p class="stk-why">' + r.reason + '</p>' + (act ? '<div class="ins-act">' + act + '</div>' : '') + '</li>';
    }).join('') + '</ol>';
    var html = head('Stock planner', 'Item by item: how fast it sells, how long your stock lasts, and what to do about it.', true) +
      '<p class="ins-scope t-caption">' + sampleLabel('Sample data') + '<span>Sales history is a sample. Stock counts are the ones in your shop, and orders placed here count too.</span></p>' +
      sec('This week', false, lead, metrics, '', 'ins-h-week') +
      '<section class="ins-sec" aria-labelledby="ins-h-stk"><h2 class="ins-kicker t-caption" id="ins-h-stk">Every item</h2>' + list + '</section>';
    return { html: html };
  }
  register('in-stock', {
    title: 'Stock planner', back: 'insights', live: true, view: stockView,
    act: function (a, el, repaint) {
      var id = el.getAttribute('data-id'), it = itemById(id);
      if ((a === 'soldout' || a === 'instock') && window.Bus) {
        Bus.setItem(nid(), id, { soldOut: a === 'soldout' }); try { if (window.Track) Track.event('stock_switched', { soldOut: a === 'soldout', via: 'insights' }); } catch (e) { /* ignore */ }
        Core.toast(a === 'soldout' ? (it ? itemLabel(it) : 'Plant') + ' is marked sold out. Buyers will see it.' : (it ? itemLabel(it) : 'Plant') + ' is back in stock.');
        repaint();
      }
    }
  });

  /* ================= 5. Your prices against the area ================= */
  function areaView() {
    var A = H.area, size = areaSmall ? A.smallDemoSize : A.groupSize;
    var ok = size >= A.minGroup;
    var demoSw = '<div class="chip-row ins-demo"><button class="chip" type="button" aria-pressed="' + areaSmall + '" data-act="small" data-keep="small">' + (areaSmall ? 'Back to an area with ' + A.groupSize + ' nurseries' : 'See an area with only ' + A.smallDemoSize + ' nurseries') + '</button></div>';
    var rule = '<p class="row-sub ins-note">Area prices show only when at least ' + A.minGroup + ' nurseries are in the group, so nobody can work out what one shop charges.</p>';
    var html = head('Your prices against the area', 'The middle price among nurseries within ' + A.radiusKm + ' km, with names hidden.', true);
    if (!ok) {
      html += sec('Not enough nurseries yet', false, 'Only ' + size + ' nurseries are within ' + A.radiusKm + ' km, so Hariyali does not show area prices.', rule + '<p class="ins-note t-body">Once ' + A.minGroup + ' or more nurseries nearby are on Hariyali, this screen fills in.</p>', '', 'ins-h-small') + demoSw;
      return { html: html };
    }
    var its = items().filter(function (it) { return A.prices[it.id]; });
    var up = 0, same = 0, down = 0, worst = null;
    var data = its.map(function (it) {
      var p = A.prices[it.id], diff = it.price - p.med, pct = diff / p.med;
      var st = pct > .05 ? 'above' : (pct < -.05 ? 'below' : 'in');
      if (st === 'above') up++; else if (st === 'below') down++; else same++;
      if (!worst || Math.abs(diff) > Math.abs(worst.diff)) worst = { it: it, diff: diff, st: st };
      return { it: it, p: p, diff: diff, st: st };
    });
    var lead = worst && worst.st !== 'in' ? itemLabel(worst.it) + ' is your biggest gap: ' + rupee(Math.abs(worst.diff)) + ' ' + (worst.diff > 0 ? 'above' : 'below') + ' the area median.' : 'Your prices are close to the area median.';
    var STW = { above: ['Above the area', 'arrow-right'], below: ['Below the area', 'arrow-left'], 'in': ['In line with the area', 'check'] };
    var list = '<ol class="area-list">' + data.map(function (r) {
      var it = r.it, p = r.p, lo = Math.min(p.lo, it.price) * .9, hi = Math.max(p.hi, it.price) * 1.05, span = hi - lo;
      function pc(v) { return (100 * (v - lo) / span).toFixed(1); }
      var dtxt = r.diff === 0 ? 'the same as the median' : rupee(Math.abs(r.diff)) + (r.diff > 0 ? ' above' : ' below') + ' the median';
      var aria = 'Your price ' + rupee(it.price) + '. Area range ' + rupee(p.lo) + ' to ' + rupee(p.hi) + ', median ' + rupee(p.med) + '.';
      return '<li class="area">' +
        '<div class="area-top"><div class="row-main"><span class="row-title">' + pname(it.plant) + '</span><span class="row-sub">' + esc(it.size) + '</span></div>' +
        '<span class="area-st area-st--' + r.st + '">' + Icon(STW[r.st][1] === 'check' ? 'check' : 'rupee', 16) + STW[r.st][0] + '</span></div>' +
        '<div class="rng" role="img" aria-label="' + aria + '"><span class="rng-band" data-vars="lo:' + pc(p.lo) + ';w:' + (pc(p.hi) - pc(p.lo)).toFixed(1) + '"></span>' +
        '<span class="rng-med" data-vars="x:' + pc(p.med) + '"></span><span class="rng-you" data-vars="x:' + pc(it.price) + '"></span></div>' +
        '<p class="area-nums"><span><span class="num">' + rupee(it.price) + '</span> you</span><span><span class="num">' + rupee(p.med) + '</span> area median</span><span class="row-sub">Range <span class="num">' + rupee(p.lo) + '</span> to <span class="num">' + rupee(p.hi) + '</span></span></p>' +
        '<p class="row-sub">You are ' + dtxt + '.</p>' +
        (r.st !== 'in' ? '<div class="ins-act"><button class="btn btn--small btn--ghost ins-btn" type="button" data-act="price" data-id="' + it.id + '" data-keep="pr-' + it.id + '">Change the price' + Icon('arrow-right', 18) + '</button></div>' : '') +
        '</li>';
    }).join('') + '</ol>';
    var legend = '<p class="rng-key t-caption"><span><span class="rng-sw rng-sw--band" aria-hidden="true"></span>Area range</span><span><span class="rng-sw rng-sw--med" aria-hidden="true"></span>Area median</span><span><span class="rng-sw rng-sw--you" aria-hidden="true"></span>Your price</span></p>';
    html += '<p class="ins-scope t-caption">' + sampleLabel('Sample data') + '<span>' + size + ' nurseries within ' + A.radiusKm + ' km, names hidden</span></p>' +
      sec('Where you stand', false, lead, '<p class="row-sub area-count">' + up + ' above · ' + same + ' in line · ' + down + ' below the median</p>' + rule, '', 'ins-h-stand') +
      '<section class="ins-sec" aria-labelledby="ins-h-pl"><h2 class="ins-kicker t-caption" id="ins-h-pl">Plant by plant</h2>' + legend + list + '</section>' + demoSw;
    return { html: html };
  }
  register('in-area', {
    title: 'Prices in your area', back: 'insights', live: true, view: areaView,
    act: function (a, el, repaint) {
      if (a === 'small') { areaSmall = !areaSmall; repaint(); return; }
      if (a === 'price') { S.itemId = el.getAttribute('data-id'); Core.save(); Router.go(Router.screens.item ? 'item' : 'shop'); }
    }
  });

  /* ================= 6. Plans ================= */
  function planView() {
    var Pl = H.plan, on = trialOn();
    var free = '<ul class="plan-list">' + Pl.free.map(function (t) { return '<li>' + Icon('check', 18) + '<span>' + t + '</span></li>'; }).join('') + '</ul>';
    var paid = '<ul class="plan-list">' + Pl.paid.map(function (p) {
      return '<li>' + Icon('check', 18) + '<span class="plan-item"><span>' + p.label + '</span><button class="link-btn plan-open" type="button" data-go="' + p.id + '">Open</button></span></li>';
    }).join('') + '</ul>';
    var cta = on
      ? '<p class="plan-on" role="status">' + Icon('check', 18) + 'Free trial is on: ' + Pl.trialDays + ' days left. Nothing is charged until it ends.</p>'
      : '<button class="btn btn--block" type="button" data-act="trial" data-keep="trial">Try free for ' + Pl.trialDays + ' days</button>';
    var html = head('Insights plans', 'You never pay commission on plant sales. Insights is something nurseries may choose to pay for.', false) +
      '<section class="ins-sec plan" aria-labelledby="ins-h-free"><div class="ins-kick"><h2 class="ins-kicker t-caption" id="ins-h-free">Free</h2></div>' +
      '<p class="ins-lead">Know your own shop.</p>' + '<p class="plan-price"><span class="num plan-big">₹0</span></p>' + free +
      '<div class="ins-act">' + goBtn('insights', 'Open my summary') + '</div></section>' +
      '<section class="ins-sec plan plan--paid" aria-labelledby="ins-h-paid"><div class="ins-kick"><h2 class="ins-kicker t-caption" id="ins-h-paid">Insights</h2></div>' +
      '<p class="ins-lead">See your area, not only your shop.</p>' +
      '<p class="plan-price"><span class="num plan-big">' + rupee(Pl.price) + '</span><span class="plan-per">a month</span></p>' +

      '<p class="plan-incl t-caption">Everything in Free, and</p>' + paid + '<div class="ins-act">' + cta + '</div></section>';
    return { html: html };
  }
  register('in-plan', {
    title: 'Insights plans', back: 'insights', view: planView,
    act: function (a, el, repaint) {
      if (a === 'trial') {
        try { sessionStorage.setItem(TRIAL_KEY, '1'); } catch (e) { /* private mode */ }
        Core.toast('Free trial started for ' + H.plan.trialDays + ' days. Nothing is charged until it ends.');
        repaint();
        var st = document.querySelector('.plan-on'); if (st) { st.setAttribute('tabindex', '-1'); st.focus(); }
      }
    }
  });
})();
