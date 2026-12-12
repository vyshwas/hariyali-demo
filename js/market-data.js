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

  /* Menu rows: [plant or product id, size, pot or pack, price, bestseller, soldOut]. Planters and soil come after the plants.
     rule.maxKm: how far the nursery delivers. Beyond it the buyer list leaves the nursery out.
     photoDate: day the nursery last photographed its stock (stand-in dates in the demo).
     Delivery rule kinds:
     threshold: free when the nursery's basket >= min AND distance <= radius, else fee
     flat: fee regardless of basket size */
  D.nurseriesM = [
    { id: 'n1', photoDate: '9 Dec', name: 'Hasiru Thota Nursery', area: 'HSR Sector 4', km: 0.9, eta: '30–40 min', rating: 4.6, count: '320',
      kinds: 'Indoor plants, planters', photo: 'assets/photos/nursery-street.jpg', crop: 'c-street',
      rule: { type: 'threshold', min: 1000, radius: 2, fee: 60, maxKm: 3 }, open: 'Open till 8:00 pm',
      menu: [
        ['snake', 'Small · 25 cm', 'Nursery pot', 249, true], ['snake', 'Medium · 50 cm', 'Ceramic pot', 699],
        ['zz', 'Medium · 40 cm', 'Nursery pot', 449, true], ['pothos', 'Hanging · 30 cm trail', 'Plastic basket', 199],
        ['aglaonema', 'Medium · 35 cm', 'Nursery pot', 379], ['peacelily', 'Small · 30 cm', 'Nursery pot', 299, false, true],
        ['pot-terracotta', '6 inch', 'Clay', 120], ['pot-ceramic', '5 inch', 'Glazed', 450], ['soil-mix', '5 kg bag', 'Bag', 220], ['soil-vermi', '2 kg bag', 'Bag', 150]
      ] },
    { id: 'n2', photoDate: '9 Dec', name: 'Tulasi Vana Plant House', area: 'HSR Sector 1', km: 1.4, eta: '35–45 min', rating: 4.5, count: '210',
      kinds: 'Hanging plants, herbs', photo: 'assets/photos/plant-pothos.jpg', crop: 'c-pothos',
      rule: { type: 'flat', fee: 40, maxKm: 3 }, open: 'Open till 7:30 pm',
      menu: [
        ['pothos', 'Hanging · 40 cm trail', 'Coir basket', 249, true], ['pothos', 'Table · 20 cm', 'Ceramic pot', 349],
        ['peacelily', 'Medium · 45 cm', 'Ceramic pot', 549, true], ['snake', 'Small · 25 cm', 'Nursery pot', 229],
        ['pot-plastic', '6 inch', 'Plastic', 40], ['pot-terracotta', '6 inch', 'Clay', 110], ['soil-mix', '5 kg bag', 'Bag', 199]
      ] },
    { id: 'n3', photoDate: '8 Dec', name: 'Sampige Plant Depot', area: 'Agara', km: 1.8, eta: '40–50 min', rating: 4.4, count: '180',
      kinds: 'Balcony plants, bulk orders', photo: 'assets/photos/extra-nursery-kolkata.jpg', crop: 'c-bench',
      rule: { type: 'flat', fee: 100, maxKm: 4 }, open: 'Open till 7:00 pm',
      menu: [
        ['snake', 'Medium · 50 cm', 'Nursery pot', 499, true], ['zz', 'Small · 25 cm', 'Nursery pot', 299, false, true],
        ['aglaonema', 'Large · 60 cm', 'Ceramic pot', 899, true], ['pothos', 'Hanging · 30 cm trail', 'Plastic basket', 179],
        ['peacelily', 'Medium · 45 cm', 'Nursery pot', 449],
        ['pot-terracotta', '6 inch', 'Clay', 99, true], ['pot-plastic', '6 inch', 'Plastic', 35], ['soil-mix', '5 kg bag', 'Bag', 180], ['soil-vermi', '2 kg bag', 'Bag', 130]
      ] },
    { id: 'n4', photoDate: '9 Dec', name: 'Kaveri Garden Centre', area: 'HSR Sector 7', km: 2.6, eta: '50–60 min', rating: 4.7, count: '510',
      kinds: 'Statement plants, ceramic planters', photo: 'assets/photos/nursery-path.jpg', crop: 'c-path',
      rule: { type: 'threshold', min: 1000, radius: 2, fee: 80, maxKm: 6 }, open: 'Open till 8:00 pm',
      menu: [
        ['fiddle', 'Floor · 120 cm', 'Ceramic pot', 1899, true], ['fiddle', 'Medium · 70 cm', 'Nursery pot', 1199, false, true],
        ['zz', 'Large · 70 cm', 'Ceramic pot', 1299, true], ['aglaonema', 'Medium · 35 cm', 'Ceramic pot', 649],
        ['snake', 'Tall · 80 cm', 'Ceramic pot', 1099],
        ['pot-ceramic', '5 inch', 'Glazed', 499, true], ['pot-terracotta', '6 inch', 'Clay', 140], ['soil-mix', '5 kg bag', 'Bag', 260]
      ] },
    { id: 'n5', photoDate: '7 Dec', name: 'Leafline Nursery', area: 'Koramangala 6th Block', km: 3.4, eta: '55–65 min', rating: 4.2, count: '95',
      kinds: 'Office plants, large floor plants', photo: 'assets/photos/plant-fiddle.jpg', crop: 'c-fiddle',
      rule: { type: 'threshold', min: 1500, radius: 5, fee: 120, maxKm: 3 }, open: 'Open till 7:00 pm',
      menu: [
        ['fiddle', 'Floor · 140 cm', 'Ceramic pot', 2199, true], ['zz', 'Medium · 40 cm', 'Ceramic pot', 799],
        ['peacelily', 'Large · 60 cm', 'Ceramic pot', 899], ['snake', 'Medium · 50 cm', 'Ceramic pot', 749],
        ['pot-ceramic', '5 inch', 'Glazed', 549], ['soil-mix', '5 kg bag', 'Bag', 240]
      ] },
    { id: 'n6', photoDate: '8 Dec', name: 'Bellandur Greens', area: 'Bellandur', km: 4.1, eta: '—', rating: 4.3, count: '140',
      kinds: 'Flowering plants, seeds', photo: 'assets/photos/plant-peacelily.jpg', crop: 'c-lily',
      rule: { type: 'flat', fee: 90, maxKm: 6 }, closed: 'Opens 8:00 am tomorrow',
      menu: [['peacelily', 'Small · 30 cm', 'Nursery pot', 279, true], ['pothos', 'Table · 20 cm', 'Nursery pot', 189], ['soil-vermi', '2 kg bag', 'Bag', 140], ['pot-plastic', '6 inch', 'Plastic', 45]] }
  ];

  /* What a nursery sells: plants, planters, soil. Plants come first in every menu, so item ids stay stable. */
  D.categories = [{ id: 'all', name: 'All' }, { id: 'plant', name: 'Plants' }, { id: 'planter', name: 'Planters' }, { id: 'soil', name: 'Soil' }];
  var UNITS = [14, 8, 11, 20, 6, 9, 16, 5, 12, 18, 7, 10];
  /* The demo nursery's own counts, shared with the stock planner in the nursery app. */
  var UNITS_SEED = { 'n1-0': 6, 'n1-1': 14, 'n1-2': 9, 'n1-3': 110, 'n1-4': 24, 'n1-5': 0, 'n1-6': 5, 'n1-7': 12, 'n1-8': 18, 'n1-9': 7 };

  /* Build item objects once: id is nursery + index, so the cart key is stable. */
  D.nurseriesM.forEach(function (n) {
    n.items = n.menu.map(function (m, i) {
      var kind = (D.plants[m[0]] && D.plants[m[0]].kind) || 'plant';
      /* Units in stock: a sold-out row has 0; the rest get a steady demo number. The nursery app edits it. */
      var id = n.id + '-' + i, units = m[5] ? 0 : (UNITS_SEED[id] != null ? UNITS_SEED[id] : UNITS[(i + n.id.charCodeAt(1)) % UNITS.length]);
      return { id: id, nursery: n.id, plant: m[0], kind: kind, size: m[1], pot: m[2], price: m[3], best: !!m[4], soldOut: !!m[5], units: units };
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
        if (o.units !== undefined) it.units = num(o.units, b.units);
        if (o.photo) it.photo = o.photo;
        if (it.units === 0) it.soldOut = true;
        return it;
      });
      Object.keys(ov).forEach(function (id) {
        var o = ov[id];
        if (have[id] || !o || !o.added || !D.plants[o.plant]) return;
        items.push({ id: id, nursery: n.id, plant: o.plant, kind: D.plants[o.plant].kind || 'plant', size: o.size || 'Medium', pot: o.pot || 'Nursery pot', price: num(o.price, 0),
          best: !!(o.best || o.bestseller), soldOut: !!o.soldOut, units: num(o.units, 10), photo: o.photo || null, added: true });
      });
      n.items = items;
    });
  };
  /* A nursery's live offers (empty when the nursery app has none, or is not loaded). */
  /* Optional: a Google Apps Script web-app URL. When set, each placed order (with the buyer's details) is posted to
     that Google Sheet. Empty by default, so nothing leaves the browser. See docs/GOOGLE-SHEET.md. */
  D.sheetUrl = '';

  /* Seasons: the nursery app drafts an offer from each; the buyer app shows the next one as the nudge on home.
     from: [month 0-11, day] when buying starts; on: the day itself. plants: null means the whole shop. */
  D.seasons = [
    { id: 'xmas', name: 'Christmas', from: [11, 18], on: [11, 25], why: 'Peace lilies and aglaonema are bought as gifts this week.', title: 'Christmas: 10% off above ₹600', kind: 'percent', value: 10, min: 600, plants: ['peacelily', 'aglaonema'],
      buyer: 'A plant is a gift that lasts past the season.', cta: 'See gift plants' },
    { id: 'newyear', name: 'New Year', from: [11, 28], on: [0, 1], why: 'People refresh their homes for the new year.', title: 'New Year: free delivery above ₹800', kind: 'freeDelivery', value: 0, min: 800, plants: null,
      buyer: 'Start the year with something green on your desk.', cta: 'See easy plants', pick: ['snake', 'zz', 'pothos'] },
    { id: 'sankranti', name: 'Sankranti', from: [0, 10], on: [0, 14], why: 'Homes are cleaned and decorated for the festival.', title: 'Sankranti: ₹75 off above ₹750', kind: 'flat', value: 75, min: 750, plants: null,
      buyer: 'Fresh plants for a freshly cleaned home.', cta: 'See plants', pick: ['pothos', 'aglaonema', 'peacelily'] },
    { id: 'valentine', name: 'Valentine\'s Day', from: [1, 7], on: [1, 14], why: 'A flowering plant is a gift that lasts.', title: 'Valentine\'s: 15% off flowering plants', kind: 'percent', value: 15, min: 300, plants: ['peacelily'],
      buyer: 'Flowers wilt in a week. A peace lily keeps flowering.', cta: 'See flowering plants' },
    { id: 'summer', name: 'Summer', from: [2, 15], why: 'Hot months: buyers look for plants that need little water.', title: 'Summer: 10% off easy-care plants', kind: 'percent', value: 10, min: 400, plants: ['snake', 'zz'],
      buyer: 'Hot months ahead. These need water once in two weeks.', cta: 'See low-water plants' }
  ];
  /* Days until a season starts; one that started up to a week ago counts as on now (0 or less). */
  D.daysTo = function (md) {
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var d = new Date(now.getFullYear(), md[0], md[1]);
    if ((d - today) / 86400000 < -7) d.setFullYear(d.getFullYear() + 1);
    return Math.round((d - today) / 86400000);
  };

  D.promos = function (nid) { try { return window.Bus ? window.Bus.activePromos(nid) : []; } catch (e) { return []; } };

  /* The photo a buyer sees for an item: the nursery's own upload when it has one, else the catalogue photo. */
  D.photoOf = function (it) { return (it && it.photo) || (it && D.plants[it.plant] ? D.plants[it.plant].photo : ''); };
  /* Stock a buyer can order: none when sold out. */
  D.stockOf = function (it) { return it.soldOut ? 0 : (it.units == null ? 99 : it.units); };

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
