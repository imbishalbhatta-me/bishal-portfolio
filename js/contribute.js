/* ==========================================================================
   Where I Contribute (styles in css/logos.css, cards from js/main.js).
   Desktop: the section holds while the companies open one by one; moving the
   mouse onto a name, or focusing it, opens that company straight away. A click
   on the open company follows its link.
   Phones: the card under the finger pops up at once, also while scrolling.
   Only a real tap opens its page.
   Load before main.js (window.BB_PAGES).
   ========================================================================== */
(function () {
  'use strict';

  function Contribute() {
    var list = document.getElementById('project-grid');
    var head = list && list.parentNode.querySelector('.section-head');
    if (!list || !head || list.classList.contains('ventures--live')) return;
    var items = Array.prototype.slice.call(list.querySelectorAll('.venture')), n = items.length;
    if (!n) return;
    function all(sel) { return Array.prototype.slice.call(list.querySelectorAll(sel)); }
    function media(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
    var wide = media('(min-width: 900px)'), still = media('(prefers-reduced-motion: reduce)');

    var hold = document.createElement('div'), stick = document.createElement('div');
    hold.className = 'ctb-hold'; stick.className = 'ctb-hold__stick';
    hold.style.setProperty('--n', n);
    head.parentNode.insertBefore(hold, head);
    hold.appendChild(stick); stick.appendChild(head); stick.appendChild(list);
    var end = hold.parentNode.querySelector('.section-end'); if (end) stick.appendChild(end);
    list.classList.add('ventures--live');
    all('a.venture__card .venture__part').forEach(function (part) {
      var more = document.createElement('span'), role = part.querySelector('.venture__role');
      more.className = 'venture__more'; more.textContent = 'Learn more';
      part.insertBefore(more, role ? role.nextSibling : part.firstChild);
    });

    /* Same height for every logo; very wide ones a little lower, so all four look equal */
    function even(img) {
      var r = img.naturalWidth / img.naturalHeight;
      if (r > 0) img.style.setProperty('--lh', Math.min(1, Math.sqrt(1.55 / r)).toFixed(3));
    }
    list.addEventListener('load', function (e) { if (e.target.classList.contains('venture__img')) even(e.target); }, true);
    all('.venture__img').forEach(function (img) { if (img.complete) even(img); });

    var open = -1, run = 0, topAt = 0, pinned = null, settling = 0, ticking = false;
    function show(k) {
      if (k === open) return;
      open = k;
      items.forEach(function (it, i) {
        it.classList.toggle('is-open', i === k);
        it.style.setProperty('--from', i < k ? -1 : 1);
      });
    }
    function progress() { return (topAt - hold.getBoundingClientRect().top) / run * n; }   /* 0 to n */
    function follow() {
      ticking = false;
      if (!wide.matches) return;
      if (run < 40) { items.forEach(function (it, i) { it.style.setProperty('--p', i === open ? 1 : 0); }); return; }
      var p = Math.max(0, Math.min(n - 0.001, progress())), k = Math.floor(p);
      items.forEach(function (it, i) { it.style.setProperty('--p', i === k ? Math.max(0.04, p - k).toFixed(3) : 0); });
      if (pinned !== null) {                       /* a company the visitor chose stays until they scroll on */
        if (performance.now() < settling) { pinned = window.scrollY; return; }
        if (Math.abs(window.scrollY - pinned) < 40) return;
        pinned = null;
      }
      show(k);
    }

    /* Sizes that depend on the text: roles stay on one line, names never outgrow their column */
    function measure() {
      var role = all('.venture__role'), size = wide.matches ? 24 : window.innerWidth < 640 ? 15 : 17;
      list.classList.remove('ventures--ready');
      list.style.setProperty('--role', size + 'px');
      role.forEach(function (el) {
        var room = el.clientWidth, need = el.scrollWidth;
        if (room && need > room) size = Math.min(size, Math.floor(size * room / need * 10) / 10);
      });
      list.style.setProperty('--role', Math.max(11, size) + 'px');
      if (wide.matches) {
        items.forEach(function (it) {
          var name = it.querySelector('.venture__name'), room = it.clientWidth / (name.offsetWidth || 1);
          name.style.setProperty('--fit', Math.min(1, room).toFixed(3));
          name.style.setProperty('--grow', Math.min(1.4, room).toFixed(3));
        });
        var cap = 0;
        all('.venture__part').forEach(function (el) { cap = Math.max(cap, el.offsetHeight); });
        list.style.setProperty('--cap', cap + 'px');
        list.style.setProperty('--stage', list.offsetHeight + 'px');
        list.classList.add('ventures--ready');
      }
      var held = getComputedStyle(stick).position === 'sticky';
      hold.parentNode.style.setProperty('--slack', held ? Math.max(0, Math.round(stick.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom)) + 'px' : '0px');   /* the empty strip under the companies, for the link below */
      run = held ? hold.offsetHeight - stick.offsetHeight : 0;
      topAt = held ? parseFloat(getComputedStyle(stick).top) || 0 : 0;
      follow();
    }
    show(0);
    measure();
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(follow); } }, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    function pick(k) { pinned = window.scrollY; show(k); if (run < 40) follow(); }
    function go(k) {                               /* scroll to the company's own place in the hold */
      if (run < 40) { pick(k); return; }
      pinned = null;
      window.scrollTo({ top: window.scrollY + hold.getBoundingClientRect().top - topAt + (k + 0.4) / n * run, behavior: still.matches ? 'auto' : 'smooth' });
    }

    /* Only a mouse that really moves counts, not names sliding under a resting pointer */
    var mx = null, my = null;
    list.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !wide.matches) return;
      var same = e.screenX === mx && e.screenY === my;
      mx = e.screenX; my = e.screenY;
      var k = same ? -1 : items.indexOf(e.target.closest('.venture'));
      if (k >= 0 && k !== open) pick(k);
    }, { passive: true });

    /* Phones: touch events keep coming while the page scrolls (pointer events stop),
       so the pop follows the finger. The listeners are passive: scrolling stays smooth. */
    var popped = null, letGo = 0;
    function pop(card) {
      clearTimeout(letGo);
      if (card === popped) return;
      if (popped) popped.classList.remove('is-pressed');
      popped = card;
      if (card) card.classList.add('is-pressed');
    }
    function under(e) {
      var t = e.touches[0], el = e.touches.length === 1 && !wide.matches ? document.elementFromPoint(t.clientX, t.clientY) : null;
      return el && list.contains(el) ? el.closest('.venture__card') : null;
    }
    function release() { clearTimeout(letGo); letGo = setTimeout(pop, 160, null); }   /* a short flick still shows the pop */
    list.addEventListener('touchstart', function (e) { pop(under(e)); }, { passive: true });
    list.addEventListener('touchmove', function (e) { pop(under(e)); }, { passive: true });
    list.addEventListener('touchend', release, { passive: true });
    list.addEventListener('touchcancel', release, { passive: true });

    items.forEach(function (it, k) {
      var card = it.querySelector('.venture__card'), wasOpen = null, touch = false;
      card.addEventListener('pointerdown', function (e) {
        wasOpen = k === open; touch = e.pointerType !== 'mouse';
      });
      card.addEventListener('focus', function () {
        if (!wide.matches || wasOpen !== null) return;                     /* keyboard only */
        settling = performance.now() + 900; pick(k);                       /* the browser scrolls a focused link into view */
      });
      card.addEventListener('click', function (e) {
        var was = wasOpen === null ? k === open : wasOpen, byTouch = touch;
        wasOpen = null; touch = false;
        if (wide.matches) { if (!was) { e.preventDefault(); go(k); } return; }
        if (!byTouch || !card.href || card.target || e.ctrlKey || e.metaKey || still.matches) return;
        e.preventDefault();
        pop(card);
        setTimeout(function () { window.location.href = card.href; }, 220);
      });
    });
    window.addEventListener('pageshow', function () { pop(null); });

    /* Links to one company (#project-...) open it at its place in the hold */
    function find(hash) { var el = /^#project-/.test(hash) && document.getElementById(hash.slice(1)); return el ? items.indexOf(el) : -1; }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#project-"]'), k = a ? find(a.getAttribute('href')) : -1;
      if (k < 0 || !wide.matches || run < 40 || e.defaultPrevented || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); go(k);
    });
    if (wide.matches && find(location.hash) >= 0) window.addEventListener('load', function () { setTimeout(go, 100, find(location.hash)); });
  }

  (window.BB_PAGES = window.BB_PAGES || []).push(Contribute);
})();
