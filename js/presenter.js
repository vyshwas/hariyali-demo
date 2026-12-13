/* Presenter: the investor chapter rail (desktop) and the "About this demo" dialog (all sizes). */
(function () {
  var D = HD;
  var active = Math.min(Core.state.chapter || 1, D.chapters.length);

  function tagHtml(t) {
    var kind = t[0];
    var ic = kind === 'inmvp' ? 'check' : 'clock';
    return '<li class="tagline tagline--' + kind + '">' + Icon(ic, 16) + '<span>' + t[1] + '</span></li>';
  }
  function evidenceHtml(e) {
    var label = e.kind === 'verified' ? 'Verified' : (e.kind === 'estimate' ? 'Estimate' : (e.kind === 'reported' ? 'Reported' : 'Illustrative'));
    var ic = e.kind === 'verified' ? 'check' : (e.kind === 'estimate' ? 'info' : 'info');
    return '<div class="evidence"><p class="evidence-num">' + e.num + '</p><p class="evidence-text">' + e.text + '</p>' +
      '<p class="tagline tagline--' + e.kind + '">' + Icon(ic, 16) + '<span>' + label + ' · ' + e.src + '</span></p></div>';
  }
  function body(c) {
    var h = '<div class="chapter-body" id="chapter-body-' + c.n + '">' +
      '<h2 class="chapter-claim">' + c.claim + '</h2>' +
      '<ul class="chapter-lines">' + c.lines.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>';
    if (c.tags) h += '<ul class="tag-list">' + c.tags.map(tagHtml).join('') + '</ul>';
    if (c.table) {
      h += '<table class="mini-table"><thead><tr>' + (c.tableHead || ['Line', 'What it is', 'Status']).map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr></thead><tbody>' +
        c.table.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    if (c.evidence) h += c.evidence.map(evidenceHtml).join('');
    if (c.assumptions) {
      h += '<details class="assump"><summary>' + Icon('chevron', 16) + 'Assumptions behind these numbers</summary><ul>' +
        c.assumptions.map(function (a) { return '<li>' + a + '</li>'; }).join('') + '</ul></details>';
    }
    if (c.wedge) h += '<p class="evidence-text wedge">' + c.wedge + '</p>';
    if (c.gates) {
      h += '<div class="gates">' + c.gates.map(function (g) { return '<div class="gate"><b>' + g[0] + '</b><span>' + g[1] + '</span></div>'; }).join('') + '</div>';
      h += '<p class="evidence-text stage-b">' + c.stageB + '</p>';
      h += '<p class="tagline tagline--estimate">' + Icon('info', 16) + '<span>Estimate · pass lines are set before launch, from the MVP PRD</span></p>';
      h += '<ul class="next-list" aria-label="Next">' + c.next.map(function (n) { return '<li>' + Icon('clock', 14) + 'Later: ' + n + '</li>'; }).join('') + '</ul>';
    }
    if (c.ask) h += '<div class="ask-slot"><strong>The ask: founder to fill in</strong>No amount is stated in this demo.</div>';
    return h + '</div>';
  }

  /* Link to the other app of the pair (buyer <-> nursery), set by the page's data file. Opens in a new tab. */
  function otherLink(cls) {
    var o = D.otherApp; if (!o) return '';
    return '<a class="' + cls + '" href="' + o.href + '" target="_blank" rel="noopener">' + Icon('arrow-right', 18) + o.label + '<span class="sr-only"> (opens in a new tab)</span></a>';
  }

  function railHtml() {
    return '<div class="rail-head">' + Logo({ variant: 'lockup', tone: 'dark', size: 32 }) +
      '<div class="rail-tools">' + otherLink('rail-tool rail-link') +
      '<button class="rail-tool" type="button" id="toolReduce" aria-pressed="' + (Core.state.reduce ? 'true' : 'false') + '">' + Icon('motion', 18) + 'Reduce motion</button>' +
      '<button class="rail-tool" type="button" id="toolFrame" aria-pressed="' + (Core.state.frame === false ? 'false' : 'true') + '">' + Icon('device', 18) + 'Phone view</button>' +
      '<button class="rail-tool" type="button" id="toolReset">' + Icon('refresh', 18) + 'Reset demo</button>' +
      '</div></div>' +
      '<div class="rail-scroll"><ol class="chapters">' +
      D.chapters.map(function (c) {
        var on = c.n === active;
        return '<li class="chapter"' + (on ? ' aria-current="step"' : '') + ' data-n="' + c.n + '">' +
          '<button class="chapter-head" type="button" data-chapter="' + c.n + '" aria-expanded="' + on + '" aria-controls="chapter-body-' + c.n + '">' +
          '<span class="chapter-num">' + c.n + '</span><span class="chapter-name">' + c.name + '</span></button>' +
          (on ? body(c) : '') + '</li>';
      }).join('') + '</ol></div>' +
      '<div class="rail-foot"><span class="kbd"><kbd>←</kbd> <kbd>→</kbd> chapters · <kbd>R</kbd> reduce motion · <kbd>D</kbd> phone or full view</span></div>';
  }

  function paint() {
    var rail = document.getElementById('rail');
    rail.innerHTML = railHtml();
  }

  function setChapter(n, navigate) {
    n = Math.max(1, Math.min(D.chapters.length, n));
    active = n; Core.state.chapter = n; Core.save();
    paint();
    if (navigate) {
      var c = D.chapters[n - 1];
      var target = c.screens[0];
      if (target === 'splash') target = 'locate';
      Router.go(target);
    }
  }

  function chapterFor(id) {
    var cur = D.chapters[active - 1];
    if (cur && cur.screens.indexOf(id) >= 0) return active;
    for (var i = 0; i < D.chapters.length; i++) { if (D.chapters[i].screens.indexOf(id) >= 0) return D.chapters[i].n; }
    return active;
  }

  function toggleReduce() {
    Core.state.reduce = !Core.state.reduce; Core.save();
    document.documentElement.setAttribute('data-reduce', Core.state.reduce ? 'true' : 'false');
    paint();
    var t = document.getElementById('switchReduce'); if (t) t.setAttribute('aria-checked', Core.state.reduce ? 'true' : 'false');
  }
  function toggleFrame() {
    Core.state.frame = Core.state.frame === false ? true : false; Core.save();
    document.getElementById('stage').setAttribute('data-frame', Core.state.frame === false ? 'off' : 'on');
    HFit(); paint();
  }
  function resetDemo() {
    Core.reset(); active = 1;
    if (window.Bus) Bus.reset();
    document.documentElement.setAttribute('data-reduce', 'false');
    document.getElementById('stage').setAttribute('data-frame', 'on');
    HFit(); paint();
    Router.go('locate', { force: true });
  }

  function aboutSheet() {
    var c = D.chapters[active - 1];
    Core.openSheet({
      title: 'About this demo', dark: true,
      html: '<p class="t-body-l">A clickable demo of Hariyali. The nurseries, their prices and delivery terms are fictional.' + (D.spaceSetup ? ' So are the business client, Dr. Meera Rao, and the gardener, Ravi Kumar.' : '') + '</p>' +
        '<ul class="about-list">' +
        '<li><span data-icon="camera"></span><span>The clinic reception and the nursery are real places photographed by others and used for illustration. They are not Hariyali clients or partners.</span></li>' +
        '<li><span data-icon="leaf"></span><span>Plants in the preview are representative. A gardener confirms each spot with a light meter.</span></li>' +
        '<li><span data-icon="info"></span><span>No traction is claimed. Numbers in the investor panel are labelled verified, estimate or illustrative.</span></li></ul>' +
        '<div class="about-actions">' +
        '<div class="row"><div class="row-main"><p class="row-title">Reduce motion</p></div><button class="switch" type="button" role="switch" id="switchReduce" aria-checked="' + (Core.state.reduce ? 'true' : 'false') + '" aria-label="Reduce motion"></button></div>' +
        otherLink('btn btn--ghost-dark btn--block') +
        '<button class="btn btn--ghost-dark btn--block" type="button" id="aboutCredits">Credits and licences</button>' +
        '<button class="btn btn--ghost-dark btn--block" type="button" id="aboutTrack">Download test data (this device)</button>' +
        '<button class="btn btn--ghost-dark btn--block" type="button" id="aboutReset">Reset demo</button></div>' +
        '<div class="about-chapters" id="aboutChapters"><p class="section-title">Investor chapters</p>' +
        '<ol class="chapter-chips">' + D.chapters.map(function (k) {
          return '<li><button class="chip" type="button" data-chapter-go="' + k.n + '" aria-pressed="' + (k.n === active) + '">' + k.n + ' ' + k.name + '</button></li>';
        }).join('') + '</ol>' + body(c) + '</div>',
      onOpen: function (sheet) {
        sheet.querySelector('#switchReduce').addEventListener('click', toggleReduce);
        sheet.querySelector('#aboutTrack').addEventListener('click', function () {
          var n = window.Track ? Track.download() : 0;
          Core.toast(n ? 'Saved ' + n + ' recorded events as a file.' : 'Nothing recorded on this device yet.');
        });
        sheet.querySelector('#aboutCredits').addEventListener('click', function () { Core.closeSheet(true); Router.go('credits'); });
        sheet.querySelector('#aboutReset').addEventListener('click', function () { Core.closeSheet(true); resetDemo(); });
        Core.$$('[data-chapter-go]', sheet).forEach(function (b) {
          b.addEventListener('click', function () { Core.closeSheet(true); setChapter(parseInt(b.getAttribute('data-chapter-go'), 10), true); });
        });
      }
    });
  }

  function init() {
    paint();
    var rail = document.getElementById('rail');
    rail.addEventListener('click', function (e) {
      var ch = e.target.closest('[data-chapter]');
      if (ch) { setChapter(parseInt(ch.getAttribute('data-chapter'), 10), true); return; }
      if (e.target.closest('#toolReduce')) toggleReduce();
      else if (e.target.closest('#toolFrame')) toggleFrame();
      else if (e.target.closest('#toolReset')) resetDemo();
    });
    document.getElementById('demoMark').addEventListener('click', aboutSheet);
    Router.onChange(function (id) {
      var n = chapterFor(id);
      if (n !== active) { active = n; Core.state.chapter = n; Core.save(); paint(); }
    });
    document.addEventListener('keydown', function (e) {
      if (Core.sheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|SELECT|TEXTAREA/.test(tag) || (e.target && e.target.isContentEditable)) return;
      if (window.innerWidth < 1100) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); setChapter(active + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setChapter(active - 1, true); }
      else if (e.key === 'r' || e.key === 'R') { toggleReduce(); }
      else if (e.key === 'd' || e.key === 'D') { toggleFrame(); }
    });
  }

  window.Presenter = { init: init, setChapter: setChapter, reset: resetDemo, about: aboutSheet };
})();
