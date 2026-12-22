/* ==========================================================================
   Bishal Bhatta — About page and Media room
   Components: Chapter · Area · Milestone · Question · Gallery + Lightbox ·
               BioTeaser · Bio · FactRow · Download · Publication · Topic ·
               CopyButtons · SubNav
   Content: js/content-about.js (SITE.about, SITE.media).
   Registered on window.BB_PAGES; js/main.js runs it with shared helpers
   (escaping, icons, pictures, asset paths) before reveal animations start.
   ========================================================================== */
(function () {
  'use strict';

  (window.BB_PAGES = window.BB_PAGES || []).push(function (BB) {
    var SITE = window.SITE || {};
    var A = SITE.about || {};
    var M = SITE.media || {};
    var esc = BB.esc, icon = BB.icon, $ = BB.$, $$ = BB.$$;

    function pic(src, alt, w, h, eager) { return BB.picture(/\.\w+$/.test(src) ? src : BB.asset(src), alt, w, h, eager); }
    function paras(text) {
      return String(text || '').split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    }
    function words(text) { return String(text || '').trim().split(/\s+/).filter(Boolean).length; }
    function link(url, label) {
      return BB.isWebUrl(url)
        ? '<a class="link-inline" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + ' ' + icon('arrow-ur') + '</a>'
        : '';
    }
    function copyButton(text, label) {
      return '<button class="copy-btn" type="button" data-copy-text="' + esc(text) + '">' + icon('copy') +
        '<span>' + esc(label || 'Copy') + '</span></button>';
    }

    /* ---------------- About · Story chapters ---------------- */
    /* Where it began: a text-led story on a thin rail. Chapters carry no images. */
    function Chapter(c) {
      return '<article class="chapter chapter--text reveal">' +
        '<h3 class="chapter__title">' + esc(c.title) + '</h3>' +
        '<div class="chapter__text">' + (c.text || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '</article>';
    }

    /* Organisations & initiatives: official logo (light and dark versions),
       field, name, role, short description and an optional website link.
       Without an official logo the name is simply set in type; no logo is
       ever drawn or invented. */
    function Org(o) {
      var cats = String(o.category || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
      var logo = o.logo
        ? '<img class="org__logo-img org__logo-img--light" src="' + esc(BB.asset(o.logo)) + '" alt="' + esc(o.name) + ' logo"' + (o.logoW ? ' width="' + o.logoW + '" height="' + o.logoH + '"' : '') + ' loading="lazy" decoding="async">' +
          (o.logoDark ? '<img class="org__logo-img org__logo-img--dark" src="' + esc(BB.asset(o.logoDark)) + '" alt=""' + (o.logoW ? ' width="' + o.logoW + '" height="' + o.logoH + '"' : '') + ' loading="lazy" decoding="async">' : '')
        : '';
      var catLine = cats.length ? '<p class="org__cat">' + cats.map(esc).join('<i aria-hidden="true"></i>') + '</p>' : '';
      var site = BB.isWebUrl(o.url)
        ? '<a class="org__link" href="' + esc(o.url) + '" target="_blank" rel="noopener"><span>' + esc(o.urlLabel || o.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) + '</span>' + BB.icon('arrow-ur') + '<span class="visually-hidden"> (opens in a new tab)</span></a>'
        : '';
      return '<li class="org reveal' + (o.logo && o.logoDark ? ' org--duo' : '') + '" id="org-' + esc(o.id || '') + '">' +
        (logo
          ? '<div class="org__logo">' + logo + '</div>' + catLine + '<h4 class="org__name">' + esc(o.name) + '</h4>'
          : '<h4 class="org__logo org__wordmark">' + esc(o.wordmark || o.name) + (o.wordmarkLight ? ' <span>' + esc(o.wordmarkLight) + '</span>' : '') + '</h4>' + catLine) +
        (o.role ? '<p class="org__role">' + esc(o.role) + '</p>' : '') +
        (o.text ? '<p class="org__text">' + esc(o.text) + '</p>' : '') +
        site +
      '</li>';
    }

    function Area(a) {
      return '<li class="area reveal">' +
        '<figure class="area__img">' + pic(a.image, a.alt, 256, 170) + '</figure>' +
        '<h3 class="area__title">' + esc(a.title) + '</h3>' +
        '<p class="area__text">' + esc(a.text) + '</p>' +
        (a.involvement ? '<p class="area__involve">' + esc(a.involvement) + '</p>' : '') +
      '</li>';
    }

    /* ---------------- About · Experience timeline ---------------- */
    function Milestone(m) {
      var mark = m.year
        ? '<span class="milestone__year">' + esc(m.year) + '</span>'
        : '<span class="milestone__year milestone__year--kind">' + esc(m.kind) + '</span>';
      return '<li class="milestone reveal">' + mark +
        '<div class="milestone__body">' +
          (m.year && m.kind ? '<p class="milestone__kind">' + esc(m.kind) + '</p>' : '') +
          '<h3 class="milestone__title">' + esc(m.title) + '</h3>' +
          (m.org ? '<p class="milestone__org">' + esc(m.org) + '</p>' : '') +
          '<p class="milestone__text">' + esc(m.text) + '</p>' +
          (m.contribution ? '<p class="milestone__contrib"><span>Contribution</span>' + esc(m.contribution) + '</p>' : '') +
          link(m.url, 'Read more') +
        '</div>' +
      '</li>';
    }

    /* ---------------- About · Perspectives ---------------- */
    function Question(q) {
      return '<li class="question reveal">' +
        '<p class="question__topic">' + esc(q.topic) + '</p>' +
        '<p class="question__q">' + esc(q.question) + '</p>' +
        (q.text ? '<p class="question__text">' + esc(q.text) + '</p>' : '') +
        link(q.url, 'Read') +
      '</li>';
    }

    /* ---------------- About · Visual journal ---------------- */
    function Gallery() {
      var grid = $('#gallery'), bar = $('#gallery-filters'), empty = $('#gallery-empty');
      if (!grid || !bar) return;
      var all = (A.gallery || []).filter(function (g) { return g && g.src; });
      var cats = (A.galleryCategories || []).filter(function (c) { return all.some(function (g) { return g.category === c; }); });   /* only categories that have photos */
      var active = 'All';
      var shown = all;

      function count(cat) { return cat === 'All' ? all.length : all.filter(function (g) { return g.category === cat; }).length; }
      function caption(g) { return [g.caption, g.event, g.date].filter(Boolean).join(' · '); }

      bar.innerHTML = ['All'].concat(cats).map(function (c) {
        return '<button class="filter" type="button" data-filter="' + esc(c) + '" aria-pressed="' + (c === active) + '">' +
          esc(c) + '<span class="filter__n">' + count(c) + '</span></button>';
      }).join('');

      function draw() {
        shown = active === 'All' ? all : all.filter(function (g) { return g.category === active; });
        grid.style.setProperty('--cols', Math.max(1, Math.min(3, shown.length)));
        grid.innerHTML = shown.map(function (g, i) {
          return '<figure class="shot">' +
            '<button class="shot__btn" type="button" data-index="' + i + '" aria-label="Open photograph: ' + esc(g.alt) + '">' +
              pic(g.src, g.alt, g.w, g.h) +
            '</button>' +
            (caption(g) ? '<figcaption class="shot__cap">' + esc(caption(g)) + '</figcaption>' : '') +
          '</figure>';
        }).join('');
        if (empty) {
          empty.hidden = shown.length > 0;
          empty.textContent = shown.length ? '' :
            (active === 'All' ? 'Photographs are being collected for this journal.'
                              : 'No photographs in \u201c' + active + '\u201d yet. This part of the journal is still being collected.');
        }
      }

      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-filter]');
        if (!b) return;
        active = b.getAttribute('data-filter');
        $$('[data-filter]', bar).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        draw();
      });
      draw();

      Lightbox(grid, function () { return shown; }, caption);
    }

    function Lightbox(grid, list, caption) {
      var dlg = $('#lightbox');
      if (!dlg || typeof dlg.showModal !== 'function') return;   // photos stay viewable in the grid
      var img = $('#lightbox-img'), cap = $('#lightbox-caption'), n = $('#lightbox-count');
      var idx = 0, opener = null;

      function show(i) {
        var items = list();
        if (!items.length) return;
        idx = (i + items.length) % items.length;
        var g = items[idx];
        img.src = /^(https?:)?\/\//i.test(g.src) || /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i.test(g.src) ? BB.asset(g.src) : BB.asset(g.src) + '.jpg';
        img.alt = g.alt || '';
        if (g.w && g.h) { img.width = g.w; img.height = g.h; }
        cap.textContent = caption(g);
        n.textContent = items.length > 1 ? (idx + 1) + ' / ' + items.length : '';
        dlg.classList.toggle('is-single', items.length < 2);
      }
      grid.addEventListener('click', function (e) {
        var b = e.target.closest('[data-index]');
        if (!b) return;
        opener = b;
        show(+b.getAttribute('data-index'));
        dlg.showModal();
        document.documentElement.classList.add('lightbox-open');
      });
      dlg.addEventListener('click', function (e) {
        var act = e.target.closest('[data-lb]');
        if (act) {
          var a = act.getAttribute('data-lb');
          if (a === 'close') dlg.close(); else show(idx + (a === 'next' ? 1 : -1));
        } else if (e.target === dlg) {
          dlg.close();                                   // click on the backdrop
        }
      });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
      });
      dlg.addEventListener('close', function () {
        document.documentElement.classList.remove('lightbox-open');
        if (opener) opener.focus({ preventScroll: true });
      });
    }

    /* ---------------- Media · biographies ---------------- */
    function Bio(b) {
      var count = words(b.text);
      return '<article class="bio reveal" id="bio-' + esc(b.id) + '">' +
        '<header class="bio__head">' +
          '<h3 class="bio__label">' + esc(b.label) + '</h3>' +
          '<p class="bio__count">' + count + ' words</p>' +
          copyButton(b.text, 'Copy') +
        '</header>' +
        '<div class="bio__text">' + paras(b.text) + '</div>' +
      '</article>';
    }

    function BioTeaser(b) {
      return '<p class="bio-teaser__label">' + esc(b.label) + '</p>' +
        '<div class="bio-teaser__text">' + paras(b.text) + '</div>' +
        '<div class="bio-teaser__actions">' + copyButton(b.text, 'Copy short bio') + '</div>';
    }

    function FactRow(f) {
      var v;
      if (f.list) v = '<ul>' + f.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      else if (f.href && BB.safeHref(f.href)) v = '<a href="' + esc(f.href) + '"' + (BB.isWebUrl(f.href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(f.v) + '</a>';
      else v = esc(f.v);
      return '<tr><th scope="row">' + esc(f.k) + '</th><td>' + v + '</td></tr>';
    }

    function Download(d) {
      var body = '<span class="download__title">' + esc(d.title) + '</span>' +
        '<span class="download__detail">' + esc(d.detail) + '</span>';
      if (d.file) {
        var name = d.file.split('/').pop();
        return '<li><a class="download" href="' + esc(BB.asset(d.file)) + '" download="' + esc(name) + '">' + body +
          '<span class="download__icon" aria-hidden="true">' + icon('download') + '</span></a></li>';
      }
      var mail = M.email ? 'mailto:' + M.email + '?subject=' + encodeURIComponent(d.title + ' request') : null;
      return '<li>' + (mail
        ? '<a class="download download--request" href="' + esc(mail) + '">' + body + '<span class="download__note">Available on request</span></a>'
        : '<div class="download download--request">' + body + '<span class="download__note">Available on request</span></div>') + '</li>';
    }

    function Publication(p) {
      var inner = '<p class="pub__type">' + esc(p.type) + (p.year ? '<span>' + esc(p.year) + '</span>' : '') + '</p>' +
        '<h3 class="pub__title">' + esc(p.title) + '</h3>' +
        '<p class="pub__outlet">' + esc(p.outlet) + '</p>';
      return '<li class="pub reveal">' + (BB.isWebUrl(p.url)
        ? '<a class="pub__inner" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + inner + '</a>'
        : '<div class="pub__inner">' + inner + '</div>') + '</li>';
    }

    /* ---------------- Shared: copy to clipboard ---------------- */
    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
      }
      return legacyCopy(text);
    }
    function legacyCopy(text) {
      return new Promise(function (resolve, reject) {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        ok ? resolve() : reject();
      });
    }
    function CopyButtons() {
      var live = document.createElement('p');
      live.className = 'visually-hidden'; live.setAttribute('aria-live', 'polite');
      document.body.appendChild(live);
      document.addEventListener('click', function (e) {
        var b = e.target.closest('[data-copy-text]');
        if (!b) return;
        var label = $('span', b), original = b.getAttribute('data-label') || label.textContent;
        b.setAttribute('data-label', original);
        copyText(b.getAttribute('data-copy-text')).then(function () {
          label.textContent = 'Copied'; b.classList.add('is-done'); live.textContent = 'Copied to clipboard.';
        }, function () {
          label.textContent = 'Select and copy'; live.textContent = 'Copying is not available here. Please select the text and copy it.';
        }).then(function () {
          clearTimeout(b._t);
          b._t = setTimeout(function () { label.textContent = original; b.classList.remove('is-done'); }, 2200);
        });
      });
    }

    /* ---------------- Shared: in-page section nav ---------------- */
    function SubNav() {
      var links = $$('.subnav a[href^="#"]');
      if (!links.length || !('IntersectionObserver' in window)) return;
      var map = new Map();
      links.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) map.set(s, a); });
      var seen = new Map();
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0); });
        var best = null, r = 0;
        seen.forEach(function (v, el) { if (v > r) { r = v; best = el; } });
        links.forEach(function (a) { a.classList.toggle('is-active', !!best && map.get(best) === a); });
      }, { rootMargin: '-30% 0px -60% 0px', threshold: [0, 0.01, 0.5, 1] });
      map.forEach(function (a, s) { io.observe(s); });
    }

    /* ---------------- Render ---------------- */
    function fill(sel, html) { var el = $(sel); if (el) el.innerHTML = html; return el; }

    fill('#chapters', (A.story || []).map(Chapter).join(''));
    fill('#areas', (A.areas || []).map(Area).join(''));
    fill('#organisations', (A.organisations || []).map(Org).join(''));
    fill('#timeline', (A.milestones || []).map(Milestone).join(''));
    var belief = $('#belief'); if (belief && A.perspectiveQuote) belief.textContent = A.perspectiveQuote;
    fill('#questions', (A.perspectives || []).map(Question).join(''));
    Gallery();

    var bios = M.bios || [];
    var shortBio = bios.filter(function (b) { return b.id === 'short'; })[0];
    if (shortBio) fill('#bio-teaser', BioTeaser(shortBio));
    fill('#bios', bios.map(Bio).join(''));
    fill('#facts tbody', (M.facts || []).map(FactRow).join(''));
    fill('#downloads-list', (M.downloads || []).map(Download).join(''));
    fill('#pubs', (M.publications || []).map(Publication).join(''));
    fill('#topic-list', (M.topics || []).map(function (t) { return '<li class="topic reveal">' + esc(t) + '</li>'; }).join(''));

    CopyButtons();
    SubNav();
  });
})();
