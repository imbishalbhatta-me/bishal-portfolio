/* ==========================================================================
   Bishal Bhatta — "Latest notes" (homepage, Thoughts & Perspectives)
   --------------------------------------------------------------------------
   Shows the 3 newest PUBLISHED notes from the Supabase table public.notes,
   right under the section heading (above the articles), one card at a time (the same card look as
   the Writing page's thought cards, presented like People Behind the
   Journey: arrows, dots, gentle auto-rotation). Notes are written in the
   admin panel; nothing is built in here. If no note is published, or the
   database can't be reached, the whole block stays hidden.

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
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LIMIT = 3;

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
  function allHref() { return BASE + (typeof routes.notes === 'string' ? routes.notes : 'notes/'); }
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
    return imgSrc(w.avatar) || BASE + 'assets/img/portrait.webp';
  }
  /* Plain text in paragraphs (simple markdown marks removed) */
  function paras(text) {
    return String(text || '').split(/\n\s*\n/).map(function (p) {
      var s = p.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>]+/g, '').trim();
      return s ? '<p>' + esc(s).replace(/\n/g, '<br>') + '</p>' : '';
    }).join('');
  }

  var GLYPH = {
    note: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 5.5c2.6-.9 5.3-.7 8 .9v13c-2.7-1.6-5.4-1.8-8-.9z"/><path d="M20 5.5c-2.6-.9-5.3-.7-8 .9v13c2.7-1.6 5.4-1.8 8-.9z"/></g></svg>',
    quote: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M10 6.5C6.6 7.6 4.5 10.3 4.5 13.8V18h5.2v-5.2H7.3c.2-1.9 1.3-3.3 3.2-4.1zm9.5 0c-3.4 1.1-5.5 3.8-5.5 7.3V18h5.2v-5.2h-2.4c.2-1.9 1.3-3.3 3.2-4.1z"/></svg>'
  };
  var ARROW_UR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function Card(n, i) {
    var author = String(n.author_name || '').trim() || siteAuthor();
    var own = author === siteAuthor();
    var avatar = imgSrc(n.author_image) || (own ? siteAvatar() : null);
    var href = noteHref(n.slug);
    var date = fmtDate(n.published_at);
    var cat = n.categories && n.categories.name ? String(n.categories.name) : '';
    var source = n.source ? (isWeb(n.source_url)
      ? '<a class="ln-card__source" href="' + esc(n.source_url) + '" target="_blank" rel="noopener noreferrer">' + esc(n.source) + ARROW_UR + '</a>'
      : '<span class="ln-card__source">' + esc(n.source) + '</span>') : '';
    return '<article class="ln-card' + (own ? '' : ' ln-card--quote') + '" role="group" aria-roledescription="slide" aria-label="' + esc((own ? 'Note' : 'Quotation') + ' ' + (i + 1)) + '">' +
      '<header class="ln-card__top">' +
        '<span class="ln-card__glyph" title="' + (own ? 'Note' : 'Quotation') + '">' + (own ? GLYPH.note : GLYPH.quote) + '</span>' +
        (avatar ? '<span class="ln-card__avatar' + (n.author_image ? ' is-photo' : '') + '" aria-hidden="true"><img src="' + esc(avatar) + '" alt="" width="40" height="40" loading="lazy" decoding="async"></span>' : '') +
        '<a class="ln-card__arrow" href="' + esc(href) + '">' + ARROW_UR + '<span class="visually-hidden">Open this note</span></a>' +
      '</header>' +
      '<blockquote class="ln-card__text"' + (isWeb(n.source_url) ? ' cite="' + esc(n.source_url) + '"' : '') + '>' + (n.title ? '<h3 class="ln-card__title">' + esc(n.title) + '</h3>' : '') + paras(n.content) + '</blockquote>' +
      '<footer class="ln-card__foot">' +
        '<p class="ln-card__by"><span class="ln-card__author">' + esc(author) + '</span>' + source + '</p>' +
        '<p class="ln-card__meta">' + (date ? '<a class="ln-card__date" href="' + esc(href) + '"><time datetime="' + esc(n.published_at) + '">' + esc(date) + '</time></a>' : '') +
          (cat ? '<span>' + esc(cat) + '</span>' : '') + '</p>' +
      '</footer>' +
    '</article>';
  }

  var current = 0, slides = [], dots = [];
  function go(i, moveFocus) {
    var n = slides.length;
    if (!n) return;
    var tr = slides[0].parentNode, h0 = tr.offsetHeight;
    current = ((i % n) + n) % n;
    slides.forEach(function (s, k) {
      var on = k === current;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    dots.forEach(function (d, k) {
      if (k === current) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    if (!reduceMotion && h0) easeHeight(tr, h0);
    if (moveFocus && dots[current]) dots[current].focus({ preventScroll: true });
  }
  /* The card fits the note shown: ease the height change instead of jumping */
  var heightTimer = null;
  function easeHeight(tr, h0) {
    clearTimeout(heightTimer);
    tr.style.transition = ''; tr.style.height = '';
    var h1 = tr.offsetHeight;
    if (!(Math.abs(h1 - h0) >= 2)) return;
    tr.style.overflow = 'hidden';
    tr.style.height = h0 + 'px';
    void tr.offsetHeight;
    tr.style.transition = 'height .5s var(--ease)';
    tr.style.height = h1 + 'px';
    heightTimer = setTimeout(function () { tr.style.transition = ''; tr.style.height = ''; tr.style.overflow = ''; }, 560);
  }

  function render(rows) {
    var notes = rows.filter(function (n) {
      return n && typeof n.slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(n.slug) && String(n.content || '').trim();
    }).slice(0, LIMIT);
    if (!notes.length) { stage.innerHTML = ''; slides = []; dots = []; box.hidden = true; return; }
    var many = notes.length > 1;
    stage.innerHTML =
      '<div class="ln-carousel"' + (many ? ' role="region" aria-roledescription="carousel" aria-label="Latest notes"' : '') + '>' +
        '<div class="ln-track"' + (many ? ' aria-live="polite"' : '') + '>' + notes.map(Card).join('') + '</div>' +
        (many
          ? '<div class="ln-nav">' +
              '<button type="button" class="ln-btn ln-btn--prev" data-step="-1" aria-label="Previous note">' + ARROW + '</button>' +
              '<div class="ln-dots">' + notes.map(function (n, k) {
                return '<button type="button" class="ln-dot" data-go="' + k + '" aria-label="Show note ' + (k + 1) + ' of ' + notes.length + '"></button>';
              }).join('') + '</div>' +
              '<button type="button" class="ln-btn ln-btn--next" data-step="1" aria-label="Next note">' + ARROW + '</button>' +
            '</div>'
          : '') +
      '</div>';
    slides = Array.prototype.slice.call(stage.querySelectorAll('.ln-card'));
    dots = Array.prototype.slice.call(stage.querySelectorAll('.ln-dot'));
    var all = document.getElementById('latest-notes-all');
    if (all) all.setAttribute('href', allHref());
    box.hidden = false;
    go(0);
    requestAnimationFrame(function () { box.classList.add('is-in'); });
    schedule();
  }

  /* Controls: buttons, dots, arrow keys, swipe. */
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step], [data-go]');
    if (!b || !stage.contains(b)) return;
    if (b.hasAttribute('data-go')) go(+b.getAttribute('data-go'));
    else go(current + (+b.getAttribute('data-step')));
    schedule();
  });
  stage.addEventListener('keydown', function (e) {
    if (slides.length < 2 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    go(current + (e.key === 'ArrowRight' ? 1 : -1), !!(e.target.closest && e.target.closest('.ln-dots')));
  });
  var touch = null;
  stage.addEventListener('touchstart', function (e) {
    if (slides.length < 2 || e.touches.length !== 1) { touch = null; return; }
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!touch || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* Gentle auto-rotation: the next note every 6 seconds (notes take a little
     longer to read than a name), only with two or more notes and only while
     the block is on screen. Pauses on mouse hover, keyboard focus, touch and
     a hidden tab. Off for visitors who prefer reduced motion. */
  var DELAY = 6000, timer = null, hovering = false, focused = false, held = false, onScreen = !('IntersectionObserver' in window);
  function canRun() { return !reduceMotion && slides.length > 1 && onScreen && !hovering && !focused && !held && !document.hidden; }
  function schedule(wait) {
    clearTimeout(timer); timer = null;
    var t = stage.querySelector('.ln-track');
    if (t && slides.length > 1) t.setAttribute('aria-live', canRun() ? 'off' : 'polite');
    if (!canRun()) return;
    timer = setTimeout(function () {
      timer = null;
      if (canRun()) go(current + 1);
      schedule();
    }, wait || DELAY);
  }
  stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
  stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
  stage.addEventListener('focusin', function (e) {
    var t = e.target;
    try { focused = !!(t && t.matches && t.matches(':focus-visible')); } catch (err) { focused = true; }
    schedule();
  });
  stage.addEventListener('focusout', function (e) {
    if (!e.relatedTarget || !stage.contains(e.relatedTarget)) { focused = false; schedule(); }
  });
  stage.addEventListener('touchstart', function () { held = true; schedule(); }, { passive: true });
  stage.addEventListener('touchend', function () { held = false; schedule(DELAY * 1.6); }, { passive: true });
  stage.addEventListener('touchcancel', function () { held = false; schedule(DELAY * 1.6); }, { passive: true });
  document.addEventListener('visibilitychange', function () { schedule(); });
  if (!onScreen) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { onScreen = en.isIntersecting && en.intersectionRatio >= 0.35; });
      schedule();
    }, { threshold: [0, 0.35, 0.6] }).observe(stage);
  }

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
  if (reduceMotion) stage.classList.add('is-still');
  load();
})();
