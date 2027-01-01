// Signature component: "Mood pad" — drag a puck on a two-axis style pad (quiet/bold × classic/modern) and one mini website (3 example businesses) morphs: palette, type, radius, spacing; a live card turns the spot into words, hex and measured contrast to copy or send; plus a squint test.
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var still = function () { return (mq && mq.matches) || root.classList.contains('a11y-motion'); };
  var each = function (l, fn) { Array.prototype.forEach.call(l, fn); };
  root.classList.add('bwd-on');

  /* swatches on headings + the 60/30/10 bar open once, when in view */
  if ('IntersectionObserver' in window && !still()) {
    root.classList.add('bwd-ready');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('bwd-in'); } });
    }, { threshold: 0.3 });
    each(doc.querySelectorAll('.bwd-h,.bwd-ratio'), function (el) { io.observe(el); });
  }

  /* copy helper: says what happened on the button itself */
  function copy(btn, text) {
    var label = btn.getAttribute('data-l') || btn.textContent;
    btn.setAttribute('data-l', label);
    var say = function (t) { btn.style.minWidth = btn.offsetWidth + 'px'; btn.textContent = t; clearTimeout(btn._t); btn._t = setTimeout(function () { btn.textContent = label; btn.style.minWidth = ''; }, 2200); };
    var no = function () { say('ההעתקה לא הצליחה'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('הועתק'); }, no);
    else no();
  }
  var qb = doc.querySelector('.bwd-copyq');
  if (qb) { qb.setAttribute('aria-live', 'polite'); qb.addEventListener('click', function () {
    copy(qb, 'בריף לעיצוב אתר\n' + [].map.call(doc.querySelectorAll('.bwd-sheet li'), function (li, i) {
      return (i + 1) + '. ' + li.querySelector('b').textContent + (li.getAttribute('data-sep') || '') + ' ' + li.querySelector('span').textContent;
    }).join('\n'));
  }); }

  var lab = doc.querySelector('.bwd-lab');
  if (!lab) return;
  var q = function (s) { return lab.querySelector(s); };
  var phone = q('.bwd-phone'), pad = q('.bwd-pad'), puck = q('.bwd-puck'), rx = q('#bwd-x'), ry = q('#bwd-y');
  var live = q('.bwd-live'), title = q('.bwd-brief-t'), sw = lab.querySelectorAll('.bwd-sw i'), con = q('.bwd-con'), wa = q('.bwd-wa');
  var squint = q('.bwd-squint'), svgs = lab.querySelectorAll('.bwd-svg'), biz = lab.querySelectorAll('.bwd-bizb');
  var copyb = q('.bwd-copyb'), out = {};
  each(lab.querySelectorAll('[data-o]'), function (d) { out[d.getAttribute('data-o')] = d; });

  /* corner palettes: bg, surface, soft, ink, accent, second */
  var C = {
    qm: ['F1F5F8', 'FFFFFF', 'DCE8EF', '1D2B36', '2B5C7E', 'A9C9DB'],
    bm: ['EFE9FF', 'FFFFFF', 'D5C8FF', '160F33', '5523E0', 'FFC93C'],
    qc: ['F7F1E6', 'FFFDF8', 'E7E0CE', '2B2A26', '2F4A3C', 'C9A66B'],
    bc: ['F6E7DF', 'FFF9F5', 'EBCDBF', '2A1216', '7A1F2E', 'D99A3A']
  };
  var KEYS = ['bg', 'surf', 'soft', 'ink', 'acc', 'acc2'];
  var rgb = function (h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
  Object.keys(C).forEach(function (k) { C[k] = C[k].map(rgb); });
  var BIZ = [
    { n: 'קליניקת שחר', k: 'פיזיותרפיה בכפר סבא', t: 'טיפול עם זמן להקשיב', s: 'אבחון מסודר, תוכנית ברורה ותרגול שאפשר להתמיד בו גם בבית.', c: 'לקביעת תור', p: [10, 72] },
    { n: 'נגריית אלון', k: 'רהיטים בהזמנה, זכרון יעקב', t: 'שולחן במידות של הבית שלכם', s: 'מגיעים למדוד, בוחרים יחד את העץ ובונים אצלנו בנגרייה.', c: 'לתיאום מדידה', p: [10, 28] },
    { n: 'עו"ד נועה ברק', k: 'דיני עבודה וחוזים', t: 'חוזה שמבינים לפני שחותמים', s: 'עוברים איתכם סעיף אחרי סעיף, בשפה פשוטה ובלי הפתעות.', c: 'לשיחה ראשונה', p: [88, 28] }
  ];
  var x = 10, y = 72, cur = 0, raf = 0, anim = 0, last = '', sayT = 0, text = '';
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t * t * (3 - 2 * t); };
  var hex = function (c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase(); };
  var lum = function (c) { var l = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };

  function draw() {
    raf = 0;
    var fx = x / 100, fy = y / 100, col = {}, cx = ease(fx), cy = ease(fy);
    KEYS.forEach(function (k, i) {
      col[k] = [0, 1, 2].map(function (j) { return mix(mix(C.qc[i][j], C.bc[i][j], cx), mix(C.qm[i][j], C.bm[i][j], cx), cy); });
      phone.style.setProperty('--b-' + k, hex(col[k]));
    });
    puck.style.setProperty('--b-acc', hex(col.acc));
    var r = Math.round(mix(mix(3, 0, fx), mix(12, 26, fx), fy));
    phone.style.setProperty('--b-r', r + 'px');
    phone.style.setProperty('--b-ts', mix(1.32, 1.84, fx).toFixed(3) + 'rem');
    phone.style.setProperty('--b-gap', mix(12, 6, fx).toFixed(1) + 'px');
    phone.style.setProperty('--b-art', Math.round(mix(122, 140, fx)) + 'px');
    var serif = y < 42, thin = x < 45, bold = x > 60;
    phone.classList.toggle('is-serif', serif);
    phone.classList.toggle('is-thin', thin);
    phone.classList.toggle('is-bold', bold);
    /* RTL pad: quiet sits on the right; the puck stays fully inside */
    var w = pad.clientWidth, h = pad.clientHeight;
    puck.style.transform = 'translate(' + (26 + (1 - fx) * (w - 52)).toFixed(1) + 'px,' + (26 + (1 - fy) * (h - 52)).toFixed(1) + 'px)';
    rx.value = Math.round(x); ry.value = Math.round(y);

    var a = x < 36 ? 'שקט' : x > 64 ? 'נועז' : 'מאוזן', b = y < 36 ? 'קלאסי' : y > 64 ? 'מודרני' : 'על-זמני';
    var name = a + ' ו' + b;
    rx.setAttribute('aria-valuetext', a); ry.setAttribute('aria-valuetext', b);
    var pal = [hex(col.bg), hex(col.acc2), hex(col.acc), hex(col.ink)];
    each(sw, function (el, i) { el.style.background = pal[i]; });
    var ratio = 1.05 / (lum(col.acc) + 0.05);
    out.col.textContent = '';
    ['רקע ', ' · כפתור '].forEach(function (t, i) {
      var d = doc.createElement('bdi'); d.dir = 'ltr'; d.textContent = pal[i * 2];
      out.col.appendChild(doc.createTextNode(t)); out.col.appendChild(d);
    });
    out.typ.textContent = (serif ? 'פונט עם תגים (סריף)' : 'פונט נקי בלי תגים') + (thin ? ', דק ומאופק' : bold ? ', עבה וגדול' : ', מודגש במידה');
    out.shp.textContent = (r < 5 ? 'פינות ישרות' : r < 15 ? 'פינות מעט מעוגלות' : 'פינות עגולות') + (thin ? ', הרבה אוויר' : bold ? ', פריסה צפופה ובטוחה' : ', ריווח בינוני');
    out.img.textContent = (serif ? 'חומרים, ידיים ואור טבעי' : 'אנשים ומקום, רקע נקי') + (bold ? ', תקריב חזק' : thin ? ', מעט פרטים בכל תמונה' : '');
    con.textContent = 'ניגודיות טקסט הכפתור: ' + ratio.toFixed(1) + ':1. ' + (ratio >= 4.5 ? 'עובר את הסף של 4.5:1.' : 'מתחת לסף של 4.5:1.');
    text = 'הכיוון העיצובי שלי: ' + name + '\nצבעים: ' + out.col.textContent + '\nכותרות: ' + out.typ.textContent + '\nצורות וריווח: ' + out.shp.textContent + '\nתמונות: ' + out.img.textContent;
    wa.href = 'https://wa.me/972587292029?text=' + encodeURIComponent('היי! בחרתי כיוון בלוח הסגנון במדריך.\n' + text);
    /* announce a new direction once it settles, never on load */
    title.textContent = name;
    if (name !== last) { clearTimeout(sayT); if (last) sayT = setTimeout(function () { live.textContent = name; }, 700); last = name; }
  }
  function ask() { if (!raf) raf = requestAnimationFrame(draw); }
  function set(nx, ny) { x = Math.max(0, Math.min(100, nx)); y = Math.max(0, Math.min(100, ny)); ask(); }
  function glide(tx, ty) {
    cancelAnimationFrame(anim);
    if (still()) { set(tx, ty); return; }
    var sx = x, sy = y, t0 = 0;
    (function step(t) {
      if (!t0) t0 = t || 0;
      var p = t ? Math.min(1, (t - t0) / 650) : 0, e = 1 - Math.pow(1 - p, 4);
      set(mix(sx, tx, e), mix(sy, ty, e));
      if (p < 1) anim = requestAnimationFrame(step);
    })();
  }

  /* drag */
  var drag = false, tap = false, from = [0, 0];
  function at(e) { var b = pad.getBoundingClientRect(); set((1 - (e.clientX - b.left - 26) / (b.width - 52)) * 100, (1 - (e.clientY - b.top - 26) / (b.height - 52)) * 100); }
  pad.addEventListener('pointerdown', function (e) {
    if (e.button || (e.target.closest && e.target.closest('.bwd-corner'))) return;
    drag = true; cancelAnimationFrame(anim); pad.classList.add('is-drag');
    /* a finger on the bare pad may be a page scroll: move only once it drags sideways, or on a tap */
    tap = e.pointerType === 'touch' && !(e.target.closest && e.target.closest('.bwd-puck'));
    try { pad.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    from = [e.clientX, e.clientY];
    if (!tap) at(e);
  });
  pad.addEventListener('pointermove', function (e) { if (!drag) return;
    if (tap) { var dx = Math.abs(e.clientX - from[0]), dy = Math.abs(e.clientY - from[1]); if (dx < 8 || dx < dy) return; tap = false; }
    at(e);
  });
  pad.addEventListener('pointerup', function (e) { if (drag && tap) at(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { pad.addEventListener(n, function () { drag = false; pad.classList.remove('is-drag'); }); });
  each(lab.querySelectorAll('.bwd-corner'), function (b) { b.addEventListener('click', function () { glide(+b.getAttribute('data-x'), +b.getAttribute('data-y')); }); });
  /* a vertical swipe that starts on a slider scrolls the page and must not change the value */
  var was = 0;
  [rx, ry].forEach(function (r) {
    r.addEventListener('pointerdown', function () { was = [x, y]; });
    r.addEventListener('pointercancel', function () { if (was) set(was[0], was[1]); });
  });
  rx.addEventListener('input', function () { cancelAnimationFrame(anim); set(+rx.value, y); });
  ry.addEventListener('input', function () { cancelAnimationFrame(anim); set(x, +ry.value); });

  function pick(i) {
    var d = BIZ[i]; cur = i;
    each(biz, function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    each(svgs, function (s, j) { s.classList.toggle('is-on', j === i); });
    q('.bwd-name').textContent = d.n; q('.bwd-kick').textContent = d.k; q('.bwd-ttl').textContent = d.t; q('.bwd-sub').textContent = d.s; q('.bwd-copy .bwd-cta').textContent = d.c;
    glide(d.p[0], d.p[1]);
  }
  each(biz, function (b, i) { b.addEventListener('click', function () { if (i !== cur) pick(i); }); });
  squint.addEventListener('click', function () {
    var on = squint.getAttribute('aria-pressed') !== 'true';
    squint.setAttribute('aria-pressed', on ? 'true' : 'false');
    phone.classList.toggle('is-squint', on);
  });
  copyb.setAttribute('aria-live', 'polite');
  copyb.addEventListener('click', function () { copy(copyb, text); });
  if ('ResizeObserver' in window) new ResizeObserver(ask).observe(pad); else window.addEventListener('resize', ask);
  draw();
})();
