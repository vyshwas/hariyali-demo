/* Find plants from a photo. The buyer uploads a photo of the spot at home, or an AI picture of a room they like.
   We read the photo in the browser, nothing is uploaded: its brightness gives the light level, its colours the room's
   tone. Plants that suit that light, and planters that suit the tone, come from nurseries that deliver here.
   This is a simple reading of light and colour, not plant recognition; the buyer can correct it. */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee, M = function () { return window.Market; };
  var SAMPLE = 'assets/photos/space-clinic.jpg';
  var LIGHT = [['low', 'Low light'], ['medium', 'Medium light'], ['bright', 'Bright light']];
  var TONE = [['warm', 'Warm'], ['neutral', 'Neutral'], ['cool', 'Cool']];
  var TONE_POTS = { warm: ['pot-terracotta', 'pot-ceramic', 'pot-plastic'], neutral: ['pot-ceramic', 'pot-terracotta', 'pot-plastic'], cool: ['pot-ceramic', 'pot-plastic', 'pot-terracotta'] };

  /* Average brightness and warmth of a small copy of the image. Falls back to medium and neutral if the browser
     will not let us read the pixels (a local file opened without a server). */
  function analyse(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = 48; c.height = 48;
          var g = c.getContext('2d'); g.drawImage(img, 0, 0, 48, 48);
          var d = g.getImageData(0, 0, 48, 48).data, y = 0, w = 0, k = d.length / 4;
          for (var i = 0; i < d.length; i += 4) { y += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; w += d[i] - d[i + 2]; }
          y /= k; w /= k;
          resolve({ light: y < 95 ? 'low' : (y > 155 ? 'bright' : 'medium'), tone: w > 16 ? 'warm' : (w < -6 ? 'cool' : 'neutral'), read: true });
        } catch (e) { resolve({ light: 'medium', tone: 'neutral', read: false }); }
      };
      img.onerror = function () { resolve({ light: 'medium', tone: 'neutral', read: false }); };
      img.src = src;
    });
  }

  /* One card per plant: the cheapest in-stock option among nurseries that deliver here and are open. */
  function plantHits(light) {
    var best = {};
    D.nurseriesM.forEach(function (n) {
      if (n.closed || !M().delivers(n)) return;
      n.items.forEach(function (it) {
        var t = D.traits[it.plant];
        if (!t || it.soldOut || t.light.indexOf(light) < 0) return;
        if (!best[it.plant] || it.price < best[it.plant].price) best[it.plant] = it;
      });
    });
    return Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, b) { return a.price - b.price; });
  }
  function potHits(tone) {
    var order = TONE_POTS[tone] || TONE_POTS.neutral, out = [];
    order.forEach(function (pid) {
      var pick = null;
      D.nurseriesM.forEach(function (n) {
        if (n.closed || !M().delivers(n)) return;
        n.items.forEach(function (it) { if (it.plant === pid && !it.soldOut && (!pick || it.price < pick.price)) pick = it; });
      });
      if (pick) out.push(pick);
    });
    return out;
  }
  function card(it) {
    var p = D.plants[it.plant], n = D.nurseryById(it.nursery);
    return '<li class="hit"><button class="hit-media hit-open" type="button" data-item="' + it.id + '"><img src="' + D.photoOf(it) + '" alt="See ' + p.name + ' at ' + n.name + '" loading="lazy"></button>' +
      '<p class="hit-name">' + p.name + '</p><p class="row-sub">' + n.name + '</p>' +
      '<div class="hit-foot"><span class="num hit-price">' + rupee(it.price) + '</span><span data-ctl="' + it.id + '">' + M().addCtl(it) + '</span></div></li>';
  }
  function chips(name, list, cur, label) {
    return '<div class="chip-row" role="radiogroup" aria-label="' + label + '">' + list.map(function (o) {
      return '<button class="chip" type="button" role="radio" aria-checked="' + (cur === o[0]) + '" data-' + name + '="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  Router.register('snap', {
    tone: 'light', back: 'home',
    render: function (host) {
      var st = S.snap || null;
      var picker = '<input class="sr-only" id="snapFile" type="file" accept="image/*" tabindex="-1" aria-hidden="true">' +
        '<input class="sr-only" id="snapCam" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">';
      var body;
      if (!st) {
        body =
          '<h1 class="t-display-l scr-title">Show us the space.</h1>' +
          '<p class="scr-lede t-body-l">Upload a photo of the spot at home, or an AI picture of a room you like. We read how much light it gets and suggest plants and planters from nurseries near you.</p>' +
          '<div class="snap-drop">' + Icon('camera', 34) +
            '<div class="snap-acts"><button class="btn" type="button" id="snapUp">' + Icon('plus', 20) + 'Upload a photo</button>' +
            '<button class="btn btn--ghost" type="button" id="snapTake">' + Icon('camera', 20) + 'Take a photo</button></div>' +
            '<button class="link-btn" type="button" id="snapSample">Try it with a sample room</button></div>' +
          '<ul class="snap-how"><li>' + Icon('sun', 18) + '<span>Take it in daylight, the way the spot usually looks.</span></li>' +
            '<li>' + Icon('eye', 18) + '<span>Your photo stays on your phone. It is read here, not uploaded.</span></li></ul>';
      } else {
        var plants = plantHits(st.light), pots = potHits(st.tone);
        body =
          '<div class="snap-res"><div class="snap-ph"><img src="' + st.src + '" alt="Your photo"><button class="btn btn--small btn--ghost snap-again" type="button" id="snapAgain">' + Icon('refresh', 16) + 'Another photo</button></div>' +
          '<div class="snap-read"><h1 class="t-title">What we see in your photo</h1>' +
            '<p class="section-title" id="snapLightL">Light</p>' + chips('light', LIGHT, st.light, 'Light in this spot') +
            '<p class="section-title" id="snapToneL">Room colours</p>' + chips('tone', TONE, st.tone, 'Colours in this room') +
            '<p class="label snap-note">' + Icon('info', 16) + (st.read ? 'Read from the photo\'s brightness and colours. Change it if it looks wrong.' : 'We couldn\'t read this photo, so we started from medium light. Change it to match the spot.') + '</p></div></div>' +
          '<section class="snap-sec"><h2 class="home-h">' + plants.length + (plants.length === 1 ? ' plant suits ' : ' plants suit ') + LIGHT.filter(function (x) { return x[0] === st.light; })[0][1].toLowerCase() + '</h2>' +
            (plants.length ? '<ul class="hits hits--wrap">' + plants.map(card).join('') + '</ul>' : '<p class="row-sub">No plant in stock nearby suits this light. Try another light level.</p>') +
            '<button class="link-btn" type="button" id="snapAll">See them by nursery</button></section>' +
          (pots.length ? '<section class="snap-sec"><h2 class="home-h">Planters for ' + st.tone + ' colours</h2><ul class="hits hits--wrap">' + pots.map(card).join('') + '</ul></section>' : '');
      }
      host.innerHTML = '<section class="scr scr--snap">' + Core.topbar({ back: 'home', title: 'Find from a photo' }) +
        '<div class="scr-body">' + picker + body + '<p class="sr-only" id="snapLive" role="status" aria-live="polite"></p></div>' +
        '<div class="cartbar-slot" id="cartbarSlot"></div></section>';
      var root = host.querySelector('.scr');
      M().paintBar(root);
      M().bindCart(root, function () { M().paintBar(root); });
      function use(src) {
        if (!src) { Core.toast('That file is not a photo we can read. Try a JPG or PNG.'); return; }
        root.querySelector('#snapLive').textContent = 'Reading your photo';
        analyse(src).then(function (a) {
          S.snap = { src: src, light: a.light, tone: a.tone, read: a.read };
          try { Core.save(); } catch (e) { /* storage full: keep it for this view only */ }
          Router.go('snap', { force: true });
        });
      }
      ['snapFile', 'snapCam'].forEach(function (id) {
        root.querySelector('#' + id).addEventListener('change', function (e) { Core.readPhoto(e.target.files && e.target.files[0], 480).then(use); });
      });
      root.addEventListener('click', function (e) {
        if (e.target.closest('#snapUp')) { root.querySelector('#snapFile').click(); return; }
        if (e.target.closest('#snapTake')) { root.querySelector('#snapCam').click(); return; }
        if (e.target.closest('#snapSample')) { use(SAMPLE); return; }
        if (e.target.closest('#snapAgain')) { S.snap = null; Core.save(); Router.go('snap', { force: true }); return; }
        if (e.target.closest('#snapAll')) { S.search = { label: 'your photo (' + st.light + ' light)', preset: { light: st.light } }; Core.save(); Router.go('results', { force: true }); return; }
        var l = e.target.closest('[data-light]'), t = e.target.closest('[data-tone]');
        if (l || t) {
          if (l) st.light = l.getAttribute('data-light'); else st.tone = t.getAttribute('data-tone');
          S.snap = st; Core.save(); Router.go('snap', { force: true, instant: true }); return;
        }
        var it = e.target.closest('[data-item]');
        if (it) { S.shop = it.getAttribute('data-item').split('-')[0]; M().openItem(it.getAttribute('data-item')); }
      });
    }
  });
})();
