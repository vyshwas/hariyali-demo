/* User flow 2: quick plant finder (6 questions, no plant names needed) and the results screen.
   Results list nurseries, with the plants that match surfaced on each card, like a dish search on Swiggy. */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee, M = function () { return window.Market; };

  /* Score an item against the answers. Pets is shown as a warning, not a filter: no demo plant is pet-safe. */
  function criteria(a) {
    var c = [];
    if (a.place && a.place !== 'any') c.push(function (it, t) { return t.place.indexOf(a.place) >= 0; });
    if (a.light) c.push(function (it, t) { return t.light.indexOf(a.light) >= 0; });
    if (a.care) c.push(function (it, t) { return a.care === 'lots' || t.care === a.care || (a.care === 'some' && t.care === 'easy'); });
    if (a.size && a.size !== 'any') c.push(function (it, t) { return t.size.indexOf(a.size) >= 0; });
    if (a.budget && a.budget !== 'any') c.push(function (it) { var b = +a.budget; return b === 300 ? it.price < 300 : (b === 700 ? it.price >= 300 && it.price <= 700 : it.price > 700); });
    return c;
  }
  function textMatch(q) {
    q = q.toLowerCase().replace(/plants?/g, '').trim();
    return function (it) {
      var p = D.plants[it.plant], t = D.traits[it.plant], info = (D.info || {})[it.plant] || {};
      var hay = (p.name + ' ' + p.latin + ' ' + it.size + ' ' + (t ? '' : it.pot + ' ') + (info.names || []).join(' ') + ' ' +
        (t ? t.light.join(' ') + ' light ' + t.size.join(' ') + ' ' + D.careLabel[t.care] : (it.kind === 'soil' ? 'soil mix compost fertiliser manure' : 'pot planter'))).toLowerCase();
      return !q || q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    };
  }

  function search() {
    var s = S.search || { label: 'your answers', preset: S.finder || {} };
    var pre = s.preset || {}, crit = criteria(pre), tm = pre.q ? textMatch(pre.q) : null, only = pre.plants || null;
    var total = crit.length;
    /* Nurseries that don't deliver here are left out. Planters and soil only show up in a typed search. */
    var rows = D.nurseriesM.filter(function (n) { return M().delivers(n); }).map(function (n) {
      var hits = n.items.filter(function (it) { return D.traits[it.plant] || tm; }).map(function (it) {
        var t = D.traits[it.plant];
        if (!t) return { it: it, score: 0, ok: tm(it) && !total };
        var score = crit.reduce(function (s2, f) { return s2 + (f(it, t) ? 1 : 0); }, 0);
        return { it: it, score: score, ok: tm ? tm(it) : true };
      }).filter(function (h) { return h.ok && !h.it.soldOut && (!only || only.indexOf(h.it.plant) >= 0) && (total === 0 || h.score >= Math.max(1, total - 1)); });   // sold-out plants are left out of results
      hits.sort(function (a, b) { return b.score - a.score || a.it.price - b.it.price; });
      var best = hits.length ? hits[0].score : -1;
      return { n: n, hits: hits, best: best };
    }).filter(function (r) { return r.hits.length; });
    rows.sort(function (a, b) { return (M().nurseryOff(a.n) ? 1 : 0) - (M().nurseryOff(b.n) ? 1 : 0) || b.best - a.best || a.n.km - b.n.km; });
    return { s: s, rows: rows, total: total, pets: pre.pets === 'yes' };
  }

  /* ---------------- Finder ---------------- */
  Router.register('finder', {
    tone: 'light', back: 'home',
    render: function (host) {
      var a = Object.assign({}, S.finder || {});
      host.innerHTML =
        '<section class="scr scr--finder">' + Core.topbar({ back: 'home', title: 'Plant finder' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">No plant names needed.</h1>' +
          '<p class="scr-lede t-body-l">Answer what you can. We rank the plants that fit and show which nurseries near you have them.</p>' +
          D.finderQs.map(function (q, i) {
            return '<div class="section fq"><h2 class="section-title" id="fq' + i + '"><span class="fq-n num">' + (i + 1) + '</span>' + q.q + '</h2>' +
              '<div class="chip-row" role="radiogroup" aria-labelledby="fq' + i + '">' + q.opts.map(function (o) {
                var on = a[q.key] === o[0];
                return '<button class="chip" type="button" role="radio" aria-checked="' + on + '" data-k="' + q.key + '" data-v="' + o[0] + '">' + (on ? Icon('check', 18) : '') + o[1] + '</button>';
              }).join('') + '</div></div>';
          }).join('') +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" id="fGo">Show matching plants' + Icon('arrow-right', 20) + '</button>' +
        '<p class="label fq-count" id="fCount" aria-live="polite"></p></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      function count() {
        var n = D.finderQs.filter(function (q) { return a[q.key]; }).length;
        root.querySelector('#fCount').textContent = n + ' of ' + D.finderQs.length + ' answered. Skip any you are unsure of.';
      }
      count();
      Core.$$('[data-k]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-k'), v = b.getAttribute('data-v');
          a[k] = a[k] === v ? undefined : v;
          Core.$$('[data-k="' + k + '"]', root).forEach(function (o) {
            var on = a[k] === o.getAttribute('data-v');
            o.setAttribute('aria-checked', on);
            o.innerHTML = (on ? Icon('check', 18) : '') + D.finderQs.filter(function (q) { return q.key === k; })[0].opts.filter(function (x) { return x[0] === o.getAttribute('data-v'); })[0][1];
          });
          count();
        });
      });
      root.querySelector('#fGo').addEventListener('click', function () {
        S.finder = a; S.search = { label: 'your answers', preset: a, finder: true }; Core.save();
        try { if (window.Track) Track.event('finder_used', { answered: D.finderQs.filter(function (q) { return a[q.key]; }).length }); } catch (e) { /* ignore */ }
        Router.go('results', { force: true });
      });
    }
  });

  /* ---------------- Results: nurseries with the matching plants on top ---------------- */
  function hitCard(h, total) {
    var p = D.plants[h.it.plant];
    return '<li class="hit"><div class="hit-media"><button class="hit-open" type="button" data-item="' + h.it.id + '"><img src="' + D.photoOf(h.it) + '" alt="See ' + p.name + ', ' + h.it.size + '" loading="lazy"></button>' +
      (total ? '<span class="hit-score' + (h.score === total ? ' is-full' : '') + '">' + (h.score === total ? 'Fits all ' + total : h.score + ' of ' + total) + '</span>' : '') + '</div>' +
      '<p class="hit-name">' + p.name + '</p><p class="row-sub">' + h.it.size + '</p>' +
      '<div class="hit-foot"><span class="num hit-price">' + rupee(h.it.price) + '</span><span data-ctl="' + h.it.id + '">' + M().addCtl(h.it) + '</span></div></li>';
  }

  Router.register('results', {
    tone: 'light', back: 'home',
    render: function (host) {
      var r = search(), s = r.s;
      var back = s.finder ? 'finder' : 'home';
      var nHits = r.rows.reduce(function (x, y) { return x + y.hits.length; }, 0);
      var goods = r.rows.some(function (y) { return y.hits.some(function (h) { return h.it.kind !== 'plant'; }); });
      host.innerHTML =
        '<section class="scr scr--results">' + Core.topbar({ back: back, title: 'Results' }) +
        '<div class="scr-body">' +
          '<h1 class="t-title res-h">' + (nHits ? nHits + ' matching ' + (goods ? (nHits === 1 ? 'item' : 'items') : (nHits === 1 ? 'plant' : 'plants')) + ' at ' + r.rows.length + (r.rows.length === 1 ? ' nursery' : ' nurseries') : 'No match nearby') + '</h1>' +
          '<p class="row-sub res-sub">For ' + s.label + '. Best matches first, nearest nurseries first. Sold-out plants are left out.' + (s.finder ? ' <button class="link-btn" type="button" data-go="finder">Edit answers</button>' : '') + '</p>' +
          (r.pets ? '<p class="label label--warn res-pets"><span data-icon="info"></span>None of these plants are pet-safe. Keep them out of reach of pets and small children.</p>' : '') +
          (r.rows.length ? r.rows.map(function (row) {
            var n = row.n, shown = row.hits.slice(0, 4), more = row.hits.length - shown.length, off = M().nurseryOff(n);
            return '<article class="rcard' + (off ? ' is-closed' : '') + '">' +
              '<button class="rcard-head" type="button" data-shop="' + n.id + '">' +
                '<img class="thumb thumb--lg ' + n.crop + '" src="' + n.photo + '" alt="' + n.name + '" loading="lazy">' +
                '<span class="row-main"><span class="row-title">' + n.name + '</span>' +
                '<span class="ncard-meta">' + M().ratingPill(n) + '<span class="sep">·</span><span class="tab">' + (off || n.eta) + '</span><span class="sep">·</span><span class="tab">' + n.km + ' km</span></span>' +
                '<span class="row-sub">' + M().ruleText(n) + '</span></span>' + Icon('chevron', 18) + '</button>' +
              '<ul class="hits">' + shown.map(function (h) { return hitCard(h, r.total); }).join('') + '</ul>' +
              (more > 0 ? '<button class="link-btn rcard-more" type="button" data-shop="' + n.id + '">+' + more + ' more at this nursery</button>' : '') +
              '</article>';
          }).join('') : '<div class="empty"><p class="row-title">Nothing fits all of that nearby.</p><p class="row-sub">Try changing one answer, or browse the nurseries.</p><button class="btn btn--small" type="button" data-go="home">Browse nurseries</button></div>') +
        '</div>' +
        '<div class="cartbar-slot" id="cartbarSlot"></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      M().paintBar(root);
      M().bindCart(root, function () { M().paintBar(root); });
      root.addEventListener('click', function (e) {
        var sh = e.target.closest('[data-shop]');
        if (sh) { S.shop = sh.getAttribute('data-shop'); Core.save(); Router.go('shop', { force: true }); return; }
        var it = e.target.closest('[data-item]');
        if (it) { S.shop = it.getAttribute('data-item').split('-')[0]; M().openItem(it.getAttribute('data-item')); }
      });
    }
  });
})();
