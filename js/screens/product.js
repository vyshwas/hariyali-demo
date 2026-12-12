/* Product page: tap a plant, planter or soil on a nursery's list to see it in full.
   Names (with other names), description, quick facts, care, fun facts and common problems for plants;
   description and specification rows for planters and soil. Details come from js/plant-info.js. */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee, M = function () { return window.Market; };

  function factsTable(rows) {
    return '<table class="spec"><tbody>' + rows.map(function (r) {
      return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function fold(id, title, body, open) {
    return '<details class="pfold"' + (open ? ' open' : '') + '><summary class="pfold-h" id="' + id + '"><span>' + title + '</span>' + Icon('chevron-down', 20) + '</summary><div class="pfold-b">' + body + '</div></details>';
  }
  function numbered(list, cls) {
    return '<ol class="' + cls + '">' + list.map(function (x, i) {
      var t = Array.isArray(x) ? '<span class="row-title">' + x[0] + '</span><span class="row-sub">' + x[1] + '</span>' : '<span class="row-sub">' + x + '</span>';
      return '<li><span class="plist-n num">' + (i + 1) + '</span><span class="row-main">' + t + '</span></li>';
    }).join('') + '</ol>';
  }

  Router.register('product', {
    tone: 'light', back: 'shop',
    render: function (host) {
      var it = D.itemById(S.item || '');
      if (!it) { host.innerHTML = '<section class="scr"></section>'; Router.go('shop'); return; }
      var p = D.plants[it.plant], n = D.nurseryById(it.nursery), info = D.info[it.plant] || {}, t = D.traits[it.plant];
      var plant = it.kind === 'plant';
      var other = n.items.filter(function (x) { return x.plant === it.plant && x.id !== it.id; });
      var alts = (info.names || []).filter(function (x) { return x.toLowerCase() !== p.name.toLowerCase(); }).slice(0, 2);
      var names = plant && alts.length ? '<p class="pd-alt">Also called ' + alts.map(function (x) { return '<span>' + x + '</span>'; }).join(' · ') + '</p>' : '';
      var quick = plant ? factsTable([['Light', p.light], ['Care', D.careLabel[t.care]]].concat(info.facts || [])) : factsTable(info.spec || []);
      var body =
        '<div class="pd-cols"><div class="pd-media"><img class="pd-img" src="' + D.photoOf(it) + '" alt="' + p.name + ' at ' + n.name + '"></div>' +
        '<div class="pd-main">' +
          (it.best ? '<p class="mrow-best">' + Icon('star', 12) + 'Bestseller</p>' : '') +
          '<h1 class="t-display-l pd-name">' + p.name + '</h1>' + names +
          (plant && info.latin ? '<p class="pd-latin">' + info.latin + '</p>' : '') +
          '<p class="pd-price num">' + rupee(it.price) + '</p>' +
          '<p class="row-sub">' + it.size + ' · ' + it.pot + '</p>' +
          M().stockNote(it) +
          (it.soldOut ? '<p class="mrow-out">Sold out · back in stock soon</p>' : '') +
          '<div class="pd-add"><span data-ctl="' + it.id + '">' + M().addCtl(it) + '</span></div>' +
          '<button class="pd-from" type="button" data-go="shop">' + Icon('store', 18) + '<span><span class="row-title">From ' + n.name + '</span><span class="row-sub tab">' + n.km + ' km · ' + M().ruleText(n) + '</span></span>' + Icon('chevron', 16) + '</button>' +
          (other.length ? '<div class="pd-sizes"><p class="section-title">Other sizes here</p><ul class="pd-size-list">' + other.map(function (x) {
            return '<li><button class="chip" type="button" data-item="' + x.id + '">' + x.size.split(' · ')[0] + ' · ' + rupee(x.price) + '</button></li>';
          }).join('') + '</ul></div>' : '') +
        '</div></div>' +
        '<div class="pd-info">' +
          (info.about ? '<section class="pd-sec"><h2 class="section-title">About</h2><p class="t-body-l pd-about">' + info.about + '</p></section>' : '') +
          '<section class="pd-sec"><h2 class="section-title">' + (plant ? 'Quick facts' : 'Product details') + '</h2>' + quick + '</section>' +
          (plant && info.care ? fold('pfCare', 'Care', factsTable(info.care), true) : '') +
          (plant && info.fun ? fold('pfFun', 'Fun facts', numbered(info.fun, 'plist'), false) : '') +
          (plant && info.issues ? fold('pfIssues', 'Common problems', numbered(info.issues, 'plist plist--warn'), false) : '') +
        '</div>';
      host.innerHTML = '<section class="scr scr--product">' + Core.topbar({ back: 'shop', title: '' }) +
        '<div class="scr-body">' + body + '</div><div class="cartbar-slot" id="cartbarSlot"></div></section>';
      var root = host.querySelector('.scr');
      M().paintBar(root);
      M().bindCart(root, function () { M().paintBar(root); });
      root.addEventListener('click', function (e) {
        var x = e.target.closest('[data-item]');
        if (x) { S.item = x.getAttribute('data-item'); Core.save(); Router.go('product', { force: true }); }
      });
    }
  });
})();
