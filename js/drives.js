/* ==========================================================================
   What drives my work: expanding photo panels (markup from js/main.js).
   The panels hold in the middle of the screen for a short scroll while they
   open one after another (css/drives.css sets the hold); scrolling up plays it
   in reverse. Mouse: moving onto a panel opens it. Keyboard: focusing opens it,
   Enter follows its link. Touch (or a click on a closed panel): the first tap
   opens it, a tap on the open panel follows the link. No hold on very short
   screens or for visitors who prefer reduced motion.
   Runs after main.js renders the list (window.BB_PAGES), so load it first.
   ========================================================================== */
(function () {
  'use strict';

  function Drives() {
    var list = document.getElementById('drive-list');
    if (!list || list.getAttribute('data-drv') === 'on') return;
    var items = Array.prototype.slice.call(list.querySelectorAll('.drv__item'));
    if (!items.length) return;
    list.setAttribute('data-drv', 'on');
    var n = items.length;
    var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var wide = window.matchMedia ? window.matchMedia('(min-width: 900px)') : { matches: true };

    /* The hold: a taller box with the list sticking inside it */
    var hold = document.createElement('div'), stick = document.createElement('div');
    hold.className = 'drv-hold'; stick.className = 'drv-hold__stick';
    list.parentNode.insertBefore(hold, list);
    hold.appendChild(stick); stick.appendChild(list);
    list.classList.add('drv--live');

    /* How open each panel is, 0 to 1 (they always add up to 1): `now` glides to `goal` */
    var now = items.map(function (it, k) { return k ? 0 : 1; }), goal = now.slice();
    var frame = 0, last = 0, lead = -1;
    function part(v) { return Math.max(0, Math.min(1, v)).toFixed(3); }
    function paint() {
      var top = 0;
      items.forEach(function (it, k) {
        it.style.flexGrow = (wide.matches ? 1 + 2.4 * now[k] : now[k]).toFixed(4);
        /* The strip title leaves first; the full text arrives once there is room for it */
        it.style.setProperty('--tab', part((0.6 - now[k]) / 0.25));
        it.style.setProperty('--text', part((now[k] - 0.66) / 0.28));
        if (now[k] > now[top]) top = k;
      });
      if (top !== lead) { lead = top; items.forEach(function (it, k) { it.classList.toggle('is-active', k === top); }); }
    }
    function glide(t) {
      var ease = 1 - Math.exp(-Math.min(t - last, 100) / 100), busy = false;
      last = t;
      now = now.map(function (v, k) {
        if (Math.abs(goal[k] - v) < 0.002) return goal[k];
        busy = true;
        return v + (goal[k] - v) * ease;
      });
      paint();
      frame = busy ? requestAnimationFrame(glide) : 0;
    }
    function aim(x) {   /* x = 0 first panel open, 0.5 half way to the second, ... */
      goal = items.map(function (it, k) { return Math.max(0, 1 - Math.abs(x - k)); });
      if (still) { now = goal.slice(); paint(); return; }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(glide); }
    }

    /* Scrolling through the hold: each panel rests for a moment, then the next one opens */
    var REST = 0.16;                   /* share of the hold each panel stays fully open */
    var MOVE = n > 1 ? (1 - REST * n) / (n - 1) : 1;
    var run = 0, topAt = 0, pinned = null, settling = 0, ticking = false;
    function measure() {
      run = still ? 0 : hold.offsetHeight - stick.offsetHeight;
      topAt = parseFloat(getComputedStyle(stick).top) || 0;
      follow(); paint();
    }
    function progress() { return (topAt - hold.getBoundingClientRect().top) / run; }
    function follow() {
      ticking = false;
      if (run < 40) return;
      if (pinned !== null) {
        if (performance.now() < settling) { pinned = window.scrollY; return; }
        if (Math.abs(window.scrollY - pinned) < window.innerHeight * 0.06) return;
        pinned = null;
      }
      var p = Math.max(0, Math.min(1, progress()));
      var k = Math.min(n - 1, Math.floor(p / (REST + MOVE)));
      var m = Math.max(0, Math.min(1, (p - k * (REST + MOVE) - REST) / MOVE));
      aim(k === n - 1 ? k : k + m * m * (3 - 2 * m));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(follow); } }, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    /* A panel the visitor chooses wins until they scroll on */
    function pick(k) { pinned = window.scrollY; aim(k); }
    function choose(k) {   /* tap or click: during the hold, scroll to that panel's own spot */
      var p = run < 40 ? -1 : progress();
      if (p < 0 || p > 1) { pick(k); return; }
      pinned = null;
      window.scrollTo({ top: window.scrollY + (k * (REST + MOVE) + REST / 2 - p) * run, behavior: 'smooth' });
    }
    /* Only a mouse that really moves counts: scrolling slides panels under a
       resting pointer, and that must not open them. */
    var mx = null, my = null;
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var same = mx === null || (e.screenX === mx && e.screenY === my);
      mx = e.screenX; my = e.screenY;
      var it = !same && e.target.closest ? e.target.closest('.drv__item') : null;
      var k = items.indexOf(it);
      if (k >= 0 && goal[k] < 1) pick(k);
    }, { passive: true });

    items.forEach(function (it, k) {
      var a = it.querySelector('.drv__link');
      if (!a) return;
      var wasOpen = null;
      a.addEventListener('pointerdown', function () { wasOpen = it.classList.contains('is-active'); });
      a.addEventListener('focus', function () {
        var kb = true;
        try { kb = a.matches(':focus-visible'); } catch (err) { kb = wasOpen === null; }
        if (kb) { settling = performance.now() + 900; pick(k); }   /* the browser scrolls a focused link into view */
      });
      a.addEventListener('click', function (e) {
        var was = wasOpen === null ? it.classList.contains('is-active') : wasOpen;
        wasOpen = null;
        if (!was) { e.preventDefault(); choose(k); }
      });
    });
    measure();
  }

  (window.BB_PAGES = window.BB_PAGES || []).push(Drives);
})();
