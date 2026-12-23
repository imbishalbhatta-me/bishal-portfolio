/* ==========================================================================
   Bishal Bhatta — homepage articles (Thoughts & Perspectives)
   Three standing books, the featured one bigger and in the middle. The covers
   are the Writing page's (js/writing-pages.js + css/writing-books.css); the
   layout is css/stories.css. js/main.js calls BB_STORIES with SITE.articles.
   Computers: the book under the cursor grows and opens on its first lines,
   the others step aside so nothing overlaps, and fade towards their outer
   sides. Phones: one book at a time, swiped; it grows while it is touched.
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
      return '<article class="b-bk s-bk' + (a === arts[0] ? ' is-big' : '') + (url ? '' : ' is-soon') + '">' +
        wr.book({ title: a.title, category: url ? a.category : (a.category ? a.category + ' \u00b7 ' : '') + 'Coming soon', content: a.text, cover_image: file(a.image) },
          (url ? '<a class="b-hit" href="' + esc(url) + '"' + out + ' draggable="false" aria-label="Read: ' + esc(a.title) + '"></a>' : '') + '<i class="s-fade"></i>') + '</article>';
    }
    var order = arts.length === 3 ? [arts[1], arts[0], arts[2]] : arts;
    el.innerHTML = '<div class="s-row reveal">' + order.map(Book).join('') + '</div><div class="b-cap s-cap" aria-live="polite"></div>';
    var row = el.firstChild, cap = el.lastChild, books = all('.s-bk'), now = -1;

    /* computers: k is the open book, -1 none. The others leave exactly the room its cover needs. */
    function open(k) {
      var w = k < 0 ? 0 : books[k].offsetWidth;
      books.forEach(function (b, i) {
        b.classList.toggle('is-on', i === k); b.classList.toggle('is-l', k >= 0 && i < k); b.classList.toggle('is-r', k >= 0 && i > k);
        b.style.translate = k < 0 ? '' : (i === k ? .36 : i < k ? -.42 : .42) * w + 'px 0';
      });
    }
    books.forEach(function (b, i) {
      if (b.classList.contains('is-soon')) return;
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && wide()) open(i); });
      b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && wide()) open(-1); });
      b.addEventListener('focusin', function (e) { if (wide() && e.target.matches(':focus-visible')) open(i); });
      b.addEventListener('focusout', function () { if (wide()) open(-1); });
      /* touch: it answers at once and lets go with the finger */
      b.addEventListener('touchstart', function () { b.classList.add('is-touch'); }, { passive: true });
      ['touchend', 'touchcancel'].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove('is-touch'); }, { passive: true }); });
    });

    /* phones: the book in the middle is the one you read about below */
    function middle() {
      if (wide()) { if (now !== -1) { now = -1; open(-1); } return; }
      var m = row.getBoundingClientRect(), c = m.left + m.width / 2, best = 0, d = 1e9;
      books.forEach(function (b, i) { var x = Math.abs(b.offsetLeft - row.scrollLeft + b.offsetWidth / 2 + m.left - c); if (x < d) { d = x; best = i; } });
      if (best === now) return; now = best;
      books.forEach(function (b, i) { b.style.translate = ''; b.classList.toggle('is-l', i < best); b.classList.toggle('is-r', i > best); });
      var a = order[best], url = link(a);
      cap.innerHTML = '<p>' + esc(a.text) + '</p>' + (url ? '<a class="b-btn" href="' + esc(url) + '">Read article</a>' : '');
      cap.classList.remove('is-in'); void cap.offsetWidth; cap.classList.add('is-in');
    }
    function start() { var b = books[order.indexOf(arts[0])]; if (!wide()) row.scrollLeft = b.offsetLeft + b.offsetWidth / 2 - row.clientWidth / 2; middle(); }
    row.addEventListener('scroll', middle, { passive: true });
    var was = window.innerWidth;
    window.addEventListener('resize', function () { if (window.innerWidth !== was) { was = window.innerWidth; now = -2; start(); } });
    start();

    /* the real first lines, once the articles are loaded */
    if (window.IntersectionObserver) new IntersectionObserver(function (e, o) {
      if (!e.some(function (x) { return x.isIntersecting; })) return; o.disconnect();
      window.BB_WRITING_LOAD().then(function () {
        ((window.SITE.writing || {}).articles || []).forEach(function (a) {
          order.forEach(function (o2, i) { if (slug(o2) !== a.slug) return; var d = document.createElement('div'); d.innerHTML = plain(a.content); all('.b-in', books[i])[0].innerHTML = Array.prototype.slice.call(d.children, 0, 5).map(function (p) { return p.outerHTML; }).join(''); });
        });
      }, function () { /* the short description stays */ });
    }, { rootMargin: '900px 0px' }).observe(row);
  };
})();
