/* Handover, Care plan, Care dashboard, Credits */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee;
  var LANGS = [['en', 'English', 'en'], ['kn', 'ಕನ್ನಡ', 'kn'], ['hi', 'हिंदी', 'hi']];

  /* ---------------- Handover ---------------- */
  function careCardHtml(lang) {
    var c = D.careCard[lang];
    return '<div class="carecard" lang="' + lang + '"><p class="carecard-title">' + c.title + '</p>' +
      '<dl class="carecard-list">' + c.lines.map(function (l) { return '<div><dt>' + l[0] + '</dt><dd>' + l[1] + '</dd></div>'; }).join('') + '</dl></div>';
  }
  Router.register('handover', {
    tone: 'light', back: 'order',
    render: function (host) {
      var b = D.bundles.filter(function (x) { return x.id === 'signature'; })[0];
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'order', title: 'Handover' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Set up, and 12 of 12 healthy.</h1>' +
          '<div class="ho-hero">' + World.html({ interactive: false, finish: b.finish }) +
            '<p class="ho-cap label"><span data-icon="info"></span>Representative view of your waiting area</p></div>' +
          '<div class="section"><h2 class="section-title">Your plants</h2><ul class="rows ho-plants">' +
            b.items.map(function (it) {
              var p = D.plants[it[0]];
              return '<li class="row"><img class="thumb" src="' + p.photo + '" alt="' + p.name + '" loading="lazy"><div class="row-main"><p class="row-title">' + p.name + '</p><p class="row-sub">' + p.water + '</p></div>' +
                '<span class="num ho-qty">× ' + it[1] + '</span></li>';
            }).join('') + '</ul>' +
            '<p class="label label--leaf ho-health"><span data-icon="check"></span>Health at setup: <span class="tab">12/12</span></p></div>' +
          '<div class="section"><h2 class="section-title" id="langLabel">Care card for your staff</h2>' +
            '<div class="seg" role="radiogroup" aria-labelledby="langLabel">' + LANGS.map(function (l) {
              return '<button class="chip" type="button" role="radio" lang="' + l[2] + '" aria-checked="' + (S.lang === l[0]) + '" data-lang="' + l[0] + '">' + l[1] + '</button>';
            }).join('') + '</div>' +
            '<div id="carecard">' + careCardHtml(S.lang) + '</div>' +
            '<p class="label ho-tr"><span data-icon="info"></span>Kannada and Hindi text is a draft for a native speaker to review.</p></div>' +
          '<div class="section"><div class="row row--tight" id="balanceRow"><div class="row-main"><p class="row-title">Balance at handover</p><p class="row-sub">' + rupee(D.quote.balance) + '</p></div>' +
            '<button class="btn btn--small btn--ghost" type="button" id="payBal">Pay balance</button></div></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" data-go="care">Keep them healthy: care plans' + Icon('arrow-right', 20) + '</button></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      var wvRoot = root.querySelector('.ho-hero');
      var ctl = World.attach(wvRoot, { seat: D.defaultSeat, override: { crop: 0 } });
      ctl.setSeat(D.defaultSeat, false);
      Core.$$('[data-lang]', root).forEach(function (btn) {
        btn.addEventListener('click', function () {
          S.lang = btn.getAttribute('data-lang'); Core.save();
          Core.$$('[data-lang]', root).forEach(function (o) { o.setAttribute('aria-checked', o === btn); });
          root.querySelector('#carecard').innerHTML = careCardHtml(S.lang);
        });
      });
      var pay = root.querySelector('#payBal');
      pay.addEventListener('click', function () {
        pay.textContent = 'Paid'; pay.disabled = true; Core.toast('Demo: balance recorded. No money moves.');
      });
    }
  });

  /* ---------------- Care plan ---------------- */
  Router.register('care', {
    tone: 'light', back: 'handover',
    render: function (host) {
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'handover', title: 'Care plan' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Keep them healthy.</h1>' +
          '<p class="scr-lede t-body-l">A gardener visits twice a month, scores every plant and sends a photo report. Plants under care that decline are replaced free.</p>' +
          '<div class="compare" role="radiogroup" aria-label="Care plans" id="plans"></div>' +
          '<div class="cover">' +
            '<div class="cover-col"><h2 class="cover-h"><span class="cover-ic cover-ic--yes">' + Icon('check', 14) + '</span>What is covered</h2><ul>' + D.covered.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
            '<div class="cover-col"><h2 class="cover-h"><span class="cover-ic cover-ic--no">' + Icon('cross', 14) + '</span>What is not</h2><ul>' + D.notCovered.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
          '</div>' +
          '<p class="label cmp-foot"><span data-icon="info"></span>Terms are drafts from the MVP plan and will be confirmed before any client signs.</p>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" id="startCare">Start care plan' + Icon('arrow-right', 20) + '</button></div>' +
        '</section>';
      var root = host.querySelector('.scr'), plans = root.querySelector('#plans');
      function paint() {
        plans.innerHTML = D.carePlans.map(function (p) {
          var on = S.carePlan === p.id;
          return '<div class="cmp-row' + (on ? ' is-on' : '') + '"><button class="cmp-head" type="button" role="radio" aria-checked="' + on + '" data-plan="' + p.id + '">' +
            '<span class="cmp-radio"></span><span class="cmp-name"><span class="t-title">' + p.name + '</span><span class="label">' + p.detail + '</span></span>' +
            '<span class="cmp-price num care-price">' + p.price + '<small>' + p.unit + '</small></span></button></div>';
        }).join('');
        Core.$$('[data-plan]', plans).forEach(function (b) {
          b.addEventListener('click', function () { S.carePlan = b.getAttribute('data-plan'); Core.save(); paint(); plans.querySelector('[data-plan="' + S.carePlan + '"]').focus(); });
        });
      }
      paint();
      root.querySelector('#startCare').addEventListener('click', function () {
        var p = D.carePlans.filter(function (x) { return x.id === S.carePlan; })[0];
        S.careAdded = true; Core.save();
        Router.go('dashboard');
        Core.toast('Care plan started (' + p.name + '). First visit Fri 18 Dec (demo).');
      });
    }
  });

  /* ---------------- Care dashboard ---------------- */
  Router.register('dashboard', {
    tone: 'light', back: 'care',
    render: function (host) {
      var v = D.visit;
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'care', title: 'Care dashboard' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">12 plants under care.</h1>' +
          '<p class="t-body-l dash-next"><span class="label"><span data-icon="calendar"></span>Next visit Fri 18 Dec</span></p>' +
          '<p class="label dash-ill"><span data-icon="info"></span>Illustrative preview of week 4 after setup.</p>' +
          '<div class="section"><h2 class="section-title">Plant health, 1 to 5</h2><ul class="health">' +
            D.health.map(function (h, i) {
              var p = D.plants[h[0]], flag = !!h[2];
              return '<li class="tile' + (flag ? ' is-flag' : '') + '"><img src="' + p.photo + '" alt="' + p.name + ', plant ' + (i + 1) + ' of 12" loading="lazy">' +
                '<span class="tile-score num">' + h[1] + '</span></li>';
            }).join('') + '</ul>' +
            '<p class="label label--warn dash-flag"><span data-icon="swap"></span>1 aglaonema scored 2 on two visits. Replacement booked.</p></div>' +
          '<div class="section"><h2 class="section-title">Latest visit report</h2>' +
            '<dl class="ins-meta"><div><dt>Date</dt><dd>' + v.date + '</dd></div><div><dt>Gardener</dt><dd>' + v.by + '</dd></div><div><dt>Time on site</dt><dd class="tab">' + v.mins + ' minutes</dd></div></dl>' +
            '<ul class="strip" aria-label="Visit photos">' + v.photos.map(function (k) { var p = D.plants[k]; return '<li><img src="' + p.photo + '" alt="' + p.name + ', illustrative visit photo" loading="lazy"></li>'; }).join('') + '</ul>' +
            '<ul class="check-list">' + v.actions.map(function (a) { return '<li><span data-icon="check" data-size="20"></span>' + a + '</li>'; }).join('') + '</ul>' +
            '<p class="label ho-tr"><span data-icon="chat"></span>Report sent on WhatsApp at ' + v.sent + '</p></div>' +
          '<div class="section"><div class="row row--tight"><span data-icon="shield" data-size="24"></span><div class="row-main"><p class="row-title">Free replacement under care</p><p class="row-sub">Active. 1 replacement booked. Exclusions are listed in your plan.</p></div></div></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block btn--ghost" type="button" data-go="credits">About this demo and credits</button></div>' +
        '</section>';
    }
  });

  /* ---------------- Credits ---------------- */
  Router.register('credits', {
    tone: 'light', back: 'dashboard',
    render: function (host) {
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'dashboard', title: 'About this demo' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">This is a demo.</h1>' +
          '<ul class="about-light">' +
            '<li><span data-icon="user" data-size="20"></span><span>The client, Dr. Meera Rao, and the gardener, Ravi Kumar, are fictional.</span></li>' +
            '<li><span data-icon="camera" data-size="20"></span><span>Reception of a real HSR Layout clinic, used for illustration; not a Hariyali client; no affiliation.</span></li>' +
            '<li><span data-icon="leaf" data-size="20"></span><span>Nursery photos are of real nurseries used for illustration; not Hariyali partners.</span></li>' +
            '<li><span data-icon="info" data-size="20"></span><span>Plants in previews are representative. Numbers in the investor panel are labelled verified, estimate or illustrative. No traction is claimed.</span></li>' +
            '<li><span data-icon="layers" data-size="20"></span><span>Composite views licensed CC BY-SA 4.0.</span></li></ul>' +
          '<div class="section"><h2 class="section-title">Photo credits</h2><ul class="credits">' +
            D.credits.map(function (c) {
              return '<li><p class="row-title">' + c.title + '</p>' +
                '<p class="row-sub">By ' + c.author + '. ' + (c.licenseUrl ? '<a href="' + c.licenseUrl + '" target="_blank" rel="noopener">' + c.license + '</a>' : c.license) + '. ' +
                '<a href="' + c.source + '" target="_blank" rel="noopener">Source</a>' + (c.mod ? '. ' + c.mod.charAt(0).toUpperCase() + c.mod.slice(1) + '.' : '.') + '</p>' +
                (c.note ? '<p class="row-sub">' + c.note + '</p>' : '') + '</li>';
            }).join('') + '</ul></div>' +
          '<div class="section"><h2 class="section-title">Fonts</h2><ul class="credits">' +
            D.fonts.map(function (f) { return '<li><p class="row-title">' + f[0] + '</p><p class="row-sub">' + f[1] + '. Self-hosted.</p></li>'; }).join('') + '</ul></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" data-go="welcome">Back to the start</button></div>' +
        '</section>';
    }
  });
})();
