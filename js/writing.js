/* ==========================================================================
   Bishal Bhatta — Writing, Notes, article and note pages
   Components: Markdown · ArticleMeta · Featured · ArchiveItem · Archive ·
               Note · NotesFeed · ArticlePage · NotePage · Share
   Content: js/content-writing.js (SITE.writing). When a backend is
   connected it registers window.BB_WRITING_BACKEND, which adds likes,
   comments and sign-in; without one those controls are not shown at all,
   so nothing on the page pretends to work.
   ========================================================================== */
(function () {
  'use strict';

  (window.BB_PAGES = window.BB_PAGES || []).push(function (BB) {
    var Wr = (window.SITE || {}).writing || {};
    var routes = (window.SITE || {}).routes || {};
    var backend = window.BB_WRITING_BACKEND || null;
    var esc = BB.esc, icon = BB.icon, $ = BB.$, $$ = BB.$$;
    var now = Date.now();

    /* ---------------- data ---------------- */
    function isLive(x) { return x && x.status === 'published' && x.published_at && Date.parse(x.published_at) <= now; }
    function byDate(a, b) { return Date.parse(b.published_at) - Date.parse(a.published_at); }
    var articles = [], notes = [];
    function prepare() {
      Wr = (window.SITE || {}).writing || Wr;
      backend = window.BB_WRITING_BACKEND || null;
      articles = (Wr.articles || []).filter(isLive).sort(byDate);
      notes = (Wr.notes || []).filter(isLive).sort(byDate);
    }
    /* Featured order: the primary item first, then display order (smaller
       first), then newest. Nothing is featured unless the admin marks it. */
    function byFeature(a, b) {
      return (b.featured_primary === true) - (a.featured_primary === true) ||
        ((a.featured_order == null ? 999 : +a.featured_order) - (b.featured_order == null ? 999 : +b.featured_order)) ||
        byDate(a, b);
    }
    function featuredArticles() { return articles.filter(function (a) { return a.featured; }).sort(byFeature); }

    /* Notes come from one place: the backend when connected (paged and
       searched on the server), otherwise the static list. */
    var Source = {
      notes: function (o) {
        if (backend && backend.listNotes) return backend.listNotes(o);
        var term = (o.q || '').toLowerCase();
        var rows = notes.filter(function (n) {
          return (!o.cat || o.cat === 'All' || n.category === o.cat) &&
            (matches(n.content, term) || matches(n.category, term) || matches(n.author_name, term) || matches(n.source, term));
        });
        return Promise.resolve({ rows: rows.slice(o.offset || 0, (o.offset || 0) + o.limit), total: rows.length });
      },
      note: function (slug) {
        if (backend && backend.getNote) return backend.getNote(slug);
        return Promise.resolve(notes.filter(function (x) { return x.slug === slug; })[0] || null);
      },
      featuredNotes: function () {
        if (backend && backend.featuredNotes) return backend.featuredNotes().catch(function () { return []; });
        return Promise.resolve(notes.filter(function (n) { return n.featured; }));
      }
    };
    function settle(el) {
      $$('.reveal', el).forEach(function (r) { r.classList.add('is-visible'); });
      Routes(); Engagement(el);
    }
    function Loading(el) { if (el) { el.setAttribute('aria-busy', 'true'); el.innerHTML = '<p class="w-loading">Loading\u2026</p>'; } }
    function Done(el) { if (el) el.removeAttribute('aria-busy'); }

    function href(route, slug) {
      var tpl = routes[route] || '';
      return BB.asset(tpl.replace('{slug}', encodeURIComponent(slug || '')));
    }
    function routeLink(route, slug, inner, cls, extra) {
      return '<a href="' + esc(href(route, slug)) + '" data-route="' + route + '"' + (slug ? ' data-slug="' + esc(slug) + '"' : '') +
        (cls ? ' class="' + cls + '"' : '') + (extra || '') + '>' + inner + '</a>';
    }
    function absoluteUrl(route, slug) {
      try { return new URL(href(route, slug), location.href).href; } catch (e) { return location.href; }
    }
    function src(s) { return /^https?:\/\//i.test(s) ? s : BB.asset(s); }

    function words(t) { return String(t || '').trim().split(/\s+/).filter(Boolean).length; }
    function readingTime(a) { return a.reading_time || Math.max(1, Math.round(words(a.content) / 200)); }
    function date(iso, withTime) {
      var d = new Date(iso);
      var s = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      return withTime ? s + ' \u00b7 ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : s;
    }
    function timeTag(iso, withTime) { return '<time datetime="' + esc(iso) + '">' + esc(date(iso, withTime)) + '</time>'; }

    /* ---------------- Markdown (safe subset) ----------------
       Everything is escaped first; only known patterns become markup. */
    function safeUrl(u) { return /^(https?:\/\/|mailto:|\/|assets\/|#)/i.test(u) ? u : null; }
    function inline(text) {
      var s = esc(text);
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
        var url = safeUrl(u.replace(/&amp;/g, '&'));
        if (!url) return t;
        var ext = /^https?:/i.test(url);
        return '<a href="' + esc(ext ? url : src(url)) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
      });
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
           .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
           .replace(/`([^`]+)`/g, '<code>$1</code>');
      return s;
    }
    function autoLink(text) {
      return esc(text).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    }
    function Markdown(md) {
      var blocks = String(md || '').replace(/\r/g, '').split(/\n{2,}/);
      return blocks.map(function (b) {
        var t = b.trim(), m;
        if (!t) return '';
        if (/^(-{3,}|\*{3,})$/.test(t)) return '<hr>';
        if ((m = t.match(/^(#{1,3})\s+(.*)$/))) { var lv = m[1].length + 1; return '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'; }
        if ((m = t.match(/^@\[youtube\]\(([\w-]{11})\)$/))) {
          return '<figure class="md-embed"><iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '" title="Embedded video" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></figure>';
        }
        if ((m = t.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/))) {
          var u = safeUrl(m[2]);
          return u ? '<figure class="md-figure"><img src="' + esc(src(u)) + '" alt="' + esc(m[1]) + '" loading="lazy" decoding="async">' +
            (m[3] ? '<figcaption>' + inline(m[3]) + '</figcaption>' : '') + '</figure>' : '';
        }
        var lines = t.split('\n');
        if (lines.every(function (l) { return /^>\s?/.test(l); })) {
          return '<blockquote>' + lines.map(function (l) { return inline(l.replace(/^>\s?/, '')); }).join('<br>') + '</blockquote>';
        }
        if (lines.every(function (l) { return /^[-*]\s+/.test(l); })) {
          return '<ul>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^[-*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
        }
        if (lines.every(function (l) { return /^\d+[.)]\s+/.test(l); })) {
          return '<ol>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^\d+[.)]\s+/, '')) + '</li>'; }).join('') + '</ol>';
        }
        return '<p>' + lines.map(inline).join('<br>') + '</p>';
      }).join('');
    }

    /* ---------------- shared pieces ---------------- */
    function ArticleMeta(a) {
      return '<p class="w-meta"><span class="w-meta__cat">' + esc(a.category || 'Writing') + '</span>' +
        '<span>' + timeTag(a.published_at) + '</span><span>' + readingTime(a) + ' min read</span></p>';
    }
    function Cover(a, eager) {
      var c = a.cover_image;
      if (!c || !c.src) return '';
      return '<img src="' + esc(src(c.src)) + '" alt="' + esc(c.alt || '') + '"' + (c.w ? ' width="' + c.w + '" height="' + c.h + '"' : '') +
        (eager ? '' : ' loading="lazy" decoding="async"') + '>';
    }
    function Empty(text, action) { return '<div class="w-empty"><p>' + esc(text) + '</p>' + (action || '') + '</div>'; }
    function Avatar() {
      var a = Wr.author || {};
      return '<span class="w-avatar" aria-hidden="true">' + (a.avatar ? '<img src="' + esc(src(a.avatar)) + '" alt="" width="40" height="40">' : '') + '</span>';
    }

    /* ---------------- Share ---------------- */
    var live = document.createElement('p');
    live.className = 'visually-hidden'; live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
    function flash(btn, text) {
      var label = $('span', btn); if (!label) return;
      var orig = btn.getAttribute('data-label') || label.textContent;
      btn.setAttribute('data-label', orig);
      label.textContent = text; live.textContent = text;
      clearTimeout(btn._t); btn._t = setTimeout(function () { label.textContent = orig; }, 2200);
    }
    function ShareButton(url, title, cls) {
      return '<button class="w-act ' + (cls || '') + '" type="button" data-share="' + esc(url) + '" data-share-title="' + esc(title) + '">' + icon('share') + '<span>Share</span></button>';
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-share]');
      if (!b) return;
      var url = b.getAttribute('data-share'), title = b.getAttribute('data-share-title');
      if (navigator.share) {
        navigator.share({ title: title, url: url }).catch(function (err) { if (err && err.name !== 'AbortError') copy(); });
      } else copy();
      function copy() {
        var done = function () { flash(b, 'Link copied'); };
        var fail = function () { flash(b, 'Couldn\u2019t copy the link'); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, legacy);
        else legacy();
        function legacy() {
          var ta = document.createElement('textarea'); ta.value = url; ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta); ta.select();
          var ok = false; try { ok = document.execCommand('copy'); } catch (x) {}
          document.body.removeChild(ta); ok ? done() : fail();
        }
      }
    });

    /* ---------------- Notes ---------------- */
    function noteParas(t) {
      return String(t || '').split(/\n\s*\n/).map(function (p) { return '<p>' + autoLink(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
    }
    var SITE_AUTHOR = function () { return (Wr.author || {}).name || 'Bishal Bhatta'; };
    /* A note is Bishal's own unless another author is named; a quotation
       shows that person's image only when one has been added. */
    function noteAuthor(n) { return (n.author_name && String(n.author_name).trim()) || SITE_AUTHOR(); }
    function isOwn(n) { return noteAuthor(n) === SITE_AUTHOR(); }
    function noteAvatar(n) {
      var img = n.author_image || (isOwn(n) ? (Wr.author || {}).avatar : null);
      return img ? '<span class="w-avatar thought__avatar' + (n.author_image ? ' is-photo' : '') + '" aria-hidden="true"><img src="' + esc(src(img)) + '" alt="" width="40" height="40" loading="lazy"></span>' : '';
    }
    var GLYPH = {
      note: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 5.5c2.6-.9 5.3-.7 8 .9v13c-2.7-1.6-5.4-1.8-8-.9z"/><path d="M20 5.5c-2.6-.9-5.3-.7-8 .9v13c2.7-1.6 5.4-1.8 8-.9z"/></g></svg>',
      quote: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 6.5C6.6 7.6 4.5 10.3 4.5 13.8V18h5.2v-5.2H7.3c.2-1.9 1.3-3.3 3.2-4.1zm9.5 0c-3.4 1.1-5.5 3.8-5.5 7.3V18h5.2v-5.2h-2.4c.2-1.9 1.3-3.3 3.2-4.1z"/></svg>'
    };
    function Attribution(n, withLink) {
      var who = '<span class="thought__author">' + esc(noteAuthor(n)) + '</span>';
      var source = n.source ? (withLink && BB.isWebUrl(n.source_url)
        ? '<a class="thought__source" href="' + esc(n.source_url) + '" target="_blank" rel="noopener">' + esc(n.source) + ' ' + icon('arrow-ur') + '</a>'
        : '<span class="thought__source">' + esc(n.source) + '</span>') : '';
      return who + source;
    }
    function Engage(n, single) {
      return backend
        ? '<button class="w-act w-like" type="button" data-like="' + esc(n.id) + '" aria-pressed="false">' + icon('heart') + '<span class="w-act__n" data-like-count>0</span><span class="visually-hidden">likes. Like this note</span></button>' +
          (single ? '' : routeLink('note', n.slug, icon('comment') + '<span class="w-act__n" data-comment-count>0</span><span class="visually-hidden">comments. Open the discussion</span>', 'w-act'))
        : '';
    }
    /* The single note page (with discussion below it) */
    function Note(n, opts) {
      opts = opts || {};
      var url = absoluteUrl('note', n.slug);
      var img = n.image && n.image.src
        ? '<figure class="note__img"><img src="' + esc(src(n.image.src)) + '" alt="' + esc(n.image.alt || '') + '"' + (n.image.w ? ' width="' + n.image.w + '" height="' + n.image.h + '"' : '') + ' loading="lazy" decoding="async"></figure>' : '';
      var time = timeTag(n.published_at, true);
      return '<article class="note' + (opts.single ? ' note--single' : '') + (isOwn(n) ? '' : ' note--quote') + ' reveal" id="note-' + esc(n.slug) + '" data-note="' + esc(n.id) + '">' +
        '<header class="note__head">' + (noteAvatar(n) || '<span class="thought__glyph">' + GLYPH.quote + '</span>') +
          '<div><p class="note__author">' + Attribution(n, true) + '</p>' +
          '<p class="note__meta">' + (opts.single ? time : routeLink('note', n.slug, time, 'note__time')) +
            (n.category ? '<span>' + esc(n.category) + '</span>' : '') + '</p></div>' +
        '</header>' +
        '<div class="note__body">' + noteParas(n.content) + '</div>' + img +
        '<footer class="note__actions">' + Engage(n, opts.single) + ShareButton(url, isOwn(n) ? 'A note by ' + SITE_AUTHOR() : 'A note shared by ' + SITE_AUTHOR()) + '</footer>' +
      '</article>';
    }
    /* Thought card: a minimal, typographic card for lists of notes.
       Top: a small book (own note) or quotation mark, the author's portrait,
       and an arrow to the note. Then the thought itself, then attribution. */
    function ThoughtCard(n, opts) {
      opts = opts || {};
      var own = isOwn(n);
      var arrow = routeLink('note', n.slug, icon('arrow-ur') + '<span class="visually-hidden">Open this note</span>', 'thought__arrow');
      return '<article class="thought' + (opts.lead ? ' thought--lead' : '') + (own ? '' : ' thought--quote') + ' reveal" data-note="' + esc(n.id) + '">' +
        '<header class="thought__top">' +
          '<span class="thought__glyph" title="' + (own ? 'Note' : 'Quotation') + '">' + (own ? GLYPH.note : GLYPH.quote) + '</span>' +
          noteAvatar(n) + arrow +
        '</header>' +
        '<blockquote class="thought__text"' + (n.source_url && BB.isWebUrl(n.source_url) ? ' cite="' + esc(n.source_url) + '"' : '') + '>' + noteParas(n.content) + '</blockquote>' +
        '<footer class="thought__foot">' +
          '<p class="thought__by">' + Attribution(n, true) + '</p>' +
          '<p class="thought__meta">' + routeLink('note', n.slug, timeTag(n.published_at), 'thought__date') + (n.category ? '<span>' + esc(n.category) + '</span>' : '') + '</p>' +
          (backend ? '<div class="thought__engage">' + Engage(n, false) + '</div>' : '') +
        '</footer>' +
      '</article>';
    }

    function Filters(id, cats, label) {
      return '<div class="w-chips" id="' + id + '" role="group" aria-label="' + esc(label) + '">' +
        ['All'].concat(cats).map(function (c) { return '<button type="button" class="filter" data-cat="' + esc(c) + '" aria-pressed="' + (c === 'All') + '">' + esc(c) + '</button>'; }).join('') +
      '</div>';
    }
    function bindChips(el, onPick) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cat]'); if (!b) return;
        $$('[data-cat]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        onPick(b.getAttribute('data-cat'));
      });
    }
    function resetChips(el) { $$('[data-cat]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-cat') === 'All')); }); }

    function matches(text, q) { return !q || String(text || '').toLowerCase().indexOf(q) > -1; }

    /* ---------------- /writing ---------------- */
    /* Featured area: the primary featured article leads, the primary featured
       note stands beside it as a thought card, and any further featured
       articles and notes follow in their chosen order. Everything here is set
       in the admin panel (Writing › Featured); nothing is hardcoded. */
    var featuredIds = { article: {}, note: {} };
    function FeatureLead(a) {
      var hasCover = a.cover_image && a.cover_image.src;
      return '<article class="feat__lead' + (hasCover ? ' has-cover' : '') + ' reveal">' +
        (hasCover ? routeLink('article', a.slug, Cover(a, true), 'feat__img', ' tabindex="-1" aria-hidden="true"') : '') +
        '<div class="feat__text">' +
          '<p class="feat__label">Featured article</p>' + ArticleMeta(a) +
          '<h2 class="feat__title">' + routeLink('article', a.slug, esc(a.title)) + '</h2>' +
          (a.excerpt ? '<p class="feat__excerpt">' + esc(a.excerpt) + '</p>' : '') +
          routeLink('article', a.slug, '<span>Read Article</span>' + icon('arrow'), 'cta') +
        '</div>' +
      '</article>';
    }
    function FeatureMini(x) {
      if (x._kind === 'note') return ThoughtCard(x);
      return '<article class="feat__mini reveal">' + ArticleMeta(x) +
        '<h3 class="feat__mini-title">' + routeLink('article', x.slug, esc(x.title)) + '</h3>' +
        (x.excerpt ? '<p class="feat__mini-text">' + esc(x.excerpt) + '</p>' : '') +
        routeLink('article', x.slug, icon('arrow'), 'feat__mini-arrow', ' aria-label="Read ' + esc(x.title) + '"') +
      '</article>';
    }
    function Featured() {
      var el = $('#featured-area'); if (!el) return Promise.resolve();
      return Source.featuredNotes().then(function (fn) {
        var fa = featuredArticles();
        fn = (fn || []).filter(isLive).sort(byFeature);
        featuredIds = { article: {}, note: {} };
        fa.forEach(function (a) { featuredIds.article[a.id || a.slug] = 1; });
        fn.forEach(function (n) { featuredIds.note[n.id || n.slug] = 1; });
        var leadA = fa[0] || null, leadN = fn[0] || null;
        var rest = fa.slice(1).map(function (a) { a._kind = 'article'; return a; })
          .concat(fn.slice(1).map(function (n) { n._kind = 'note'; return n; })).sort(byFeature);
        if (!leadA && !leadN) { el.hidden = true; el.innerHTML = ''; return; }
        el.hidden = false;
        el.className = 'feat' + (leadA && leadN ? ' feat--pair' : ' feat--single');
        el.innerHTML =
          '<div class="feat__top">' + (leadA ? FeatureLead(leadA) : '') +
            (leadN ? '<div class="feat__note"><p class="feat__label">Featured note</p>' + ThoughtCard(leadN, { lead: true }) + '</div>' : '') +
          '</div>' +
          (rest.length ? '<div class="feat__more"><p class="feat__label">Also featured</p><div class="feat__grid">' + rest.map(FeatureMini).join('') + '</div></div>' : '');
      }).catch(function () { el.hidden = true; });
    }

    function NotesPreview(term) {
      var el = $('#notes-preview'); if (!el) return Promise.resolve(0);
      Loading(el);
      return Source.notes({ q: term || '', limit: 12, offset: 0 }).then(function (r) {
        /* Featured notes already sit at the top; when searching, show every match */
        var rows = term ? r.rows : r.rows.filter(function (n) { return !featuredIds.note[n.id || n.slug]; });
        rows = rows.slice(0, 6);
        el.innerHTML = rows.length ? rows.map(function (n) { return ThoughtCard(n); }).join('')
          : Empty(term ? 'No notes match that search.' : 'No notes yet. Small thoughts will start appearing here soon.');
        return term ? r.total : rows.length;
      }, function () {
        el.innerHTML = Empty('The notes couldn\u2019t load just now. Please refresh in a moment.');
        return 0;
      }).then(function (n) { Done(el); settle(el); return n; });
    }

    /* Articles: a clean editorial list (category, date, reading time, title, excerpt) */
    function ArchiveItem(a) {
      return '<article class="arc reveal">' +
        '<p class="arc__meta"><span class="arc__cat">' + esc(a.category || 'Writing') + '</span>' + timeTag(a.published_at) + '<span>' + readingTime(a) + ' min read</span></p>' +
        '<div class="arc__body">' +
          '<h3 class="arc__title">' + routeLink('article', a.slug, esc(a.title)) + '</h3>' +
          (a.excerpt ? '<p class="arc__excerpt">' + esc(a.excerpt) + '</p>' : '') +
        '</div>' +
        routeLink('article', a.slug, icon('arrow'), 'arc__arrow', ' tabindex="-1" aria-hidden="true"') +
      '</article>';
    }

    function Archive() {
      var list = $('#archive-list'); if (!list) return;
      var q = $('#archive-q'), sort = $('#archive-sort'), clear = $('#archive-clear'), chips = $('#archive-cats'), count = $('#archive-count');
      var cat = 'All', timer, seq = 0;
      var withNotes = !!$('#notes-preview');
      if (chips) { chips.outerHTML = Filters('archive-cats', Wr.articleCategories || [], 'Filter articles by category'); chips = $('#archive-cats'); bindChips(chips, function (c) { cat = c; draw(); }); }
      function draw() {
        var term = (q && q.value || '').trim().toLowerCase();
        var filtered = term || cat !== 'All';
        var rows = articles.filter(function (a) {
          /* featured articles sit at the top; a search or filter looks through everything */
          if (!filtered && featuredIds.article[a.id || a.slug]) return false;
          return (cat === 'All' || a.category === cat) &&
            (matches(a.title, term) || matches(a.excerpt, term) || matches(a.subtitle, term) || matches(a.content, term) || matches((a.tags || []).join(' '), term) || matches(a.category, term));
        });
        if (sort && sort.value === 'oldest') rows = rows.slice().reverse();
        if (clear) clear.hidden = !filtered;
        list.innerHTML = rows.length ? rows.map(ArchiveItem).join('')
          : Empty(!articles.length ? 'No articles have been published yet.'
            : filtered ? 'No articles match that search. Try another word or clear the filters.'
            : 'Every published article is featured above.');
        BB.$$('.reveal', list).forEach(function (r) { r.classList.add('is-visible'); });
        Routes();
        var mine = ++seq;
        var aText = rows.length + (rows.length === 1 ? ' article' : ' articles');
        if (count) count.textContent = filtered ? aText : '';
        if (withNotes) {
          var noteText = function (n) { return aText + ' \u00b7 ' + n + (n === 1 ? ' note' : ' notes'); };
          if (term !== draw.noteKey) {
            draw.noteKey = term; draw.noteCount = null;
            NotesPreview(term).then(function (n) {
              if (term) draw.noteCount = n;
              if (mine === seq && count && term) count.textContent = noteText(n);
            });
          } else if (term && draw.noteCount != null && count) count.textContent = noteText(draw.noteCount);
        }
      }
      if (q) q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(draw, 220); });
      if (sort) sort.addEventListener('change', draw);
      if (clear) clear.addEventListener('click', function () { if (q) q.value = ''; cat = 'All'; if (chips) resetChips(chips); draw(); if (q) q.focus(); });
      draw();
    }

    /* ---------------- /notes ---------------- */
    function NotesFeed() {
      var feed = $('#notes-feed'); if (!feed) return;
      var q = $('#notes-q'), chips = $('#notes-cats'), more = $('#notes-more'), clear = $('#notes-clear'), count = $('#notes-count');
      var cat = 'All', offset = 0, PAGE = 10, seq = 0, timer;
      if (chips) { chips.outerHTML = Filters('notes-cats', Wr.noteCategories || [], 'Filter notes by topic'); chips = $('#notes-cats'); bindChips(chips, function (c) { cat = c; load(true); }); }
      function load(reset) {
        var term = (q && q.value || '').trim();
        if (reset) { offset = 0; Loading(feed); }
        if (clear) clear.hidden = !(term || cat !== 'All');
        if (more) { more.disabled = true; more.textContent = 'Loading\u2026'; }
        var mine = ++seq;
        Source.notes({ q: term, cat: cat, offset: offset, limit: PAGE }).then(function (r) {
          if (mine !== seq) return;
          var html = r.rows.map(function (n) { return ThoughtCard(n); }).join('');
          if (reset) feed.innerHTML = html || Empty(term || cat !== 'All' ? 'No notes match that search. Try another word or clear the filters.'
                                                                     : 'No notes yet. Small thoughts will start appearing here soon.');
          else feed.insertAdjacentHTML('beforeend', html);
          offset += r.rows.length;
          if (count) count.textContent = r.total ? r.total + (r.total === 1 ? ' note' : ' notes') : '';
          if (more) more.hidden = offset >= r.total;
        }, function () {
          if (mine !== seq) return;
          if (reset) feed.innerHTML = Empty('The notes couldn\u2019t load just now. Please try again in a moment.');
          else live.textContent = 'More notes couldn\u2019t load. Please try again.';
        }).then(function () {
          if (mine !== seq) return;
          Done(feed); settle(feed);
          if (more) { more.disabled = false; more.textContent = 'Load more notes'; }
        });
      }
      if (q) q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { load(true); }, 250); });
      if (more) more.addEventListener('click', function () { load(false); });
      if (clear) clear.addEventListener('click', function () { if (q) q.value = ''; cat = 'All'; if (chips) resetChips(chips); load(true); if (q) q.focus(); });
      load(true);
    }

    /* ---------------- article page ---------------- */
    function param(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } }
    function setMeta(title, desc) {
      document.title = title;
      var d = $('meta[name="description"]'); if (d && desc) d.setAttribute('content', desc);
      var ot = $('meta[property="og:title"]'); if (ot) ot.setAttribute('content', title);
      var od = $('meta[property="og:description"]'); if (od && desc) od.setAttribute('content', desc);
    }
    function Unavailable(el, kind) {
      el.innerHTML = '<div class="w-gone"><p class="eyebrow">' + (kind === 'note' ? 'Notes' : 'Writing') + '</p>' +
        '<h1 class="w-gone__title">This ' + kind + ' isn\u2019t available.</h1>' +
        '<p class="section-lead">It may have been moved, unpublished or removed. Everything that is published is still on the ' + (kind === 'note' ? 'notes' : 'writing') + ' page.</p>' +
        routeLink(kind === 'note' ? 'notes' : 'writing', '', '<span>' + (kind === 'note' ? 'All notes' : 'All writings') + '</span>' + icon('arrow'), 'cta') + '</div>';
      var robots = document.createElement('meta'); robots.name = 'robots'; robots.content = 'noindex'; document.head.appendChild(robots);
    }

    function ArticlePage() {
      var el = $('#article'); if (!el) return;
      var slug = param('a');
      var i = -1; articles.forEach(function (a, n) { if (a.slug === slug) i = n; });
      if (i < 0) { Unavailable(el, 'article'); return; }
      var a = articles[i];
      setMeta(a.seo_title || (a.title + ' \u2014 Bishal Bhatta'), a.seo_description || a.excerpt || a.subtitle);
      var newer = articles[i - 1], older = articles[i + 1];
      var related = articles.filter(function (x) { return x !== a && x.category === a.category; })
        .concat(articles.filter(function (x) { return x !== a && x.category !== a.category; })).slice(0, 3);
      var url = absoluteUrl('article', a.slug);
      el.innerHTML =
        '<header class="art-head container">' +
          '<nav class="crumbs" aria-label="Breadcrumb"><ol><li>' + routeLink('writing', '', 'Writing') + '</li><li><span aria-current="page">' + esc(a.category || 'Article') + '</span></li></ol></nav>' +
          ArticleMeta(a) +
          '<h1 class="art-title">' + esc(a.title) + '</h1>' +
          (a.subtitle ? '<p class="art-sub">' + esc(a.subtitle) + '</p>' : '') +
        '</header>' +
        (a.cover_image && a.cover_image.src ? '<figure class="art-cover container">' + Cover(a, true) + '</figure>' : '') +
        '<div class="art-body container"><div class="prose">' + Markdown(a.content) + '</div></div>' +
        '<footer class="art-foot container">' +
          '<div class="art-author">' + Avatar() + '<div><p class="note__author">' + esc((Wr.author || {}).name) + '</p><p class="art-author__line">' + esc((Wr.author || {}).line || '') + '</p></div>' +
            ShareButton(url, a.title, 'w-act--outline') + '</div>' +
          '<nav class="art-pn" aria-label="More articles">' +
            (older ? routeLink('article', older.slug, '<span class="art-pn__k">Previous</span><span class="art-pn__t">' + esc(older.title) + '</span>', 'art-pn__prev') : '<span></span>') +
            (newer ? routeLink('article', newer.slug, '<span class="art-pn__k">Next</span><span class="art-pn__t">' + esc(newer.title) + '</span>', 'art-pn__next') : '<span></span>') +
          '</nav>' +
          (related.length ? '<section class="art-related" aria-labelledby="related-title"><h2 class="sub-title" id="related-title">Related writing</h2><div class="archive">' + related.map(ArchiveItem).join('') + '</div></section>' : '') +
          routeLink('writing', '', '<span>Back to all writings</span>' + icon('arrow'), 'cta art-back') +
        '</footer>';
    }

    /* ---------------- note page ---------------- */
    function NotePage() {
      var el = $('#note'); if (!el) return;
      var slug = param('n');
      Loading(el);
      Source.note(slug).then(function (n) {
        Done(el);
        if (!n || !isLive(n)) { Unavailable(el, 'note'); return; }
        var first = String(n.content).split('\n')[0];
        setMeta((first.length > 60 ? first.slice(0, 57) + '\u2026' : first) + ' \u2014 a note by Bishal Bhatta', first.slice(0, 160));
        el.innerHTML = '<nav class="crumbs" aria-label="Breadcrumb"><ol><li>' + routeLink('notes', '', 'Notes') + '</li><li><span aria-current="page">' + esc(date(n.published_at)) + '</span></li></ol></nav>' +
          '<h1 class="visually-hidden">A note by Bishal Bhatta</h1>' +
          Note(n, { single: true }) +
          (backend ? '<section class="discussion" id="discussion" aria-labelledby="discussion-title"><h2 class="discussion__title" id="discussion-title">Discussion</h2><div data-discussion="' + esc(n.id) + '"></div></section>' : '') +
          routeLink('notes', '', '<span>All notes</span>' + icon('arrow'), 'cta note-back');
        settle(el);
        if (backend && backend.mountDiscussion) backend.mountDiscussion($('[data-discussion]', el), n, BB);
      }, function () {
        Done(el);
        el.innerHTML = Empty('This note couldn\u2019t load just now. Please refresh in a moment.');
      });
    }

    /* ---------------- likes & comment counts (backend only) ---------------- */
    function Engagement(scope) {
      if (!backend || !backend.mountEngagement) return;
      backend.mountEngagement(scope, BB);
    }

    function Routes() {
      $$('a[data-route]').forEach(function (a) {
        var tpl = routes[a.getAttribute('data-route')];
        if (typeof tpl !== 'string') return;
        a.setAttribute('href', BB.asset(tpl.replace('{slug}', encodeURIComponent(a.getAttribute('data-slug') || ''))) || './');
      });
    }

    function boot() {
      prepare();
      Featured().then(function () {
        Archive();
        ['#featured-area', '#archive-list'].forEach(function (sel) { var el = $(sel); if (el) { Done(el); settle(el); } });
      });
      NotesFeed(); ArticlePage(); NotePage();
      ['#article'].forEach(function (sel) { var el = $(sel); if (el) { Done(el); settle(el); } });
    }
    function failed() {
      ['#featured-area', '#notes-preview', '#archive-list', '#notes-feed', '#article', '#note'].forEach(function (sel) {
        var el = $(sel); if (el) { Done(el); el.innerHTML = Empty('Writing couldn\u2019t load just now. Please refresh the page in a moment.'); }
      });
    }

    /* Markdown is shared with the admin page's preview */
    window.BB_MD = Markdown;

    var ready = window.BB_WRITING_READY;
    if (ready && typeof ready.then === 'function') {
      ['#archive-list', '#article'].forEach(function (sel) { Loading($(sel)); });
      ready.then(boot, failed);
    } else {
      boot();
    }
  });
})();
