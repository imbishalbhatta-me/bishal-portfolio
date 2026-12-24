/* ==========================================================================
   What drives my work: expanding photo panels (markup from js/main.js).
   The panels hold in the middle of the screen for a short scroll
   (css/drives.css sets the hold). Scrolling only decides WHICH panel is open;
   the opening itself is one smooth animation that plays on its own and always
   takes the same time. It moves finished layers (transform) and never resizes
   a photo, so phones keep up. A new choice half way carries the speed on, so
   fast scrolling never makes the panels stop and start again.
   Mouse: moving onto a panel opens it. Keyboard: focusing opens it, Enter
   follows its link. Touch (or a click on a closed panel): the first tap opens
   it, a tap on the open panel follows the link. No hold on very short screens
   or for visitors who prefer reduced motion.
   Runs after main.js renders the list (window.BB_PAGES), so load it first.
   ========================================================================== */
(function () {
  'use strict';

  var TIME = 720, PULL = 12.5, STEPS = 36;   /* ms, how firmly a panel is pulled to its place, keyframes */
  var DOWN = [0.14, 0.54], UP = [0.46, 0.86];   /* how far into the hold each next panel opens, per scroll direction */

  function Drives() {
    var list = document.getElementById('drive-list');
    if (!list || list.getAttribute('data-drv') === 'on') return;
    var items = Array.prototype.slice.call(list.querySelectorAll('.drv__item')), n = items.length;
    if (!n) return;
    list.setAttribute('data-drv', 'on');
    function media(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
    var still = media('(prefers-reduced-motion: reduce)'), wide = media('(min-width: 900px)');
    function box(cls, tag) { var el = document.createElement(tag || 'div'); el.className = cls; return el; }

    /* The hold: a taller box with the heading, the list and the section's link sticking inside it */
    var hold = box('drv-hold'), stick = box('drv-hold__stick');
    var head = list.parentNode.querySelector('.section-head'), end = list.parentNode.querySelector('.section-end');
    list.parentNode.insertBefore(hold, head || list);
    hold.appendChild(stick); if (head) stick.appendChild(head); stick.appendChild(list); if (end) stick.appendChild(end);

    /* Each panel is always laid out at its open size. The link places it and cuts
       its leading edge, .drv__win cuts the far edge, .drv__in stands still inside. */
    var parts = items.map(function (it) {
      var a = it.querySelector('.drv__link'), win = box('drv__win', 'span'), inn = box('drv__in', 'span');
      while (a.firstChild) inn.appendChild(a.firstChild);
      win.appendChild(inn); a.appendChild(win);
      return [a, win, inn, inn.querySelector('.drv__img')];
    });
    list.classList.add('drv--live');

    var open = 0, full = 0, strip = 0, gap = 0, focus = [];
    /* How open each panel is: from (0 to 1), its speed then, and where it goes.
       Together they always make one, so the gaps never change. */
    var state = items.map(function (it, i) { return { x: i ? 0 : 1, v: 0, to: i ? 0 : 1 }; }), moves = [];
    function at(s, t) {            /* a damped spring: starts at once, slows down softly, no bounce */
      var a = s.x - s.to, b = s.v + PULL * a, e = Math.exp(-PULL * t);
      return { x: s.to + (a + b * t) * e, v: (b - PULL * (a + b * t)) * e };
    }
    function spots(w) {            /* for these openings: [link, .drv__win, .drv__in, photo] of every panel */
      var pos = 0, move = function (v) { return 'translate3d(' + (wide.matches ? v.toFixed(2) + 'px, 0' : '0, ' + v.toFixed(2) + 'px') + ', 0)'; };
      return w.map(function (x, i) {
        var cut = (1 - x) * (full - strip), p = pos;
        pos += full - cut + gap;
        return [move(p), move(-cut), move(cut), move(-cut * focus[i])];   /* a closed panel shows the best part of its photo */
      });
    }
    function place(moving) {
      var frames = [], end = spots(items.map(function (it, i) { return i === open ? 1 : 0; }));
      if (moving && moves.length) {
        var t = (moves[0].currentTime || 0) / 1000;
        if (moves[0].playState !== 'finished') state = state.map(function (s) { var n = at(s, t); n.to = s.to; return n; });
        else state = state.map(function (s) { return { x: s.to, v: 0, to: s.to }; });
      }
      state.forEach(function (s, i) { s.to = i === open ? 1 : 0; if (!moving) { s.x = s.to; s.v = 0; } });
      if (moving) {
        for (var f = 0; f < STEPS; f++) frames.push(spots(state.map(function (s) { return at(s, f / STEPS * TIME / 1000).x; })));
        frames.push(end);
      }
      var old = moves;
      moves = [];
      parts.forEach(function (p, i) {
        p.forEach(function (el, j) {
          if (!el) return;
          el.style.transform = end[i][j];
          if (moving && frames.some(function (fr) { return fr[i][j] !== end[i][j]; })) moves.push(el.animate(frames.map(function (fr) { return { transform: fr[i][j] }; }), { duration: TIME }));
        });
        items[i].classList.toggle('is-active', i === open);
      });
      old.forEach(function (m) { m.cancel(); });
      var clock = document.timeline && document.timeline.currentTime;
      if (clock) moves.forEach(function (m) { m.startTime = clock; });   /* all together and without waiting a frame */
    }
    function show(k) {
      if (k === open) return;
      open = k; place(!still.matches && !!list.animate);
    }

    /* Scrolling through the hold */
    var run = 0, topAt = 0, pinned = null, settling = 0, sizes = '', down = true, turn = window.scrollY;
    function measure() {
      var css = getComputedStyle(list), room = wide.matches ? list.clientWidth : list.clientHeight;
      gap = parseFloat(css.getPropertyValue('--drv-gap')) || 10;
      strip = wide.matches ? Math.round((room - (n - 1) * gap) / (n + 2.4)) : parseFloat(css.getPropertyValue('--drv-strip')) || 76;
      full = room - (n - 1) * (strip + gap);
      focus = parts.map(function (p) {
        var img = p[2].querySelector('img'), f = img ? parseFloat(getComputedStyle(img).getPropertyValue('--focus')) : NaN;
        return isNaN(f) ? 0.5 : f;
      });
      var held = getComputedStyle(stick).position === 'sticky', now = [wide.matches, room, strip].join();
      run = held ? hold.offsetHeight - stick.offsetHeight : 0;
      topAt = held ? parseFloat(getComputedStyle(stick).top) || 0 : 0;
      if (now !== sizes) { sizes = now; list.style.setProperty('--drv-full', full + 'px'); place(false); }
      follow();
    }
    function progress() { return (topAt - hold.getBoundingClientRect().top) / run; }   /* 0 to 1 */
    function border(k) {           /* DOWN and UP are for three panels; spread evenly for any other number */
      var l = down ? DOWN : UP;
      return n === 3 ? l[k] : l[0] + (l[1] - l[0]) * 2 * k / (n - 1);
    }
    function follow() {
      var y = window.scrollY;
      if (down ? y > turn : y < turn) turn = y;                 /* still the same way */
      else if (Math.abs(y - turn) > 48) { down = !down; turn = y; }   /* a real change of direction, not a wobble */
      if (run < 40) return;
      if (pinned !== null) {                            /* a panel the visitor chose stays until they scroll on */
        if (performance.now() < settling) { pinned = window.scrollY; return; }
        if (Math.abs(window.scrollY - pinned) < window.innerHeight * 0.06) return;
        pinned = null;
      }
      var p = progress(), k = 0;
      while (k < n - 1 && p > border(k)) k++;
      show(k);
    }
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    function pick(k) { pinned = window.scrollY; show(k); }
    function choose(k) {   /* tap or click: open it, and during the hold move to that panel's own spot */
      var p = run < 40 ? -1 : progress();
      pick(k);
      if (p < 0 || p > 1) return;
      settling = performance.now() + 900;
      window.scrollTo({ top: window.scrollY + ((k ? (k + 0.02) / n : 0.04) - p) * run, behavior: 'smooth' });
    }

    /* Only a mouse that really moves counts: scrolling slides panels under a
       resting pointer, and that must not open them. */
    var mx = null, my = null;
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var same = mx === null || (e.screenX === mx && e.screenY === my);
      mx = e.screenX; my = e.screenY;
      var k = !same && e.target.closest ? items.indexOf(e.target.closest('.drv__item')) : -1;
      if (k >= 0 && k !== open) pick(k);
    }, { passive: true });

    parts.forEach(function (p, k) {
      var a = p[0], wasOpen = null;
      a.addEventListener('pointerdown', function () { wasOpen = k === open; });
      a.addEventListener('focus', function () {
        var kb = true;
        try { kb = a.matches(':focus-visible'); } catch (err) { kb = wasOpen === null; }
        if (kb) { settling = performance.now() + 900; pick(k); }   /* the browser scrolls a focused link into view */
      });
      a.addEventListener('click', function (e) {
        var was = wasOpen === null ? k === open : wasOpen;
        wasOpen = null;
        if (!was) { e.preventDefault(); choose(k); }
      });
    });
    measure();

    /* Photos ready before the section arrives, so the first opening is as smooth as the rest */
    function ready() {
      items.forEach(function (it) {
        var img = it.querySelector('img');
        if (!img) return;
        img.loading = 'eager';
        if (img.decode) img.decode().catch(function () {});
      });
    }
    if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
  }

  (window.BB_PAGES = window.BB_PAGES || []).push(Drives);
})();
