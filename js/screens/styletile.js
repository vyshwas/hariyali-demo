/* Style tile (dev only, not part of the golden path). Swatches carry no printed hex or role. */
(function () {
  var names = ['Canopy', 'Canopy raised', 'Shade net', 'Shade net deep', 'Leaf', 'Laterite', 'Laterite soft', 'Sun', 'Limestone', 'Paper', 'Granite', 'Fog', 'Mist', 'Terracotta planter', 'Charcoal planter', 'Ivory planter'];
  var cls = ['canopy', 'canopy-2', 'shadenet', 'shadenet-deep', 'leaf', 'laterite', 'laterite-soft', 'sun', 'limestone', 'paper', 'granite', 'fog', 'mist', 'terracotta', 'charcoal', 'ivory'];
  Router.register('styletile', {
    tone: 'light', back: 'welcome',
    render: function (host) {
      host.innerHTML =
        '<section class="scr">' + Core.topbar({ back: 'welcome', title: 'Style tile' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Plants, checked.</h1>' +
          '<div class="section"><h2 class="section-title">Logo</h2><div class="st-logos">' + Logo({ variant: 'lockup', tone: 'light', size: 44 }) +
            '<span class="st-dark">' + Logo({ variant: 'lockup', tone: 'dark', size: 32 }) + '</span>' + Logo({ variant: 'mark', tone: 'light', size: 44 }) + '</div></div>' +
          '<div class="section"><h2 class="section-title">Palette</h2><ul class="st-swatches">' +
            cls.map(function (c, i) { return '<li class="st-sw st-' + c + '"><span class="sr-only">' + names[i] + '</span></li>'; }).join('') + '</ul></div>' +
          '<div class="section"><h2 class="section-title">Type</h2>' +
            '<p class="t-display-xl">Display XL ₹29,600</p><p class="t-display-l">Display L 1,900 lx</p><p class="t-title">Title: Ravi checked 12 plants at 10:42.</p>' +
            '<p class="t-body-l">Body large. One failed for soft roots and was swapped.</p><p class="t-body">Body. A gardener measures the light before anything is bought.</p>' +
            '<p class="t-caption muted">Caption. Representative plants.</p><p class="t-micro muted">Micro, used sparingly</p>' +
            '<p lang="kn" class="t-body-l">ನಿಮ್ಮ ಸಿಬ್ಬಂದಿಗೆ ಆರೈಕೆ ಕಾರ್ಡ್</p><p lang="hi" class="t-body-l">आपकी टीम के लिए देखभाल कार्ड</p></div>' +
          '<div class="section"><h2 class="section-title">Buttons and chips</h2><div class="stack">' +
            '<button class="btn btn--block" type="button">Primary</button><button class="btn btn--ghost btn--block" type="button">Ghost</button>' +
            '<div class="chip-row"><button class="chip" type="button" aria-pressed="true">Selected</button><button class="chip" type="button" aria-pressed="false">Chip</button></div></div></div>' +
          '<div class="section"><h2 class="section-title">Radius scale</h2><div class="st-radii"><span class="st-r st-r-pill"></span><span class="st-r st-r-s"></span><span class="st-r st-r-m"></span><span class="st-r st-r-l"></span></div></div>' +
        '</div></section>';
    }
  });
})();
