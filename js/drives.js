/* ==========================================================================
   What drives my work: expanding photo panels (markup from js/main.js).
   One panel is open at a time. Scrolling past the section opens them in turn
   (and back again on the way up). Mouse: moving onto a panel opens it. Keyboard:
   focusing opens it, Enter follows its link. Touch (or a click on a closed
   panel): the first tap opens it, a tap on the open panel follows the link.
   A panel the visitor opened stays open until they have scrolled on a little.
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

    function open(el) {
      if (!el || el.classList.contains('is-active')) return;
      items.forEach(function (it) { it.classList.toggle('is-active', it === el); });
    }
    if (!list.querySelector('.drv__item.is-active')) items[0].classList.add('is-active');

    /* Scrolling: the middle of the list travels up the screen; each stretch of
       that journey belongs to one panel. */
    var FROM = 0.9, TO = 0.18;          /* share of the screen height, from the top */
    var pinnedAt = null, turn = -1, ticking = false;
    function pick(el) { pinnedAt = window.scrollY; open(el); }
    function follow() {
      ticking = false;
      var r = list.getBoundingClientRect(), vh = window.innerHeight, n = items.length;
      if (r.bottom < 0 || r.top > vh) { pinnedAt = null; }
      else if (pinnedAt !== null) {
        if (Math.abs(window.scrollY - pinnedAt) < vh * 0.22 || list.querySelector('a:focus-visible')) return;
        pinnedAt = null; turn = -1;
      }
      var p = (FROM - (r.top + r.height / 2) / vh) / (FROM - TO) * n;
      if (turn >= 0 && p > turn - 0.12 && p < turn + 1.12) return;   /* no flicker on a boundary */
      var next = Math.max(0, Math.min(n - 1, Math.floor(p)));
      if (next !== turn) { turn = next; open(items[next]); }
    }
    if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(follow); } }, { passive: true });
      window.addEventListener('resize', follow, { passive: true });
      follow();
    }

    /* Only a mouse that really moves counts: scrolling slides panels under a
       resting pointer, and that must not open them. */
    var mx = null, my = null;
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var still = mx === null || (e.screenX === mx && e.screenY === my);
      mx = e.screenX; my = e.screenY;
      var it = !still && e.target.closest ? e.target.closest('.drv__item') : null;
      if (it && list.contains(it) && (pinnedAt === null || !it.classList.contains('is-active'))) pick(it);
    }, { passive: true });

    items.forEach(function (it) {
      var a = it.querySelector('.drv__link');
      if (!a) return;
      var wasOpen = null;
      a.addEventListener('pointerdown', function () { wasOpen = it.classList.contains('is-active'); });
      a.addEventListener('focus', function () {
        var kb = true;
        try { kb = a.matches(':focus-visible'); } catch (err) { kb = wasOpen === null; }
        if (kb) pick(it);
      });
      a.addEventListener('click', function (e) {
        var was = wasOpen === null ? it.classList.contains('is-active') : wasOpen;
        wasOpen = null;
        if (!was) { e.preventDefault(); pick(it); }
      });
    });
  }

  (window.BB_PAGES = window.BB_PAGES || []).push(Drives);
})();
