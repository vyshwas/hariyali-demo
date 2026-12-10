/* Marketplace demo data (user flow 1 and 2). Every nursery here is fictional.
   Each nursery sets its own prices and its own delivery terms; Hariyali plays no role in delivery. */
(function () {
  var D = HD;

  /* Where the demo nurseries are. A real location outside this area still shows them, with a note. */
  D.demoArea = { area: 'HSR Layout', line: 'Sector 2, HSR Layout, Bengaluru 560102', lat: 12.9116, lng: 77.6474 };
  D.manualAreas = [
    { area: 'HSR Layout', line: 'Sector 2, HSR Layout, Bengaluru 560102' },
    { area: 'HSR Layout', line: 'Sector 6, HSR Layout, Bengaluru 560102' },
    { area: 'Koramangala', line: '5th Block, Koramangala, Bengaluru 560095' },
    { area: 'Bellandur', line: 'Green Glen Layout, Bellandur, Bengaluru 560103' }
  ];

  /* Plant traits used by the finder (flow 2) and shown as tags. */
  D.traits = {
    snake: { place: ['indoor', 'balcony'], light: ['low', 'medium', 'bright'], care: 'easy', size: ['table', 'floor'] },
    zz: { place: ['indoor'], light: ['low', 'medium'], care: 'easy', size: ['table', 'floor'] },
    aglaonema: { place: ['indoor'], light: ['low', 'medium'], care: 'some', size: ['table'] },
    peacelily: { place: ['indoor'], light: ['low', 'medium'], care: 'some', size: ['table'] },
    pothos: { place: ['indoor', 'balcony'], light: ['medium'], care: 'easy', size: ['table', 'hanging'] },
    fiddle: { place: ['indoor'], light: ['bright'], care: 'lots', size: ['floor'] }
  };
  D.careLabel = { easy: 'Easy care', some: 'Some care', lots: 'Needs attention' };

  /* Price tiers double as a filter (from the meeting: essentials, signature, statement). */
  D.tiers = [
    { id: 'essential', name: 'Essentials', test: function (p) { return p < 400; } },
    { id: 'signature', name: 'Signature', test: function (p) { return p >= 400 && p < 1000; } },
    { id: 'statement', name: 'Statement', test: function (p) { return p >= 1000; } }
  ];

  /* Menu rows: [plant, size, pot, price, bestseller, soldOut].
     rule.maxKm (optional): the nursery does not deliver beyond this distance at all.
     photoDate: day the nursery last photographed its stock (stand-in dates in the demo).
     Delivery rule kinds:
     threshold: free when the nursery's basket >= min AND distance <= radius, else fee
     flat: fee regardless of basket size */
  D.nurseriesM = [
    { id: 'n1', photoDate: '9 Dec', name: 'Hasiru Thota Nursery', area: 'HSR Sector 4', km: 0.9, eta: '30–40 min', rating: 4.6, count: '320',
      kinds: 'Indoor plants, planters', photo: 'assets/photos/nursery-street.jpg', crop: 'c-street',
      rule: { type: 'threshold', min: 1000, radius: 2, fee: 60 }, open: 'Open till 8:00 pm',
      menu: [
        ['snake', 'Small · 25 cm', 'Nursery pot', 249, true], ['snake', 'Medium · 50 cm', 'Ceramic pot', 699],
        ['zz', 'Medium · 40 cm', 'Nursery pot', 449, true], ['pothos', 'Hanging · 30 cm trail', 'Plastic basket', 199],
        ['aglaonema', 'Medium · 35 cm', 'Nursery pot', 379], ['peacelily', 'Small · 30 cm', 'Nursery pot', 299, false, true]
      ] },
    { id: 'n2', photoDate: '9 Dec', name: 'Tulasi Vana Plant House', area: 'HSR Sector 1', km: 1.4, eta: '35–45 min', rating: 4.5, count: '210',
      kinds: 'Hanging plants, herbs', photo: 'assets/photos/plant-pothos.jpg', crop: 'c-pothos',
      rule: { type: 'flat', fee: 40 }, open: 'Open till 7:30 pm',
      menu: [
        ['pothos', 'Hanging · 40 cm trail', 'Coir basket', 249, true], ['pothos', 'Table · 20 cm', 'Ceramic pot', 349],
        ['peacelily', 'Medium · 45 cm', 'Ceramic pot', 549, true], ['snake', 'Small · 25 cm', 'Nursery pot', 229]
      ] },
    { id: 'n3', photoDate: '8 Dec', name: 'Sampige Plant Depot', area: 'Agara', km: 1.8, eta: '40–50 min', rating: 4.4, count: '180',
      kinds: 'Balcony plants, bulk orders', photo: 'assets/photos/extra-nursery-kolkata.jpg', crop: 'c-bench',
      rule: { type: 'flat', fee: 100 }, open: 'Open till 7:00 pm',
      menu: [
        ['snake', 'Medium · 50 cm', 'Nursery pot', 499, true], ['zz', 'Small · 25 cm', 'Nursery pot', 299, false, true],
        ['aglaonema', 'Large · 60 cm', 'Ceramic pot', 899, true], ['pothos', 'Hanging · 30 cm trail', 'Plastic basket', 179],
        ['peacelily', 'Medium · 45 cm', 'Nursery pot', 449]
      ] },
    { id: 'n4', photoDate: '9 Dec', name: 'Kaveri Garden Centre', area: 'HSR Sector 7', km: 2.6, eta: '50–60 min', rating: 4.7, count: '510',
      kinds: 'Statement plants, ceramic planters', photo: 'assets/photos/nursery-path.jpg', crop: 'c-path',
      rule: { type: 'threshold', min: 1000, radius: 2, fee: 80 }, open: 'Open till 8:00 pm',
      menu: [
        ['fiddle', 'Floor · 120 cm', 'Ceramic pot', 1899, true], ['fiddle', 'Medium · 70 cm', 'Nursery pot', 1199, false, true],
        ['zz', 'Large · 70 cm', 'Ceramic pot', 1299, true], ['aglaonema', 'Medium · 35 cm', 'Ceramic pot', 649],
        ['snake', 'Tall · 80 cm', 'Ceramic pot', 1099]
      ] },
    { id: 'n5', photoDate: '7 Dec', name: 'Leafline Nursery', area: 'Koramangala 6th Block', km: 3.4, eta: '55–65 min', rating: 4.2, count: '95',
      kinds: 'Office plants, large floor plants', photo: 'assets/photos/plant-fiddle.jpg', crop: 'c-fiddle',
      rule: { type: 'threshold', min: 1500, radius: 5, fee: 120, maxKm: 3 }, open: 'Open till 7:00 pm',
      menu: [
        ['fiddle', 'Floor · 140 cm', 'Ceramic pot', 2199, true], ['zz', 'Medium · 40 cm', 'Ceramic pot', 799],
        ['peacelily', 'Large · 60 cm', 'Ceramic pot', 899], ['snake', 'Medium · 50 cm', 'Ceramic pot', 749]
      ] },
    { id: 'n6', photoDate: '8 Dec', name: 'Bellandur Greens', area: 'Bellandur', km: 4.1, eta: '—', rating: 4.3, count: '140',
      kinds: 'Flowering plants, seeds', photo: 'assets/photos/plant-peacelily.jpg', crop: 'c-lily',
      rule: { type: 'flat', fee: 90 }, closed: 'Opens 8:00 am tomorrow',
      menu: [['peacelily', 'Small · 30 cm', 'Nursery pot', 279, true], ['pothos', 'Table · 20 cm', 'Nursery pot', 189]] }
  ];

  /* Build item objects once: id is nursery + index, so the cart key is stable. */
  D.nurseriesM.forEach(function (n) {
    n.items = n.menu.map(function (m, i) {
      return { id: n.id + '-' + i, nursery: n.id, plant: m[0], size: m[1], pot: m[2], price: m[3], best: !!m[4], soldOut: !!m[5] };
    });
  });
  /* The nursery's own list, before any change made in the nursery app (applyShops starts from this). */
  D.nurseriesM.forEach(function (n) { n.base = { rule: n.rule, photoDate: n.photoDate, closed: n.closed, open: n.open, items: n.items.slice() }; });

  /* '2026-12-11' or an ISO time becomes '11 Dec'; anything else is shown as given. */
  function shortDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (!m) return String(v);
    return parseInt(m[3], 10) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][parseInt(m[2], 10) - 1];
  }
  function num(v, fallback) { v = Number(v); return isFinite(v) && v >= 0 ? v : fallback; }

  /* Apply what each nursery changed in its own app (Bus.shop): price, sold out, bestseller, added plants,
     delivery rule, photo date. Always starts from the original data, so a reset puts everything back. */
  D.applyShops = function () {
    D.nurseriesM.forEach(function (n) {
      var sh = window.Bus ? window.Bus.shop(n.id) : null;
      var ov = (sh && sh.items) || {};
      n.rule = sh && sh.rule && sh.rule.type ? sh.rule : n.base.rule;
      n.photoDate = sh && sh.photoDate ? shortDate(sh.photoDate) : n.base.photoDate;
      /* Open / closed switch in the nursery app: isOpen false closes the shop, with its own note as the label. */
      var shut = sh && sh.isOpen === false;
      n.closed = shut ? (sh.closed || 'Closed right now') : n.base.closed;
      n.open = !shut && sh && sh.open ? sh.open : n.base.open;
      var have = {};
      var items = n.base.items.map(function (b) {
        have[b.id] = true;
        var o = ov[b.id], it = Object.assign({}, b);
        if (!o) return it;
        it.price = num(o.price, b.price);
        if (o.soldOut !== undefined) it.soldOut = !!o.soldOut;
        if (o.best !== undefined) it.best = !!o.best; else if (o.bestseller !== undefined) it.best = !!o.bestseller;
        return it;
      });
      Object.keys(ov).forEach(function (id) {
        var o = ov[id];
        if (have[id] || !o || !o.added || !D.plants[o.plant] || !D.traits[o.plant]) return;
        items.push({ id: id, nursery: n.id, plant: o.plant, size: o.size || 'Medium', pot: o.pot || 'Nursery pot', price: num(o.price, 0),
          best: !!(o.best || o.bestseller), soldOut: !!o.soldOut, added: true });
      });
      n.items = items;
    });
  };
  /* A nursery's live offers (empty when the nursery app has none, or is not loaded). */
  D.promos = function (nid) { try { return window.Bus ? window.Bus.activePromos(nid) : []; } catch (e) { return []; } };

  D.nurseryById = function (id) { return D.nurseriesM.filter(function (n) { return n.id === id; })[0]; };
  D.itemById = function (id) {
    var n = D.nurseryById(id.split('-')[0]);
    return n && n.items.filter(function (it) { return it.id === id; })[0];
  };

  /* "What are you looking for?" round shortcuts on home; each opens results with a preset. */
  D.shortcuts = [
    { id: 'lowlight', name: 'Low light', photo: 'assets/photos/plant-zz.jpg', preset: { light: 'low' } },
    { id: 'easy', name: 'Easy care', photo: 'assets/photos/plant-snake.jpg', preset: { care: 'easy' } },
    { id: 'hanging', name: 'Hanging', photo: 'assets/photos/plant-pothos.jpg', preset: { size: 'hanging' } },
    { id: 'floor', name: 'Floor plants', photo: 'assets/photos/plant-fiddle.jpg', preset: { size: 'floor' } },
    { id: 'colour', name: 'Colourful leaves', photo: 'assets/photos/plant-aglaonema.jpg', preset: { q: 'aglaonema' } },
    { id: 'flower', name: 'Flowering', photo: 'assets/photos/plant-peacelily.jpg', preset: { q: 'peace lily' } }
  ];

  /* Plant finder: 6 questions, answered with chips. No plant names needed. */
  D.finderQs = [
    { key: 'place', q: 'Where will it live?', opts: [['indoor', 'Inside the home'], ['balcony', 'Balcony'], ['any', 'Not sure']] },
    { key: 'light', q: 'How much light does that spot get?', opts: [['low', 'Low: no sun, away from windows'], ['medium', 'Medium: bright, no direct sun'], ['bright', 'Bright: some direct sun']] },
    { key: 'care', q: 'How much care can you give?', opts: [['easy', 'I forget to water'], ['some', 'Once a week is fine'], ['lots', 'I enjoy looking after plants']] },
    { key: 'size', q: 'What size?', opts: [['table', 'Tabletop'], ['floor', 'Floor plant'], ['hanging', 'Hanging'], ['any', 'Any']] },
    { key: 'budget', q: 'Budget for one plant?', opts: [['300', 'Under ₹300'], ['700', '₹300 to ₹700'], ['9999', 'Above ₹700'], ['any', 'Any']] },
    { key: 'pets', q: 'Pets or small children at home?', opts: [['yes', 'Yes'], ['no', 'No']] }
  ];
})();
