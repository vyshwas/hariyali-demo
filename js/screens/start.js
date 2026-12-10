/* Splash and Welcome */
(function () {
  var D = HD;
  var splashTimer = null;
  function next() { return Core.state.loc ? 'home' : 'locate'; }

  Router.register('splash', {
    tone: 'dark', title: 'Hariyali',
    render: function (host) {
      host.innerHTML =
        '<section class="scr scr--splash dark on-dark" data-go-tap>' +
        '<div class="splash-center">' + Logo({ variant: 'lockup', tone: 'dark', size: 64, animate: true }) +
        '<p class="splash-line t-title" id="splashLine">Plant nurseries near you.</p></div>' +
        '<button class="btn btn--ghost-dark splash-skip" type="button" id="splashGo">Continue</button>' +
        '</section>';
      var sec = host.querySelector('.scr');
      sec.addEventListener('click', function (e) { if (!e.target.closest('button')) Router.go(next()); });
      sec.querySelector('#splashGo').addEventListener('click', function () { Router.go(next()); });
      clearTimeout(splashTimer);
      if (!Router.bootedWithHash) {
        splashTimer = setTimeout(function () { if (Router.current() === 'splash') Router.go(next()); }, 1800);
      }
    },
    destroy: function () { clearTimeout(splashTimer); }
  });

  Router.register('welcome', {
    tone: 'dark', title: 'Welcome',
    render: function (host) {
      host.innerHTML =
        '<section class="scr scr--welcome dark on-dark">' +
        '<div class="wel-hero">' + World.html({ interactive: false }) +
          '<div class="wel-scrim"></div>' +
          '<div class="wel-brand">' + Logo({ variant: 'lockup', tone: 'dark', size: 24 }) + '</div>' +
        '</div>' +
        '<div class="wel-body">' +
          '<h1 class="t-display-xl wel-h1">Living plants for your space. Chosen, checked and cared for.</h1>' +
          '<ul class="wel-trust">' +
            '<li><span class="wel-ic" data-icon="eye" data-size="22"></span><p><strong>See it first.</strong> Your own reception, with the plants in it, before you pay.</p></li>' +
            '<li><span class="wel-ic" data-icon="check" data-size="22"></span><p><strong>Every plant checked.</strong> Inspected at the nursery on 10 points, with photos.</p></li>' +
            '<li><span class="wel-ic" data-icon="leaf" data-size="22"></span><p><strong>Cared for after.</strong> Visits, a report each time, free replacement under care.</p></li>' +
          '</ul>' +
          '<div class="wel-cta">' +
            '<button class="btn btn--leaf btn--block" type="button" data-go="request">Start with a photo of your space' + Icon('arrow-right', 20) + '</button>' +
            '<button class="link-btn" type="button" id="howBtn">How it works</button>' +
            '<button class="link-btn" type="button" data-go="home">Back to nurseries near you</button>' +
          '</div>' +
        '</div>' +
        '</section>';
      var wv = host.querySelector('.wel-hero');
      World.attach(wv, { seat: D.defaultSeat });
      host.querySelector('#howBtn').addEventListener('click', function () {
        Core.openSheet({
          title: 'How it works',
          html: '<ol class="how-list">' +
            '<li><span class="how-n num">1</span><div><p class="row-title">Send a photo and a budget</p><p class="row-sub">An AI-assisted draft, confirmed by a person, comes back as three options.</p></div></li>' +
            '<li><span class="how-n num">2</span><div><p class="row-title">See it before you pay</p><p class="row-sub">Pick a seat in your waiting area and see the room with the plants in it. A gardener measures the light before anything is bought.</p></div></li>' +
            '<li><span class="how-n num">3</span><div><p class="row-title">We check every plant</p><p class="row-sub">Each plant is inspected at a partner nursery against 10 points. Plants that fail are never sent.</p></div></li>' +
            '<li><span class="how-n num">4</span><div><p class="row-title">Set up, then cared for</p><p class="row-sub">Delivered and placed in a morning. A care plan adds visits, photo reports and free replacement under care.</p></div></li></ol>'
        });
      });
    }
  });
})();
