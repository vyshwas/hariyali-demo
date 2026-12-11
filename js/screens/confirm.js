/* Confirm (site check + quote + pay) and Order timeline */
(function () {
  var D = HD, S = Core.state, rupee = Core.rupee;

  var payTimers = []; function clearPay() { payTimers.forEach(clearTimeout); payTimers = []; } function payClose() { clearPay(); Core.closeSheet(true); }

  function openPay() {
    clearPay(); var amt = D.quote.advance;
    var sheet = Core.openSheet({
      title: 'Pay ' + rupee(amt),
      html: '<div id="payStep">' +
        '<p class="t-body-l">To Hariyali (demo). 50% advance to book the site check and the plants.</p>' +
        '<div class="field pay-field"><label class="field-label" for="upiId">UPI ID</label><input class="input" id="upiId" type="text" value="meera.rao@demo" autocomplete="off" inputmode="email"></div>' +
        '<p class="label pay-note"><span data-icon="info"></span>Demo payment. No money moves.</p>' +
        '<button class="btn btn--block" type="button" id="payBtn">Pay ' + rupee(amt) + '</button></div>' +
        '<div id="payDone" hidden>' +
          '<div class="pay-ok">' + Logo({ variant: 'mark', tone: 'light', size: 64, animate: true }) + '</div>' +
          '<p class="t-title pay-ok-title">Advance received.</p>' +
          '<p class="t-body-l muted">Receipt HY-2041. Site check booked for <span id="paySlot"></span>. Taking you to your order.</p>' +
          '<button class="btn btn--block sheet-line" type="button" id="payGo">Track my order</button></div>',
      focus: '#payBtn', onClose: clearPay
    });
    var el = sheet.el;
    el.querySelector('#payBtn').addEventListener('click', function () {
      var b = el.querySelector('#payBtn'); b.disabled = true; b.textContent = 'Processing';
      payTimers.push(setTimeout(function () {
        S.paid = true; Core.save();
        el.querySelector('#payStep').hidden = true;
        el.querySelector('#payDone').hidden = false;
        el.querySelector('#paySlot').textContent = S.slot || D.slots[0];
        el.querySelector('.sheet-title').textContent = 'Paid';
        el.querySelector('#payGo').focus();
        document.getElementById('app').setAttribute('data-state', 'paid'); payTimers.push(setTimeout(function () { if (Router.current() === 'confirm' && Core.sheetOpen()) { payClose(); Router.go('order'); Core.toast('Advance received. Receipt HY-2041 (demo).'); } }, Core.reduced() ? 250 : 1100));
      }, Core.reduced() ? 200 : 900));
    });
    el.querySelector('#payGo').addEventListener('click', function () { payClose(); Router.go('order'); });
  }

  Router.register('confirm', {
    tone: 'light', back: 'seatview',
    render: function (host) {
      if (!S.slot) { S.slot = D.slots[0]; Core.save(); }
      var q = D.quote;
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'seatview', title: 'Confirm' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Book the site check and confirm your quote.</h1>' +
          '<div class="gardener">' +
            '<span class="avatar" aria-hidden="true">' + Icon('user', 26) + '</span>' +
            '<div><p class="t-title">' + D.gardener.name + '</p>' +
            '<p class="t-caption muted">' + D.gardener.title + ' · ' + D.gardener.level + ' · ' + D.gardener.years + '</p>' +
            '<p class="label gardener-note"><span data-icon="info"></span>A fictional gardener for this demo</p></div></div>' +
          '<ul class="check-list" aria-label="What Ravi will do">' +
            '<li><span data-icon="sun" data-size="20"></span>Measures the light at 5 spots in your space</li>' +
            '<li><span data-icon="vent" data-size="20"></span>Checks AC draughts and the nearest water</li>' +
            '<li><span data-icon="check" data-size="20"></span>Confirms the plan before anything is bought</li></ul>' +
          '<div class="section"><h2 class="section-title" id="slotLabel">Choose a time</h2>' +
            '<div class="chip-row" role="radiogroup" aria-labelledby="slotLabel">' + D.slots.map(function (t) {
              var on = S.slot === t;
              return '<button class="chip" type="button" role="radio" aria-checked="' + on + '" data-slot="' + t + '">' + (on ? Icon('check', 18) : '') + t + '</button>';
            }).join('') + '</div></div>' +
          '<div class="section"><h2 class="section-title">Your quote</h2>' +
            '<table class="quote"><tbody>' +
              q.lines.map(function (l) { return '<tr><th scope="row">' + l[0] + '</th><td class="num">' + rupee(l[1]) + '</td></tr>'; }).join('') +
              '<tr class="quote-total"><th scope="row">Total</th><td class="num">' + rupee(q.total) + '</td></tr>' +
              '<tr><th scope="row">Advance today (50%)</th><td class="num">' + rupee(q.advance) + '</td></tr>' +
              '<tr><th scope="row">Balance at handover</th><td class="num">' + rupee(q.balance) + '</td></tr>' +
            '</tbody></table></div>' +
          '<div class="section"><button class="opt-row" type="button" role="checkbox" aria-checked="' + S.careAdded + '" id="careOpt">' +
            '<span class="opt-box" aria-hidden="true"></span>' +
            '<span class="row-main"><span class="row-title">Add a care plan after setup</span><span class="row-sub">From ' + rupee(2200) + ' a month. Not included in this quote. You decide at handover.</span></span></button></div>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--block" type="button" id="payOpen">Confirm and pay ' + rupee(q.advance) + ' advance</button></div>' +
        '</section>';
      var root = host.querySelector('.scr');
      Core.$$('[data-slot]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          S.slot = b.getAttribute('data-slot'); Core.save();
          Core.$$('[data-slot]', root).forEach(function (o) { var on = o === b; o.setAttribute('aria-checked', on); o.innerHTML = (on ? Icon('check', 18) : '') + o.getAttribute('data-slot'); });
        });
      });
      var care = root.querySelector('#careOpt');
      care.addEventListener('click', function () { S.careAdded = !S.careAdded; Core.save(); care.setAttribute('aria-checked', S.careAdded); });
      root.querySelector('#payOpen').addEventListener('click', openPay);
    }, destroy: clearPay
  });

  /* ---------------- Order timeline ---------------- */
  Router.register('order', {
    tone: 'light', back: 'confirm',
    render: function (host) {
      var max = 2400, st = D.nurseryStatus;
      host.innerHTML =
        '<section class="scr scr--flow">' + Core.topbar({ back: 'confirm', title: 'Your order' }) +
        '<div class="scr-body">' +
          '<h1 class="t-display-l scr-title">Your plants are being picked.</h1>' +
          '<ol class="timeline">' +
            '<li class="tl is-done"><span class="tl-mark">' + Icon('check', 14) + '</span><div class="tl-body">' +
              '<p class="tl-title">Site check done</p><p class="row-sub">Ravi measured the light at 5 spots.</p>' +
              '<ul class="lux-bars">' + D.readings.map(function (r) {
                return '<li><span class="lux-name">' + r[0] + '</span><span class="lux-track"><span class="lux-fill lux-w' + Math.round(r[1] / max * 20) + '"></span></span><span class="lux-num tab">' + r[1].toLocaleString('en-IN') + ' lx</span></li>';
              }).join('') + '</ul></div></li>' +
            '<li class="tl is-live"><span class="tl-mark"><span class="live-dot"></span></span><div class="tl-body">' +
              '<p class="tl-title">Picking at the partner nursery</p>' +
              '<p class="label label--leaf"><span class="dot"></span>Live · updated ' + st.updated + '</p>' +
              '<p class="row-sub">Ravi has checked ' + st.checked + ' of ' + st.total + ' plants. ' + st.rejected + ' was rejected and swapped.</p>' +
              '<div class="bar" role="img" aria-label="' + st.checked + ' of ' + st.total + ' plants checked"><div class="bar-fill bar-p75"></div></div>' +
              '<button class="btn btn--small tl-cta" type="button" data-go="nursery">Walk into the nursery' + Icon('arrow-right', 18) + '</button></div></li>' +
            '<li class="tl"><span class="tl-mark"></span><div class="tl-body"><p class="tl-title">In transit</p><p class="row-sub">Packed and moved by tempo.</p></div></li>' +
            '<li class="tl"><span class="tl-mark"></span><div class="tl-body"><p class="tl-title">Setup</p><p class="row-sub">Potted into planters on site and placed.</p></div></li>' +
            '<li class="tl"><span class="tl-mark"></span><div class="tl-body"><p class="tl-title">Handover</p><p class="row-sub">A walk-through, the balance, and a care card for your team.</p></div></li>' +
          '</ol>' +
        '</div>' +
        '<div class="scr-foot"><button class="btn btn--ghost btn--block" type="button" data-go="handover">Skip ahead to handover (demo)</button></div>' +
        '</section>';
    }
  });
})();
