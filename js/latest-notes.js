/* ==========================================================================
   Bishal Bhatta — "Latest notes" (homepage, Thoughts & Perspectives)
   --------------------------------------------------------------------------
   The newest PUBLISHED notes from the Supabase table public.notes, as one
   centred deck of cards: the same card as on the Writing page (its look
   comes from css/writing-books.css), with one arrow to the next note. Swipe,
   drag or the arrow keys work too, and a click on the card opens the note on
   the Notes page. Like and Reply work as on the Writing page: Reply opens a
   small box under the card, and both need a Google sign-in. Notes are written
   in the admin panel. If no note is published, or the database can't be
   reached, the block stays hidden.

   Security: it uses the public (anon) key, so row-level security returns
   only notes that are published and whose publish time has passed. Every
   value is escaped before it goes into the page; links must be https.
   ========================================================================== */
(function () {
  'use strict';

  var box = document.getElementById('latest-notes');
  var stage = document.getElementById('latest-notes-stage');
  if (!box || !stage) return;

  var SITE = window.SITE || {};
  var cfg = SITE.supabase || {};
  var routes = SITE.routes || {};
  var root = document.documentElement;
  var BASE = root.getAttribute('data-base') || '';
  var LIMIT = 5;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isWeb(u) { return typeof u === 'string' && /^https:\/\/[^\s"<>]+$/i.test(u); }
  function imgSrc(u) {
    if (isWeb(u)) return u;
    if (typeof u === 'string' && /^assets\/[a-z0-9._\/-]+$/i.test(u) && u.indexOf('..') < 0) return BASE + u;
    return null;
  }
  function noteHref(slug) {
    var tpl = typeof routes.note === 'string' ? routes.note : 'notes/note/?n={slug}';
    return BASE + tpl.replace('{slug}', encodeURIComponent(slug));
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  /* The site author, as on the Writing page: a note is Bishal's own unless
     another author is named on it. */
  function siteAuthor() {
    var w = (SITE.writing || {}).author || {};
    return String(w.name || (SITE.person || {}).name || 'Bishal Bhatta').trim();
  }
  function siteAvatar() {
    var w = (SITE.writing || {}).author || {};
    var a = imgSrc(w.avatar);
    return !a || /portrait\.webp$/.test(a) ? BASE + 'assets/img/writing/bishal.webp' : a; /* as on the Writing page */
  }
  /* Plain text in paragraphs (simple markdown marks removed) */
  function paras(text) {
    return String(text || '').split(/\n\s*\n/).map(function (p) {
      var s = p.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>]+/g, '').trim();
      return s ? '<p>' + esc(s).replace(/\n/g, '<br>') + '</p>' : '';
    }).join('');
  }

  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  var WR = window.BB_WR ? window.BB_WR(tools(null)) : null;      /* shared with the Writing page: js/writing-pages.js */
  function tools(backend) { return { esc: esc, md: String, src: String, href: noteHref, backend: backend }; }

  function Card(n, i, all) {
    var author = String(n.author_name || '').trim() || siteAuthor();
    var pic = imgSrc(n.author_image) || (author === siteAuthor() ? siteAvatar() : null);
    var href = esc(noteHref(n.slug));
    var line = n.categories && n.categories.name ? String(n.categories.name) : fmtDate(n.published_at);
    var source = !n.source ? '' : ' \u00b7 ' + (isWeb(n.source_url)
      ? '<a href="' + esc(n.source_url) + '" target="_blank" rel="noopener noreferrer">' + esc(n.source) + '</a>' : esc(n.source));
    var text = String(n.content).trim(), more = '';
    if (text.length > 420) { text = text.slice(0, 390).replace(/\s+\S*$/, '') + '\u2026'; more = '<a href="' + href + '">Read the full note</a>'; }
    return '<article class="b-card' + (n.title ? '' : ' b-plain') + '" data-note="' + esc(n.id) + '" data-to="' + href + '">' +
      '<header class="b-hd">' + (pic ? '<img src="' + esc(pic) + '" alt="" width="52" height="52" decoding="async">' : '') +
        '<span><b>' + esc(author) + '</b><small>' + esc(line) + source + '</small></span></header>' +
      '<div class="b-say">' + (n.title ? '<h3><a href="' + href + '">' + esc(n.title) + '</a></h3>' : '') + paras(text) + (more || (n.title ? '' : '<a class="visually-hidden" href="' + href + '">Open this note</a>')) + '</div>' +
      '<footer class="b-ft"><span class="ln-act" hidden>' + (WR ? WR.likeBtn(n) + WR.replyBtn() : '') + '</span>' +
        (all.length > 1 ? '<button type="button" class="b-nx" data-next aria-label="Next note">' + ARROW + '</button>' : '') + '</footer>' +
    '</article>';
  }

  /* One card at a time. The deck is as tall as the note it shows; the change is eased (css). */
  var stack = null, cards = [], tall = [], current = 0, notes = [];
  function go(i) {
    keepWords();
    current = (i + cards.length) % cards.length;
    cards.forEach(function (c, k) { c.classList.toggle('is-on', k === current); c.inert = k !== current; });
    if (tall.length) stack.style.height = tall[current] + 'px';
    showWords();
  }
  function measure() {
    if (!stack) return;
    stack.classList.add('is-measured'); stack.style.height = '';
    tall = cards.map(function (c) { return c.offsetHeight; });
    stack.style.height = tall[current] + 'px'; void stack.offsetHeight;
    stack.classList.remove('is-measured');
  }

  function render(rows) {
    notes = rows.filter(function (n) {
      return n && typeof n.slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(n.slug) && String(n.content || '').trim();
    }).slice(0, LIMIT);
    if (!notes.length) { stage.innerHTML = ''; box.hidden = true; return; }
    stage.innerHTML = '<div class="b-stack" role="group" aria-label="Latest notes">' + (notes.length > 1 ? '<i class="b-pl"></i><i class="b-pl"></i>' : '') + notes.map(Card).join('') + '</div>' +
      '<form class="b-reply ln-reply" inert><div><div class="b-box"><textarea id="ln-text" maxlength="1000" aria-label="Your reply" placeholder="What\u2019s your take?"></textarea><button class="b-send" aria-label="Send your reply">' + ARROW + '</button></div></div></form>';
    stack = stage.firstChild; form = stage.querySelector('form'); box2 = form.querySelector('textarea'); cards = Array.prototype.slice.call(stack.querySelectorAll('.b-card'));
    box.hidden = false;
    go(0); measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    requestAnimationFrame(function () { box.classList.add('is-in'); });
    if (window.BB_WRITING_LOAD && WR) near(box, function () { window.BB_WRITING_LOAD().then(live, function () { /* no database: no Like or Reply, the notes stay */ }); });
  }

  /* ---------- like and reply ----------
     The buttons appear once likes and sign-in are ready. Every note keeps its own unsent words. */
  var form = null, box2 = null, words = {}, ready = null;
  function near(el, fn) {
    if (/[?&]code=/.test(location.search) || !('IntersectionObserver' in window)) { fn(); return; }      /* back from signing in */
    var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); fn(); } }, { rootMargin: '900px 0px' });
    io.observe(el);
  }
  function open(on) { form.classList.toggle('is-open', on); form.inert = !on; }
  function keepWords() { if (form && notes[current]) words[notes[current].id] = box2.value; }
  function showWords() { if (!form) return; var t = words[notes[current].id] || ''; box2.value = t; if (!t.trim()) open(false); }
  var back = /[?&]code=/.test(location.search);
  function live(backend) {
    ready = window.BB_WR(tools(backend));
    var counts = function () { Array.prototype.forEach.call(stack.querySelectorAll('[data-like-count], [data-comment-count]'), function (b) { var none = !+b.textContent; if (b.hidden !== none) b.hidden = none; }); };
    new MutationObserver(counts).observe(stack, { subtree: true, childList: true, characterData: true });
    backend.mountEngagement(stack);
    Array.prototype.forEach.call(stack.querySelectorAll('.ln-act'), function (a) { a.hidden = false; });
    /* back from signing in with a reply half written */
    var d = ready.draft(), k = -1; if (d && back) notes.forEach(function (n, i) { if (n.id === d.id) k = i; });
    if (k < 0) return;
    go(k); box2.value = d.text; open(true);
    box.scrollIntoView({ block: 'center', behavior: 'instant' });
    if (backend.signedIn()) { backend.say('You\u2019re signed in. Send your reply when you\u2019re ready.'); box2.focus({ preventScroll: true }); }
  }
  stage.addEventListener('submit', function (e) {
    e.preventDefault(); if (!ready) return;
    var n = notes[current], card = cards[current];
    ready.post(n, box2, form.querySelector('button')).then(function (ok) {
      if (!ok) return;
      words[n.id] = ''; if (notes[current] === n) open(false);
      var c = card.querySelector('[data-comment-count]'); c.textContent = +c.textContent + 1;
    });
  });
  /* On computers the card also follows the height of the window (css) */
  function size() { return window.innerWidth + (window.innerWidth > 899 ? 'x' + window.innerHeight : ''); }
  var seen = size();
  window.addEventListener('resize', function () { if (size() !== seen) { seen = size(); measure(); } });

  /* The arrow, a swipe or drag, a sideways two-finger swipe, the arrow keys; anywhere else on the card opens the note. */
  var swiped = false, down = null;
  function step(d) { if (cards.length > 1) go(current + d); }
  stage.addEventListener('click', function (e) {
    if (swiped) { e.preventDefault(); return; }
    if (e.target.closest('[data-b="reply"]')) {
      var on = !form.classList.contains('is-open'); open(on);
      if (on) box2.focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('[data-next]')) {
      var typed = document.activeElement === e.target.closest('[data-next]');
      step(1); var b = cards[current].querySelector('[data-next]'); if (typed && b) b.focus({ preventScroll: true });
      return;
    }
    var c = e.target.closest('[data-to]');
    if (c && !e.target.closest('a, footer') && !String(window.getSelection())) location.href = c.getAttribute('data-to');
  });
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  stage.addEventListener('pointerdown', function (e) { down = e.target.closest('form') ? null : { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointercancel', function () { down = null; });
  window.addEventListener('pointerup', function (e) {
    if (!down) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
    swiped = true; setTimeout(function () { swiped = false; }, 60);
    var s = window.getSelection(); if (s) s.removeAllRanges();
    step(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && e.target === box2 && !box2.value.trim()) { open(false); return; }
    if (e.target === box2 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1);
    var b = cards[current] && cards[current].querySelector('[data-next]'); if (b) b.focus({ preventScroll: true });
  });
  var sum = 0, did = false, quiet = null;
  stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.target === box2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); clearTimeout(quiet); quiet = setTimeout(function () { sum = 0; did = false; }, 140);
    if (did) return;
    sum += e.deltaX * (e.deltaMode ? 16 : 1);
    if (Math.abs(sum) > 70) { did = true; step(sum > 0 ? 1 : -1); }
  }, { passive: false });

  /* The newest published notes. select=* works before and after the
     featured migration (author and source columns appear when it has run). */
  function load() {
    if (!cfg.url || !cfg.anonKey || !window.fetch) return;
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/notes?select=*,categories(name)' +
      '&status=eq.published&published_at=lte.' + encodeURIComponent(new Date().toISOString()) +
      '&order=published_at.desc&limit=' + LIMIT, {
      headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, Accept: 'application/json' },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error('notes ' + r.status);
      return r.json();
    }).then(function (rows) {
      render(Array.isArray(rows) ? rows : []);
    }).catch(function () {
      clearTimeout(t);
      render([]);
    });
  }
  load();
})();
