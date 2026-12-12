/* Owned by builder A (nursery operations).
   Presenter chapters for the nursery page, the link to the buyer app, and the sample order history.
   Everything here is invented for the demo. Seeds never change what a buyer sees by default:
   no price changes, no sold-out changes, and the one seeded offer is switched off. */
(function () {
  var D = window.HD;

  D.otherApp = { label: 'Open the buyer app', href: 'index.html' };

  D.chapters = [
    { n: 1, name: 'A nursery\'s day', screens: ['signin', 'today'],
      claim: 'One screen tells a nursery owner what needs doing right now.',
      lines: ['Open or closed in one tap. New orders arrive with Accept and Can\'t take it. Today\'s numbers are in big type.',
        'Anything waiting for the owner is listed once: a buyer\'s problem report, a sold-out plant, old photos.'],
      tags: [['inmvp', 'In prototype: sign-in, live new-order alert, today\'s numbers, needs-attention list'], ['later', 'Later: real phone sign-in, sound and phone notifications']],
      evidence: [] },
    { n: 2, name: 'Orders from buyers nearby', screens: ['orders', 'order'],
      claim: 'An order placed in the buyer app shows up here by itself, and every step the nursery takes reaches the buyer.',
      lines: ['Tip: open the buyer app beside this one, place an order, and watch it arrive here.',
        'Accept or decline with a reason, mark packed with a photo, choose who delivers, mark delivered. The nursery delivers its own plants.',
        'If a buyer reports a problem, the owner replies here: replacement, refund or a call. Who pays for replacements is still being decided (proposed policy).'],
      tags: [['inmvp', 'In prototype: new, preparing, on the way, done and problems; a photo of the packed order goes to the buyer; buyer calls go through Hariyali'], ['later', 'Later: real calls, courier tracking']],
      evidence: [] },
    { n: 3, name: 'Your shop, your prices', screens: ['shop', 'item', 'delivery'],
      claim: 'The nursery sets its own prices, stock and delivery rule. Buyers see the change.',
      lines: ['Units in stock per item, taken down by every app order and walk-in sale; at 0 buyers see Sold out. A price per item. The owner\'s own photos. A delivery rule, including how far the nursery delivers.',
        'The screen shows the exact sentence buyers will read. Open the buyer app to see it.'],
      tags: [['inmvp', 'In prototype: live stock units, price edit, add an item, photo upload, delivery rule'], ['later', 'Later: bulk price upload, size and pot variants']],
      evidence: [] },
    { n: 4, name: 'Offers you run', screens: ['promos', 'promo'],
      claim: 'The nursery can run its own offers. The nursery pays for the discount; Hariyali takes no cut of the sale.',
      lines: ['Percent off above an amount, rupees off above an amount, or free delivery above an amount. Optionally only on chosen plants.',
        'A preview shows the badge buyers will see. A paid way to be featured at the top of the list is proposed.'],
      tags: [['inmvp', 'In prototype: create, switch on and off, preview, ready-made seasonal offers (Christmas, New Year, Sankranti, Valentine\'s)'], ['later', 'Paid: Featured placement, ₹299 for 7 days (price to test with the first nurseries)']],
      evidence: [] },
    { n: 5, name: 'Walk-in sales too', screens: ['walkin'],
      claim: 'Recording a counter sale takes a few taps, and it makes the insights cover the whole shop.',
      lines: ['Tap plants, choose cash or UPI, save. The sale joins the same history as app orders.',
        'Without walk-in sales, insights would only see the app part of the business.'],
      tags: [['inmvp', 'In prototype: quick bill, cash or UPI, takes items out of stock, bill on WhatsApp'], ['later', 'Later: barcode or photo recognition at the counter']],
      evidence: [] },
    { n: 6, name: 'Insights: what sells, when, how much', screens: ['insights'], key: 'insights',
      claim: 'A nursery only sees demand after a plant sells out. Insights show it before.',
      lines: ['What sells, on which days, at what basket size, and what buyers nearby looked for but could not find.',
        'Numbers combine sample history with the live demo orders. Sample numbers are labelled as such.'],
      tags: [['inmvp', 'In prototype: overview, area demand, season preview, stock planner with weeks of supply and out-of-stock days, area prices'], ['later', 'Paid plan: price to test with the first nurseries']],
      evidence: [] },
    { n: 7, name: 'How Hariyali earns', screens: ['model', 'more', 'credits'],
      claim: 'No commission on plant sales. Nurseries may pay for insights and for being featured.',
      lines: ['Selling, orders, walk-in records and the nursery\'s own prices stay free.',
        'Everything about paying is proposed, to be tested with the first 3 to 5 nurseries.'],
      tags: [['later', 'To test with the first nurseries: Insights plan, Featured placement']],
      evidence: [{ num: '₹0', text: 'commission on plant sales, as proposed. To be tested with the first 3 to 5 nurseries.', kind: 'illustrative', src: 'Proposal, Dec 2026' }] }
  ];

  /* How far each buyer area is from the demo nursery (km). The buyer app sends a plain area name. */
  D.sellerAreaKm = { 'HSR Layout': 1.2, 'HSR Sector 1': 1.4, 'HSR Sector 2': 1.1, 'HSR Sector 6': 1.7, 'Agara': 1.8, 'Koramangala': 3.2, 'Bellandur': 4.1 };

  /* Sample history for n1: [days ago, 'hh:mm', source, [[itemId, qty]...], pay, buyer area]. Today's rows use minutes ago instead. */
  var PAST = [
    [27, '11:20', 'app', [['n1-0', 2]], 'upi', 'HSR Sector 2'],
    [26, '18:05', 'walkin', [['n1-3', 1], ['n1-4', 1]], 'cash'],
    [25, '10:30', 'app', [['n1-2', 1], ['n1-3', 2]], 'upi', 'HSR Sector 6'],
    [23, '17:40', 'app', [['n1-1', 1]], 'cod', 'HSR Sector 2'],
    [22, '12:10', 'walkin', [['n1-0', 1]], 'cash'],
    [21, '19:15', 'app', [['n1-0', 1], ['n1-2', 1], ['n1-4', 1]], 'upi', 'Agara'],
    [20, '09:50', 'app', [['n1-4', 2]], 'upi', 'HSR Sector 1'],
    [19, '16:25', 'walkin', [['n1-2', 2]], 'upi'],
    [18, '11:45', 'app', [['n1-0', 1], ['n1-3', 1]], 'upi', 'HSR Sector 2'],
    [16, '18:30', 'app', [['n1-1', 1], ['n1-2', 1]], 'cod', 'HSR Sector 6'],
    [15, '13:00', 'walkin', [['n1-3', 3]], 'cash'],
    [14, '10:15', 'app', [['n1-0', 3]], 'upi', 'HSR Sector 2'],
    [13, '17:20', 'app', [['n1-2', 2], ['n1-4', 1]], 'upi', 'Koramangala'],
    [12, '12:40', 'walkin', [['n1-1', 1]], 'upi'],
    [11, '19:05', 'app', [['n1-3', 2], ['n1-0', 1]], 'upi', 'HSR Sector 2'],
    [9, '11:10', 'app', [['n1-1', 2]], 'upi', 'HSR Sector 6'],
    [8, '15:55', 'walkin', [['n1-4', 1], ['n1-0', 1]], 'cash'],
    [7, '18:20', 'app', [['n1-2', 1]], 'cod', 'HSR Sector 1'],
    [6, '10:05', 'app', [['n1-0', 2], ['n1-3', 1]], 'upi', 'Agara'],
    [5, '16:45', 'walkin', [['n1-2', 1]], 'cash'],
    [4, '12:30', 'app', [['n1-1', 1], ['n1-0', 1]], 'upi', 'HSR Sector 2'],
    [3, '19:40', 'app', [['n1-4', 2], ['n1-3', 1]], 'upi', 'HSR Sector 6'],
    [2, '11:25', 'walkin', [['n1-0', 2]], 'cash']
  ];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(daysAgo, hhmm) {
    var d = new Date(); d.setDate(d.getDate() - daysAgo);
    var p = hhmm.split(':'); d.setHours(+p[0], +p[1], 0, 0);
    return d.toISOString();
  }
  function minsAgo(m) {
    var now = new Date(), mid = new Date(); mid.setHours(0, 0, 0, 0);
    var since = Math.max(1, Math.floor((now - mid) / 60000) - 1);
    return new Date(now.getTime() - Math.min(m, since) * 60000).toISOString();
  }

  D.sellerSeed = function () {
    var n = D.nurseryById('n1'), price = {};
    n.items.forEach(function (it) { price[it.id] = it.price; });
    var seq = 3100, list = [];
    function make(src, lines, pay, area, placedAt, status, step) {
      seq += 7;
      var sub = 0, count = 0;
      var ls = lines.map(function (l) { sub += price[l[0]] * l[1]; count += l[1]; return { id: l[0], qty: l[1], price: price[l[0]] }; });
      var km = (D.sellerAreaKm[area] || 1.5);
      var fee = src === 'walkin' ? 0 : ((km <= n.rule.radius && sub >= n.rule.min) ? 0 : n.rule.fee);
      var id = src === 'walkin' ? 'WK-' + seq : 'HY-' + seq;
      var o = { id: id + (src === 'walkin' ? '' : '-A'), orderId: id, ref: src === 'walkin' ? 'W' : 'A', n: 'n1', source: src,
        lines: ls, count: count, sub: sub, fee: fee, discount: 0, pay: pay, area: area || null, placedAt: placedAt,
        status: status, step: step, report: null, seed: true };
      list.push(o); return o;
    }
    PAST.forEach(function (r) { make(r[2], r[3], r[4], r[5], iso(r[0], r[1]), 'accepted', 3); });
    /* Yesterday: delivered, and the buyer has reported a problem that still waits for a reply. */
    var rep = make('app', [['n1-2', 2], ['n1-0', 1]], 'upi', 'HSR Sector 2', iso(1, '17:10'), 'accepted', 3);
    rep.report = { id: 'RQ-' + rep.orderId.slice(3) + '-A', items: ['ZZ plant'], issue: 'Arrived damaged', want: 'Replacement', photo: true, photoSrc: D.plants.zz.photo, reply: null };
    /* Today */
    make('app', [['n1-0', 2], ['n1-3', 1]], 'upi', 'HSR Sector 6', minsAgo(330), 'accepted', 3);
    make('walkin', [['n1-2', 1]], 'cash', null, minsAgo(240), 'accepted', 3);
    make('walkin', [['n1-3', 2], ['n1-4', 1]], 'upi', null, minsAgo(150), 'accepted', 3);
    make('app', [['n1-1', 1], ['n1-4', 1]], 'upi', 'HSR Sector 2', minsAgo(42), 'accepted', 0);
    make('app', [['n1-0', 1], ['n1-2', 1], ['n1-1', 1]], 'upi', 'HSR Sector 2', minsAgo(3), 'new', 0);
    return {
      orders: list,
      shops: { n1: { promos: [{ id: 'pr-seed1', title: '10% off above ₹800', kind: 'percent', value: 10, min: 800, items: null, active: false }] } }
    };
  };
})();
