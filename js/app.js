/* Boot */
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

  Core.buildCoords();
  document.documentElement.setAttribute('data-reduce', Core.state.reduce ? 'true' : 'false');
  document.getElementById('stage').setAttribute('data-frame', Core.state.frame === false ? 'off' : 'on');
  Core.hydrateIcons(document);
  fit();
  window.addEventListener('resize', fit);
  Presenter.init();
  Router.init('splash');
  document.documentElement.setAttribute('data-ready', 'true');
})();
