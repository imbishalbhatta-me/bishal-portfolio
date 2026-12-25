/* ==========================================================================
   Bishal Bhatta — Writing, Notes, article and note pages
   Content loading, Markdown, share buttons and page details. The pages
   themselves are drawn by js/writing-pages.js and js/writing-books.js.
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

    function Empty(text) { return '<div class="w-empty"><p>' + esc(text) + '</p></div>'; }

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
      return String(t || '').trim().split(/\n\s*\n/).map(function (p) { return '<p>' + autoLink(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
    }
    var SITE_AUTHOR = function () { return (Wr.author || {}).name || 'Bishal Bhatta'; };
    /* A note is Bishal's own unless another author is named; a quotation
       shows that person's image only when one has been added. */
    function noteAuthor(n) { return (n.author_name && String(n.author_name).trim()) || SITE_AUTHOR(); }
    function isOwn(n) { return noteAuthor(n) === SITE_AUTHOR(); }
    /* ---------------- article page ----------------
       An article's address is /writing/<slug>/. tools/article_pages.py makes that page with the full text in it
       (data-static); this draws the same page with the book. The admin's preview still asks with ?a=<slug>. */
    function param(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } }
    function setMeta(title, desc) {
      document.title = title;
      var d = $('meta[name="description"]'); if (d && desc) d.setAttribute('content', desc);
      var ot = $('meta[property="og:title"]'); if (ot) ot.setAttribute('content', title);
      var od = $('meta[property="og:description"]'); if (od && desc) od.setAttribute('content', desc);
    }
    function setAddress(url) {
      var c = $('link[rel="canonical"]'); if (c) c.setAttribute('href', url);
      var u = $('meta[property="og:url"]'); if (u) u.setAttribute('content', url);
    }
    function Unavailable(el, kind) {
      el.innerHTML = '<div class="w-gone"><p class="eyebrow">' + (kind === 'note' ? 'Notes' : 'Writing') + '</p>' +
        '<h1 class="w-gone__title">This ' + kind + ' isn\u2019t available.</h1>' +
        '<p class="section-lead">It may have been moved, unpublished or removed. Everything that is published is still on the ' + (kind === 'note' ? 'notes' : 'writing') + ' page.</p>' +
        routeLink(kind === 'note' ? 'notes' : 'writing', '', '<span>' + (kind === 'note' ? 'All notes' : 'All writings') + '</span>' + icon('arrow'), 'cta') + '</div>';
      var robots = document.createElement('meta'); robots.name = 'robots'; robots.content = 'noindex'; document.head.appendChild(robots);
    }

    function ArticlePage(x) {
      var el = $('#article'); if (!el) return;
      Done(el);
      el.removeAttribute('data-static');
      var own = location.pathname.match(/\/writing\/([a-z0-9-]+)\/?$/);
      var slug = param('a') || (own && own[1]), a = articles.filter(function (o) { return o.slug === slug; })[0];
      if (!a) { Unavailable(el, 'article'); return; }
      setMeta(a.seo_title || (a.title + ' \u2014 Bishal Bhatta'), a.seo_description || a.excerpt || a.subtitle);
      setAddress(absoluteUrl('article', a.slug));
      var rest = articles.filter(function (o) { return o !== a; });
      x.wr.articlePage(el, a, rest.filter(function (o) { return o.category === a.category; }).concat(rest.filter(function (o) { return o.category !== a.category; })));
    }

    /* ---------------- /notes, and one note's own address ---------------- */
    function NotesPage(x) {
      var el = $('#n-page'); if (!el) return;
      x.meta = function (n) {
        var first = n.title || String(n.content).trim().split('\n')[0];
        setMeta((first.length > 60 ? first.slice(0, 57) + '\u2026' : first) + ' \u2014 a note by Bishal Bhatta', String(n.content).trim().slice(0, 160));
      };
      x.wr.notesPage(el, param('n'));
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
      /* covers, notes, replies and the article page: js/writing-pages.js; /writing itself: js/writing-books.js */
      var av = (Wr.author || {}).avatar || '';
      var x = { articles: articles, featured: featuredArticles(), Source: Source, backend: backend, byFeature: byFeature, esc: esc, md: Markdown,
        src: src, href: href, url: absoluteUrl, minutes: readingTime, paras: noteParas, isOwn: isOwn, authorOf: noteAuthor, engage: Engagement, deliver: BB.deliver,
        avatar: !av || /portrait\.webp$/.test(av) ? 'assets/img/writing/bishal.webp' : av };
      x.wr = window.BB_WR(x);
      if ($('#b-notes')) window.BB_BOOKS(x);
      NotesPage(x); ArticlePage(x);
    }
    function failed() {
      ['#b-notes', '#n-page .n-side', '#article'].forEach(function (sel) {
        var el = $(sel); if (el && el.hasAttribute('data-static')) el.removeAttribute('data-static'); else if (el) { Done(el); el.innerHTML = Empty('Writing couldn\u2019t load just now. Please refresh the page in a moment.'); }
      });
    }

    /* Markdown is shared with the admin page's preview */
    window.BB_MD = Markdown;

    var ready = window.BB_WRITING_READY;
    if (ready && typeof ready.then === 'function') {
      Loading($('#article:not([data-static])'));
      ready.then(boot, failed);
    } else {
      boot();
    }
  });
})();
