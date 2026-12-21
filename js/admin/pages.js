/* ==========================================================================
   Admin · Pages & Sections and the hybrid visual editor
   Left: structured fields for the page's predefined sections.
   Right: the real public page in a frame (?cms-preview), fed the working
   copy by postMessage. Text, images, links, visibility and order update in
   place; lists rendered by the page scripts reload the frame and keep the
   scroll position. Drafts live in public.drafts (owner-only) and reach the
   public site only through publish_page().
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;
  var SCHEMA = window.CMS_SCHEMA;

  /* ---------------- preview frame ---------------- */
  var DEVICES = { desktop: 1366, tablet: 834, mobile: 390 };
  A.Preview = function (host, o) {
    var device = 'desktop', y = 0, ready = false, defaults = null;
    host.innerHTML =
      '<div class="a-preview-bar">' +
        '<div class="a-seg" role="group" aria-label="Preview size">' +
          '<button type="button" data-dev="desktop" aria-pressed="true">' + A.icon('desktop') + '<span>Desktop</span></button>' +
          '<button type="button" data-dev="tablet" aria-pressed="false">' + A.icon('tablet') + '<span>Tablet</span></button>' +
          '<button type="button" data-dev="mobile" aria-pressed="false">' + A.icon('phone') + '<span>Mobile</span></button>' +
        '</div><span class="a-preview-bar__url" data-url></span>' +
        '<button type="button" class="a-btn a-btn--ghost a-btn--sm" data-reload title="Reload preview">Reload</button>' +
      '</div>' +
      '<div class="a-stage" data-stage><iframe class="a-stage__frame" title="Live preview" data-frame></iframe><p class="a-stage__loading" data-loading>Loading preview\u2026</p></div>';
    var frame = A.$('[data-frame]', host), stage = A.$('[data-stage]', host), loading = A.$('[data-loading]', host);
    var path = o.path;
    function src() { return A.siteUrl(path) + (path.indexOf('?') > -1 ? '&' : '?') + 'cms-preview=1'; }
    function fit() {
      var w = DEVICES[device], sw = stage.clientWidth - (device === 'desktop' ? 0 : 32), sh = stage.clientHeight;
      var k = Math.min(1, sw / w);
      frame.style.width = w + 'px';
      frame.style.height = Math.ceil(sh / k) + 'px';
      frame.style.transform = 'scale(' + k + ')';
      frame.style.top = device === 'desktop' ? '0' : '16px';
    }
    function post(msg) { if (frame.contentWindow) frame.contentWindow.postMessage(msg, location.origin); }
    function send() { post({ type: 'cms:data', bundle: o.getBundle() }); }
    function onMessage(e) {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
      var d = e.data;
      if (d.type === 'cms:ready') {
        ready = true;
        if (!defaults) { defaults = { fields: d.defaults.fields, images: d.defaults.images, links: d.defaults.links, lists: d.defaults.lists, site: d.site }; if (o.onDefaults) o.onDefaults(defaults); }
        send();
        if (y) setTimeout(function () { post({ type: 'cms:scroll', y: y }); }, 350);
        loading.hidden = true;
      } else if (d.type === 'cms:scrolled') y = d.y;
    }
    window.addEventListener('message', onMessage);
    A.$('.a-seg', host).addEventListener('click', function (e) {
      var b = e.target.closest('[data-dev]'); if (!b) return;
      device = b.getAttribute('data-dev');
      A.$$('[data-dev]', host).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      fit();
    });
    A.$('[data-reload]', host).addEventListener('click', function () { reload(); });
    var ro = 'ResizeObserver' in window ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(stage); else window.addEventListener('resize', fit);
    function reload() { ready = false; loading.hidden = false; frame.src = src(); }
    function navigate(p) { path = p; A.$('[data-url]', host).textContent = A.siteUrl(p); reload(); }
    A.$('[data-url]', host).textContent = A.siteUrl(path);
    frame.src = src();
    fit();
    var live = A.debounce(function () { if (ready) send(); }, 180);
    var hard = A.debounce(reload, 700);
    return {
      update: function (kind) { if (kind === 'reload') hard(); else live(); },
      focus: function (section) { post({ type: 'cms:focus', section: section }); },
      navigate: navigate,
      destroy: function () { window.removeEventListener('message', onMessage); if (ro) ro.disconnect(); }
    };
  };

  /* ---------------- page list ---------------- */
  function listPages(el) {
    A.crumbs([['Pages & Sections']]);
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">Pages & Sections</h1><p class="a-lead">Edit the text, images, links, visibility and order of each page\u2019s sections, with a live preview. Changes stay private until you publish them.</p></div></div><div data-body><p class="a-muted">Loading\u2026</p></div>';
    Promise.all([
      A.db.from('pages').select('page_key, title, status, updated_at'),
      A.db.from('drafts').select('entity_key, updated_at').eq('entity_type', 'page')
    ]).then(function (r) {
      A.ok(r[0]); A.ok(r[1]);
      var rows = {}; r[0].data.forEach(function (p) { rows[p.page_key] = p; });
      var drafts = {}; r[1].data.forEach(function (d) { drafts[d.entity_key] = d; });
      function card(key) {
        var def = SCHEMA.pages[key], p = rows[key] || {}, d = drafts[key];
        return '<li><div class="a-list__main"><a class="a-list__title" href="#/pages/' + key + '">' + esc(p.title || def.title) + '</a>' +
          '<p class="a-list__meta">' + (def.sections.length ? def.sections.length + ' sections \u00b7 ' : '') + 'Last published ' + esc(A.date(p.updated_at, true)) + (d ? ' \u00b7 draft saved ' + esc(A.ago(d.updated_at)) : '') + '</p></div>' +
          (d ? A.pill('pending') : '') + A.pill(p.status === 'hidden' ? 'hidden' : 'published', p.status === 'hidden' ? 'Hidden' : 'Published') +
          '<a class="a-btn a-btn--sm a-btn--solid" href="#/pages/' + key + '">Edit content</a>' +
          '<a class="a-btn a-btn--sm" href="#/pages/' + key + '?preview=1">Preview</a>' +
          '<a class="a-btn a-btn--sm a-btn--ghost" href="../' + def.path + '" target="_blank" rel="noopener">' + A.icon('ext') + '<span class="vh">Open the published page</span></a></li>';
      }
      var main = Object.keys(SCHEMA.pages).filter(function (k) { return !SCHEMA.pages[k].other; });
      var other = Object.keys(SCHEMA.pages).filter(function (k) { return SCHEMA.pages[k].other; });
      A.$('[data-body]', el).innerHTML = '<section class="a-panel"><div class="a-panel__head"><h2 class="a-h2">Main pages</h2></div><ul class="a-list">' + main.map(card).join('') + '</ul></section>' +
        '<section class="a-panel" style="margin-top:16px"><div class="a-panel__head"><h2 class="a-h2">Other pages</h2></div><ul class="a-list">' + other.map(card).join('') + '</ul></section>' +
        '<p class="a-small a-muted" style="margin-top:14px">Articles, notes and project pages are edited in Writing and Work & Projects.</p>';
    }).catch(function (e) { A.$('[data-body]', el).innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
  }

  /* ---------------- page editor ---------------- */
  function fromPublished(pub, def) {
    var w = { title: pub && pub.title || def.title, status: pub && pub.status || 'published', seo_title: pub && pub.seo_title || '',
      seo_description: pub && pub.seo_description || '', seo_image: pub && pub.seo_image || '', sections: {} };
    ((pub && pub.sections) || []).forEach(function (s) {
      w.sections[s.key] = { content: s.content || {}, settings: s.settings || {}, visible: s.visible !== false, order: s.order };
    });
    return w;
  }
  function normalise(w, def) {
    var movable = [];
    def.sections.forEach(function (s, i) {
      var sec = w.sections[s.key] = w.sections[s.key] || {};
      sec.content = sec.content || {}; sec.settings = sec.settings || {};
      if (sec.visible === undefined) sec.visible = true;
      if (sec.order == null) sec.order = s.defaultOrder != null ? s.defaultOrder : i * 10;
      if (!s.fixed) movable.push(s.key);
    });
    return w;
  }
  function payload(w, def) {
    return {
      title: w.title, status: w.status, seo_title: w.seo_title || '', seo_description: w.seo_description || '', seo_image: w.seo_image || '',
      sections: def.sections.map(function (s) {
        var sec = w.sections[s.key];
        return { key: s.key, content: sec.content, settings: sec.settings, order: sec.order, visible: s.fixed ? true : sec.visible !== false };
      })
    };
  }

  function editPage(el, key, route) {
    var def = SCHEMA.pages[key];
    if (!def) { el.innerHTML = '<p class="a-note a-note--bad">Unknown page.</p>'; return; }
    A.crumbs([['Pages & Sections', '#/pages'], [def.title]]);
    el.className = 'a-content a-content--wide';
    el.innerHTML = '<div class="a-editor' + (route.query.preview ? ' a-editor--single' : '') + '">' +
      '<div class="a-editor__side"' + (route.query.preview ? ' hidden' : '') + '>' +
        '<div class="a-editor__bar"><span class="a-editor__state" data-state>Loading\u2026</span><span class="a-spacer"></span>' +
          '<button type="button" class="a-btn a-btn--sm a-btn--ghost" data-history>' + A.icon('history') + 'History</button>' +
          '<button type="button" class="a-btn a-btn--sm" data-discard disabled>Discard</button>' +
          '<button type="button" class="a-btn a-btn--sm" data-draft disabled>Save draft</button>' +
          '<button type="button" class="a-btn a-btn--sm a-btn--solid" data-publish disabled>Publish</button></div>' +
        '<div class="a-editor__scroll" data-scroll><p class="a-muted">Loading\u2026</p></div>' +
      '</div>' +
      '<div class="a-editor__preview" data-preview></div></div>';
    if (route.query.preview) {
      var bar = document.createElement('div');
      bar.className = 'a-banner'; bar.style.margin = '12px';
      bar.innerHTML = 'Previewing the saved draft of ' + esc(def.title) + ' (or the published page if there is no draft). <a class="a-btn a-btn--sm" href="#/pages/' + key + '">Edit content</a>';
      A.$('[data-preview]', el).before(bar);
    }

    var st = { pub: null, bundle: null, work: null, saved: null, published: null, defaults: null, draftAt: null };
    var scroll = A.$('[data-scroll]', el), stateEl = A.$('[data-state]', el);
    var preview;

    function snapshot() { return JSON.stringify(st.work); }
    function dirty() { return st.work && snapshot() !== st.saved; }
    function differsFromLive() { return st.work && JSON.stringify(payload(st.work, def)) !== st.published; }
    function refreshState() {
      var d = dirty(), live = differsFromLive();
      stateEl.className = 'a-editor__state' + (d ? ' is-dirty' : '');
      stateEl.textContent = d ? 'Unsaved changes' : live ? (st.draftAt ? 'Draft saved ' + A.ago(st.draftAt) + ' \u00b7 not published' : 'Not published') : 'Published \u00b7 up to date';
      A.$('[data-discard]', el).disabled = !d && !st.draftAt;
      A.$('[data-draft]', el).disabled = !d;
      A.$('[data-publish]', el).disabled = !live && !d;
      A.setDirty(d ? 'the ' + def.title + ' page' : null);
    }

    function bundleFor() {
      var b = A.clone(st.bundle) || {};
      b.pages = b.pages || {};
      var p = payload(st.work, def);
      b.pages[key] = { title: p.title, status: 'published', seo_title: p.seo_title, seo_description: p.seo_description, seo_image: p.seo_image, sections: p.sections };
      return b;
    }

    /* value plumbing between fields and the working copy */
    function secOf(s) { return st.work.sections[s.key]; }
    function defaultFor(s, f) {
      var D = st.defaults || {};
      var id = s.key + '.' + f.k;
      if (f.site) return A.clone(A.get(D.site || window.SITE, f.site));
      if (f.type === 'image') return (D.images || {})[id] || null;
      if (f.type === 'link') return (D.links || {})[id] != null ? D.links[id] : '';
      if (f.type === 'list' && f.dom) return A.clone((D.lists || {})[id] || []);
      return (D.fields || {})[id] != null ? D.fields[id] : '';
    }
    function apiFor(s, isSetting) {
      return {
        get: function (f) {
          var sec = secOf(s);
          if (isSetting) return sec.settings[f.k] != null ? sec.settings[f.k] : '';
          var v = f.site ? (sec.content.$site || {})[f.site] : sec.content[f.k];
          return v !== undefined ? v : defaultFor(s, f);
        },
        changed: function (f) {
          var sec = secOf(s);
          if (isSetting) return !!sec.settings[f.k];
          var v = f.site ? (sec.content.$site || {})[f.site] : sec.content[f.k];
          return v !== undefined && !A.same(v, defaultFor(s, f));
        },
        set: function (f, v) {
          var sec = secOf(s);
          if (isSetting) { if (v === '' || v == null) delete sec.settings[f.k]; else sec.settings[f.k] = v; }
          else {
            var same = A.same(v, defaultFor(s, f));
            if (f.site) {
              sec.content.$site = sec.content.$site || {};
              if (same) delete sec.content.$site[f.site]; else sec.content.$site[f.site] = v;
              if (!Object.keys(sec.content.$site).length) delete sec.content.$site;
            } else if (same) delete sec.content[f.k];
            else sec.content[f.k] = v;
          }
          changed(f.site || (isSetting && (f.k === 'source')) ? 'reload' : 'live');
        },
        reset: function (f) {
          var sec = secOf(s);
          if (isSetting) delete sec.settings[f.k];
          else if (f.site) { if (sec.content.$site) { delete sec.content.$site[f.site]; if (!Object.keys(sec.content.$site).length) delete sec.content.$site; } }
          else delete sec.content[f.k];
          changed(f.site ? 'reload' : 'live');
        }
      };
    }
    function changed(kind) { refreshState(); if (preview) preview.update(kind); }

    /* ---------- side panel ---------- */
    function orderedSections() {
      return def.sections.slice().sort(function (a, b) {
        if (a.fixed && def.sections.indexOf(a) === 0) return -1;
        if (b.fixed && def.sections.indexOf(b) === 0) return 1;
        if (a.fixed && def.sections.indexOf(a) === def.sections.length - 1) return 1;
        if (b.fixed && def.sections.indexOf(b) === def.sections.length - 1) return -1;
        return secOf(a).order - secOf(b).order;
      });
    }
    function drawSide() {
      var secs = orderedSections();
      var pageFields = '<details class="a-group"' + (def.sections.length ? '' : ' open') + '><summary><span class="a-group__title">Page settings & search (SEO)</span></summary><div class="a-group__body" data-page-fields></div></details>';
      scroll.innerHTML = (def.note ? '<p class="a-note" style="margin-bottom:12px">' + esc(def.note) + '</p>' : '') + pageFields +
        '<h2 class="a-h3" style="margin:22px 0 10px">Sections</h2>' + (secs.length ? '' : '<p class="a-muted a-small">This page has no editable sections.</p>') +
        secs.map(function (s) {
          var sec = secOf(s), movable = !s.fixed;
          return '<details class="a-group' + (sec.visible === false && movable ? ' is-hidden' : '') + '" data-sec="' + s.key + '"' + (route.query.section === s.key ? ' open' : '') + (movable ? ' draggable="true"' : '') + '>' +
            '<summary>' + (movable ? '<span class="a-grip" title="Drag to reorder" aria-hidden="true">' + A.icon('grip') + '</span>' : '') +
              '<span class="a-group__title">' + esc(s.label) + '</span>' +
              (movable ? '<span class="a-group__tools">' +
                '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-sec-move="-1" aria-label="Move ' + esc(s.label) + ' up">' + A.icon('up') + '</button>' +
                '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-sec-move="1" aria-label="Move ' + esc(s.label) + ' down">' + A.icon('down') + '</button>' +
                '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-sec-vis aria-pressed="' + (sec.visible !== false) + '" aria-label="' + (sec.visible !== false ? 'Hide ' : 'Show ') + esc(s.label) + '">' + A.icon(sec.visible !== false ? 'eye' : 'eye-off') + '</button>' +
              '</span>' : '<span class="a-small a-muted">Fixed</span>') +
            '</summary><div class="a-group__body">' +
              (s.note ? '<p class="a-note">' + esc(s.note) + '</p>' : '') +
              '<div data-fields="' + s.key + '"></div>' +
              (s.settings ? '<div data-settings="' + s.key + '"></div>' : '') +
            '</div></details>';
        }).join('');
      // page-level fields
      var pf = [{ k: 'title', label: 'Page name (admin and browser tab fallback)' }];
      if (key !== 'home') pf.push({ k: 'status', label: 'Page status', type: 'select', options: [['published', 'Published: visible to visitors'], ['hidden', 'Hidden: visitors see \u201cnot available\u201d']] });
      pf.push({ k: 'seo_title', label: 'Search title', hint: 'Shown in search results and browser tabs. About 50\u201360 characters.', max: 200 },
        { k: 'seo_description', label: 'Search description', type: 'textarea', hint: 'About 150\u2013160 characters.', max: 400 },
        { k: 'seo_image', label: 'Sharing image', type: 'image-src', hint: 'Used when the page is shared. 1200 \u00d7 630 works best.' });
      A.renderFields(A.$('[data-page-fields]', scroll), pf, {
        get: function (f) { return st.work[f.k] || ''; },
        changed: function () { return false; },
        set: function (f, v) { st.work[f.k] = v; changed('live'); }
      });
      secs.forEach(function (s) {
        var box = A.$('[data-fields="' + s.key + '"]', scroll);
        box.className = 'a-form';
        A.renderFields(box, s.fields, apiFor(s, false));
        if (s.settings) { var sb = A.$('[data-settings="' + s.key + '"]', scroll); sb.className = 'a-form'; A.renderFields(sb, s.settings, apiFor(s, true)); }
      });
    }

    function renumber(keys) { keys.forEach(function (k, i) { st.work.sections[k].order = (i + 1) * 10; }); }
    function movableKeys() { return orderedSections().filter(function (s) { return !s.fixed; }).map(function (s) { return s.key; }); }
    scroll.addEventListener('click', function (e) {
      var mv = e.target.closest('[data-sec-move]'), vis = e.target.closest('[data-sec-vis]');
      if (!mv && !vis) return;
      e.preventDefault();
      var k = e.target.closest('[data-sec]').getAttribute('data-sec');
      if (vis) { st.work.sections[k].visible = st.work.sections[k].visible === false; drawSide(); changed('live'); return; }
      var keys = movableKeys(), i = keys.indexOf(k), j = i + (+mv.getAttribute('data-sec-move'));
      if (j < 0 || j >= keys.length) return;
      keys.splice(j, 0, keys.splice(i, 1)[0]); renumber(keys); drawSide(); changed('live');
      var b = scroll.querySelector('[data-sec="' + k + '"] [data-sec-move="' + mv.getAttribute('data-sec-move') + '"]'); if (b) b.focus();
      if (preview) preview.focus(k);
    });
    scroll.addEventListener('toggle', function (e) {
      var g = e.target.closest && e.target.closest('[data-sec]');
      if (g && g.open && preview) preview.focus(g.getAttribute('data-sec'));
    }, true);
    // drag and drop between movable sections
    var dragKey = null;
    scroll.addEventListener('dragstart', function (e) {
      var g = e.target.closest('[data-sec][draggable]'); if (!g) return;
      dragKey = g.getAttribute('data-sec'); g.classList.add('is-drag');
      e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragKey); } catch (x) {}
    });
    scroll.addEventListener('dragover', function (e) {
      var g = e.target.closest('[data-sec][draggable]'); if (!g || !dragKey) return;
      e.preventDefault();
      A.$$('.is-over', scroll).forEach(function (x) { x.classList.remove('is-over'); });
      g.classList.add('is-over');
    });
    scroll.addEventListener('dragend', function () { dragKey = null; A.$$('.is-drag, .is-over', scroll).forEach(function (x) { x.classList.remove('is-drag', 'is-over'); }); });
    scroll.addEventListener('drop', function (e) {
      var g = e.target.closest('[data-sec][draggable]'); if (!g || !dragKey) return;
      e.preventDefault();
      var keys = movableKeys(), from = keys.indexOf(dragKey), to = keys.indexOf(g.getAttribute('data-sec'));
      if (from > -1 && to > -1 && from !== to) { keys.splice(to, 0, keys.splice(from, 1)[0]); renumber(keys); drawSide(); changed('live'); }
      dragKey = null;
    });

    /* ---------- toolbar ---------- */
    A.$('[data-draft]', el).addEventListener('click', function () {
      A.busy(this, A.drafts.save('page', key, st.work, st.pub && st.pub.updated_at)).then(function (r) {
        st.saved = snapshot(); st.draftAt = r.updated_at; refreshState(); A.toast('Draft saved. The public site is unchanged.');
      }).catch(A.fail);
    });
    A.$('[data-publish]', el).addEventListener('click', function () {
      var btn = this;
      A.confirm({ title: 'Publish ' + def.title + '?', text: 'Your changes go live on the public website straight away. The current version is kept in History.', ok: 'Publish' }).then(function (yes) {
        if (!yes) return;
        A.busy(btn, A.db.rpc('publish_page', { p_key: key, p_data: payload(st.work, def) })).then(function (r) {
          A.ok(r);
          try { localStorage.removeItem('bb-cms-bundle-v1'); } catch (e) {}
          A.toast(def.title + ' published.');
          load(true);
        }).catch(A.fail);
      });
    });
    A.$('[data-discard]', el).addEventListener('click', function () {
      var hasDraft = !!st.draftAt;
      A.confirm({ title: 'Discard changes?', danger: true, ok: 'Discard',
        text: dirty() && hasDraft ? 'Unsaved edits are thrown away and the editor goes back to your saved draft. Discard the draft too to return to the published page.'
          : hasDraft ? 'The saved draft is deleted and the editor shows the published page again.' : 'Unsaved edits are thrown away.' }).then(function (yes) {
        if (!yes) return;
        if (dirty() && hasDraft) { st.work = JSON.parse(st.saved); drawSide(); refreshState(); preview.update('reload'); return; }
        (hasDraft ? A.drafts.remove('page', key) : Promise.resolve()).then(function () { A.setDirty(null); load(true); }).catch(A.fail);
      });
    });
    A.$('[data-history]', el).addEventListener('click', function () {
      A.history({ types: ['page'], id: key, title: def.title, current: st.published ? JSON.parse(st.published) : {}, onRestored: function () { load(true); } });
    });

    function load(reloadPreview) {
      return Promise.all([A.bundle(), A.drafts.get('page', key), A.db.from('pages').select('updated_at').eq('page_key', key).maybeSingle()]).then(function (r) {
        st.bundle = r[0];
        st.pub = (r[0].pages || {})[key] || null;
        if (st.pub && r[2].data) st.pub.updated_at = r[2].data.updated_at;
        var pubWork = normalise(fromPublished(st.pub, def), def);
        st.published = JSON.stringify(payload(pubWork, def));
        st.work = r[1] ? normalise(r[1].data, def) : pubWork;
        st.draftAt = r[1] ? r[1].updated_at : null;
        st.saved = snapshot();
        if (r[1] && st.pub && r[1].base_updated_at && st.pub.updated_at && Date.parse(st.pub.updated_at) > Date.parse(r[1].base_updated_at) + 1000) {
          A.toast('Note: the page was published after this draft was saved. Publishing the draft replaces that version.', true);
        }
        if (st.defaults) drawSide();
        refreshState();
        if (reloadPreview && preview) preview.update('reload');
      });
    }
    load(false).then(function () {
      preview = A.Preview(A.$('[data-preview]', el), {
        path: def.path, getBundle: bundleFor,
        onDefaults: function (d) { st.defaults = d; drawSide(); refreshState(); if (route.query.section) setTimeout(function () { preview.focus(route.query.section); }, 600); }
      });
      var stop = function () { if (A.isDirty()) return; if (preview) preview.destroy(); window.removeEventListener('hashchange', stop); };
      window.addEventListener('hashchange', stop);
    }).catch(function (e) { scroll.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; stateEl.textContent = 'Not available'; });
  }

  A.modules.pages = {
    render: function (el, route) {
      if (route.parts[0]) editPage(el, route.parts[0], route); else listPages(el);
    }
  };
})();
