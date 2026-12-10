/* Owned by builder A (nursery operations).
   Boot for the nursery page. Mirrors js/app.js, but starts at sign in (or today when already signed in). */
(function () {
  function fit() {
    var dev = document.getElementById('device');
    var wide = window.innerWidth >= 1100;
    var frame = Core.state.frame !== false;
    var need = frame ? 868 : 844;
    var ds = wide ? Math.min(1, (window.innerHeight - 24) / need) : 1;
    dev.style.setProperty('--ds', ds.toFixed(4));
  }
  window.HFit = fit;

  /* Sample order history. Runs once per browser; never overwrites orders a buyer placed. */
  window.SellerSeed = function () { var s = HD.sellerSeed(); Bus.seed(s.orders, s.shops); };
  window.SellerSeed();

  Core.buildCoords();
  document.documentElement.setAttribute('data-reduce', Core.state.reduce ? 'true' : 'false');
  document.getElementById('stage').setAttribute('data-frame', Core.state.frame === false ? 'off' : 'on');
  Core.hydrateIcons(document);
  fit();
  window.addEventListener('resize', fit);

  SellerLive.checkNew(true);          /* orders already waiting are shown on Today, not announced */
  Bus.on(SellerLive.onBus);
  Presenter.init();
  Router.init(Core.state.signedIn ? 'today' : 'signin', 'today');
  document.documentElement.setAttribute('data-ready', 'true');
})();
