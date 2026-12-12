/* Owned by builder B (insights).
   Sample data for the Insights screens. EVERY number in this file is invented for the demo and the
   screens label it "Sample data". Seasons are general patterns for Bengaluru, not statistics. */
(function () {
  var D = window.HD;
  if (!D) return;

  var H = {};

  /* ---------- Sample sales history for the demo nursery (n1), by item id ---------- */
  H.unitsWeeks4 = { 'n1-0': 38, 'n1-1': 14, 'n1-2': 22, 'n1-3': 29, 'n1-4': 17, 'n1-5': 26, 'n1-6': 30, 'n1-7': 6, 'n1-8': 20, 'n1-9': 8 };
  H.priceThen = { 'n1-0': 249, 'n1-1': 699, 'n1-2': 449, 'n1-3': 199, 'n1-4': 379, 'n1-5': 299, 'n1-6': 120, 'n1-7': 450, 'n1-8': 220, 'n1-9': 150 };

  /* Orders by weekday and time of day over 4 weeks. Rows Monday to Sunday; columns Morning, Afternoon, Evening. */
  H.days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  H.slots = [
    { id: 'am', label: 'Morning', hours: '6 am to 12' },
    { id: 'pm', label: 'Afternoon', hours: '12 to 4 pm' },
    { id: 'ev', label: 'Evening', hours: '4 to 8 pm' }
  ];
  H.grid4 = [[2, 3, 3], [2, 3, 3], [2, 2, 3], [3, 3, 4], [3, 4, 6], [14, 7, 4], [8, 6, 3]];

  /* Orders recorded through the app and as walk-in sales (4 weeks), and repeat buyers */
  H.split4 = { app: 57, walkin: 31 };
  H.repeat = { w4: { buyers: 58, again: 21 }, m3: { buyers: 131, again: 52 } };

  /* Periods. "factor" scales the 4-week sample to 3 months; it is a stand-in, not a measured figure. */
  H.periods = {
    w4: { key: 'w4', label: 'Last 4 weeks', days: 28, factor: 1 },
    m3: { key: 'm3', label: 'Last 3 months', days: 92, factor: 3.2 }
  };

  /* ---------- Stock planner: sample stock counts, by item id ---------- */
  H.stockLeft = { 'n1-0': 6, 'n1-1': 14, 'n1-2': 9, 'n1-3': 110, 'n1-4': 24, 'n1-5': 0, 'n1-6': 5, 'n1-7': 12, 'n1-8': 18, 'n1-9': 7 };
  /* Days each item was out of stock in the last 28 days (sample). */
  H.oosDays28 = { 'n1-0': 2, 'n1-1': 0, 'n1-2': 3, 'n1-3': 0, 'n1-4': 0, 'n1-5': 9, 'n1-6': 4, 'n1-7': 0, 'n1-8': 1, 'n1-9': 0 };

  /* ---------- What buyers near you looked for (last 4 weeks, within 3 km, sample counts) ----------
     from: 'finder' = answers in the plant finder; 'search' = words typed in search.
     match(item, D) tells whether one of the nursery's items answers the need. */
  function isFloor(it) { return /^(floor|tall|large)/i.test(it.size); }
  H.needs = [
    { id: 'easy', from: 'finder', label: 'Easy care: "I forget to water"', n: 143,
      match: function (it) { var t = D.traits[it.plant]; return !!t && t.care === 'easy'; } },
    { id: 'lowlight', from: 'finder', label: 'Low light spots', n: 118,
      match: function (it) { var t = D.traits[it.plant]; return !!t && t.light.indexOf('low') >= 0; } },
    { id: 'under300', from: 'finder', label: 'Under ₹300', n: 97,
      match: function (it) { return it.price < 300; } },
    { id: 'petsafe', from: 'finder', label: 'Safe with pets and small children', n: 64,
      match: function (it) { return !!(D.plants[it.plant] && D.plants[it.plant].pets === true); } },
    { id: 'hanging', from: 'finder', label: 'Hanging plants', n: 52,
      match: function (it) { return /^hanging/i.test(it.size); } },
    { id: 'floor', from: 'finder', label: 'Big floor plants', n: 41,
      match: isFloor },
    { id: 'monstera', from: 'search', label: '"Monstera"', n: 38, match: function () { return false; } },
    { id: 'flowering', from: 'finder', label: 'Flowering plants', n: 33,
      match: function (it) { return it.plant === 'peacelily'; } },
    { id: 'tulsi', from: 'search', label: '"Tulsi"', n: 31, match: function () { return false; } },
    { id: 'jasmine', from: 'search', label: '"Jasmine"', n: 22, match: function () { return false; } }
  ];

  /* ---------- Seasons: general patterns for Bengaluru, not statistics ----------
     from / to are [month, day]; dates of lunar festivals move every year, so they say so.
     lift: sample multiple of a normal week's orders (Sample data). plants: D.plants ids worth planning. */
  H.seasons = [
    { id: 'summer', name: 'Summer heat', from: [3, 1], to: [5, 31], plants: ['snake', 'zz'],
      pattern: 'Hot weeks usually send people looking for plants that cope with heat and missed waterings.',
      offer: 'Hardy plants for hot weeks', lift: 1.1 },
    { id: 'ugadi', name: 'Ugadi', from: [3, 20], to: [4, 5], plants: ['peacelily', 'aglaonema'], moves: true,
      pattern: 'Festival and house-warming gifts usually pick up around Ugadi. The date moves every year.',
      offer: 'Ugadi gifts', lift: 1.3 },
    { id: 'mothers', name: "Mother's Day", from: [5, 5], to: [5, 12], plants: ['peacelily', 'pothos'],
      pattern: 'Flowering and easy gift plants are a common choice for this weekend.',
      offer: "Mother's Day gifts", lift: 1.4 },
    { id: 'monsoon', name: 'Monsoon planting season', from: [6, 1], to: [9, 15], plants: ['pothos', 'aglaonema', 'peacelily'],
      pattern: 'Planting season: rain helps new plants settle in, so buyers tend to add plants and repot.',
      offer: 'Monsoon planting', lift: 1.5 },
    { id: 'ganesh', name: 'Ganesh Chaturthi', from: [8, 25], to: [9, 15], plants: ['peacelily', 'aglaonema'], moves: true,
      pattern: 'Festival decoration and gifts. The date moves every year.',
      offer: 'Festival decor', lift: 1.3 },
    { id: 'diwali', name: 'Diwali gifting', from: [10, 15], to: [11, 15], plants: ['aglaonema', 'zz', 'snake'], moves: true,
      pattern: 'Gifting weeks: easy plants in nice pots are a common gift. The date moves every year.',
      offer: 'Diwali gift plants', lift: 1.6 },
    { id: 'xmas', name: 'Christmas and New Year', from: [12, 15], to: [1, 2], plants: ['pothos', 'snake', 'zz'],
      pattern: 'Small gift plants and a fresh start for the home are a common pattern in these weeks.',
      offer: 'Christmas gift plants', lift: 1.4 },
    { id: 'sankranti', name: 'Sankranti and Pongal', from: [1, 10], to: [1, 16], plants: ['peacelily', 'pothos'],
      pattern: 'Harvest festival: buyers often look for flowering plants and decorated pots.',
      offer: 'Sankranti plants', lift: 1.3 },
    { id: 'lalbagh', name: 'Lalbagh flower show', from: [1, 15], to: [1, 27], plants: ['peacelily', 'aglaonema'],
      pattern: 'Lalbagh usually holds a flower show around Republic Day, and interest in flowers and colourful leaves tends to rise.',
      offer: 'Flower show week', lift: 1.2 },
    { id: 'valentine', name: "Valentine's gifting", from: [2, 5], to: [2, 14], plants: ['peacelily', 'pothos'],
      pattern: 'Small flowering and heart-shaped-leaf plants are a common gift choice.',
      offer: "Valentine's gifts", lift: 1.5 }
  ];

  /* ---------- Area prices: anonymised, sample. Group = nurseries within 3 km, including the demo nursery. ---------- */
  H.area = {
    radiusKm: 3, minGroup: 5, groupSize: 7, smallDemoSize: 3,
    prices: {
      'n1-0': { lo: 199, med: 229, hi: 279 },
      'n1-1': { lo: 549, med: 649, hi: 749 },
      'n1-2': { lo: 399, med: 459, hi: 549 },
      'n1-3': { lo: 149, med: 189, hi: 229 },
      'n1-4': { lo: 349, med: 399, hi: 499 },
      'n1-5': { lo: 249, med: 279, hi: 349 }
    }
  };

  /* ---------- Plans: proposed, not live ---------- */
  H.plan = {
    price: 499, trialDays: 30,
    free: ['Your own sales summary', 'What sells, when and how much', 'App and walk-in split'],
    paid: [
      { id: 'in-search', label: 'What buyers nearby looked for' },
      { id: 'in-season', label: 'Season preview: what is coming up' },
      { id: 'in-stock', label: 'Stock planner' },
      { id: 'in-area', label: 'Your prices against the area' }
    ]
  };

  window.InsightsData = H;

  /* Presenter rail: the insights chapter lists these extra screens. */
  var extra = ['in-search', 'in-season', 'in-stock', 'in-area', 'in-plan'];
  (D.chapters || []).forEach(function (c) {
    if (c.key === 'insights') {
      c.screens = c.screens || [];
      extra.forEach(function (id) { if (c.screens.indexOf(id) < 0) c.screens.push(id); });
    }
  });
})();
