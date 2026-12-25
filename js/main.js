/* ==========================================================================
   Bishal Bhatta — homepage behaviour
   Small, dependency-free components:
     ThemeToggle · Header · MenuOverlay · ActiveSection · Reveal
     FocusItem · VentureCard · ContactList · ContactForm · Routes
   Content comes from js/content.js (window.SITE). The About and Media
   pages add their own renderers (js/pages.js) through window.BB_PAGES.
   ========================================================================== */
(function () {
  'use strict';

  var SITE = window.SITE || {};
  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Loader (typography reveal) ----------------
     The <head> script decides whether it shows (first page of a visit, motion
     allowed). Here it only ends: after its ~1.1 s animation, once the fonts are
     in, and never later than 1.8 s, so slow images or content never hold the
     page. CSS also fades it out by itself if this script never runs. */
  (function Loader() {
    if (!root.classList.contains('has-loader')) return;
    var started = window.__bbLoaderT || Date.now();
    var finished = false;
    function finish() {
      if (finished) return; finished = true;
      root.classList.add('loader-done');
      setTimeout(function () { root.classList.remove('has-loader'); }, 600);
    }
    var minWait = new Promise(function (r) { setTimeout(r, Math.max(0, 1150 - (Date.now() - started))); });
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all([minWait, fonts]).then(finish, finish);
    setTimeout(finish, Math.max(0, 1800 - (Date.now() - started)));
  })();

  /* Escape any content value before it goes into HTML. */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isWebUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u); }
  function safeHref(u) { return (isWebUrl(u) || /^#[\w-]+$/.test(u || '') || /^mailto:/i.test(u || '')) ? u : null; }
  function icon(id) { return '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function picture(base, alt, w, h, eager) {
    /* Media-library uploads are full URLs (or carry an extension): one <img> */
    if (/^(https?:)?\/\//i.test(base || '') || /\.(jpe?g|png|webp|gif|avif|svg)(\?.*)?$/i.test(base || '')) {
      return '<img src="' + esc(/^(https?:)?\/\//i.test(base) ? base : asset(base)) + '" alt="' + esc(alt) + '"' + (w ? ' width="' + w + '" height="' + h + '"' : '') +
        (eager ? '' : ' loading="lazy" decoding="async"') + '>';
    }
    return '<picture><source srcset="' + esc(base) + '.webp" type="image/webp">' +
      '<img src="' + esc(base) + '.jpg" alt="' + esc(alt) + '"' + (w ? ' width="' + w + '" height="' + h + '"' : '') +
      (eager ? '' : ' loading="lazy" decoding="async"') + '></picture>';
  }

  /* ---------------- ThemeToggle ---------------- */
  function ThemeToggle(btns) {
    btns = (btns || []).filter(Boolean);
    if (!btns.length) return;
    var mql = window.matchMedia('(prefers-color-scheme: light)');
    function current() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
    function label() {
      btns.forEach(function (b) { b.setAttribute('aria-label', current() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); });
      var meta = $$('meta[name="theme-color"]');
      meta.forEach(function (m) { m.setAttribute('content', current() === 'dark' ? '#1A1A1A' : '#F5F2EC'); });
    }
    function apply(theme, persist) {
      if (!reduceMotion) {
        root.classList.add('theme-anim');
        clearTimeout(apply.t);
        apply.t = setTimeout(function () { root.classList.remove('theme-anim'); }, 520);
      }
      root.setAttribute('data-theme', theme);
      if (persist) { try { localStorage.setItem('bb-theme', theme); } catch (e) {} }
      label();
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { apply(current() === 'dark' ? 'light' : 'dark', true); }); });
    /* Follow the system only until the visitor makes a choice. */
    var onSystem = function (e) {
      var saved = null;
      try { saved = localStorage.getItem('bb-theme'); } catch (err) {}
      if (!saved) apply(e.matches ? 'light' : 'dark', false);
    };
    if (mql.addEventListener) mql.addEventListener('change', onSystem); else if (mql.addListener) mql.addListener(onSystem);
    label();
  }

  /* ---------------- Header (transparent → solid on scroll) ---------------- */
  function Header(el) {
    if (!el) return;
    var ticking = false;
    function update() {
      el.classList.toggle('is-scrolled', window.scrollY > 24);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------------- MenuOverlay ---------------- */
  function MenuOverlay(toggle, overlay) {
    if (!toggle || !overlay) return;
    var lastFocus = null;
    function focusables() {
      return $$('a[href], button:not([disabled])', overlay).filter(function (el) { return el.offsetParent !== null; });
    }
    function open() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      // allow display before the fade
      requestAnimationFrame(function () { root.classList.add('menu-open'); });
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      var first = $('.menu-overlay__list a.is-active', overlay) || $('.menu-overlay__list a', overlay);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
      document.addEventListener('keydown', onKey);
    }
    function close(restoreFocus) {
      root.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { if (!root.classList.contains('menu-open')) overlay.hidden = true; }, reduceMotion ? 0 : 460);
      if (restoreFocus !== false && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    function onKey(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        var f = focusables(), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    }
    toggle.addEventListener('click', function () {
      root.classList.contains('menu-open') ? close() : open();
    });
    $$('a', overlay).forEach(function (a) {
      a.addEventListener('click', function () { close(false); });
    });
    $$('[data-menu-close]', overlay).forEach(function (b) { b.addEventListener('click', function () { close(); }); });
    /* A tap on the dimmed page around the panel closes it */
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    /* The drawer is for small screens; growing past it closes it */
    var wide = window.matchMedia('(min-width: 900px)');
    var onWide = function (e) { if (e.matches && root.classList.contains('menu-open')) close(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------------- HeroAlign ----------------
     Ends "Not even close…" exactly beneath the final letter of the headline
     (the T of YET; trailing punctuation is ignored). It measures the rendered
     text (glyph ink, not boxes), so it holds at every size, in both themes and
     with any font the admin panel sets. Without JavaScript the subtitle still
     ends at the headline's right edge (CSS). */
  function HeroAlign() {
    var title = $('.hero__title'), head = $('.hero__headline'), sub = $('.hero__sub');
    if (!title || !head || !sub || !document.createRange) return function () {};
    var ctx = document.createElement('canvas').getContext('2d');
    function inkRight(el, skipPunct) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node, last = null;
      while ((node = walker.nextNode())) if (node.nodeValue.trim()) last = node;
      if (!last) return null;
      var t = last.nodeValue, i = t.length - 1;
      while (i >= 0 && (/\s/.test(t[i]) || (skipPunct && /[.,;:!?\u2026'\u2019"\u201d]/.test(t[i])))) i--;
      if (i < 0) return null;
      var range = document.createRange();
      range.setStart(last, i); range.setEnd(last, i + 1);
      var box = range.getBoundingClientRect();
      if (!box.width && !box.height) return null;
      var cs = getComputedStyle(el), ch = t[i];
      if (cs.textTransform === 'uppercase') ch = ch.toUpperCase();
      if (ctx) {
        ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        var m = ctx.measureText(ch);
        if (typeof m.actualBoundingBoxRight === 'number' && m.width) return box.left + m.actualBoundingBoxRight;
      }
      return box.right;
    }
    var trim = 0, frame = 0;
    function measure() {
      frame = 0;
      var h = inkRight(head, true), s2 = inkRight(sub, false);
      if (h == null || s2 == null) return;
      var next = Math.round((trim + s2 - h) * 10) / 10;
      if (Math.abs(next - trim) < 0.2) return;
      trim = next;
      title.style.setProperty('--sub-trim', trim + 'px');
      /* the margin change can move the box again (fit-content); settle once more */
      requestAnimationFrame(function () {
        var h2 = inkRight(head, true), s3 = inkRight(sub, false);
        if (h2 != null && s3 != null && Math.abs(s3 - h2) > 0.4) { trim = Math.round((trim + s3 - h2) * 10) / 10; title.style.setProperty('--sub-trim', trim + 'px'); }
      });
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(measure); }
    window.addEventListener('resize', schedule, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', schedule);
    if ('MutationObserver' in window) {
      new MutationObserver(function () { setTimeout(schedule, 30); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] });
      new MutationObserver(schedule).observe(title, { childList: true, characterData: true, subtree: true });
    }
    schedule();
    return schedule;
  }
  var heroAlign = HeroAlign();

  /* ---------------- ActiveSection (subtle nav highlight) ---------------- */
  function ActiveSection() {
    var links = $$('[data-nav]');
    var sections = $$('[data-section]');
    if (!('IntersectionObserver' in window) || !sections.length) return;
    var visible = new Map();
    function set(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('data-nav') === id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible.set(e.target, e.isIntersecting ? e.intersectionRatio : 0); });
      var best = null, bestRatio = 0;
      visible.forEach(function (r, el) { if (r > bestRatio) { bestRatio = r; best = el; } });
      if (best) set(best.getAttribute('data-section'));
    }, { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.01, 0.25, 0.5, 1] });
    sections.forEach(function (s) { sectionObserver.observe(s); });
    set('home');
  }

  /* ---------------- Reveal on scroll ---------------- */
  function Reveal() {
    var items = $$('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); revealObserver.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) {
      // gentle stagger for siblings that enter together
      var sibs = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.transitionDelay = Math.min(idx * 70, 350) + 'ms';
      revealObserver.observe(el);
    });
  }

  /* ---------------- Components: cards ---------------- */
  function FocusItem(d, i) {
    /* a story on the Work page (work/#name) or a normal link */
    var href = /^work\/#[a-z0-9-]+$/.test(d.href || '') ? asset(d.href) : safeHref(d.href) || '#work';
    return '<li class="drv__item' + (i === 0 ? ' is-active' : '') + '">' +
      '<a class="drv__link" href="' + esc(href) + '">' +
        '<figure class="drv__img">' + picture(d.image, d.alt, 1048, 700) + '</figure>' +
        '<span class="drv__tab" aria-hidden="true">' + esc(d.title) + '</span>' +
        '<span class="drv__body">' +
          '<h3 class="drv__title">' + esc(d.title) + '</h3>' +
          '<span class="drv__text">' + esc(d.text) + '</span>' +
          (d.note ? '<span class="drv__note">' + esc(d.note) + '</span>' : '') +
          '<span class="drv__more">See the story ' + icon('arrow') + '</span>' +
        '</span>' +
      '</a></li>';
  }

  function internalHref(u) { return typeof u === 'string' && /^[a-z0-9][a-z0-9._\/?=&%#-]*$/i.test(u) && u.indexOf('..') < 0 ? asset(u) : null; }
  /* Where I Contribute: one full-width card per organisation.
     Fields (js/content.js or the admin): name, logo, logoDark (optional file
     for the dark theme), logoBg ("" theme surface | "none" | "light" | "dark"),
     logoW/logoH, category, descriptor, role, text, slug (opens its existing
     work/<slug>/ page) or url, hidden. Without a logo the name is set in type. */
  var DESK = { 'note-swift': ['ns', 'note-swift'], 'mitra-learning-solutions': ['mitra', 'mitra'], 'vumo-group': ['vumo', 'vumo'], 'offscript': ['off', 'offscript'] };
  /* One fact under each company, so the card shows more than a description. Every one is also told in its story on /work/. */
  var FACT = {
    'note-swift': '700+ academic notes and 1,000+ daily practice problems.',
    'mitra-learning-solutions': 'Second runner-up at the Hult Prize 2026, King\u2019s College.',
    'vumo-group': 'Advising the Founder and CEO on where the group goes next.',
    'offscript': 'First series: The Business Files, one Nepali business at a time.'
  };
  function VentureCard(p) {
    var slug = typeof p.slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) ? p.slug : null;
    /* The four companies on the Work desk: their object is shown here, and the card opens their story there */
    var desk = slug && Object.prototype.hasOwnProperty.call(DESK, slug) ? DESK[slug] : null;
    var route = (SITE.routes || {}).project || 'work/{slug}/';
    var url = slug ? asset(route.replace('{slug}', slug))
      : (isWebUrl(p.url) ? p.url : (p.internal ? internalHref(p.url) : null));
    if (desk) url = asset(((SITE.routes || {}).work || 'work/') + '#' + desk[1]);
    var ext = !slug && isWebUrl(p.url);
    function src(u) { return typeof u === 'string' && /^(https:\/\/|assets\/|data:image\/)/i.test(u) ? u : null; }
    var logo = src(p.logo), logoDark = src(p.logoDark);
    var bg = /^(none|light|dark)$/.test(p.logoBg || '') ? p.logoBg : 'auto';
    if (!logo && logoDark) { logo = logoDark; logoDark = null; }
    if (bg === 'light') logoDark = null;                                   // a light plate suits the normal logo
    if (bg === 'dark' && logoDark) { logo = logoDark; logoDark = null; }   // a dark plate suits the dark-theme file
    var dims = p.logoW && p.logoH ? ' width="' + (+p.logoW) + '" height="' + (+p.logoH) + '"' : '';
    function img(u, cls) { return '<img class="' + cls + '" src="' + esc(asset(u)) + '" alt=""' + dims + ' loading="lazy" decoding="async">'; }
    var name = p.name || p.wordmark || '';
    var cats = String(p.category || '').split('|').map(function (c) { return c.trim(); }).filter(Boolean);
    var inner = (desk
      ? '<span class="venture__shot">' + ['l', 'd'].map(function (t) { return '<img class="venture__still venture__still--' + t + '" src="' + asset('assets/img/home/' + desk[0] + '-' + t + '.webp') + '" width="1400" height="820" alt="" loading="lazy" decoding="async">'; }).join('') + '</span>'
      : '<span class="venture__logo venture__logo--' + bg + (logoDark ? ' venture__logo--swap' : '') + (logo ? '' : ' venture__logo--type') + '">' +
        (logo
          ? (logoDark ? img(logo, 'venture__img venture__img--light') + img(logoDark, 'venture__img venture__img--dark') : img(logo, 'venture__img'))
          : '<span class="venture__mark" aria-hidden="true">' + esc(p.wordmark || name) + '</span>') +
      '</span>') +
      '<span class="venture__id">' +
        '<h3 class="venture__name">' + esc(name) + '</h3>' +
        (cats.length ? '<span class="venture__cat">' + cats.map(esc).join(' <span aria-hidden="true">\u00b7</span> ') + '</span>' : '') +
        (p.descriptor ? '<span class="venture__desc">' + esc(p.descriptor) + '</span>' : '') +
      '</span>' +
      '<span class="venture__part">' +
        (p.role ? '<span class="venture__role">' + esc(p.role) + '</span>' : '') +
        (p.text ? '<span class="venture__text">' + esc(p.text) + '</span>' : '') +
        (desk ? '<span class="venture__fact">' + esc(FACT[slug]) + '</span>' : '') +
      '</span>';
    var id = p.id || slug ? ' id="project-' + esc(p.id || slug) + '"' : '';
    return '<li class="venture reveal"' + id + '>' +
      (url
        ? '<a class="venture__card" href="' + esc(url) + '"' + (slug && !desk ? ' data-route="project" data-slug="' + slug + '"' : '') +
          (ext ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>'
        : '<div class="venture__card">' + inner + '</div>') +
    '</li>';
  }

  function ContactList(person) {
    var items = [];
    if (person.email) {
      items.push({ icon: 'mail', label: 'Email', value: person.email, href: 'mailto:' + person.email });
    }
    if (person.linkedin) {
      items.push({ icon: 'linkedin', label: 'LinkedIn', value: person.linkedinLabel || person.linkedin, href: person.linkedin, external: true });
    }
    if (person.location) {
      items.push({ icon: 'pin', label: 'Location', value: person.location });
    }
    return items.map(function (it) {
      var body = '<span class="contact-item__icon" aria-hidden="true">' + icon(it.icon) + '</span>' +
        '<span class="contact-item__label">' + esc(it.label) + '</span>' +
        '<span class="contact-item__value">' + esc(it.value) + '</span>';
      var href = safeHref(it.href);
      return '<li>' + (href
        ? '<a class="contact-item" href="' + esc(href) + '"' + (it.external ? ' target="_blank" rel="noopener"' : '') + '>' + body + '</a>'
        : '<div class="contact-item">' + body + '</div>') + '</li>';
    }).join('');
  }

  /* ---------------- Social profiles (footer) ----------------
     The list comes from SITE.social (js/content.js) and, once published, from
     Profile › Social links in the admin panel (applied by js/cms.js). */
  var SOCIAL_ICONS = {
    linkedin: '<g fill="currentColor"><rect x="4" y="9.5" width="3.2" height="10"/><circle cx="5.6" cy="5.6" r="1.9"/><path d="M10 9.5h3.05v1.4c.45-.83 1.6-1.65 3.3-1.65 3.3 0 3.65 2.2 3.65 4.9v5.35h-3.2v-4.75c0-1.15-.03-2.6-1.6-2.6-1.6 0-1.85 1.25-1.85 2.52v4.83H10z"/></g>',
    instagram: '<g fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/>',
    facebook: '<path fill="currentColor" d="M13.6 21v-7.7h2.6l.4-3h-3V8.4c0-.87.25-1.46 1.5-1.46h1.6V4.25A21 21 0 0 0 14.4 4.1c-2.3 0-3.88 1.4-3.88 3.98v2.22H7.9v3h2.62V21z"/>',
    x: '<path fill="currentColor" d="M17.2 3.5h2.9l-6.3 7.2 7.4 9.8h-5.8l-4.5-5.9-5.2 5.9H2.8l6.7-7.7L2.4 3.5h5.9l4.1 5.4zm-1 15.3h1.6L7.9 5.1H6.2z"/>',
    youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="M10 9.2v5.6l4.8-2.8z"/>',
    github: '<path fill="currentColor" d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.47.09.65-.2.65-.46v-1.65c-2.64.57-3.2-1.13-3.2-1.13-.43-1.1-1.06-1.4-1.06-1.4-.86-.59.07-.58.07-.58.95.07 1.45.98 1.45.98.85 1.45 2.22 1.03 2.76.79.09-.61.33-1.03.6-1.27-2.1-.24-4.32-1.06-4.32-4.7 0-1.03.37-1.88.98-2.55-.1-.24-.43-1.21.09-2.52 0 0 .8-.26 2.62.97a9.1 9.1 0 0 1 4.76 0c1.82-1.23 2.62-.97 2.62-.97.52 1.31.19 2.28.1 2.52.6.67.97 1.52.97 2.55 0 3.65-2.22 4.45-4.34 4.69.34.29.64.87.64 1.76v2.6c0 .26.17.56.66.46A9.5 9.5 0 0 0 12 2.5z"/>',
    tiktok: '<path fill="currentColor" d="M15.9 3h-3v11.6a2.55 2.55 0 1 1-2.55-2.55c.25 0 .5.04.73.1V9.07a5.6 5.6 0 1 0 4.82 5.53V8.73A7 7 0 0 0 20 10.1V7.1A4.1 4.1 0 0 1 15.9 3z"/>',
    medium: '<g fill="currentColor"><ellipse cx="7.2" cy="12" rx="4.7" ry="4.8"/><ellipse cx="15.6" cy="12" rx="2.3" ry="4.5"/><ellipse cx="20.2" cy="12" rx=".9" ry="4"/></g>',
    website: '<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z"/></g>',
    mail: '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="1"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></g>'
  };
  var SOCIAL_NAMES = { linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook', x: 'X', youtube: 'YouTube', github: 'GitHub', tiktok: 'TikTok', medium: 'Medium', website: 'Website' };
  function socialPlatform(s) {
    if (s.platform && SOCIAL_ICONS[s.platform]) return s.platform;
    var u = String(s.url || '') + ' ' + String(s.label || '');
    if (/linkedin/i.test(u)) return 'linkedin';
    if (/instagram/i.test(u)) return 'instagram';
    if (/facebook|fb\.com/i.test(u)) return 'facebook';
    if (/(^|\W)(x|twitter)\.com|twitter/i.test(u)) return 'x';
    if (/youtube|youtu\.be/i.test(u)) return 'youtube';
    if (/github/i.test(u)) return 'github';
    if (/tiktok/i.test(u)) return 'tiktok';
    if (/medium\.com/i.test(u)) return 'medium';
    return 'website';
  }
  function socialSvg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (SOCIAL_ICONS[k] || SOCIAL_ICONS.website) + '</svg>'; }
  /* Footer "Connect" column: admin social links as icon + name, LinkedIn from
     the profile when the admin list has none, then email. Nothing is invented. */
  function FooterConnect(list, email) {
    var boxes = $$('[data-footer-connect]');
    if (!boxes.length) return;
    var person = SITE.person || {};
    var rows = list.map(function (s) { var k = socialPlatform(s); return { k: k, name: (k !== 'website' && SOCIAL_NAMES[k]) || s.label || 'Profile', url: s.url }; });
    var hasLinkedIn = (SITE.social || []).some(function (s) { return s && socialPlatform(s) === 'linkedin'; });
    if (!hasLinkedIn && /^https:\/\//i.test(person.linkedin || '')) rows.unshift({ k: 'linkedin', name: 'LinkedIn', url: person.linkedin });
    var html = rows.map(function (r) {
      return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener me">' + socialSvg(r.k) +
        '<span class="site-footer__text">' + esc(r.name) + '</span><span class="visually-hidden"> (opens in a new tab)</span></a></li>';
    }).join('');
    if (email) html += '<li><a href="mailto:' + esc(email) + '" title="' + esc(email) + '">' + socialSvg('mail') +
      '<span class="site-footer__text">Email</span><span class="visually-hidden"> ' + esc(email) + '</span></a></li>';
    boxes.forEach(function (ul) { ul.innerHTML = html; });
  }
  function Socials() {
    var list = (SITE.social || []).filter(function (s) { return s && s.visible !== false && /^https:\/\//i.test(s.url || ''); });
    var email = (SITE.person || {}).email;
    var items = (email ? '<li><a class="social__link" href="mailto:' + esc(email) + '" title="Email">' + socialSvg('mail') + '<span class="visually-hidden">Email ' + esc(email) + '</span></a></li>' : '') +
      list.map(function (s) {
        var k = socialPlatform(s), name = s.label || SOCIAL_NAMES[k] || 'Profile';
        return '<li><a class="social__link" href="' + esc(s.url) + '" target="_blank" rel="noopener me" title="' + esc(name) + '">' + socialSvg(k) +
          '<span class="visually-hidden">' + esc(name) + ' (opens in a new tab)</span></a></li>';
      }).join('');
    $$('[data-social]').forEach(function (ul) { ul.innerHTML = items; });
    FooterConnect(list, email);
    $$('[data-footer-mail]').forEach(function (a) { if (email) { a.href = 'mailto:' + email; a.textContent = email; a.hidden = false; } else a.hidden = true; });
    $$('[data-footer-location]').forEach(function (el) {
      var loc = (SITE.person || {}).location;
      var span = $('span', el);
      if (loc && span) { span.textContent = loc; el.hidden = false; } else if (!loc) el.hidden = true;
    });
  }
  window.BB_SOCIALS = Socials;

  function BackToTop() {
    $$('[data-to-top]').forEach(function (b) {
      b.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        var target = $('#main') || document.body;
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    });
  }

  function render() {
    var drives = SITE.drives || [];
    var dl = $('#drive-list');
    if (dl) dl.innerHTML = drives.map(FocusItem).join('');

    var pg = $('#project-grid');
    if (pg) pg.innerHTML = (SITE.projects || []).filter(function (p) { return p && p.hidden !== true; }).map(VentureCard).join('');

    var ag = $('#article-grid');
    var arts = SITE.articles || [];
    if (ag && window.BB_STORIES) window.BB_STORIES(ag, arts, { esc: esc, asset: asset, isWebUrl: isWebUrl, internalHref: internalHref });   /* js/stories.js */

    var cl = $('#contact-list');
    if (cl) cl.innerHTML = ContactList(SITE.person || {});

    var links = SITE.links || {};
    var allThoughts = $('#all-thoughts-link');
    if (allThoughts && safeHref(links.allThoughts)) allThoughts.href = links.allThoughts;
    var moreWork = $('#more-work-link');
    if (moreWork && safeHref(links.moreWork)) moreWork.href = links.moreWork;

    Socials();

    var y = $('#year');
    if (y) y.textContent = String(Math.max(2026, new Date().getFullYear()));
  }

  /* ---------------- Routes ----------------
     Links between pages carry data-route (home/about/media/work/project),
     data-slug for a case study, and an optional data-hash. Their href is rebuilt from SITE.routes so the same markup
     works on any host. <html data-base="../"> marks a page one folder deep. */
  var BASE = root.getAttribute('data-base') || '';
  function Routes() {
    var routes = SITE.routes || {};
    $$('a[data-route]').forEach(function (a) {
      var route = a.getAttribute('data-route');
      if (typeof routes[route] !== 'string') return;
      var href = BASE + routes[route].replace('{slug}', a.getAttribute('data-slug') || '');
      a.setAttribute('href', (href || './') + (a.getAttribute('data-hash') || ''));
    });
  }
  function asset(path) { return /^(https?:)?\/\//i.test(path || '') || /^data:image\//i.test(path || '') ? path : BASE + String(path || '').replace(/^\//, ''); }

  /* ---------------- Delivery ----------------
     Sends one message ({name, email, subject, message, category, page}) to
     Bishal. Resolves only when the inbox or the email service has accepted it.
     Shared by ContactForm (homepage) and the letter (js/letter.js). */
  function connected() {
    var cfg = SITE.form || {}, db = SITE.supabase || {};
    return { db: !!(db.url && db.anonKey), mail: isWebUrl(cfg.endpoint) && cfg.notify !== false };
  }
  /* Letters: a long random key kept by this browser. It goes along with a message,
     and is the only way to ask for Bishal's answers to it (supabase/letters-migration.sql). */
  function letterKey(make) {
    try {
      var k = localStorage.getItem('bb-letters');
      if (!/^[0-9a-f]{64}$/.test(k || '')) {
        if (!make) return null;
        k = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(32)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        localStorage.setItem('bb-letters', k);
      }
      return k;
    } catch (e) { return null; }
  }
  function letterCall(name, args) {
    var db = SITE.supabase || {}, body = { p_key: letterKey() };
    Object.keys(args || {}).forEach(function (k) { body[k] = args[k]; });
    var ctrl = 'AbortController' in window ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
    return fetch(db.url.replace(/\/$/, '') + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: db.anonKey, Authorization: 'Bearer ' + db.anonKey },
      body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.text().then(function (x) {
        clearTimeout(t);
        var data = null; try { data = JSON.parse(x); } catch (e) {}
        if (res.ok) return data;
        var err = new Error((data && data.message) || 'failed'); err.userFacing = !!data && data.code === 'P0001'; throw err;
      });
    });
  }
  /* An answer is waiting: the envelope (js/reply.js) comes over the homepage, or waits in the corner of
     other pages. Browsers that never sent a message ask for nothing and load nothing. */
  function Letters() {
    var page = root.getAttribute('data-page');
    if (window.self !== window.top || page === 'contact' || !connected().db || !letterKey()) return;
    var now = null, came = false;
    try { now = JSON.parse(sessionStorage.getItem('bb-letter-now')); came = !!sessionStorage.getItem('bb-letter-came'); } catch (e) {}
    letterCall('my_letters').catch(function () { return []; }).then(function (list) {
      list = (Array.isArray(list) ? list : []).filter(function (l) { return !now || l.id !== now.id; });
      if (now && now.id) list.unshift(now);
      if (!list.length) return;
      ['css/reply.css', 'https://fonts.googleapis.com/css2?family=La+Belle+Aurore&display=swap'].forEach(function (h) {
        var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = asset(h); document.head.appendChild(l);
      });
      ['js/letter-open.js', 'js/reply.js'].forEach(function (src, i) {
        var s = document.createElement('script'); s.src = asset(src); s.async = false;
        if (i) s.onload = function () { window.BB_LETTERS(list, { asset: asset, call: letterCall, popup: page === 'home' && !came }); };
        document.head.appendChild(s);
      });
    });
  }

  function deliver(msg) {
    var cfg = SITE.form || {}, db = SITE.supabase || {};
    var hasDb = connected().db, hasMail = connected().mail;
    function timed(ms) {
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      return { signal: ctrl ? ctrl.signal : undefined, t: setTimeout(function () { if (ctrl) ctrl.abort(); }, ms) };
    }

    /* 1. Private inbox in the admin panel (the record of truth).
          A refusal with a reason (too many messages, duplicate, form closed)
          stops here; if the database is simply unreachable, email still goes. */
    function saveToInbox() {
      if (!hasDb) return Promise.resolve({ stored: false });
      var body = {
        p_name: msg.name, p_email: msg.email, p_subject: msg.subject, p_message: msg.message,
        p_category: msg.category || null, p_page: msg.page, p_hp: null
      };
      var key = letterKey(true);
      function ask(fn) {
        var tm = timed(12000);
        if (fn === 'send_letter') body.p_key = key; else delete body.p_key;
        return fetch(db.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: db.anonKey, Authorization: 'Bearer ' + db.anonKey },
          body: JSON.stringify(body),
          signal: tm.signal
        }).then(function (res) {
          clearTimeout(tm.t);
          if (res.ok) return { stored: true, letters: fn === 'send_letter' };
          if (res.status === 404 && fn === 'send_letter') return ask('submit_contact_message');   // letters are not set up in the database yet
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (data && data.code === 'P0001' && data.message) { var err = new Error(data.message); err.userFacing = true; throw err; }
            return { stored: false };
          });
        }, function () { clearTimeout(tm.t); return { stored: false }; });
      }
      return ask(key ? 'send_letter' : 'submit_contact_message');
    }

    /* 2. Email notification through FormSubmit */
    function sendEmail() {
      if (!hasMail) return Promise.resolve(false);
      var mail = {};
      ['name', 'email', 'subject', 'message'].forEach(function (k) { mail[k] = msg[k]; });
      if (cfg.accessKey) mail.access_key = cfg.accessKey;
      if (cfg.extra) Object.keys(cfg.extra).forEach(function (k) { mail[k] = cfg.extra[k]; });
      mail._subject = (cfg.extra && cfg.extra._subject ? cfg.extra._subject + ': ' : '') + msg.subject;
      mail.page = msg.page;
      var tm = timed(15000);
      return fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(mail),
        signal: tm.signal
      }).then(function (res) {
        clearTimeout(tm.t);
        return res.json().catch(function () { return {}; }).then(function (data) {
          return res.ok && String(data.success) !== 'false' && data.ok !== false;
        });
      }, function () { clearTimeout(tm.t); return false; });
    }

    return saveToInbox().then(function (r) {
      return sendEmail().then(function (mailed) {
        if (!r.stored && !mailed) throw new Error('not delivered');
        return { letters: !!r.letters };                       // true: Bishal can answer on the website
      });
    });
  }

  /* ---------------- ContactForm ---------------- */
  function ContactForm(form) {
    if (!form) return;
    var button = $('#cf-submit', form);
    var labelEl = $('.btn-solid__label', button);
    var status = $('#form-status', form);
    var sending = false;
    var lastSentAt = 0;
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = {
      name: function (v) { return v ? '' : 'Please enter your name.'; },
      email: function (v) {
        if (!v) return 'Please enter your email address.';
        return EMAIL_RE.test(v) ? '' : 'That email address doesn\u2019t look right.';
      },
      subject: function (v) { return v ? '' : (form.elements.subject.tagName === 'SELECT' ? 'Please choose what this is about.' : 'Please add a subject.'); },
      message: function (v) {
        if (!v) return 'Please write a message.';
        var max = +form.elements.message.getAttribute('maxlength') || 5000;
        if (v.length > max) return 'Please keep it under ' + max + ' characters.';
        return v.length < 10 ? 'Could you say a little more? (10 characters minimum)' : '';
      }
    };

    /* Optional character counter: <p data-count-for="cf-message"> */
    var counter = $('[data-count-for]', form);
    if (counter) {
      var msgEl = form.elements.message;
      var max = +msgEl.getAttribute('maxlength') || 5000;
      var updateCount = function () { counter.textContent = msgEl.value.length + ' / ' + max; };
      msgEl.addEventListener('input', updateCount);
      form.addEventListener('reset', function () { setTimeout(updateCount, 0); });
      updateCount();
    }

    /* Optional success panel that replaces the form (Contact page) */
    var successPanel = form.getAttribute('data-success-panel') ? $('#' + form.getAttribute('data-success-panel')) : null;
    if (successPanel) {
      var again = $('[data-send-another]', successPanel);
      if (again) again.addEventListener('click', function () {
        successPanel.hidden = true;
        form.hidden = false;
        setStatus('');
        form.elements.name.focus();
      });
    }

    function field(name) { return form.elements[name]; }
    function check(name) {
      var el = field(name);
      var msg = rules[name](el.value.trim());
      var err = $('#' + el.id + '-err', form);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg;
      return !msg;
    }
    function setStatus(html) { status.innerHTML = html; }

    Object.keys(rules).forEach(function (name) {
      var el = field(name);
      el.addEventListener('blur', function () { if (el.value.trim()) check(name); });
      el.addEventListener('change', function () { if (el.tagName === 'SELECT') check(name); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(name); });
    });

    function setLoading(on) {
      sending = on;
      button.disabled = on;
      button.classList.toggle('is-loading', on);
      button.setAttribute('aria-busy', on ? 'true' : 'false');
      labelEl.textContent = on ? 'Sending\u2026' : 'Send Message';
    }

    var linkedin = (SITE.person && SITE.person.linkedin) || '';
    var email = (SITE.person && SITE.person.email) || '';
    var fallback = email
      ? ' You can also email Bishal directly at <a href="mailto:' + esc(email) + '">' + esc(email) + '</a>.'
      : (isWebUrl(linkedin) ? ' You can reach Bishal directly on <a href="' + esc(linkedin) + '" target="_blank" rel="noopener">LinkedIn</a>.' : '');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;                                   // no double submits
      if (Date.now() - lastSentAt < 8000) {
        setStatus('Your message was just sent. Thanks, there\u2019s no need to send it again.');
        return;
      }
      setStatus('');

      var ok = true, firstBad = null;
      Object.keys(rules).forEach(function (name) {
        if (!check(name)) { ok = false; if (!firstBad) firstBad = field(name); }
      });
      if (!ok) { firstBad.focus(); return; }

      // Spam trap filled → quietly stop.
      if (field('company').value) { form.reset(); return; }

      if (!connected().db && !connected().mail) {
        setStatus('This form isn\u2019t connected to an inbox yet, so your message was <strong>not sent</strong>.' + fallback);
        return;
      }

      var isSelect = field('subject').tagName === 'SELECT';
      var payload = {
        name: field('name').value.trim(),
        email: field('email').value.trim(),
        subject: field('subject').value.trim(),
        message: field('message').value.trim()
      };

      setLoading(true);
      deliver({
        name: payload.name, email: payload.email, subject: payload.subject, message: payload.message,
        category: isSelect ? payload.subject : null, page: form.getAttribute('data-source') || 'Homepage'
      }).then(function (sent) {
        lastSentAt = Date.now();
        form.reset();
        Object.keys(rules).forEach(function (n) { field(n).removeAttribute('aria-invalid'); });
        if (successPanel) {
          form.hidden = true;
          successPanel.hidden = false;
          var heading = $('h3, h2', successPanel);
          if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus(); }
        } else {
          setStatus('Thank you, your message has been sent. ' + (sent && sent.letters ? 'Bishal\u2019s answer will be waiting for you here: open this website again on this device.' : 'Bishal will get back to you soon.'));
        }
      }).catch(function (err) {
        if (err && err.userFacing) setStatus(esc(err.message) + fallback);
        else setStatus('Sorry, your message couldn\u2019t be sent just now. Please try again in a moment.' + fallback);
      }).then(function () {
        setLoading(false);
      });
    });
  }

  /* ---------------- Boot ----------------
     Waits for published CMS content (js/cms.js) when it is on the page;
     cms.js never makes this wait longer than a couple of seconds. */
  function boot() {
  render();
  window.BB = { esc: esc, icon: icon, picture: picture, isWebUrl: isWebUrl, safeHref: safeHref,
                VentureCard: VentureCard, asset: asset, deliver: deliver, connected: connected, reduceMotion: reduceMotion, $: $, $$: $$ };
  (window.BB_PAGES || []).forEach(function (fn) { fn(window.BB); });
  Routes();
  ThemeToggle($$('#theme-toggle, [data-theme-toggle]'));
  Header($('#site-header'));
  MenuOverlay($('#menu-toggle'), $('#menu-overlay'));
  ActiveSection();
  Reveal();
  ContactForm($('#contact-form'));
  BackToTop();
  heroAlign();
  Letters();
  }
  var cmsReady = window.BBCMS && window.BBCMS.ready;
  if (cmsReady && typeof cmsReady.then === 'function') cmsReady.then(boot, boot); else boot();
})();
