/* ==========================================================================
   Bishal Bhatta — Work page and case studies
   Components: Plate · Feature · OtherItem · WorkArea ·
               CaseMeta · CaseBody · NextProject
   Content: js/content-work.js (SITE.work). Registered on window.BB_PAGES;
   js/main.js runs it with shared helpers, then rewrites page links
   (data-route / data-slug) and starts reveal animations.
   ========================================================================== */
(function () {
  'use strict';

  (window.BB_PAGES = window.BB_PAGES || []).push(function (BB) {
    var W = (window.SITE || {}).work || {};
    var projects = W.projects || [];
    var esc = BB.esc, icon = BB.icon, $ = BB.$, $$ = BB.$$;

    function projectLink(p, inner, cls, extra) {
      return '<a href="' + esc(BB.asset('work/' + p.slug + '/')) + '" data-route="project" data-slug="' + esc(p.slug) + '"' +
        (cls ? ' class="' + cls + '"' : '') + (extra || '') + '>' + inner + '</a>';
    }
    function external(url, label, cls) {
      return BB.isWebUrl(url)
        ? '<a class="' + (cls || 'cta') + '" href="' + esc(url) + '" target="_blank" rel="noopener"><span>' + esc(label) + '</span>' + icon('arrow-ur') + '</a>'
        : '';
    }
    function cats(p, sep) { return (p.category || []).map(esc).join(sep || ' <i aria-hidden="true"></i> '); }
    function paras(list) { return (list || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''); }
    function roleLine(p) { return p.role || p.relationship || ''; }

    /* A real image when one is provided, otherwise a typographic title card.
       The card never pretends to be a photograph. */
    function Plate(p, large) {
      if (p.image && p.image.src) {
        return '<figure class="plate plate--photo">' + BB.picture(BB.asset(p.image.src), p.image.alt, p.image.w, p.image.h) + '</figure>';
      }
      var mark = esc(p.wordmark || p.name) + (p.wordmarkLight ? '<span class="plate__light">' + esc(p.wordmarkLight) + '</span>' : '');
      return '<div class="plate plate--' + esc(p.plate || 'a') + (large ? ' plate--large' : '') + '" aria-hidden="true">' +
        '<span class="plate__top">' + cats(p, ' · ') + '</span>' +
        '<span class="plate__mark">' + mark + '</span>' +
        '<span class="plate__foot">' + esc(p.urlLabel || p.status || roleLine(p)) + '</span>' +
      '</div>';
    }

    /* ---------------- Work index ---------------- */
    function Feature(p) {
      var status = p.status ? '<span class="feature__status">' + esc(p.status) + '</span>' : '';
      return '<article class="feature reveal" id="' + esc(p.slug) + '">' +
        projectLink(p, Plate(p), 'feature__visual', ' tabindex="-1" aria-hidden="true"') +
        '<div class="feature__body">' +
          '<p class="feature__cats cat-line">' + cats(p) + '</p>' +
          '<h3 class="feature__name">' + projectLink(p, esc(p.name)) + '</h3>' +
          '<p class="feature__role">' + esc(roleLine(p)) + status + '</p>' +
          (p.previousRole ? '<p class="feature__prev">Previously ' + esc(p.previousRole) + '</p>' : '') +
          (p.headline ? '<p class="feature__headline">' + esc(p.headline) + '</p>' : '') +
          '<p class="feature__summary">' + esc(p.summary) + '</p>' +
          (p.involvement ? '<div class="feature__involve"><span>My involvement</span><p>' + esc(p.involvement) + '</p></div>' : '') +
          '<div class="feature__actions">' +
            projectLink(p, '<span>View details</span>' + icon('arrow'), 'cta') +
            external(p.url, p.urlLabel || 'Website', 'link-inline feature__site') +
          '</div>' +
        '</div>' +
      '</article>';
    }

    /* Other experiences & contributions: a horizontal timeline with a
       selectable milestone on wide screens, a vertical timeline on phones.
       Two intentional layouts from the same content; CSS shows one. */
    function pad(n) { return (n < 9 ? '0' : '') + (n + 1); }
    function xpWhen(o) { return o.year || ''; }
    function xpTitle(o) {
      return BB.isWebUrl(o.url)
        ? '<a href="' + esc(o.url) + '" target="_blank" rel="noopener">' + esc(o.title) + ' ' + icon('arrow-ur') + '<span class="visually-hidden"> (opens in a new tab)</span></a>'
        : esc(o.title);
    }
    function XpDetail(o, i) {
      return '<p class="xp__kicker"><span class="xp__kicker-n">' + pad(i) + '</span>' + (xpWhen(o) ? '<span>' + esc(xpWhen(o)) + '</span>' : '') +
          (o.meta ? '<span>' + esc(o.meta) + '</span>' : '') + '</p>' +
        '<h3 class="xp__title">' + xpTitle(o) + '</h3>' +
        (o.text ? '<p class="xp__text">' + esc(o.text) + '</p>' : '');
    }
    function Timeline(list) {
      if (!list.length) return '';
      var h = '<div class="xp__h">' +
        '<div class="xp__track" role="tablist" aria-label="Other experiences and contributions" style="--n:' + list.length + '">' +
          '<span class="xp__line" aria-hidden="true"><span class="xp__progress"></span></span>' +
          list.map(function (o, i) {
            return '<button class="xp__node" type="button" role="tab" id="xp-tab-' + i + '" aria-controls="xp-panel" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + ' data-i="' + i + '">' +
              '<span class="xp__num">' + pad(i) + '</span><span class="xp__dot" aria-hidden="true"></span>' +
              '<span class="xp__when">' + esc(xpWhen(o) || o.meta || '') + '</span>' +
              '<span class="xp__name">' + esc(o.title) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="xp__panel" id="xp-panel" role="tabpanel" aria-labelledby="xp-tab-0" tabindex="0"><div class="xp__panel-in is-in">' + XpDetail(list[0], 0) + '</div></div>' +
      '</div>';
      var v = '<ol class="xp__v">' + list.map(function (o, i) {
        return '<li class="xp__item reveal"><span class="xp__marker" aria-hidden="true">' + pad(i) + '</span><div class="xp__body">' + XpDetail(o, i) + '</div></li>';
      }).join('') + '</ol>';
      return h + v;
    }
    function bindTimeline(box, list) {
      if (!box || !list.length) return;
      var tabs = Array.prototype.slice.call(box.querySelectorAll('.xp__node'));
      var panel = box.querySelector('#xp-panel'), inner = box.querySelector('.xp__panel-in'), track = box.querySelector('.xp__track');
      var line = box.querySelector('.xp__line'), bar = box.querySelector('.xp__progress');
      var cur = 0;
      function progress() {
        var t = tabs[cur];
        if (!t || !line) return;
        var dot = t.querySelector('.xp__dot'), lr = line.getBoundingClientRect(), dr = dot.getBoundingClientRect();
        if (!lr.width) return;
        bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, (dr.left + dr.width / 2 - lr.left) / lr.width)) + ')';
      }
      function select(i, focus) {
        if (i !== cur) {
          cur = i;
          tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
          panel.setAttribute('aria-labelledby', 'xp-tab-' + i);
          inner.classList.remove('is-in'); void inner.offsetWidth;
          inner.innerHTML = XpDetail(list[i], i); inner.classList.add('is-in');
          progress();
        }
        if (focus) tabs[i].focus();
      }
      track.addEventListener('click', function (e) { var b = e.target.closest('.xp__node'); if (b) select(+b.getAttribute('data-i')); });
      track.addEventListener('keydown', function (e) {
        var k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select((cur + k + tabs.length) % tabs.length, true); }
        else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        else if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
      window.addEventListener('resize', progress, { passive: true });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(progress);
      progress();
    }

    function WorkArea(a) {
      return '<li class="wk-area reveal">' +
        '<h3 class="wk-area__title">' + esc(a.title) + '</h3>' +
        '<ul class="wk-area__topics">' + (a.topics || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '</li>';
    }

    /* ---------------- Case study ---------------- */
    function CaseMeta(p) {
      var rows = [];
      if (p.role) rows.push(['Current role', esc(p.role)]);
      if (p.relationship) rows.push(['My involvement', esc(p.relationship)]);
      if (p.previousRole) rows.push(['Previously', esc(p.previousRole)]);
      if (p.status) rows.push(['Status', esc(p.status)]);
      if (BB.isWebUrl(p.url)) rows.push(['Website', '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.urlLabel || p.url) + ' ' + icon('arrow-ur') + '</a>']);
      return rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    }

    function Block(id, title, inner) {
      return '<section class="cs-block reveal" id="' + id + '" aria-labelledby="' + id + '-title">' +
        '<h2 class="cs-block__title" id="' + id + '-title">' + title + '</h2>' +
        '<div class="cs-block__body">' + inner + '</div>' +
      '</section>';
    }
    function Pending(text) { return '<p class="cs-pending">' + esc(text) + '</p>'; }

    function Contribution(c) {
      function group(g, cls) {
        if (!g) return '';
        return '<div class="contrib ' + cls + '">' +
          '<p class="contrib__label">' + esc(g.label) + '</p>' +
          '<p class="contrib__text">' + esc(g.text) + '</p>' +
          (g.list && g.list.length ? '<ul class="contrib__list">' + g.list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '</div>';
      }
      return group(c.current, 'contrib--now') + group(c.previous, 'contrib--prev');
    }

    function Journey(list) {
      return '<ol class="journey">' + list.map(function (j) {
        return '<li><span class="journey__when">' + esc(j.when) + '</span>' +
          '<div><p class="journey__title">' + esc(j.title) + '</p><p class="journey__text">' + esc(j.text) + '</p></div></li>';
      }).join('') + '</ol>';
    }

    function CaseBody(p) {
      var out = '';
      /* Sections listed in p.hidden (set in the admin panel) are left out;
         optional sections without content are simply not shown. */
      var hide = p.hidden || [];
      function on(id) { return hide.indexOf(id) < 0; }
      function filled(list) { return list && list.length; }
      if (on('overview') && p.overview) out += Block('overview', 'Overview', '<div class="cs-prose cs-prose--lead">' + paras(String(p.overview).split(/\n\s*\n/)) + '</div>');
      if (on('context') && filled(p.context)) out += Block('context', 'Context', '<div class="cs-prose">' + paras(p.context) + '</div>');
      if (on('challenge') && filled(p.challenge)) out += Block('challenge', 'The challenge', '<div class="cs-prose">' + paras(p.challenge) + '</div>');
      if (on('approach') && filled(p.approach)) out += Block('approach', 'The approach', '<div class="cs-prose cs-prose--lead">' + paras(p.approach) + '</div>');
      var con = p.contribution || {};
      if (on('contribution') && (con.current || con.previous)) out += Block('contribution', 'My contribution', Contribution(con));
      if (on('journey') && filled(p.journey)) out += Block('journey', 'The journey', Journey(p.journey));
      if (on('outcomes')) out += Block('outcomes', 'Outcomes', p.outcomes && p.outcomes.length
        ? '<ul class="outcomes">' + p.outcomes.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>'
        : Pending('Verified results and milestones will be added here as they are documented. Nothing is listed until it can be confirmed.'));
      if (on('documentation')) out += Block('documentation', 'Visual documentation', p.gallery && p.gallery.length
        ? '<div class="cs-gallery">' + p.gallery.map(function (g) {
            return '<figure>' + BB.picture(BB.asset(g.src), g.alt, g.w, g.h) + (g.caption ? '<figcaption>' + esc(g.caption) + '</figcaption>' : '') + '</figure>';
          }).join('') + '</div>'
        : Pending('Project photographs, screenshots and documents will appear here once they are gathered.'));
      if (on('links') && p.links && p.links.length) {
        out += Block('links', 'Links', '<ul class="cs-links">' + p.links.map(function (l) {
          return BB.isWebUrl(l.url) ? '<li><a href="' + esc(l.url) + '" target="_blank" rel="noopener"><span class="cs-links__label">' + esc(l.label) + '</span><span class="cs-links__value">' + esc(l.value || l.url) + '</span>' + icon('arrow-ur') + '</a></li>' : '';
        }).join('') + '</ul>');
      }
      return out;
    }

    function NextProject(p) {
      return '<div class="container">' +
        projectLink(p,
          '<span class="cs-next__label">Next project</span>' +
          '<span class="cs-next__name">' + esc(p.name) + '</span>' +
          '<span class="cs-next__cats">' + cats(p, ' · ') + '</span>' +
          '<span class="cs-next__arrow" aria-hidden="true">' + icon('arrow') + '</span>', 'cs-next__link') +
      '</div>';
    }

    /* ---------------- Render ---------------- */
    function fill(sel, html) { var el = $(sel); if (el) el.innerHTML = html; return el; }

    var featured = projects.filter(function (p) { return p.featured !== false; });
    fill('#features', (featured.length ? featured : projects).map(Feature).join(''));
    /* Keep every category group on one line: shrink slightly when a phone is too narrow */
    function fitLines() {
      $$('.cat-line').forEach(function (el) {
        el.style.fontSize = '';
        var size = parseFloat(getComputedStyle(el).fontSize), guard = 0;
        while (el.scrollWidth > el.clientWidth + 1 && size > 9 && guard++ < 30) { size -= .25; el.style.fontSize = size + 'px'; }
      });
    }
    window.BB_FIT_LINES = fitLines;
    window.addEventListener('resize', function () { clearTimeout(fitLines.t); fitLines.t = setTimeout(fitLines, 120); }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLines);

    var xpList = (W.other || []).filter(function (o) { return o && o.title; });
    bindTimeline(fill('#others', Timeline(xpList)), xpList);
    fill('#wk-areas', (W.areas || []).map(WorkArea).join(''));

    var article = $('.cs[data-project]');
    if (article) {
      /* Static folders name their project; the shared template (work/project/)
         takes it from ?p=slug or from the address /work/<slug>/. */
      var slug = article.getAttribute('data-project');
      if (!slug) {
        try { slug = new URLSearchParams(location.search).get('p'); } catch (e) { slug = null; }
        if (!slug) { var m = location.pathname.match(/\/work\/([a-z0-9-]+)\/?$/); slug = m && m[1] !== 'project' ? m[1] : null; }
      }
      var i = -1;
      projects.forEach(function (p, n) { if (p.slug === slug) i = n; });
      if (i < 0) {
        fill('#cs-body', '<p class="cs-pending">This project isn\u2019t available. It may have been moved or unpublished.</p>');
        var t = $('#cs-title'); if (t) t.textContent = 'Project not found';
        var robots = document.createElement('meta'); robots.name = 'robots'; robots.content = 'noindex'; document.head.appendChild(robots);
        return;
      }
      var p = projects[i];
      if (!article.getAttribute('data-project')) document.title = (p.legalName || p.name) + ' \u2014 Work \u2014 Bishal Bhatta';
      var crumb = $('.cs-hero .crumbs [aria-current]'); if (crumb) crumb.textContent = p.name;
      var set = function (sel, text) { var el = $(sel); if (el) el.textContent = text; };
      set('#cs-title', p.legalName || p.name);
      set('#cs-headline', p.headline || '');
      set('#cs-summary', p.summary);
      fill('#cs-cats', cats(p));
      fill('#cs-meta', CaseMeta(p));
      fill('#cs-visual', Plate(p, true));
      fill('#cs-body', CaseBody(p));
      if (projects.length > 1) fill('#cs-next', NextProject(projects[(i + 1) % projects.length]));
    }
    fitLines();
  });
})();
