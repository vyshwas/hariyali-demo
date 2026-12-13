/* All demo content. Fictional client and gardener. Nothing here is a real result. */
(function () {
  var D = {};

  D.client = { name: 'Dr. Meera Rao', space: 'Dental clinic reception', area: 'HSR Layout, Sector 2', budget: 30000 };
  D.gardener = { name: 'Ravi Kumar', title: 'Hariyali-trained', level: 'Level 2', years: '4 years in nurseries' };

  /* ---------- Catalogue (six plants with photos) ---------- */
  D.plants = {
    snake: { id: 'snake', name: 'Snake plant', latin: 'Sansevieria', photo: 'assets/photos/plant-snake.jpg', light: 'Low to bright', ac: 'Handles AC', pets: false, water: 'Every 2 to 3 weeks', why: 'Handles AC and low light.' },
    zz: { id: 'zz', name: 'ZZ plant', latin: 'Zamioculcas zamiifolia', photo: 'assets/photos/plant-zz.jpg', light: 'Low to medium', ac: 'Handles AC', pets: false, water: 'Every 2 to 3 weeks', why: 'Copes with low light and missed waterings.' },
    aglaonema: { id: 'aglaonema', name: 'Aglaonema', latin: 'Aglaonema', photo: 'assets/photos/plant-aglaonema.jpg', light: 'Low to medium', ac: 'Fair', pets: false, water: 'When the top 3 cm is dry', why: 'Colour for medium light; keep out of direct AC air.' },
    peacelily: { id: 'peacelily', name: 'Peace lily', latin: 'Spathiphyllum', photo: 'assets/photos/plant-peacelily.jpg', light: 'Low to medium', ac: 'Fair', pets: false, water: 'When the top 3 cm is dry', why: 'Soft shape for corners with medium light.' },
    pothos: { id: 'pothos', name: 'Marble Queen pothos', latin: 'Epipremnum aureum', photo: 'assets/photos/plant-pothos.jpg', light: 'Medium', ac: 'Fair', pets: false, water: 'When the top 3 cm is dry', why: 'Trails from a shelf; needs medium light.' },
    fiddle: { id: 'fiddle', name: 'Fiddle-leaf fig', latin: 'Ficus lyrata', photo: 'assets/photos/plant-fiddle.jpg', light: 'Bright', ac: 'Dislikes AC draught', pets: false, water: 'When the top 5 cm is dry', why: 'Needs bright light and no AC draught.' }
  };

  /* ---------- Bundles ---------- */
  D.finishes = { terracotta: 'Terracotta', charcoal: 'Charcoal', ivory: 'Ivory' };
  D.bundles = [
    { id: 'essential', name: 'Essential', price: 12400, count: 7, finish: 'terracotta', care: 1500, light: 'Fits the counter and the floor by the entrance', items: [['snake', 1], ['zz', 2], ['aglaonema', 2], ['pothos', 2]] },
    { id: 'signature', name: 'Signature', price: 23600, count: 12, finish: 'charcoal', care: 2200, recommended: true, light: 'Fits all five measured spots', items: [['snake', 2], ['aglaonema', 3], ['zz', 2], ['peacelily', 2], ['pothos', 3]] },
    { id: 'statement', name: 'Statement', price: 40900, count: 18, finish: 'ivory', care: 3300, light: 'Adds two plants that need bright light', items: [['snake', 3], ['aglaonema', 4], ['zz', 3], ['peacelily', 3], ['pothos', 3], ['fiddle', 2]] }
  ];
  D.quote = {
    lines: [['Plants (12)', 16400], ['Planters, charcoal (12)', 7200]],
    total: 23600, advance: 11800, balance: 11800
  };

  /* ---------- Light spots (lux) ---------- */
  D.bands = {
    low: { label: 'Low light', cls: 'low' },
    medium: { label: 'Medium light', cls: 'medium' },
    bright: { label: 'Bright light', cls: 'bright' }
  };
  D.spots = {
    counter: { id: 'counter', name: 'Counter end', lux: 620, band: 'medium', inView: true },
    floor: { id: 'floor', name: 'Beside counter (floor)', lux: 380, band: 'low', inView: true },
    window: { id: 'window', name: 'Window desk', lux: 1900, band: 'bright', inView: true },
    entrance: { id: 'entrance', name: 'Entrance', lux: 1800, band: 'bright', inView: false },
    waiting: { id: 'waiting', name: 'Waiting corner', lux: 240, band: 'low', inView: false }
  };
  /* Floor plan positions, in % of the plan box (390 x 590) */
  D.planSpots = {
    counter: { x: 26.7, y: 56.8 },
    floor: { x: 14, y: 64 },
    window: { x: 60.3, y: 14.8 }
  };

  /* ---------- Seats: 3 columns x 2 rows. Row A is nearer the counter. ---------- */
  D.seatCols = [8, 14.5, 18.5];          // cropLeft, % of image width
  D.seatRowZoom = { A: 1.15, B: 1.0 };
  D.seats = [
    { id: 'A1', row: 'A', col: 0, x: 27, y: 76 }, { id: 'A2', row: 'A', col: 1, x: 50, y: 76 }, { id: 'A3', row: 'A', col: 2, x: 73, y: 76 },
    { id: 'B1', row: 'B', col: 0, x: 27, y: 89 }, { id: 'B2', row: 'B', col: 1, x: 50, y: 89 }, { id: 'B3', row: 'B', col: 2, x: 73, y: 89 }
  ];
  D.defaultSeat = 'B2';
  D.maxRight = 64;                   // privacy blur patches sit at x 70-92%; never show past 64%

  /* ---------- Plants composited into the clinic photo (image-space %) ----------
     x,y: base point = bottom-centre of the pot. h: total height as % of image height.
     pot: share of that height taken by the planter. cut: source cut-out, ar its width/height. */
  D.placements = [
    { id: 'snake', plant: 'snake', label: 'Snake plant', spot: 'floor', cut: 'assets/cutouts/snake.png', ar: 578 / 900, x: 24.8, y: 95.5, h: 39.5, pot: 0.25, depth: 1.25, grade: 'floor', mirror: false,
      aria: 'Snake plant on the floor beside the counter' },
    { id: 'aglaonema1', cover: true, plant: 'aglaonema', label: 'Aglaonema', spot: 'counter', cut: 'assets/cutouts/aglaonema.png', ar: 593 / 900, x: 29.3, y: 62.1, h: 33, pot: 0.24, potar: '146 / 110', depth: 1.0, grade: 'counter', mirror: false, wrap: true,
      aria: 'Aglaonema on the counter end' },
    { id: 'aglaonema2', plant: 'aglaonema', label: 'Aglaonema', spot: 'window', cut: 'assets/cutouts/aglaonema.png', ar: 593 / 900, x: 47, y: 56.5, h: 11, pot: 0.30, potar: '118 / 110', depth: 0.85, grade: 'counter', mirror: true,
      aria: 'Aglaonema on the inner desk by the window' }
  ];

  /* ---------- Drafting boxes (image-space %, centre x,y and size) ---------- */
  D.draftBoxes = [
    { id: 'window', label: 'Window, east', note: 'Bright, behind frosted glass', x: 45, y: 47.5, w: 20, h: 15, tone: 'sun' },
    { id: 'counter', label: 'Reception counter', note: 'Medium', x: 60, y: 75, w: 18, h: 11, tone: 'leaf' },
    { id: 'vent', label: 'Ceiling AC vent', note: 'Draught: avoid', x: 58, y: 18, w: 14, h: 9, tone: 'warn' },
    { id: 'split', label: 'Split AC', note: 'AC unit', x: 13, y: 35, w: 14, h: 8, tone: 'warn' }
  ];
  D.draftSteps = ['Reading your photo', 'Finding bright and shaded spots', 'Marking AC draughts', 'Matching plants to your budget'];

  /* ---------- Site check readings and order timeline ---------- */
  D.readings = [['Entrance', 1800], ['Window desk', 1900], ['Counter', 620], ['Coffee table', 410], ['Waiting corner', 240]];
  D.slots = ['Tomorrow, 10:00 am', 'Wednesday, 11:30 am', 'Thursday, 4:00 pm'];

  /* ---------- Nursery Walk ---------- */
  D.nurseries = [
    { id: 'A', name: 'Partner nursery A (demo)', score: 4.8, pass: 92, replaces: true, dist: '3.4 km', chosen: true },
    { id: 'B', name: 'Partner nursery B (demo)', score: 4.6, pass: 88, replaces: true, dist: '4.9 km' },
    { id: 'C', name: 'Partner nursery C (demo)', score: 4.3, pass: 81, replaces: false, dist: '5.7 km' }
  ];
  D.checks = ['Right plant', 'Size', 'Leaves', 'Pests', 'Stem and base', 'Roots', 'Soil', 'New growth', 'Pot', 'Shade-grown, fit for the spot'];
  /* Hotspots: image-space % of the cropped bench world (x of full width, y within the crop y 25-100%). */
  D.hotspots = [
    { id: 'H1', n: 1, plant: 'aglaonema', name: 'Aglaonema', tag: 'HY-0412', x: 58, y: 10, time: '10:36', result: 'pass', fail: [], photos: 3, note: 'Pink-leaf variety on the bench; your plant is chosen from the same stock.' },
    { id: 'H2', n: 2, plant: 'snake', name: 'Snake plant', tag: 'HY-0409', x: 40, y: 21.5, time: '10:34', result: 'pass', fail: [], photos: 3, note: 'Cylindrical-leaf snake plant on the bench.' },
    { id: 'H3', n: 3, plant: 'aglaonema', name: 'Aglaonema', tag: 'HY-0415', x: 26.5, y: 6.5, time: '10:41', result: 'fail', fail: [4, 5], photos: 3,
      reason: 'Soft, dark base; roots not holding the soil.', swap: 'Swapped with a plant from bench C. Passed 10:47.', note: 'Pink-leaf variety on the bench.' }
  ];
  D.nurseryStatus = { checked: 9, total: 12, passedFirst: 11, rejected: 1, updated: '10:49' };

  /* ---------- Care card (three languages) ---------- */
  D.careCard = {
    en: { title: 'Care card for your team', lines: [
      ['Snake plant', 'Water every 2 to 3 weeks.'],
      ['Pothos, aglaonema, peace lily', 'Water only when the top 3 cm of soil is dry.'],
      ['Wet soil', 'If the soil is still wet, do not water.'],
      ['AC air', 'Keep AC air from blowing straight onto the leaves.'],
      ['Something looks wrong', 'If a leaf turns yellow or soft, send us a photo on WhatsApp.']
    ] },
    kn: { title: 'ನಿಮ್ಮ ಸಿಬ್ಬಂದಿಗೆ ಆರೈಕೆ ಕಾರ್ಡ್', lines: [
      ['ಸ್ನೇಕ್ ಪ್ಲಾಂಟ್', '2 ರಿಂದ 3 ವಾರಕ್ಕೊಮ್ಮೆ ನೀರು ಹಾಕಿ.'],
      ['ಪೋಥೋಸ್, ಅಗ್ಲಾನಿಮಾ, ಪೀಸ್ ಲಿಲಿ', 'ಮಣ್ಣಿನ ಮೇಲ್ಭಾಗ 3 ಸೆಂ.ಮೀ. ಒಣಗಿದಾಗ ಮಾತ್ರ ನೀರು ಹಾಕಿ.'],
      ['ಒದ್ದೆ ಮಣ್ಣು', 'ಮಣ್ಣು ಇನ್ನೂ ಒದ್ದೆಯಾಗಿದ್ದರೆ ನೀರು ಹಾಕಬೇಡಿ.'],
      ['ಎಸಿ ಗಾಳಿ', 'ಎಸಿ ಗಾಳಿ ಎಲೆಗಳ ಮೇಲೆ ನೇರವಾಗಿ ಬೀಳದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.'],
      ['ಏನಾದರೂ ಸರಿಯಿಲ್ಲ ಎನಿಸಿದರೆ', 'ಎಲೆ ಹಳದಿ ಅಥವಾ ಮೆತ್ತಗಾದರೆ, ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಫೋಟೋ ಕಳುಹಿಸಿ.']
    ] },
    hi: { title: 'आपकी टीम के लिए देखभाल कार्ड', lines: [
      ['स्नेक प्लांट', 'हर 2 से 3 हफ़्ते में पानी दें।'],
      ['पोथोस, एग्लोनिमा, पीस लिली', 'मिट्टी की ऊपरी 3 सेमी परत सूखने पर ही पानी दें।'],
      ['गीली मिट्टी', 'अगर मिट्टी अभी गीली है, तो पानी न दें।'],
      ['एसी की हवा', 'एसी की हवा सीधे पत्तों पर न पड़ने दें।'],
      ['कुछ ठीक न लगे', 'अगर पत्ता पीला या नरम हो जाए, तो व्हाट्सऐप पर फ़ोटो भेजें।']
    ] }
  };

  /* ---------- Care plan ---------- */
  D.carePlans = [
    { id: 'monthly', name: 'Monthly', price: '₹2,200', unit: 'a month', detail: '2 visits a month. Cancel any month.' },
    { id: 'six', name: '6 months upfront', price: '₹11,600', unit: 'for 6 months', detail: 'Saves 12% against paying monthly. Setup fee waived.', save: 'Save 12%' }
  ];
  D.covered = [
    'Two visits a month, under 45 minutes for 12 plants',
    'Watering check, leaf cleaning, pruning, pest check',
    'A score of 1 to 5 for every plant',
    'A photo report on WhatsApp the same day',
    'Free replacement of plants under care that decline'
  ];
  D.notCovered = [
    'Plants moved by you or your team to a spot we did not agree',
    'Physical damage',
    'Staff ignoring the care card after a written reminder',
    'Plants that are not part of this order',
    'Problems after the plan has ended'
  ];

  /* ---------- Dashboard ---------- */
  D.health = [
    ['snake', 5], ['snake', 5], ['aglaonema', 4], ['aglaonema', 5], ['aglaonema', 2, true],
    ['zz', 5], ['zz', 4], ['peacelily', 4], ['peacelily', 5], ['pothos', 4], ['pothos', 5], ['pothos', 4]
  ];
  D.visit = {
    date: 'Fri 11 Dec', mins: 38, by: 'Ravi Kumar', sent: '11:06',
    actions: ['Watered 6 plants, skipped 4 with wet soil', 'Cleaned leaves on 5 plants', 'Pruned 2 pothos vines', 'Flagged 1 aglaonema for replacement'],
    photos: ['pothos', 'aglaonema', 'snake']
  };

  /* ---------- Planters and soil (kind marks them; they have no plant traits) ---------- */
  D.goods = {
    'pot-terracotta': { id: 'pot-terracotta', kind: 'planter', name: 'Terracotta pot', latin: '', photo: 'assets/photos/good-terracotta.jpg' },
    'pot-ceramic': { id: 'pot-ceramic', kind: 'planter', name: 'Ceramic planter', latin: '', photo: 'assets/photos/good-ceramic.jpg' },
    'pot-plastic': { id: 'pot-plastic', kind: 'planter', name: 'Plastic nursery pot', latin: '', photo: 'assets/photos/good-plastic.jpg' },
    'soil-mix': { id: 'soil-mix', kind: 'soil', name: 'Potting mix', latin: '', photo: 'assets/photos/good-pottingmix.jpg' },
    'soil-vermi': { id: 'soil-vermi', kind: 'soil', name: 'Vermicompost', latin: '', photo: 'assets/photos/good-vermicompost.jpg' }
  };
  Object.keys(D.plants).forEach(function (k) { D.plants[k].kind = 'plant'; });
  /* Planters and soil sit in the same lookup as plants, so any item resolves through D.plants[item.plant]. */
  Object.keys(D.goods).forEach(function (k) { D.plants[k] = D.goods[k]; });

  /* ---------- Credits (mirrors assets/credits.json; file:// cannot fetch it) ---------- */
  D.credits = [
    { key: 'space-clinic', title: 'Clinic reception, HSR Layout, Bangalore (file title withheld here; see the source link)', author: 'Archivelens', license: 'CC0', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', source: 'https://commons.wikimedia.org/wiki/File:Dreamsmilez_Clinic_Bangalore_HSR_Layout.jpg', note: 'Reception of a real HSR Layout clinic, used for illustration only; not a Hariyali client, no affiliation. Name plate and QR code blurred.', mod: 'cropped, colour-graded' },
    { key: 'hsr-street', title: '20th cross, Sector 3, HSR Layout, Bengaluru.jpg', author: 'Devender Goyal', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:20th_cross,_Sector_3,_HSR_Layout,_Bengaluru.jpg', note: 'A residential street in HSR Layout, used as the opening shot of the nursery walk. Number plates blurred.', mod: 'resized, number plates blurred, colour-graded' },
    { key: 'nursery-street', title: 'Munnilakshmi Nursery 10-5-2011 6-58-26 AM.JPG', author: 'Amol.Gaitonde', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0', source: 'https://commons.wikimedia.org/wiki/File:Munnilakshmi_Nursery_10-5-2011_6-58-26_AM.JPG', note: 'A real Bengaluru nursery used for illustration only; not a Hariyali partner.', mod: 'cropped, colour-graded' },
    { key: 'nursery-path', title: 'Munnilakshmi Nursery 10-5-2011 6-33-15 AM.JPG', author: 'Amol.Gaitonde', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0', source: 'https://commons.wikimedia.org/wiki/File:Munnilakshmi_Nursery_10-5-2011_6-33-15_AM.JPG', note: 'A real Bengaluru nursery used for illustration only; not a Hariyali partner.', mod: 'cropped, colour-graded' },
    { key: 'extra-nursery-kolkata', title: 'Plants and cacti photographed at a nursery in Karunamoyee, Kolkata, West Bengal, India, January 30, 2024.jpg', author: 'Billjones94', license: 'CC0', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', source: 'https://commons.wikimedia.org/wiki/File:Plants_and_cacti_photographed_at_a_nursery_in_Karunamoyee,_Kolkata,_West_Bengal,_India,_January_30,_2024.jpg', note: 'A nursery in Karunamoyee, Kolkata, used to illustrate a partner nursery bench; not a Hariyali partner.', mod: 'cropped, colour-graded' },
    { key: 'plant-snake', title: 'Sansevieria in pot.jpg', author: 'Mokkie', license: 'Public domain', licenseUrl: '', source: 'https://commons.wikimedia.org/wiki/File:Sansevieria_in_pot.jpg', mod: '' },
    { key: 'plant-zz', title: 'Millonaria (Zamioculcas zamiifolia).jpg', author: 'Muago', license: 'CC0', licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en', source: 'https://commons.wikimedia.org/wiki/File:Millonaria_(Zamioculcas_zamiifolia).jpg', mod: '' },
    { key: 'plant-aglaonema', title: 'Aglaonema dalam pot.jpg', author: 'Sigit Jati', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Aglaonema_dalam_pot.jpg', mod: '' },
    { key: 'plant-peacelily', title: 'Peace Lily bloom.jpg', author: 'Laksh9', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0', source: 'https://commons.wikimedia.org/wiki/File:Peace_Lily_bloom.jpg', mod: '' },
    { key: 'plant-pothos', title: 'Epipremnum aureum (Marble Queen) houseplant (cropped).png', author: 'Spnq', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Epipremnum_aureum_(Marble_Queen)_houseplant_(cropped).png', mod: '' },
    { key: 'plant-fiddle', title: 'Fiddle Leaf Fig in pot.jpg', author: 'Author not stated in machine-readable form; see the source page', license: 'CC BY-SA 3.0', licenseUrl: 'http://creativecommons.org/licenses/by-sa/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Fiddle_Leaf_Fig_in_pot.jpg', mod: '' },
    { key: 'good-terracotta', title: 'Flower Pots (7958675534).jpg', author: 'Simon Q from United Kingdom', license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0', source: 'https://commons.wikimedia.org/wiki/File:Flower_Pots_(7958675534).jpg', mod: 'cropped square, resized' },
    { key: 'good-ceramic', title: 'Ceramic Stoneware Plant Pot.jpg', author: 'Crushedchilli', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Ceramic_Stoneware_Plant_Pot.jpg', mod: 'cropped square, resized' },
    { key: 'good-plastic', title: 'Plastic nursery plant pot 2022.jpg', author: 'Secretlondon', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Plastic_nursery_plant_pot_2022.jpg', mod: 'cropped square, resized' },
    { key: 'good-pottingmix', title: 'Potting soil.jpg', author: 'Chris Radcliff', license: 'CC BY-SA 2.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0', source: 'https://commons.wikimedia.org/wiki/File:Potting_soil.jpg', mod: 'cropped square, resized' },
    { key: 'good-vermicompost', title: 'Sifted vermicompost vermicast.png', author: 'Renatotcm', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Sifted_vermicompost_vermicast.png', mod: 'cropped square, resized, converted to JPEG' },
    { key: 'cutout-snake', title: 'Sansevieria in pot.jpg (adaptation)', author: 'Mokkie', license: 'Public domain', licenseUrl: '', source: 'https://commons.wikimedia.org/wiki/File:Sansevieria_in_pot.jpg', note: 'Adaptation: background removed, pot cropped.', mod: '' },
    { key: 'cutout-aglaonema', title: 'Aglaonema dalam pot.jpg (adaptation)', author: 'Sigit Jati', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', source: 'https://commons.wikimedia.org/wiki/File:Aglaonema_dalam_pot.jpg', note: 'Adaptation of the original by Sigit Jati: background removed, cropped. This adaptation is licensed CC BY-SA 4.0.', mod: '' }
  ];
  D.fonts = [
    ['Bricolage Grotesque', 'SIL Open Font License 1.1'],
    ['Anek Latin, Anek Kannada, Anek Devanagari (Ek Type)', 'SIL Open Font License 1.1']
  ];

  /* ---------- Investor chapters (7). v2: the multi-nursery marketplace leads. ---------- */
  /* The other app of the pair: the presenter shows a link to it (opens in a new tab so both sit side by side). */
  D.otherApp = { label: 'Open the nursery app', href: 'seller/' };

  /* "Set up a space" (the business flow) is switched off for now: its home card and investor chapter are hidden.
     The screens stay in the code; set this to true to bring both back. */
  D.spaceSetup = false;

  D.chapters = [
    { n: 1, name: 'The problem', screens: ['splash', 'locate', 'outside'],
      claim: 'People want plants from the nursery down the road, but they cannot order from it.',
      lines: ['Local nurseries have the stock and the prices, but no way to be found or ordered from on a phone.', 'Online plant brands sell their own stock and often ship it across states. Buyers complain about plants that arrive dead, smaller than shown, or unlike the photo.'],
      evidence: [{ num: 'Dead on arrival', text: 'is a recurring complaint in public reviews of online plant sellers (Trustpilot, Reddit r/GardeningIndia2).', kind: 'reported', src: 'Public reviews, read Dec 2026' }] },
    { n: 2, name: 'Nurseries near you', screens: ['home'],
      claim: 'Share your location and see the nurseries that deliver to you, like restaurants on Swiggy.',
      lines: ['Each listing shows rating, distance, time and that nursery\'s own delivery terms.', 'A distance filter from 100 m to 2 km. Nurseries farther away show only if they deliver 5 km or more; a nursery that can\'t deliver to you is not listed at all.', 'Two ways to find plants without knowing names sit in the list: six quick questions, or a photo of the room.'],
      tags: [['inmvp', 'In prototype: location, distance filter, nursery list, filters, search, find from a photo'], ['later', 'Later: saved addresses, live distances, real nursery listings']],
      evidence: [] },
    { n: 3, name: 'One cart, many nurseries', screens: ['shop', 'cart'],
      claim: 'Plants from several nurseries go into one cart, and every delivery charge shows before checkout.',
      lines: ['Swiggy makes you empty the cart to switch restaurants. Hariyali keeps both, grouped by nursery.', 'Each nursery sells plants, planters and soil, and sets its own prices and delivery: free above ₹1,000 within 2 km, or a flat fee. Hariyali does not deliver.', 'Every item opens a product page: other names, care, fun facts and common problems.', 'Prices, stock counts, photos, delivery rules and offers come from each nursery\'s own app, live: change one there and it changes here.'],
      tags: [['inmvp', 'In prototype: Plants, Planters and Soil, sort and filter, product pages, live stock ("Only 3 left"), per-nursery delivery rules'], ['later', 'Later: the nursery\'s own photos for every item (stand-ins today)']],
      evidence: [] },
    { n: 4, name: 'Checkout', screens: ['checkout', 'placed'],
      claim: 'One payment; each nursery packs, photographs and delivers its own part.',
      lines: ['The buyer gives a name and mobile number, then pays once with a UPI app, a card or cash on delivery.', 'The order splits into one sub-order per nursery, each with its own status. The nursery sends a photo of the packed order before it ships.', 'The order reaches the nursery\'s own app live (open it beside this one, in the same browser). The nursery accepts, packs and delivers, and the status here follows. The buyer can call or WhatsApp the nursery after buying.'],
      tags: [['inmvp', 'In prototype: buyer details, delivery split, UPI apps, status per nursery, photo before shipping, report a problem'], ['later', 'Good to have: choosing a delivery time slot'], ['inmvp', 'In prototype: a nursery app that takes the order, accepts or declines it and replies to a problem (same browser only)'], ['later', 'Later: a real server so it works across phones, real payments, who pays for replacements (undecided)']],
      evidence: [] },
    { n: 5, name: 'Find a plant without its name', screens: ['finder', 'results'],
      claim: 'Buyers rarely remember plant names, so six questions do the searching.',
      lines: ['Place, light, care, size, budget and pets rank the plants that fit.', 'Results show nurseries with the matching plants on top, like a dish search on Swiggy. Plants go straight into the cart.'],
      tags: [['inmvp', 'In prototype: 6-question finder, ranked results, find from a photo (reads light and colours in the browser)'], ['later', 'Later: pet-safe plants in the catalogue, real plant recognition from photos']],
      evidence: [] },
    { n: 6, name: 'For businesses', screens: ['welcome', 'request', 'drafting', 'bundles', 'seatview', 'confirm', 'order', 'nursery', 'inspection', 'handover', 'care', 'dashboard'],
      claim: 'Cafés, clinics and offices get plants chosen, checked at the nursery and cared for.',
      lines: ['A photo and a budget return three drafted options, seen from the customer\'s seat before paying.', 'Every plant is checked against 10 points at the nursery; failures are shown. Care is two visits a month with a photo report.'],
      tags: [['later', 'Second line of business, after the marketplace']],
      evidence: [{ num: '₹290', text: 'per plant per month, with a 20-plant minimum. Garden & Acre office plant rental.', kind: 'verified', src: 'Garden & Acre, public pricing' },
        { num: '₹880 to 1,580', text: 'left per care client per month, on a fee of ₹1,800 to 2,500 for 12 plants.', kind: 'estimate', src: 'MVP PRD, 6 Dec 2026' }] },
    { n: 7, name: 'Market and the ask', screens: ['credits'],
      claim: 'Funded plant brands sell their own stock; a multi-nursery marketplace for Bengaluru looks open.',
      lines: ['The closest comparable, Urvann, connects local nurseries to buyers in Delhi NCR.', 'We found no funded nursery marketplace in Bengaluru. That is a search result, not proof that none exists.', 'Revenue model for the marketplace: to decide (commission per order or a nursery listing fee).'],
      table: [['Ugaoo', 'Own farm and stock, D2C and quick commerce', '₹47 cr Series A, Nov 2024'], ['Urvann', 'Local nursery marketplace, Delhi NCR', '₹3 cr seed, 2022'], ['Kyari', 'D2C plants, Indore', '₹6.5 cr pre-Series A, May 2024']],
      tableHead: ['Company', 'Model', 'Reported funding'],
      evidence: [{ num: '3 comparables', text: 'funding as reported by Business Today, Inc42, YourStory and Outlook Business. Check the figures before quoting them.', kind: 'reported', src: 'Press reports' }],
      ask: true }
  ];
  if (!D.spaceSetup) {
    D.chapters = D.chapters.filter(function (c) { return c.name !== 'For businesses'; });
    D.chapters.forEach(function (c, i) { c.n = i + 1; });
  }

  window.HD = D;
})();
