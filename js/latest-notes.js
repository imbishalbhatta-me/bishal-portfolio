/* ==========================================================================
   Bishal Bhatta — "Latest notes" (homepage, Thoughts & Perspectives)
   --------------------------------------------------------------------------
   The newest PUBLISHED notes from the Supabase table public.notes, as sticky
   notes: the same as on the Writing page (their look comes from
   css/writing-desk.css), with one arrow to the next note. Swipe, drag or the
   arrow keys work too, and a click on a note opens the Writing page with all
   notes. Like and Reply work as on the Writing page: Reply opens a small box
   beside or under the note, and both need a Google sign-in. Notes are written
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
  var talk = document.getElementById('latest-notes-reply');
  if (!box || !stage || !talk) return;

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

  /* A sticky note: the look is the Writing page's (css/writing-desk.css) */
  function Card(n, i, all) {
    var author = String(n.author_name || '').trim() || siteAuthor(), own = author === siteAuthor();
    var line = n.categories && n.categories.name ? String(n.categories.name) : fmtDate(n.published_at);
    var source = !n.source ? '' : ' \u00b7 ' + esc(n.source);
    var text = String(n.content).trim(), more = '';
    if (text.length > 420) { text = text.slice(0, 390).replace(/\s+\S*$/, '') + '\u2026'; more = '<a class="b-full" href="' + esc(noteHref(n.slug)) + '">Read the full note</a>'; }
    return '<article class="d-note t' + i % 3 + (n.title ? '' : ' b-plain') + '" data-note="' + esc(n.id) + '" data-s="x"><div class="d-full">' +
      '<header class="d-hd"><span>' + (own ? '' : '<b>' + esc(author) + '</b> \u00b7 ') + esc(line) + source + '</span>' + (own ? '<img src="' + BASE + 'assets/img/signature-b.png" alt="">' : '') + '</header>' +
      '<div class="b-say">' + (n.title ? '<h2>' + esc(n.title) + '</h2>' : '') + paras(text) + more + '<a class="visually-hidden" href="' + esc(ALL) + '">See all notes</a></div>' +
      '<footer class="b-ft"><span class="ln-act" hidden>' + (WR ? WR.likeBtn(n) + WR.replyBtn() : '') + '</span>' +
        (all.length > 1 ? '<button type="button" class="b-nx" data-next aria-label="Next note">' + ARROW + '</button>' : '') + '</footer>' +
      '</div><span class="d-mini" aria-hidden="true"><img src="' + BASE + 'assets/img/logo-mark.png" alt=""></span></article>';
  }

  /* One note is open in front, the next ones lie face down: two under it. The front one peels away and the next turns over. */
  var ALL = BASE + (typeof routes.writing === 'string' ? routes.writing : 'writing/') + '#all-notes';      /* js/writing-books.js lays them all out */
  var stack = null, cards = [], notes = [], current = 0;
  var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function lay() {
    cards.forEach(function (c, i) {
      var k = (i - current + cards.length) % cards.length;
      c.setAttribute('data-s', !k ? 'f' : k < 3 ? 'p' + k : 'x');
      c.querySelector('.d-full').inert = !!k;
    });
  }
  function play(c, cls, ms) {
    c.classList.remove('is-out', 'is-in', 'is-turn'); void c.offsetWidth; c.classList.add(cls);
    clearTimeout(c.t); c.t = setTimeout(function () { c.classList.remove(cls); }, still ? 0 : ms);
  }
  function step(d) {
    if (cards.length < 2) return;
    keepWords();
    var was = cards[current];
    current = (current + d + cards.length) % cards.length;
    if (d > 0) { play(was, 'is-out', 560); play(cards[current], 'is-turn', 1150); } else play(cards[current], 'is-in', 640);
    lay(); showWords();
  }
  function go(i) { keepWords(); current = i; lay(); showWords(); }
  /* All notes have one size: as tall as the longest needs, and never below the end of the screen.
     The text of a long note gives way a little for that. */
  function measure() {
    if (!stack) return;
    cards.forEach(function (c) { c.style.removeProperty('--ns'); });
    stack.style.height = ''; stack.classList.add('is-measured');
    var phone = window.innerWidth < 900, w = cards[0].offsetWidth, tall = window.innerHeight;
    var top = stack.getBoundingClientRect().top - box.closest('.n-one').getBoundingClientRect().top;
    var room = phone ? tall - top - 24 : Math.min(w * 1.1, tall - 175), max = w * (phone ? 1.12 : .98);
    max = Math.min(max, Math.max(room, 260));
    cards.forEach(function (c) {
      var f = c.querySelector('.d-full'), h = 0;
      [1, .96, .92, .88, .84].some(function (k) { c.style.setProperty('--ns', k); h = f.offsetHeight; return h <= room; });
      max = Math.max(max, h);
    });
    stack.classList.remove('is-measured'); stack.style.height = Math.ceil(max) + 'px';
  }

  function render(rows) {
    notes = rows.filter(function (n) {
      return n && typeof n.slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(n.slug) && String(n.content || '').trim();
    }).slice(0, LIMIT);
    if (!notes.length) { stage.innerHTML = ''; box.hidden = true; return; }
    stage.innerHTML = '<div class="d-stack" role="group" aria-label="Latest notes">' + notes.map(Card).join('') + '</div>';
    talk.innerHTML = '<form class="b-reply" inert><div><div class="b-box"><textarea id="ln-text" maxlength="1000" aria-label="Your reply" placeholder="What\u2019s your take?"></textarea><button class="b-send" aria-label="Send your reply">' + ARROW + '</button></div></div></form>';
    stack = stage.firstChild; form = talk.firstChild; box2 = form.querySelector('textarea'); cards = Array.prototype.slice.call(stack.children);
    form.addEventListener('submit', send);
    box.hidden = false;
    go(0); measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    requestAnimationFrame(function () { box.classList.add('is-in'); requestAnimationFrame(function () { stack.classList.add('is-ready'); }); });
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
  function send(e) {
    e.preventDefault(); if (!ready) return;
    var n = notes[current], card = cards[current];
    ready.post(n, box2, form.querySelector('button')).then(function (ok) {
      if (!ok) return;
      words[n.id] = ''; if (notes[current] === n) open(false);
      var c = card.querySelector('[data-comment-count]'); c.textContent = +c.textContent + 1;
    });
  }
  function size() { return window.innerWidth + (window.innerWidth > 899 ? 'x' + window.innerHeight : ''); }
  var seen = size();
  window.addEventListener('resize', function () { if (stack && size() !== seen) { seen = size(); lay(); measure(); } });

  /* The arrow, a swipe or drag, a sideways two-finger swipe, the arrow keys; anywhere else on a note opens all notes. */
  var held = null, swiped = false;
  function focusNext() { var b = cards[current].querySelector('[data-next]'); if (b) b.focus({ preventScroll: true }); }
  stage.addEventListener('click', function (e) {
    if (swiped) { e.preventDefault(); return; }
    if (e.target.closest('[data-b="reply"]')) {
      var on = !form.classList.contains('is-open'); open(on);
      if (on) box2.focus({ preventScroll: window.innerWidth > 899 });
      return;
    }
    if (e.target.closest('[data-next]')) {
      var typed = document.activeElement === e.target.closest('[data-next]');
      step(1); if (typed) focusNext();
      return;
    }
    if (e.target.closest('.d-note') && !e.target.closest('a, button, footer') && !String(window.getSelection())) location.href = ALL;
  });
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  stage.addEventListener('pointerdown', function (e) { if (!e.button && cards.length > 1 && e.target.closest('.d-stack')) held = { x: e.clientX, y: e.clientY, on: false, c: cards[current] }; });
  window.addEventListener('pointermove', function (e) {      /* the front note follows the finger */
    if (!held) return;
    var dx = e.clientX - held.x;
    if (!held.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - held.y)) return;
      held.on = swiped = true; held.c.classList.add('is-held');
    }
    held.c.style.transform = 'translate3d(' + dx + 'px,' + -Math.abs(dx) * .05 + 'px,0) rotate(' + dx * .035 + 'deg)';
  });
  function drop(e) {
    if (!held) return;
    var h = held, s = h.c.style, dx = e.type === 'pointercancel' ? 0 : e.clientX - h.x; held = null;
    if (!h.on) return;
    h.c.classList.remove('is-held'); s.transform = '';
    setTimeout(function () { swiped = false; }, 60);
    if (Math.abs(dx) < 48) return;
    s.setProperty('--fx', dx + 'px'); s.setProperty('--fr', dx * .035 + 'deg'); s.setProperty('--to', dx < 0 ? -1 : 1);
    step(1);
    setTimeout(function () { ['--fx', '--fr', '--to'].forEach(function (p) { s.removeProperty(p); }); }, 660);
  }
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
  stage.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); focusNext();
  });
  talk.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box2.value.trim()) open(false); });
  var sum = 0, did = false, quiet = null;
  stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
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
