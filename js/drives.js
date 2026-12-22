/* ==========================================================================
   What drives my work: expanding photo panels (markup from js/main.js).
   The panels hold in the middle of the screen for a short scroll
   (css/drives.css sets the hold). Scrolling only decides WHICH panel is open;
   the opening itself is one smooth animation that plays on its own. It moves
   finished layers (transform) and never resizes a photo, so phones keep up.
   Mouse: moving onto a panel opens it. Keyboard: focusing opens it, Enter
   follows its link. Touch (or a click on a closed panel): the first tap opens
   it, a tap on the open panel follows the link. No hold on very short screens
   or for visitors who prefer reduced motion.
   Runs after main.js renders the list (window.BB_PAGES), so load it first.
   ========================================================================== */
(function () {
  'use strict';

  var TIME = 800, EASE = 'cubic-bezier(.45, .05, .15, 1)';

  function Drives() {
    var list = document.getElementById('drive-list');
    if (!list || list.getAttribute('data-drv') === 'on') return;
    var items = Array.prototype.slice.call(list.querySelectorAll('.drv__item')), n = items.length;
    if (!n) return;
    list.setAttribute('data-drv', 'on');
    function media(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
    var still = media('(prefers-reduced-motion: reduce)'), wide = media('(min-width: 900px)');
    function box(cls, tag) { var el = document.createElement(tag || 'div'); el.className = cls; return el; }

    /* The hold: a taller box with the list sticking inside it */
    var hold = box('drv-hold'), stick = box('drv-hold__stick');
    list.parentNode.insertBefore(hold, list);
    hold.appendChild(stick); stick.appendChild(list);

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
    function shift(el, v, moving) {
      var to = 'translate3d(' + (wide.matches ? v + 'px, 0' : '0, ' + v + 'px') + ', 0)';
      if (moving && el.animate) {
        var from = getComputedStyle(el).transform;      /* wherever it is now, also half way */
        if (el.drvMove) el.drvMove.cancel();
        el.style.transform = to;
        el.drvMove = el.animate([{ transform: from === 'none' ? 'translate3d(0, 0, 0)' : from }, { transform: to }], { duration: TIME, easing: EASE });
      } else {
        if (el.drvMove) { el.drvMove.cancel(); el.drvMove = null; }
        el.style.transform = to;
      }
    }
    function place(moving) {
      var at = 0;
      parts.forEach(function (p, i) {
        var cut = i === open ? 0 : full - strip;
        shift(p[0], at, moving); shift(p[1], -cut, moving); shift(p[2], cut, moving);
        if (p[3]) shift(p[3], -cut * focus[i], moving);   /* a closed panel shows the best part of its photo */
        at += full - cut + gap;
        items[i].classList.toggle('is-active', i === open);
      });
    }
    function show(k) {
      if (k === open) return;
      open = k; place(!still.matches);
    }

    /* Scrolling through the hold: an equal share for each panel */
    var run = 0, topAt = 0, pinned = null, settling = 0, ticking = false, sizes = '';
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
    function progress() { return (topAt - hold.getBoundingClientRect().top) / run * n; }   /* 0 to n */
    function follow() {
      ticking = false;
      if (run < 40) return;
      if (pinned !== null) {                            /* a panel the visitor chose stays until they scroll on */
        if (performance.now() < settling) { pinned = window.scrollY; return; }
        if (Math.abs(window.scrollY - pinned) < window.innerHeight * 0.06) return;
        pinned = null;
      }
      var p = Math.max(0, Math.min(n - 0.001, progress()));
      if (p > open - 0.08 && p < open + 1.08) return;   /* no flicker on the border between two panels */
      show(Math.floor(p));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(follow); } }, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    function pick(k) { pinned = window.scrollY; show(k); }
    function choose(k) {   /* tap or click: open it, and during the hold move to that panel's own spot */
      var p = run < 40 ? -1 : progress();
      pick(k);
      if (p < 0 || p > n) return;
      settling = performance.now() + 900;
      window.scrollTo({ top: window.scrollY + (k + 0.5 - p) / n * run, behavior: 'smooth' });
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
  }

  (window.BB_PAGES = window.BB_PAGES || []).push(Drives);
})();
