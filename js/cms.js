/* ==========================================================================
   Bishal Bhatta — CMS runtime for the public site
   --------------------------------------------------------------------------
   Applies what was published in the admin panel (/admin/) on top of the
   built-in content (js/content*.js and the page HTML). If the database is
   unreachable, the built-in content stays: the site never breaks.

   - Reads ONE public, published-only bundle: rpc/site_bundle (no drafts).
   - Caches it briefly in this browser (never as a backup) so pages render
     without waiting; a fresh copy is fetched in the background.
   - Preview mode (?cms-preview, inside the admin's frame only): content
     comes from the admin window by postMessage, same origin only. Drafts
     never travel through a public endpoint.

   Markup hooks (added to the page HTML):
     data-cms="section.field"         text (data-cms-type: text|lines|paras|inline|seplist)
     data-cms-href="section.field"    link address
     data-cms-img="section.field"     image { src, alt } or a URL
     data-cms-section="key"           show/hide and order (data-cms-fixed keeps its place)
     data-cms-list="section.field"    repeatable markup; first child is the template,
                                      [data-cms-item="name"] fields inside it
   ========================================================================== */
(function () {
  'use strict';

  var SITE = (window.SITE = window.SITE || {});
  var root = document.documentElement;
  var cfg = SITE.supabase || {};
  var PAGE = root.getAttribute('data-page') || '';
  var CACHE_KEY = 'bb-cms-bundle-v1';
  var LOOK_KEY = 'bb-cms-look';
  var FRESH_MS = 60 * 1000;          // a cached copy younger than this renders at once
  var WAIT_MS = 1800;                // otherwise wait at most this long for the network

  var params = (function () { try { return new URLSearchParams(location.search); } catch (e) { return null; } })();
  var inFrame = false;
  try { inFrame = window.parent && window.parent !== window && window.parent.location.origin === location.origin; } catch (e) { inFrame = false; }
  var PREVIEW = !!(params && params.has('cms-preview') && inFrame);

  /* ---------------- helpers ---------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function has(v) { return v !== undefined && v !== null && !(typeof v === 'string' && v === ''); }
  function get(obj, path) {
    return String(path).split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var keys = String(path).split('.'), o = obj;
    for (var i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {};
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = val;
  }
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  /* Built-in "Where I Contribute" records: a saved list or a project without a
     logo, profile page or anchor borrows it from the same organisation here. */
  var BUILTIN_PROJECTS = clone(SITE.projects) || [];
  function withBuiltin(p) {
    if (!p || typeof p !== 'object') return p;
    var key = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
    var b = BUILTIN_PROJECTS.filter(function (x) {
      return (p.slug && x.slug === p.slug) || (p.id && x.id === p.id) || (key(x.name) && key(x.name) === key(p.name));
    })[0];
    if (b) {
      ['id', 'slug'].forEach(function (k) { if (!has(p[k]) && has(b[k])) p[k] = b[k]; });
      // only borrow the built-in logo files when the admin has not set a different logo
      if (!has(p.logo) || p.logo === b.logo) ['logo', 'logoDark', 'logoW', 'logoH', 'logoBg'].forEach(function (k) { if (!has(p[k]) && has(b[k])) p[k] = b[k]; });
    }
    if (!has(p.id) && has(p.slug)) p.id = p.slug;
    return p;
  }
  var BASE = root.getAttribute('data-base') || '';
  function assetUrl(src) {
    if (!src) return '';
    if (/^(https?:)?\/\//i.test(src) || /^data:image\//i.test(src)) return src;
    return BASE + String(src).replace(/^\//, '');
  }
  function safeHref(u) {
    u = String(u || '').trim();
    if (!u) return null;
    if (/^(https?:\/\/|mailto:|tel:|#)/i.test(u)) return u;
    if (/^[a-z0-9._\/-]+(\?[\w=&%.-]*)?(#[\w-]*)?$/i.test(u) && u.indexOf('..') < 0) return BASE + u.replace(/^\//, '');
    return null;
  }
  function inlineMarkup(text) {
    // *emphasis* and line breaks only; everything else is escaped
    return String(text).split(/\n/).map(function (line) {
      return '<span>' + esc(line).replace(/\*([^*]+)\*/g, '<em>$1</em>') + '</span>';
    }).join(' ');
  }

  /* ---------------- reading the built-in content (for the editor) ---------------- */
  function readField(el) {
    var type = el.getAttribute('data-cms-type') || 'text';
    if (type === 'paras') return Array.prototype.map.call(el.querySelectorAll('p'), function (p) { return p.textContent.trim(); }).join('\n\n');
    if (type === 'lines') return el.innerHTML.split(/<br\s*\/?>/i).map(function (h) { var d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim(); }).join('\n');
    if (type === 'seplist') {
      if (el.hasAttribute('data-cms-plain')) {
        // "One <i></i> Two <i></i> Three": the text between the separators
        var parts = [''];
        Array.prototype.forEach.call(el.childNodes, function (n) { if (n.nodeName === 'I') parts.push(''); else parts[parts.length - 1] += n.textContent; });
        return parts.map(function (x) { return x.trim(); }).filter(Boolean).join(' | ');
      }
      return Array.prototype.map.call(el.querySelectorAll('span'), function (s) { return s.textContent.trim(); }).join(' | ');
    }
    if (type === 'inline') {
      var spans = el.querySelectorAll(':scope > span');
      var parts = spans.length ? Array.prototype.slice.call(spans) : [el];
      return parts.map(function (p) {
        var c = p.cloneNode(true);
        Array.prototype.forEach.call(c.querySelectorAll('em'), function (em) { em.replaceWith('*' + em.textContent + '*'); });
        return c.textContent.replace(/\u00a0/g, ' ').trim();
      }).join('\n');
    }
    return el.textContent.replace(/\s+/g, ' ').trim();
  }
  function writeField(el, val) {
    var type = el.getAttribute('data-cms-type') || 'text';
    var s = String(val);
    if (type === 'paras') el.innerHTML = s.split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join('');
    else if (type === 'lines') el.innerHTML = s.split('\n').map(esc).join('<br>');
    else if (type === 'seplist' && el.hasAttribute('data-cms-plain')) el.innerHTML = s.split('|').map(function (x) { return esc(x.trim()); }).join(' <i aria-hidden="true"></i> ');
    else if (type === 'seplist') el.innerHTML = s.split('|').map(function (x) { return '<span>' + esc(x.trim()) + '</span>'; }).join('<i aria-hidden="true"></i>');
    else if (type === 'inline') el.innerHTML = inlineMarkup(s);
    else el.textContent = s;
  }
  function readImg(el) {
    var img = el.tagName === 'IMG' ? el : el.querySelector('img');
    if (!img) return null;
    var src = img.getAttribute('src') || '';
    return { src: src.indexOf(BASE) === 0 && BASE ? src.slice(BASE.length) : src, alt: img.getAttribute('alt') || '' };
  }
  function writeImg(el, val) {
    var img = el.tagName === 'IMG' ? el : el.querySelector('img');
    if (!img) return;
    var v = typeof val === 'string' ? { src: val } : val;
    if (!v || !v.src) return;
    var pic = img.closest('picture');
    if (pic) Array.prototype.forEach.call(pic.querySelectorAll('source'), function (s) { s.remove(); });
    img.removeAttribute('srcset');
    img.src = assetUrl(v.src);
    if (has(v.alt)) img.alt = v.alt;
    if (v.position) img.style.objectPosition = v.position;
  }
  function readList(el) {
    var skip = +(el.getAttribute('data-cms-list-skip') || 0);
    return Array.prototype.slice.call(el.children, skip).map(function (item) {
      var o = {};
      var fields = item.matches('[data-cms-item]') ? [item] : [];
      fields = fields.concat(Array.prototype.slice.call(item.querySelectorAll('[data-cms-item]')));
      fields.forEach(function (f) { o[f.getAttribute('data-cms-item')] = readField(f); });
      return o;
    });
  }
  function writeList(el, items) {
    if (!Array.isArray(items)) return;
    var skip = +(el.getAttribute('data-cms-list-skip') || 0);
    var tpl = el._cmsTpl || (el._cmsTpl = el.children[skip] ? el.children[skip].cloneNode(true) : null);
    if (!tpl) return;
    while (el.children.length > skip) el.removeChild(el.lastElementChild);
    items.forEach(function (it, i) {
      var node = tpl.cloneNode(true);
      var fields = node.matches('[data-cms-item]') ? [node] : [];
      fields = fields.concat(Array.prototype.slice.call(node.querySelectorAll('[data-cms-item]')));
      fields.forEach(function (f) {
        var v = it[f.getAttribute('data-cms-item')];
        writeField(f, v == null ? '' : v);
        if (f.tagName === 'OPTION') f.value = v == null ? '' : v;
      });
      Array.prototype.forEach.call(node.querySelectorAll('[data-cms-n]'), function (n) { n.textContent = String(i + 1).padStart(2, '0'); });
      el.appendChild(node);
    });
  }

  /* Snapshot of what the page shows before any CMS change: the editor uses it
     as the starting value of every field, so nothing is typed twice. */
  function collectDefaults() {
    var out = { fields: {}, images: {}, links: {}, lists: {}, sections: [] };
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms]'), function (el) { out.fields[el.getAttribute('data-cms')] = readField(el); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-img]'), function (el) { out.images[el.getAttribute('data-cms-img')] = readImg(el); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-href]'), function (el) {
      var h = el.getAttribute('href') || '';
      out.links[el.getAttribute('data-cms-href')] = BASE && h.indexOf(BASE) === 0 ? h.slice(BASE.length) : h;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-list]'), function (el) { out.lists[el.getAttribute('data-cms-list')] = readList(el); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-section]'), function (el) { out.sections.push(el.getAttribute('data-cms-section')); });
    return out;
  }

  /* ---------------- appearance ---------------- */
  var PALETTES = {
    dark: {
      charcoal: null,
      black: { bg: '#0A0A0A', bg2: '#111111', bg3: '#1A1A1A', ink: '#FFFFFF', ink2: '#B8B8B8', muted: '#8A8A8A', line: '#303030', lineStrong: '#4A4A4A' },
      graphite: { bg: '#222222', bg2: '#2A2A2A', bg3: '#333333', ink: '#EFEDE9', ink2: '#BAB8B3', muted: '#93918C', line: '#3B3B3B', lineStrong: '#555555' }
    },
    light: {
      warm: null,
      paper: { bg: '#FFFFFF', bg2: '#F5F5F3', bg3: '#EBEBE8', ink: '#111111', ink2: '#4F4F4F', muted: '#6E6E6E', line: '#E2E2DF', lineStrong: '#C4C4C0' },
      stone: { bg: '#F3F1EC', bg2: '#EAE7E0', bg3: '#DEDAD1', ink: '#1A1A1A', ink2: '#504E4A', muted: '#6B6964', line: '#D6D2C9', lineStrong: '#B5B0A6' }
    }
  };
  var FONTS = {
    sans: {
      manrope: null,
      inter: { family: '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif', q: 'Inter:wght@300;400;500;600;700;800' },
      'dm-sans': { family: '"DM Sans", "Helvetica Neue", Helvetica, Arial, sans-serif', q: 'DM+Sans:wght@300;400;500;600;700;800' },
      helvetica: { family: '"Helvetica Neue", Helvetica, Arial, sans-serif', q: null }
    },
    serif: {
      cormorant: null,
      playfair: { family: '"Playfair Display", Georgia, serif', q: 'Playfair+Display:ital,wght@1,400;1,500' },
      'dm-serif': { family: '"DM Serif Display", Georgia, serif', q: 'DM+Serif+Display:ital@1' }
    }
  };
  function palette(theme, p) {
    if (!p) return '';
    return ':root[data-theme="' + theme + '"]{--bg:' + p.bg + ';--bg-2:' + p.bg2 + ';--bg-3:' + p.bg3 + ';--ink:' + p.ink + ';--ink-2:' + p.ink2 +
      ';--muted:' + p.muted + ';--line:' + p.line + ';--line-strong:' + p.lineStrong + ';--solid-bg:' + p.ink + ';--solid-ink:' + p.bg + '}';
  }
  function buildLook(a) {
    a = a || {};
    var css = '';
    css += palette('dark', PALETTES.dark[a.palette_dark]);
    css += palette('light', PALETTES.light[a.palette_light]);
    var sans = FONTS.sans[a.font_sans], serif = FONTS.serif[a.font_serif];
    if (sans) css += ':root{--font-sans:' + sans.family + '}';
    if (serif) css += ':root{--font-serif:' + serif.family + '}';
    var width = { narrow: '1200px', wide: '1440px' }[a.width];
    if (width) css += ':root{--max:' + width + '}';
    var space = { compact: 'clamp(80px, 9vw, 132px)', spacious: 'clamp(120px, 14vw, 208px)' }[a.spacing];
    if (space) css += ':root{--section-y:' + space + '}';
    var radius = { sharp: '0px', soft: '6px' }[a.radius];
    if (radius) css += ':root{--radius:' + radius + '}';
    if (a.images === 'mono') css += ':root,:root[data-theme]{--img-filter:grayscale(1) contrast(1.03)}';
    if (a.nav === 'solid') css += '.site-header{background:var(--bg);border-bottom-color:var(--line)}';
    var only = a.themes === 'dark' || a.themes === 'light' ? a.themes : null;
    if (only) css += '.theme-toggle{display:none!important}';
    var qs = [sans && sans.q, serif && serif.q].filter(Boolean);
    return {
      css: css,
      font: qs.length ? 'https://fonts.googleapis.com/css2?family=' + qs.join('&family=') + '&display=swap' : null,
      def: a.theme_default === 'dark' || a.theme_default === 'light' ? a.theme_default : null,
      only: only
    };
  }
  function applyLook(a, persist) {
    var look = buildLook(a);
    var style = document.getElementById('cms-look');
    if (!style) { style = document.createElement('style'); style.id = 'cms-look'; document.head.appendChild(style); }
    style.textContent = look.css;
    var link = document.getElementById('cms-font');
    if (look.font) {
      if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.id = 'cms-font'; document.head.appendChild(link); }
      if (link.getAttribute('href') !== look.font) link.href = look.font;
    } else if (link) link.remove();
    var saved = null;
    try { saved = localStorage.getItem('bb-theme'); } catch (e) {}
    var want = look.only || ((saved === 'light' || saved === 'dark') ? null : look.def);
    if (want && root.getAttribute('data-theme') !== want) root.setAttribute('data-theme', want);
    if (persist) { try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch (e) {} }
  }

  /* ---------------- projects (Work and case studies) ---------------- */
  var STATUS_LABEL = { ongoing: 'Ongoing', completed: 'Completed', in_development: 'In development', archived: 'Archived' };
  function mapProject(p) {
    var c = p.content || {};
    return {
      slug: p.slug, name: p.title, legalName: p.legal_name || null,
      wordmark: p.wordmark || p.title, wordmarkLight: p.wordmark_light || null,
      category: p.category || [], role: p.role || null, previousRole: p.previous_role || null,
      relationship: p.relationship || null, status: STATUS_LABEL[p.project_status] || null,
      headline: p.headline || null, summary: p.description || '', involvement: p.contribution || p.description || '',
      overview: p.full_description || null,
      url: p.website || null, urlLabel: p.website_label || (p.website ? p.website.replace(/^https?:\/\//, '').replace(/\/$/, '') : null),
      plate: p.plate || 'a', logo: p.logo || null,
      image: p.cover_image ? { src: p.cover_image, alt: p.cover_alt || p.title } : null,
      dates: { start: p.start_date || null, end: p.end_date || null },
      featured: p.featured !== false,
      context: c.context || [], challenge: c.challenge || [], approach: c.approach || [],
      contribution: c.contribution || {}, journey: c.journey || [], outcomes: c.outcomes || [],
      gallery: c.gallery || [], links: c.links || [], hidden: c.hidden || []
    };
  }
  function articleUrl(slug) {
    var tpl = (SITE.routes || {}).article || 'writing/article/?a={slug}';
    return tpl.replace('{slug}', encodeURIComponent(slug));
  }
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return null; }
  }

  /* ---------------- applying a bundle ---------------- */
  var defaults = null;
  var applied = null;
  function sectionMap(page) {
    var m = {};
    ((page && page.sections) || []).forEach(function (s) { if (s && s.key) m[s.key] = s; });
    return m;
  }

  function applyProfile(p) {
    if (!p) return;
    var person = (SITE.person = SITE.person || {});
    var oldEmail = person.email, oldLinked = person.linkedin;
    if (has(p.full_name)) person.name = p.full_name;
    if (has(p.public_email)) person.email = p.public_email;
    if (has(p.location)) person.location = p.location;
    var socials = Array.isArray(p.social_links) ? p.social_links.filter(function (s) { return s && s.url && s.visible !== false && /^https:\/\//i.test(s.url); }) : [];
    var li = socials.filter(function (s) { return /linkedin/i.test(s.label || s.url); })[0];
    if (li) { person.linkedin = li.url; person.linkedinLabel = li.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); }
    if (SITE.writing && SITE.writing.author) {
      if (has(p.full_name)) SITE.writing.author.name = p.full_name;
      if (has(p.headline)) SITE.writing.author.line = p.headline;
      if (has(p.profile_image)) SITE.writing.author.avatar = p.profile_image;
    }
    // swap the old address everywhere it is written in the page (links, copy buttons, text)
    function swap(oldV, newV) {
      if (!oldV || !newV || oldV === newV) return;
      Array.prototype.forEach.call(document.querySelectorAll('a[href], [data-copy-text]'), function (el) {
        ['href', 'data-copy-text'].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (v && v.indexOf(oldV) > -1) el.setAttribute(attr, v.split(oldV).join(newV));
        });
      });
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var n; while ((n = walker.nextNode())) { if (n.nodeValue.indexOf(oldV) > -1) n.nodeValue = n.nodeValue.split(oldV).join(newV); }
    }
    swap(oldEmail, person.email);
    if (li) swap(oldLinked, person.linkedin);
    if (oldLinked && li) swap(oldLinked.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), person.linkedinLabel);

    // footer social icons: the admin list replaces the built-in one (order, visibility, platform)
    if (Array.isArray(p.social_links)) {
      SITE.social = p.social_links.filter(function (s) { return s && has(s.url) && /^https:\/\//i.test(s.url); }).map(function (s) {
        return { platform: s.platform || null, label: s.label || '', url: s.url, visible: s.visible !== false };
      });
      if (typeof window.BB_SOCIALS === 'function') window.BB_SOCIALS();
    }
  }

  function applySettings(st) {
    st = st || {};
    var g = st.general || {};
    if (has(g.copyright)) Array.prototype.forEach.call(document.querySelectorAll('.site-footer__copy'), function (el) { el.textContent = g.copyright; });
    var contact = st.contact || {};
    if (has(contact.recipient_email) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.recipient_email)) {
      SITE.form = SITE.form || {};
      SITE.form.endpoint = 'https://formsubmit.co/ajax/' + encodeURIComponent(contact.recipient_email);
    }
    if (contact.email_notifications === false && SITE.form) SITE.form.notify = false;
    SITE.formClosed = contact.form_enabled === false;
    SITE.formClosedNote = has(contact.closed_message) ? contact.closed_message : null;   // read by js/letter.js
    if (SITE.formClosed) {
      Array.prototype.forEach.call(document.querySelectorAll('#contact-form'), function (form) {
        var note = document.createElement('p');
        note.className = 'form-status';
        note.textContent = has(contact.closed_message) ? contact.closed_message
          : 'The contact form is closed at the moment. Please use the email address on this page instead.';
        form.replaceWith(note);
      });
    }
  }

  function applySeo(st, page) {
    var seo = (st && st.seo) || {}, gen = (st && st.general) || {};
    var title = (page && page.seo_title) || (PAGE === 'home' ? (seo.default_title || gen.site_title) : null);
    var desc = (page && page.seo_description) || (PAGE === 'home' ? (seo.default_description || gen.site_description) : null);
    var image = (page && page.seo_image) || seo.default_image;
    function meta(sel, val) { var m = document.querySelector(sel); if (m && val) m.setAttribute('content', val); }
    if (title && PAGE !== 'article' && PAGE !== 'note') {
      document.title = title;
      meta('meta[property="og:title"]', title); meta('meta[name="twitter:title"]', title);
    }
    if (desc && PAGE !== 'article' && PAGE !== 'note') {
      meta('meta[name="description"]', desc); meta('meta[property="og:description"]', desc); meta('meta[name="twitter:description"]', desc);
    }
    if (image && /^https:\/\//.test(image)) { meta('meta[property="og:image"]', image); meta('meta[name="twitter:image"]', image); }
  }

  function applyPage(page) {
    var map = sectionMap(page);
    var keys = Object.keys(map);
    // 1. lists that live in SITE (rendered later by the page scripts)
    keys.forEach(function (k) {
      var lists = (map[k].content || {}).$site;
      if (lists && typeof lists === 'object') Object.keys(lists).forEach(function (path) {
        if (/^[a-zA-Z][\w.]*$/.test(path) && (Array.isArray(lists[path]) || typeof lists[path] === 'string')) setPath(SITE, path, clone(lists[path]));
      });
    });
    // 2. text, links, images and markup lists in the page itself
    function val(key) {
      var i = key.indexOf('.'); if (i < 0) return undefined;
      var s = map[key.slice(0, i)];
      return s && s.content ? s.content[key.slice(i + 1)] : undefined;
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms]'), function (el) {
      var key = el.getAttribute('data-cms'), v = val(key);
      if (has(v)) writeField(el, v);
      else if (defaults && defaults.fields[key] !== undefined && applied) writeField(el, defaults.fields[key]);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-href]'), function (el) {
      var key = el.getAttribute('data-cms-href'), v = val(key), h = has(v) ? safeHref(v) : null;
      if (h) el.setAttribute('href', h);
      else if (defaults && applied && defaults.links[key] !== undefined) el.setAttribute('href', safeHref(defaults.links[key]) || defaults.links[key]);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-img]'), function (el) {
      var key = el.getAttribute('data-cms-img'), v = val(key);
      if (v && (v.src || typeof v === 'string')) writeImg(el, v);
      else if (defaults && applied && defaults.images[key]) writeImg(el, defaults.images[key]);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-cms-list]'), function (el) {
      var key = el.getAttribute('data-cms-list'), v = val(key);
      if (Array.isArray(v)) writeList(el, v);
      else if (defaults && applied && defaults.lists[key]) writeList(el, defaults.lists[key]);
    });
    // 3. section settings: image focus, visibility, order
    keys.forEach(function (k) {
      var set = map[k].settings || {};
      if (set.image_position) Array.prototype.forEach.call(document.querySelectorAll('[data-cms-section="' + k + '"] [data-cms-img] img, [data-cms-section="' + k + '"] img[data-cms-img]'), function (img) {
        img.style.objectPosition = set.image_position;
      });
    });
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-cms-section]'));
    sections.forEach(function (el) {
      var s = map[el.getAttribute('data-cms-section')];
      var hidden = s && s.visible === false && !el.hasAttribute('data-cms-fixed');
      el.hidden = !!hidden;
      if (el.id) Array.prototype.forEach.call(document.querySelectorAll('.subnav a[href="#' + el.id + '"]'), function (a) {
        a.parentElement.hidden = !!hidden;
      });
    });
    var parents = [];
    sections.forEach(function (el) { if (parents.indexOf(el.parentElement) < 0) parents.push(el.parentElement); });
    parents.forEach(function (parent) {
      var movable = sections.filter(function (el) { return el.parentElement === parent && !el.hasAttribute('data-cms-fixed'); });
      if (movable.length < 2) return;
      var anchor = movable[movable.length - 1].nextSibling;
      var natural = movable.slice();
      movable.sort(function (a, b) {
        var sa = map[a.getAttribute('data-cms-section')], sb = map[b.getAttribute('data-cms-section')];
        var oa = sa && sa.order != null ? +sa.order : natural.indexOf(a) * 10;
        var ob = sb && sb.order != null ? +sb.order : natural.indexOf(b) * 10;
        return oa - ob || natural.indexOf(a) - natural.indexOf(b);
      });
      movable.forEach(function (el) { parent.insertBefore(el, anchor); });
    });
    return map;
  }

  function applyPageRules(bundle, map) {
    // Homepage: "Where I contribute" and "Thoughts & Perspectives" can follow the database
    if (PAGE === 'home') {
      var work = map.work && map.work.settings || {};
      if (work.source === 'projects' && (bundle.projects || []).length) {
        var routes = SITE.routes || {};
        SITE.projects = bundle.projects.filter(function (p) {
          return p.featured !== false && !(p.content && p.content.home_hidden === true);
        }).map(function (p) {
          var c = p.content || {};
          return {
            slug: p.slug, name: p.title, wordmark: p.wordmark || null, wordmarkLight: p.wordmark_light || null, logo: p.logo || null,
            logoDark: c.logo_dark || null, logoBg: c.logo_bg || '',
            role: p.role || p.relationship || '', category: (p.category || []).join(' | '),
            descriptor: c.home_descriptor || '', text: c.home_text || p.description || '',
            url: (routes.project || 'work/{slug}/').replace('{slug}', p.slug), internal: true
          };
        });
      }
      if (Array.isArray(SITE.projects)) SITE.projects = SITE.projects.map(withBuiltin);
      var wr = map.writing && map.writing.settings || {};
      if (wr.source === 'latest' && (bundle.latest_articles || []).length) {
        var list = bundle.latest_articles.slice();
        // featured first (primary, then the order chosen in Writing › Featured), then newest
        list.sort(function (a, b) {
          return (b.featured === true) - (a.featured === true) || (b.featured_primary === true) - (a.featured_primary === true) ||
            ((a.featured_order == null ? 999 : a.featured_order) - (b.featured_order == null ? 999 : b.featured_order)) ||
            (Date.parse(b.published_at) - Date.parse(a.published_at));
        });
        SITE.articles = list.slice(0, 3).map(function (a) {
          return {
            category: a.category || 'Writing', title: a.title, text: a.excerpt || a.subtitle || '',
            image: a.cover_image || null, alt: a.cover_alt || '', url: articleUrl(a.slug), internal: true,
            date: fmtDate(a.published_at), readTime: (a.reading_time || Math.max(1, Math.round((a.length || 0) / 1100))) + ' min read'
          };
        });
      }
    }
  }

  /* Bishal co-founded OFFSCRIPT with Vivaan Bhatt. Older published entries still say "Founder". */
  function coFounder(bundle) {
    function fix(v) { return typeof v === 'string' ? v.replace(/(^|\u00b7 )Founder$/, '$1Co-Founder') : v; }
    function each(list) {
      (Array.isArray(list) ? list : []).forEach(function (p) {
        if (!p || p.slug !== 'offscript') return;
        p.role = fix(p.role);
        var now = ((p.content || {}).contribution || {}).current;
        if (now) now.label = fix(now.label);
      });
    }
    each(bundle.projects);
    (((bundle.pages || {}).home || {}).sections || []).forEach(function (s) { each((((s || {}).content || {}).$site || {}).projects); });
  }

  function apply(bundle, opts) {
    opts = opts || {};
    if (!bundle || typeof bundle !== 'object') return;
    coFounder(bundle);
    var st = bundle.settings || {};
    applyLook(st.appearance, !PREVIEW && opts.persist);
    applyProfile(bundle.profile);
    applySettings(st);
    var page = (bundle.pages || {})[PAGE];
    var map = applyPage(page);
    if ((bundle.projects || []).length) {
      SITE.work = SITE.work || {};
      SITE.work.projects = bundle.projects.map(mapProject);
    }
    applyPageRules(bundle, map);
    applySeo(st, page);
    if (page && page.status === 'hidden' && PAGE !== 'home') hidePage();
    Array.prototype.forEach.call(document.querySelectorAll('a[data-route]'), function (a) {
      var p = (bundle.pages || {})[a.getAttribute('data-route')];
      if (p && p.status === 'hidden') { var li = a.closest('li'); (li || a).hidden = true; }
    });
    if (PREVIEW && bundle.preview_writing && SITE.writing) previewWriting = bundle.preview_writing;
    applied = bundle;
  }

  function hidePage() {
    var main = document.getElementById('main');
    if (!main) return;
    main.innerHTML = '<section class="section"><div class="container"><p class="eyebrow">Not available</p>' +
      '<h1 class="section-title">This page isn\u2019t available right now.</h1>' +
      '<p class="section-lead">Please visit the <a href="' + esc(BASE || './') + '">homepage</a>.</p></div></section>';
    var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
  }

  /* ---------------- maintenance mode ---------------- */
  function ownerToken() {
    try {
      var ref = (cfg.url || '').replace(/^https:\/\//, '').split('.')[0];
      var raw = localStorage.getItem('sb-' + ref + '-auth-token');
      var s = raw ? JSON.parse(raw) : null;
      return s && s.access_token ? s.access_token : null;
    } catch (e) { return null; }
  }
  function maintenance(av) {
    var token = ownerToken();
    var check = token ? rpc('is_owner', {}, token).catch(function () { return false; }) : Promise.resolve(false);
    return check.then(function (isOwner) {
      if (isOwner === true) {
        var bar = document.createElement('p');
        bar.className = 'cms-banner';
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:999;margin:0;padding:10px 16px;background:var(--solid-bg);color:var(--solid-ink);font:600 13px/1.4 var(--font-sans);text-align:center';
        bar.textContent = 'Maintenance mode is on. Visitors see the maintenance page; you see the site because you are signed in as the owner.';
        document.body.appendChild(bar);
        return true;
      }
      document.title = 'Back soon \u2014 ' + ((SITE.person || {}).name || 'Bishal Bhatta');
      var main = document.getElementById('main');
      var html = '<section class="closing" style="min-height:70vh;display:grid;align-items:center"><div class="container closing__inner">' +
        '<p class="eyebrow closing__eyebrow">Back soon</p><h1 class="closing__title"><span class="closing__headline">NOT DONE YET.</span>' +
        '<span class="closing__sub">Not even close\u2026</span></h1>' +
        '<p class="closing__lead">' + esc(av.message || 'The website is being updated. Please check back shortly.') + '</p></div></section>';
      if (main) main.innerHTML = html; else document.body.innerHTML = html;
      root.classList.add('cms-maintenance');
      var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
      return false;
    });
  }

  /* ---------------- network ---------------- */
  function rpc(fn, args, token) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
    return fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey, Authorization: 'Bearer ' + (token || cfg.anonKey) },
      body: JSON.stringify(args || {}),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error('rpc ' + r.status);
      return r.json();
    });
  }
  function readCache() {
    try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); return c && c.bundle ? c : null; } catch (e) { return null; }
  }
  function writeCache(bundle) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), bundle: bundle })); } catch (e) {}
  }

  var previewWriting = null;
  var resolveReady;
  var ready = new Promise(function (r) { resolveReady = r; });
  var started = false;
  function start(bundle, persist) {
    if (started) return;
    started = true;
    defaults = defaults || collectDefaults();
    try { apply(bundle, { persist: persist }); } catch (e) { if (window.console) console.warn('CMS content could not be applied', e); }
    var av = bundle && bundle.settings && bundle.settings.availability;
    if (av && av.maintenance === true && !PREVIEW) {
      maintenance(av).then(function (go) { if (go) resolveReady(bundle); });
      return;
    }
    resolveReady(bundle);
  }

  window.BBCMS = {
    ready: ready,
    preview: PREVIEW,
    page: PAGE,
    bundle: function () { return applied; },
    defaults: function () { return defaults; },
    mapProject: mapProject,
    buildLook: buildLook,
    /* writing-supabase.js calls this after loading published articles, so the
       admin can preview an unpublished article on the real article page */
    previewNote: function (slug) {
      var n = PREVIEW && previewWriting && previewWriting.note;
      return n && n.slug === slug ? n : null;
    },
    previewWriting: function (W) {
      if (!PREVIEW || !previewWriting || !W) return;
      var a = previewWriting.article;
      if (a) {
        W.articles = (W.articles || []).filter(function (x) { return x.slug !== a.slug && x.id !== a.id; });
        W.articles.unshift(a);
      }
    }
  };

  /* ---------------- boot ---------------- */
  if (PREVIEW) {
    defaults = collectDefaults();
    var parentWin = window.parent;
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || e.source !== parentWin || !e.data || typeof e.data !== 'object') return;
      var d = e.data;
      if (d.type === 'cms:data') {
        if (!started) start(d.bundle, false);
        else {
          // Live update without reloading: fields, images, lists in the markup,
          // visibility and order change in place. The editor reloads the frame
          // only for content the page scripts render (lists from SITE).
          try { apply(d.bundle, {}); } catch (err) { if (window.console) console.warn(err); }
          parentWin.postMessage({ type: 'cms:applied' }, location.origin);
        }
      } else if (d.type === 'cms:scroll' && typeof d.y === 'number') {
        window.scrollTo(0, d.y);
      } else if (d.type === 'cms:focus' && typeof d.section === 'string') {
        var el = document.querySelector('[data-cms-section="' + d.section.replace(/[^a-z0-9-]/g, '') + '"]');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    window.addEventListener('scroll', function () {
      clearTimeout(window.__cmsScrollT);
      window.__cmsScrollT = setTimeout(function () { parentWin.postMessage({ type: 'cms:scrolled', y: window.scrollY }, location.origin); }, 120);
    }, { passive: true });
    root.classList.add('cms-preview');
    var badge = document.createElement('p');
    badge.textContent = 'Preview';
    badge.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:9999;margin:0;padding:4px 10px;border:1px solid var(--line-strong);background:var(--bg);color:var(--ink);font:700 11px/1.6 var(--font-sans);letter-spacing:.12em;text-transform:uppercase;pointer-events:none';
    document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(badge); });
    if (document.body) document.body.appendChild(badge);
    parentWin.postMessage({ type: 'cms:ready', page: PAGE, defaults: defaults, site: clone(SITE), path: location.pathname + location.search }, location.origin);
    // Never hang if the editor does not answer
    setTimeout(function () { start(null, false); }, 6000);
  } else if (cfg.url && cfg.anonKey && window.fetch) {
    var cached = readCache();
    var fresh = cached && Date.now() - cached.at < FRESH_MS;
    if (fresh) start(cached.bundle, true);
    var timer = fresh ? null : setTimeout(function () { start(cached ? cached.bundle : null, true); }, WAIT_MS);
    rpc('site_bundle').then(function (b) {
      if (!b || typeof b !== 'object' || !b.v) throw new Error('bundle');
      var changed = !cached || cached.bundle.version !== b.version;
      writeCache(b);
      if (!started) { clearTimeout(timer); start(b, true); }
      else if (changed) {
        // The page was drawn from an older copy: update what can change in place,
        // the rest is current from the next page view.
        try { applyLook((b.settings || {}).appearance, true); } catch (e) {}
      }
    }).catch(function () {
      if (!started) { clearTimeout(timer); start(cached ? cached.bundle : null, false); }
    });
  } else {
    start(null, false);
  }
})();
