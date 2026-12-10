/* Brand: the sprouting tick (logo) and the planter generator. */
(function () {
  /* One monoline path: short stroke down, long stroke rising at ~52 degrees, then looping
     back on itself to draw the leaf outline (open counter). Same 11% stroke, round caps. */
  var MARK_PATH = 'M7 24 L16.5 34 L31 15.5 C34 9.5 40 5 47 4.5 C47.5 12 44 21 36.5 23.5 C33.5 24.5 31 22.5 31 18.5';

  window.Logo = function (opt) {
    opt = opt || {};
    var variant = opt.variant || 'lockup';
    var tone = opt.tone || 'light'; // surface tone: 'light' or 'dark'
    var size = opt.size || (variant === 'mark' ? 44 : 32);
    var anim = opt.animate ? ' logo--draw' : '';
    var h = size;
    var w = Math.round(h * 52 / 40);
    var svg = '<svg class="logo-mark" width="' + w + '" height="' + h + '" viewBox="0 0 52 40" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path class="logo-path" pathLength="1" d="' + MARK_PATH + '"/></svg>';
    if (variant === 'mark') {
      return '<span class="logo logo--mark logo--sz-' + size + ' logo--' + tone + anim + '" role="img" aria-label="Hariyali">' + svg + '</span>';
    }
    return '<span class="logo logo--lockup logo--sz-' + size + ' logo--' + tone + anim + '" role="img" aria-label="Hariyali">' + svg +
      '<span class="logo-word" aria-hidden="true">hariyali</span></span>';
  };

  /* Planter: tapered pot. Rim band 12% of pot height, top ellipse ry = 18% of rx,
     soil ellipse, cylinder shading from shared gradients (defined in index.html). */
  window.Planter = function (finish) {
    finish = finish || 'terracotta';
    var rx = 46, ry = rx * 0.18, cx = 50, cy = 9.5;
    return '<svg class="pot pot--' + finish + '" viewBox="0 0 100 110" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path class="pot-body" fill="url(#pot-grad-' + finish + ')" d="M5 14 L95 14 L84 100 Q83 108 75 108 L25 108 Q17 108 16 100 Z"/>' +
      '<path class="pot-rim" fill="url(#pot-grad-' + finish + ')" d="M2 ' + cy + ' Q2 3 8 3 L92 3 Q98 3 98 ' + cy + ' L98 21 L2 21 Z"/>' +
      '<path class="pot-rim-line" d="M2 21 L98 21"/>' +
      '<ellipse class="pot-soil-rim" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry.toFixed(2) + '"/>' +
      '<ellipse class="pot-soil" cx="' + cx + '" cy="' + (cy + 0.6) + '" rx="' + (rx - 5) + '" ry="' + (ry - 1.4).toFixed(2) + '"/>' +
      '</svg>';
  };

  /* The "passed" mark: the same path used as a static tick-with-leaf badge. */
  window.PassedMark = function (size) {
    return Logo({ variant: 'mark', tone: 'dark', size: size || 20 });
  };
})();
