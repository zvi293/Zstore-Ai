// Signature component: "Pick the quote" — a citation lab: pick one of three example questions, tap the sentence on a mock web page that you think an answer engine would lift; a scanning beam stamps every sentence with three tests (direct · standalone · specific), the winner gets a highlighter swipe, a live verdict explains your pick, and the chosen answer is rendered on a switchable surface (AI overview · voice assistant · featured snippet).
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var still = function () { return (mq && mq.matches) || root.classList.contains('a11y-motion'); };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* ---- touch: quote tags pop onto question headings (once, when in view) ---- */
  if ('IntersectionObserver' in window && !still()) {
    root.classList.add('aeo-ready');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('aeo-in');
      });
    }, { threshold: 0.4, rootMargin: '0px 0px -30px 0px' });
    each(doc.querySelectorAll('.aeo-q-h'), function (el) { io.observe(el); });
  }

  /* ---- signature: pick the quote ---- */
  var lab = doc.querySelector('.aeo-lab');
  if (!lab) return;
  var q = function (s) { return lab.querySelector(s); };
  var all = function (s) { return [].slice.call(lab.querySelectorAll(s)); };
  var page = q('.aeo-page'), verdict = q('.aeo-verdict'), screen = q('.aeo-screen'), out = q('.aeo-out');
  var qbtns = all('.aeo-qbtn'), sbtns = all('.aeo-sbtn'), panels = all('.aeo-panel'), crit = all('.aeo-crit li');
  if (!page || !verdict || !screen || !out || qbtns.length !== 3 || sbtns.length !== 3 || panels.length !== 3 || crit.length !== 3) return;
  var sQ = q('.aeo-screen-q'), sA = q('.aeo-screen-a'), sLbl = q('.aeo-screen-lbl'), sSrc = q('.aeo-screen-src');
  if (!sQ || !sA || !sLbl || !sSrc) return;
  root.classList.add('aeo-js');

  var NAMES = ['עונה ישר על השאלה', 'מובן גם בלי שאר העמוד', 'מביא פרט מדויק'];
  var SURF = {
    ai: ['תקציר AI', 'מקור: האתר שלכם'],
    voice: ['עוזר קולי', 'לפי האתר שלכם'],
    snip: ['קטע מובלט', 'האתר-שלכם.co.il › שאלות נפוצות']
  };
  var cur = 0, busy = 0, timers = [];
  var clear = function () { timers.forEach(clearTimeout); timers = []; busy = 0; page.classList.remove('is-scan'); };
  var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  var text = function (el) { return el.querySelector('.aeo-sent-tx').textContent.trim(); };
  var flags = function (b) { return (b.getAttribute('data-c') || '000').split('').map(function (c) { return c === '1'; }); };
  var bump = function (el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  function say(strong, rest) {
    verdict.textContent = '';
    var b = doc.createElement('b'); b.textContent = strong;
    verdict.appendChild(b); verdict.appendChild(doc.createTextNode(rest));
  }

  function setCrit(f) {
    crit.forEach(function (li, i) {
      li.classList.remove('is-ok', 'is-no');
      if (f) { li.classList.add(f[i] ? 'is-ok' : 'is-no'); if (!still()) bump(li, 'is-flip'); }
    });
  }

  function reset(p) {
    var panel = panels[p];
    panel.classList.remove('is-done');
    each(panel.querySelectorAll('.aeo-sent'), function (b) {
      b.setAttribute('aria-pressed', 'false');
      b.classList.remove('is-picked');
      var d = b.querySelector('.aeo-dots');
      if (d) d.parentNode.removeChild(d);
    });
    setCrit(null);
    sQ.textContent = panel.querySelector('.aeo-panel-q').textContent;
    sA.textContent = 'בחרו משפט מהעמוד, והתשובה שהמנוע היה לוקח תופיע כאן.';
    sA.classList.add('is-empty');
    verdict.textContent = 'לחצו על המשפט שלדעתכם מנוע תשובות היה מצטט.';
  }

  function stamp(b) {
    if (b.querySelector('.aeo-dots')) return;
    var d = doc.createElement('span');
    d.className = 'aeo-dots';
    d.setAttribute('aria-hidden', 'true');
    flags(b).forEach(function (ok) { var i = doc.createElement('i'); if (ok) i.className = 'is-ok'; d.appendChild(i); });
    b.appendChild(d);
  }

  function finish(panel, pick) {
    var win = panel.querySelector('.aeo-sent.is-win');
    panel.classList.add('is-done');
    win.classList.add('is-picked');
    page.classList.remove('is-scan');
    busy = 0;
    var f = flags(pick);
    setCrit(f);
    var miss = NAMES.filter(function (n, i) { return !f[i]; }).map(function (n, i, a) { return (i === 0 ? 'לא ' : i === a.length - 1 ? ' ולא ' : ', לא ') + n; }).join('');
    say(pick === win ? 'בול.' : 'המנוע היה מדלג על המשפט הזה.',
      pick === win ? ' זה בדיוק המשפט שמנוע היה לוקח: הוא עונה ישר, מובן גם לבד ומביא פרט מדויק.' : ' הוא ' + miss + '. המנוע היה בוחר במשפט שמתחיל ב"' + text(win).split(' ').slice(0, 4).join(' ') + '…".');
    sA.textContent = text(win);
    sA.classList.remove('is-empty');
    if (!still()) { bump(verdict, 'is-new'); bump(sA, 'is-new'); }
    var r = out.getBoundingClientRect();
    if (r.top > window.innerHeight - 120) out.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' });
  }

  function choose(b) {
    if (busy) clear();
    var panel = panels[cur];
    var sents = [].slice.call(panel.querySelectorAll('.aeo-sent'));
    reset(cur);
    b.setAttribute('aria-pressed', 'true');
    if (still()) { sents.forEach(stamp); finish(panel, b); return; }
    busy = 1;
    verdict.textContent = 'המנוע סורק את העמוד…';
    var step = 300, pr = page.getBoundingClientRect();
    page.style.setProperty('--aeo-dur', (step * sents.length + 250) + 'ms');
    page.style.setProperty('--aeo-h', Math.max(120, pr.height - 40) + 'px');
    bump(page, 'is-scan');
    sents.forEach(function (s, i) { later(function () { stamp(s); }, 180 + step * i); });
    later(function () { finish(panel, b); }, 260 + step * sents.length);
  }

  function setQ(p) {
    clear();
    cur = p;
    qbtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === p ? 'true' : 'false'); });
    panels.forEach(function (el, i) { el.classList.toggle('is-on', i === p); });
    reset(p);
  }

  function setS(k) {
    sbtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-s') === k ? 'true' : 'false'); });
    screen.setAttribute('data-s', k);
    sLbl.textContent = SURF[k][0];
    sSrc.textContent = SURF[k][1];
  }

  qbtns.forEach(function (b, i) { b.addEventListener('click', function () { if (i !== cur || busy) setQ(i); }); });
  sbtns.forEach(function (b) { b.addEventListener('click', function () { setS(b.getAttribute('data-s')); }); });
  lab.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.aeo-sent') : null;
    if (b && lab.contains(b)) choose(b);
  });
  setQ(0);
  setS('ai');
})();
