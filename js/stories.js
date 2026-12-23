/* ==========================================================================
   Bishal Bhatta — homepage articles (Thoughts & Perspectives)
   Three books on a circle, the featured one in front. The covers are the
   Writing page's (js/writing-pages.js + css/writing-books.css); the layout is
   css/stories.css. js/main.js calls BB_STORIES with SITE.articles.
   Drag, swipe or click a book at the side and the circle turns, without an
   end: the book that leaves on one side goes round the back and returns on
   the other. Computers: the front book opens under the cursor and the others
   step aside, so nothing overlaps. Phones: a book grows while it is touched.
   ========================================================================== */
(function () {
  'use strict';

  /* Likes, sign-in and the full articles, loaded only when this section is near */
  var loading = null;
  window.BB_WRITING_LOAD = function () {
    return loading || (loading = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = (document.documentElement.getAttribute('data-base') || '') + 'js/writing-supabase.js';
      s.onload = function () { if (window.BB_WRITING_READY) window.BB_WRITING_READY.then(function () { ok(window.BB_WRITING_BACKEND); }, no); else no(); };
      s.onerror = no; document.head.appendChild(s);
    }));
  };

  window.BB_STORIES = function (el, list, t) {
    var arts = list.filter(function (a) { return a && a.title; }).slice(0, 3);
    if (!arts.length || !window.BB_WR) { el.innerHTML = ''; return; }
    var esc = t.esc, wide = function () { return window.innerWidth > 899; };
    var all = function (q, e) { return Array.prototype.slice.call((e || el).querySelectorAll(q)); };
    function plain(text) {
      return String(text || '').split(/\n\s*\n/).filter(function (p) { return !/^\s*(#|!\[|@\[|>|[-*]\s|-{3})/.test(p); })
        .map(function (p) { return '<p>' + esc(p.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]+/g, '').trim()) + '</p>'; }).join('');
    }
    var wr = window.BB_WR({ esc: esc, md: plain, href: t.asset, src: function (s) { return t.isWebUrl(s) ? s : t.asset(s); } });
    function slug(a) { var m = /[?&]a=([^&#]+)/.exec(a.url || ''); return m ? decodeURIComponent(m[1]) : null; }
    function link(a) {
      if (t.isWebUrl(a.url)) return a.url;
      var s = slug(a); if (s) return t.asset('writing/') + '#read=' + encodeURIComponent(s);      /* opens as a book */
      return a.internal ? t.internalHref(a.url) : null;
    }
    function file(s) { return !s ? null : { src: /\.\w{3,4}(\?.*)?$/.test(s) || t.isWebUrl(s) ? s : s + '.webp' }; }
    function Book(a) {
      var url = link(a), out = t.isWebUrl(a.url) ? ' target="_blank" rel="noopener"' : '';
      return '<article class="b-bk s-bk' + (url ? '' : ' is-soon') + '">' +
        wr.book({ title: a.title, category: url ? a.category : (a.category ? a.category + ' \u00b7 ' : '') + 'Coming soon', content: a.text, cover_image: file(a.image) },
          (url ? '<a class="b-hit" href="' + esc(url) + '"' + out + ' draggable="false" aria-label="Read: ' + esc(a.title) + '"></a>' : '') + '<i class="s-fade"></i>') + '</article>';
    }
    el.innerHTML = '<div class="s-row reveal" role="group" aria-label="Articles">' + arts.map(Book).join('') + '</div>' +
      '<div class="b-ds s-ds">' + (arts.length > 1 ? arts.map(function (a, i) { return '<button type="button" data-pick="' + i + '" aria-label="Show: ' + esc(a.title) + '"></button>'; }).join('') : '') + '</div>' +
      '<div class="b-cap s-cap" aria-live="polite"></div>';
    var row = el.firstChild, cap = el.lastChild, books = all('.s-bk'), fades = all('.s-fade'), dots = all('[data-pick]');
    var M = arts.length, loop = M > 2, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pos = 0, vel = 0, aim = 0, raf = 0, shown = -1, over = -1, grab = null, swiped = false;
    function mod(n) { return ((n % M) + M) % M; }
    function fit(n) { return loop ? n : Math.max(0, Math.min(M - 1, n)); }

    /* One position moves the whole circle. d is a book's distance from the front, in books. */
    function draw() {
      var far = wide() ? 138 : 108, deep = wide() ? 220 : 90, turn = wide() ? 34 : 32, front = loop ? mod(Math.round(aim)) : fit(Math.round(aim));
      books.forEach(function (b, i) {
        var d = loop ? mod(i - pos + M / 2) - M / 2 : i - pos, a = Math.abs(d), g = d < 0 ? -1 : 1, n = Math.min(a, 1), past = Math.max(0, a - 1);
        b.style.transform = 'translate3d(' + g * (far * (n + past)) + '%,0,' + -deep * (n + 1.6 * past) + 'px) rotateY(' + -g * (turn * n + 60 * past) + 'deg)';
        b.style.opacity = Math.max(0, Math.min(1, (1.36 - a) / .3));      /* round the back it is out of sight */
        b.style.zIndex = 9 - Math.round(a * 4);
        fades[i].style.opacity = .8 * n; b.classList.toggle('is-l', g < 0); b.classList.toggle('is-r', g > 0);
      });
      if (front === shown) return; shown = front;
      books.forEach(function (b, i) { b.classList.toggle('is-off', i !== front); var h = b.querySelector('.b-hit'); if (h) h.tabIndex = i === front ? 0 : -1; });
      dots.forEach(function (b, i) { b.setAttribute('aria-current', String(i === front)); });
      var a = arts[front], url = link(a);
      cap.innerHTML = '<p>' + esc(a.text) + '</p>' + (url ? '<a class="b-btn" href="' + esc(url) + '">Read article</a>' : '');
      cap.classList.remove('is-in'); void cap.offsetWidth; cap.classList.add('is-in');
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function glide() {
      open(); if (still) { pos = aim; draw(); open(); return; } if (raf) return;
      var last = null, W = 8.2;
      raf = requestAnimationFrame(function f(now) {
        var dt = last === null ? .016 : Math.min(.034, (now - last) / 1000); last = now;
        for (var n = 0; n < 4; n++) { vel += (W * W * (aim - pos) - 2 * W * vel) * dt / 4; pos += vel * dt / 4; }
        if (Math.abs(aim - pos) < .0006 && Math.abs(vel) < .004) { pos = aim = loop ? mod(aim) : aim; vel = 0; raf = 0; draw(); open(); return; }
        draw(); raf = requestAnimationFrame(f);
      });
    }
    function to(i) { var c = Math.round(aim), d = loop ? mod(i - c) : i - c; if (loop && d > M / 2) d -= M; aim = c + d; draw(); glide(); }
    function by(n) { aim = fit(Math.round(aim) + n); draw(); glide(); }

    /* Computers: the front book opens once the circle rests and the cursor (or the keyboard) is on it.
       The others leave the room its cover needs. */
    function open() {
      var f = shown, on = wide() && !raf && !(grab && grab.on) && Math.abs(aim - pos) < .01 && over === f && !books[f].classList.contains('is-soon'), w = books[0].offsetWidth;
      books.forEach(function (b, i) {
        var d = loop ? mod(i - f + 1) - 1 : i - f;
        b.classList.toggle('is-on', on && i === f); b.style.translate = on ? (i === f ? .36 : d < 0 ? -.2 : .2) * w + 'px 0' : '';
      });
    }
    books.forEach(function (b, i) {
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = i; open(); } });
      b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { over = -1; open(); } });
      b.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) { over = i; open(); } });
      b.addEventListener('focusout', function () { over = -1; open(); });
      /* touch: it answers at once and lets go with the finger */
      b.addEventListener('touchstart', function () { b.classList.add('is-touch'); }, { passive: true });
      ['touchend', 'touchcancel'].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove('is-touch'); }, { passive: true }); });
    });

    /* drag and swipe: the circle follows the finger, then glides to the nearest book */
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });
    row.addEventListener('pointerdown', function (e) { if (!e.button && M > 1) grab = { x: e.clientX, y: e.clientY, p: pos, t: e.timeStamp, lx: e.clientX, v: 0, on: false }; });
    window.addEventListener('pointermove', function (e) {
      if (!grab) return; var g = grab;
      if (!g.on) {
        var dx = e.clientX - g.x; if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return;
        g.on = true; g.x = e.clientX; g.p = pos; stop(); vel = 0; swiped = true; row.classList.add('is-drag'); open();
      }
      var u = books[0].offsetWidth * 1.1, dt = Math.max(1, e.timeStamp - g.t); g.v = .7 * (-(e.clientX - g.lx) / u / dt * 1000) + .3 * g.v; g.t = e.timeStamp; g.lx = e.clientX;
      var q = g.p - (e.clientX - g.x) / u, m = fit(q); pos = aim = m + (q - m) * .3; draw();
    });
    function end(e) {
      if (!grab) return; var g = grab; grab = null; if (!g.on) return;
      row.classList.remove('is-drag'); setTimeout(function () { swiped = false; }, 60);
      vel = e.timeStamp - g.t > 90 ? 0 : Math.max(-7, Math.min(7, g.v));
      var from = Math.round(g.p); aim = Math.round(pos + vel * .16); if (aim === from && Math.abs(pos - from) > .14) aim = from + (pos > from ? 1 : -1);
      aim = fit(aim); draw(); glide();
    }
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    /* a book at the side comes to the front; the front one opens the article */
    el.addEventListener('click', function (e) {
      if (swiped) { e.preventDefault(); return; }
      var p = e.target.closest('[data-pick]'); if (p) { to(+p.getAttribute('data-pick')); return; }
      var i = books.indexOf(e.target.closest('.s-bk')); if (i >= 0 && i !== shown) { e.preventDefault(); to(i); }
    });
    row.addEventListener('keydown', function (e) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); by(e.key === 'ArrowRight' ? 1 : -1); var h = books[shown].querySelector('.b-hit'); if (h) h.focus({ preventScroll: true }); });
    var sum = 0, did = false, quiet = null;
    row.addEventListener('wheel', function (e) {
      if (e.ctrlKey || M < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); clearTimeout(quiet); quiet = setTimeout(function () { sum = 0; did = false; }, 140); if (did) return;
      sum += e.deltaX * (e.deltaMode ? 16 : 1); if (Math.abs(sum) > 40) { did = true; by(sum > 0 ? 1 : -1); }
    }, { passive: false });
    window.addEventListener('resize', function () { draw(); open(); });
    draw(); open();

    /* the real first lines, once the articles are loaded */
    if (window.IntersectionObserver) new IntersectionObserver(function (e, o) {
      if (!e.some(function (x) { return x.isIntersecting; })) return; o.disconnect();
      window.BB_WRITING_LOAD().then(function () {
        ((window.SITE.writing || {}).articles || []).forEach(function (a) {
          arts.forEach(function (o2, i) { if (slug(o2) !== a.slug) return; var d = document.createElement('div'); d.innerHTML = plain(a.content); all('.b-in', books[i])[0].innerHTML = Array.prototype.slice.call(d.children, 0, 5).map(function (p) { return p.outerHTML; }).join(''); });
        });
      }, function () { /* the short description stays */ });
    }, { rootMargin: '900px 0px' }).observe(row);
  };
})();
