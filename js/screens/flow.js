/* Request, Drafting, Bundles */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee;
  var draftTimers = [];

  /* ---------------- Request ---------------- */
  Router.register('request', {
    tone: 'light', back: 'welcome',
    render: function (host) {
      var types = ['Café', 'Restaurant', 'Clinic', 'Studio', 'Office'];
      var water = ['Staff', 'No one', 'Cleaner'];
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'welcome', title: 'Your space' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Tell us about your space.</h1>' +
          '<figure class="photo-card"><img src="assets/photos/space-clinic.jpg" alt="Your photo: the clinic reception, a curved wooden counter with a glass consult room behind it">' +
            '<button class="btn btn--small btn--ghost photo-retake" type="button" id="retake">' + Icon('camera', 18) + 'Retake</button></figure>' +
          '<p class="label photo-cap"><span data-icon="info"></span>Demo photo of a real clinic reception, used for illustration.</p>' +
          '<div class="section"><h2 class="section-title" id="typeLabel">What kind of space is it?</h2>' +
            '<div class="chip-row" role="radiogroup" aria-labelledby="typeLabel">' + types.map(function (t) {
              var on = S.spaceType === t;
              return '<button class="chip" type="button" role="radio" aria-checked="' + on + '" data-type="' + t + '">' + (on ? Icon('check', 18) : '') + t + '</button>';
            }).join('') + '</div></div>' +
          '<div class="section"><div class="budget-head"><h2 class="section-title" id="budgetLabel">Budget</h2>' +
            '<p class="num budget-val" id="budgetVal" aria-live="polite">' + rupee(S.budget) + '</p></div>' +
            '<input class="range" id="budget" type="range" min="15000" max="60000" step="1000" value="' + S.budget + '" aria-labelledby="budgetLabel">' +
            '<div class="range-ends t-caption muted"><span>' + rupee(15000) + '</span><span>' + rupee(60000) + '</span></div></div>' +
          '<div class="section"><h2 class="section-title" id="waterLabel">Who waters today?</h2>' +
            '<div class="chip-row" role="radiogroup" aria-labelledby="waterLabel">' + water.map(function (t) {
              var on = S.waters === t;
              return '<button class="chip" type="button" role="radio" aria-checked="' + on + '" data-water="' + t + '">' + (on ? Icon('check', 18) : '') + t + '</button>';
            }).join('') + '</div></div>' +
          '<div class="section"><div class="row row--tight"><div class="row-main"><p class="row-title" id="petLabel">Pets or children around?</p>' +
            '<p class="row-sub">We will leave out plants that are not safe for them.</p></div>' +
            '<button class="switch" type="button" role="switch" id="pets" aria-checked="' + S.pets + '" aria-labelledby="petLabel"></button></div>' +
            '<div class="row"><span data-icon="clock" data-size="22"></span><div class="row-main"><p class="row-title">Opening hours</p><p class="row-sub">Monday to Saturday, 9:00 am to 8:00 pm</p></div></div></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" data-go="drafting">Draft my plant plan' + Icon('arrow-right', 20) + '</button></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      var range = root.querySelector('#budget');
      function fill() { range.style.setProperty('--fill', ((range.value - range.min) / (range.max - range.min) * 100) + '%'); }
      fill();
      range.addEventListener('input', function () { S.budget = +range.value; Core.save(); root.querySelector('#budgetVal').textContent = rupee(S.budget); fill(); });
      function radio(attr, key) {
        Core.$$('[data-' + attr + ']', root).forEach(function (b) {
          b.addEventListener('click', function () {
            S[key] = b.getAttribute('data-' + attr); Core.save();
            Core.$$('[data-' + attr + ']', root).forEach(function (o) {
              var on = o === b; o.setAttribute('aria-checked', on);
              o.innerHTML = (on ? Icon('check', 18) : '') + o.getAttribute('data-' + attr);
            });
          });
        });
      }
      radio('type', 'spaceType'); radio('water', 'waters');
      var pets = root.querySelector('#pets');
      pets.addEventListener('click', function () { S.pets = !S.pets; Core.save(); pets.setAttribute('aria-checked', S.pets); });
      root.querySelector('#retake').addEventListener('click', function () {
        Core.openSheet({ title: 'Retake photo', html: '<p class="t-body-l">In the app this opens your camera. The demo keeps this photo so the next steps stay the same.</p><button class="btn btn--block sheet-line" type="button" data-sheet-close>Keep this photo</button>' });
      });
    }
  });

  /* ---------------- Drafting ---------------- */
  function clearDraft() { draftTimers.forEach(clearTimeout); draftTimers = []; }
  Router.register('drafting', {
    tone: 'light', back: 'request',
    render: function (host) {
      var reduced = Core.reduced();
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'request', title: 'Drafting' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title" id="draftTitle">Reading your space.</h1>' +
          '<p class="label label--leaf"><span data-icon="layers"></span>AI-assisted draft</p>' +
          '<div class="draft-photo" id="draftPhoto"><img src="assets/photos/space-clinic.jpg" alt="Your photo with light and AC notes marked on it">' +
            '<span class="scan" id="scan"></span>' +
            D.draftBoxes.map(function (b) {
              return '<div class="draft-box db-' + b.id + ' tone-' + b.tone + '" data-box="' + b.id + '"><span class="draft-tag"><strong>' + b.label + '</strong><span>' + b.note + '</span></span></div>';
            }).join('') +
          '</div>' +
          '<ol class="draft-steps" aria-live="polite">' + D.draftSteps.map(function (s, i) {
            return '<li data-step="' + i + '"><span class="step-mark"></span><span>' + s + '</span></li>';
          }).join('') + '</ol>' +
          '<p class="draft-note t-body">This is a draft. A person checks it, and your gardener measures the light before anything is bought.</p>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" id="draftCta" disabled data-go="bundles">See my three options' + Icon('arrow-right', 20) + '</button></div>' +
        '</section>';
      var root = host.querySelector('.scr'), app = document.getElementById('app');
      app.setAttribute('data-state', 'drafting');
      var boxes = Core.$$('.draft-box', root), steps = Core.$$('.draft-steps li', root);
      function done() {
        root.querySelector('#draftTitle').textContent = 'Here is a first draft.';
        root.querySelector('#draftCta').disabled = false;
        root.classList.add('is-done');
        app.setAttribute('data-state', 'done');
      }
      if (reduced) {
        boxes.forEach(function (b) { b.classList.add('is-on'); });
        steps.forEach(function (s) { s.classList.add('is-done'); });
        done();
        return;
      }
      root.querySelector('#scan').classList.add('is-running');
      steps.forEach(function (s, i) {
        draftTimers.push(setTimeout(function () { s.classList.add('is-active'); if (i > 0) steps[i - 1].classList.replace('is-active', 'is-done'); }, i * 800));
      });
      boxes.forEach(function (b, i) { draftTimers.push(setTimeout(function () { b.classList.add('is-on'); }, 500 + i * 700)); });
      draftTimers.push(setTimeout(function () { steps[steps.length - 1].classList.replace('is-active', 'is-done'); done(); }, 3200));
    },
    destroy: clearDraft
  });

  /* ---------------- Bundles ---------------- */
  function bundleById(id) { return D.bundles.filter(function (b) { return b.id === id; })[0]; }
  function fitLine(b) {
    var diff = b.price - S.budget;
    if (diff <= 0) return { t: rupee(-diff) + ' under your ' + rupee(S.budget) + ' budget', cls: 'label--leaf', ic: 'check' };
    return { t: rupee(diff) + ' over your ' + rupee(S.budget) + ' budget', cls: 'label--warn', ic: 'info' };
  }
  Router.register('bundles', {
    tone: 'light', back: 'drafting',
    render: function (host) {
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'drafting', title: 'Your options' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Three ways to green your waiting area.</h1>' +
          '<p class="scr-lede t-body-l">Drafted for a ' + rupee(S.budget) + ' budget. Choose one; your gardener confirms it after measuring the light.</p>' +
          '<div class="compare" role="radiogroup" aria-label="Plant bundles" id="compare"></div>' +
          '<p class="label cmp-foot"><span data-icon="info"></span>Prices are estimates until the site check. Care plan prices are for 2 visits a month.</p>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" data-go="seatview">See it from your waiting area' + Icon('arrow-right', 20) + '</button></div>' +
        '</section>';
      var cmp = host.querySelector('#compare');
      function paint() {
        cmp.innerHTML = D.bundles.map(function (b) {
          var on = S.bundle === b.id, fit = fitLine(b);
          var detail = on ?
            '<div class="cmp-detail">' +
              '<p class="label ' + fit.cls + '"><span data-icon="' + fit.ic + '"></span>' + fit.t + '</p>' +
              '<ul class="cmp-items">' + b.items.map(function (it) {
                var p = D.plants[it[0]];
                return '<li><img class="thumb" src="' + p.photo + '" alt="' + p.name + '" loading="lazy"><span class="cmp-item-name">' + p.name + '</span><span class="cmp-qty num">× ' + it[1] + '</span></li>';
              }).join('') + '</ul>' +
              '<dl class="cmp-facts">' +
                '<div><dt>Planters</dt><dd><span class="pot-chip pot-chip--' + b.finish + '"></span>' + D.finishes[b.finish] + '</dd></div>' +
                '<div><dt>Light match</dt><dd>' + b.light + '</dd></div>' +
                '<div><dt>Care plan</dt><dd class="tab">From ' + rupee(b.care) + ' a month</dd></div>' +
              '</dl></div>' : '';
          return '<div class="cmp-row' + (on ? ' is-on' : '') + '">' +
            '<button class="cmp-head" type="button" role="radio" aria-checked="' + on + '" data-b="' + b.id + '">' +
              '<span class="cmp-radio"></span>' +
              '<span class="cmp-name"><span class="t-title">' + b.name + '</span>' +
              '<span class="label">' + b.count + ' plants' + (b.recommended ? ' · Recommended' : '') + '</span></span>' +
              '<span class="cmp-price num">' + rupee(b.price) + '</span></button>' + detail + '</div>';
        }).join('');
        Core.hydrateIcons(cmp);
        Core.$$('[data-b]', cmp).forEach(function (btn) {
          btn.addEventListener('click', function () { S.bundle = btn.getAttribute('data-b'); Core.save(); paint(); var nb = cmp.querySelector('[data-b="' + S.bundle + '"]'); if (nb) nb.focus(); });
        });
      }
      paint();
    }
  });
})();
