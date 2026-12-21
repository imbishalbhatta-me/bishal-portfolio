/* ==========================================================================
   Admin · Overview, Profile, Appearance, Settings
   Profile and Appearance use the same draft → preview → publish flow as the
   pages (drafts are owner-only rows in public.drafts). Settings apply when
   saved, and every saved version is kept in the history.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;
  var SITE = window.SITE || {};

  function clearCache() { try { localStorage.removeItem('bb-cms-bundle-v1'); localStorage.removeItem('bb-cms-look'); } catch (e) {} }
  function has(v) { return v != null && v !== '' && !(Array.isArray(v) && !v.length); }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ======================================================================
     Overview
     ====================================================================== */
  function overview(el) {
    A.crumbs([['Overview']]);
    var u = A.state.user || {}, meta = u.user_metadata || {};
    var first = String(meta.full_name || meta.name || '').split(' ')[0];
    var h = new Date().getHours();
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">' + (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + (first ? ', ' + esc(first) : '') + '.</h1>' +
      '<p class="a-lead">What is happening on the website. Every number here is counted from the database.</p></div>' +
      '<div class="a-row"><a class="a-btn" href="../" target="_blank" rel="noopener">' + A.icon('ext') + 'View website</a></div></div>' +
      '<div data-setup></div><div class="a-metrics" data-metrics><p class="a-muted">Loading\u2026</p></div>' +
      '<div class="a-panel" style="margin-bottom:20px"><div class="a-panel__head"><h2 class="a-h3">Quick actions</h2></div><div class="a-panel__body"><div class="a-quick">' +
        [['#/writing/articles/new', 'Create article'], ['#/writing/notes/new', 'Write a note'], ['#/work/new', 'Add project'], ['#/pages/home', 'Edit homepage'],
         ['#/media', 'Upload media'], ['#/messages', 'View messages'], ['#/profile', 'Update profile'], ['#/appearance', 'Appearance']].map(function (q) {
          return '<a href="' + q[0] + '">' + esc(q[1]) + A.icon('arrow') + '</a>';
        }).join('') + '</div></div></div>' +
      '<div class="a-grid-2" style="align-items:start">' +
        '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Recently edited</h2></div><div data-recent><p class="a-panel__body a-muted">Loading\u2026</p></div></div>' +
        '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Latest messages</h2><a class="a-btn a-btn--sm a-btn--ghost" href="#/messages">All messages</a></div><div data-msgs><p class="a-panel__body a-muted">Loading\u2026</p></div></div>' +
        '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Recent activity</h2><a class="a-btn a-btn--sm a-btn--ghost" href="#/settings/backup">Full log</a></div><div data-activity><p class="a-panel__body a-muted">Loading\u2026</p></div></div>' +
        '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Waiting to be published</h2></div><div data-drafts><p class="a-panel__body a-muted">Loading\u2026</p></div></div>' +
      '</div>';
    function box(sel, html) { var b = A.$(sel, el); if (b) b.innerHTML = html; }
    function err(sel) { return function (e) { box(sel, '<p class="a-panel__body a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'); }; }
    function empty(t) { return '<div class="a-empty">' + t + '</div>'; }

    A.db.rpc('dashboard_stats').then(function (r) {
      if (r.error) {
        box('[data-setup]', '<div class="a-banner">The CMS tables are not set up yet. Run <code>supabase/cms-migration.sql</code> in the Supabase SQL editor (see CMS-SETUP.md), then reload.</div>');
        box('[data-metrics]', ''); return;
      }
      var s = r.data || {};
      var m = [
        [s.articles_published, 'Published articles', '#/writing/articles'],
        [s.articles_scheduled, 'Scheduled articles', '#/writing/articles'],
        [(s.articles_draft || 0) + (s.notes_draft || 0), 'Drafts (articles + notes)', '#/writing/articles'],
        [s.notes_published, 'Published notes', '#/writing/notes'],
        [s.projects_active, 'Published projects', '#/work'],
        [s.messages_unread, 'Unread messages', '#/messages?f=new'],
        [s.comments_reported, 'Reported comments', '#/community?f=reported'],
        [s.media_files, 'Media files', '#/media']
      ];
      box('[data-metrics]', m.map(function (x) {
        return '<a class="a-metric" href="' + x[2] + '"><p class="a-metric__n">' + esc(x[0] || 0) + '</p><p class="a-metric__k">' + esc(x[1]) + '</p></a>';
      }).join(''));
    }).catch(err('[data-metrics]'));

    Promise.all([
      A.db.from('articles').select('id, title, status, published_at, updated_at').order('updated_at', { ascending: false }).limit(5),
      A.db.from('notes').select('id, slug, content, status, published_at, updated_at').order('updated_at', { ascending: false }).limit(5),
      A.db.from('projects').select('id, title, status, published_at, updated_at').order('updated_at', { ascending: false }).limit(5)
    ]).then(function (rs) {
      rs.forEach(A.ok);
      var items = [].concat(
        rs[0].data.map(function (a) { return { t: a.title, k: 'Article', href: '#/writing/articles/' + a.id, row: a }; }),
        rs[1].data.map(function (n) { return { t: String(n.content || '').slice(0, 70), k: 'Note', href: '#/writing/notes/' + n.id, row: n }; }),
        rs[2].data.map(function (p) { return { t: p.title, k: 'Project', href: '#/work/' + p.id, row: p }; })
      ).sort(function (a, b) { return Date.parse(b.row.updated_at) - Date.parse(a.row.updated_at); }).slice(0, 7);
      box('[data-recent]', items.length ? '<ul class="a-list">' + items.map(function (i) {
        return '<li><div class="a-list__main"><a class="a-list__title" href="' + i.href + '">' + esc(i.t || 'Untitled') + '</a><p class="a-list__meta">' + i.k + ' \u00b7 ' + esc(A.ago(i.row.updated_at)) + '</p></div>' + A.pill(A.statusOf(i.row)) + '</li>';
      }).join('') + '</ul>' : empty('<strong>Nothing yet.</strong>Articles, notes and projects you edit appear here.'));
    }).catch(err('[data-recent]'));

    A.db.from('contact_messages').select('id, sender_name, subject, category, status, created_at').neq('status', 'archived').order('created_at', { ascending: false }).limit(5).then(function (r) {
      A.ok(r);
      box('[data-msgs]', r.data.length ? '<ul class="a-list">' + r.data.map(function (m) {
        return '<li><div class="a-list__main"><a class="a-list__title" href="#/messages/' + m.id + '">' + esc(m.sender_name) + '</a><p class="a-list__meta">' + esc(m.subject || m.category || '(no subject)') + ' \u00b7 ' + esc(A.ago(m.created_at)) + '</p></div>' + A.pill(m.status) + '</li>';
      }).join('') + '</ul>' : empty('<strong>No messages yet.</strong>Messages from the contact form arrive here.'));
    }).catch(err('[data-msgs]'));

    A.db.from('activity_log').select('action, entity_type, summary, created_at').order('id', { ascending: false }).limit(8).then(function (r) {
      A.ok(r);
      box('[data-activity]', r.data.length ? '<ul class="a-list">' + r.data.map(activityItem).join('') + '</ul>' : empty('<strong>No activity yet.</strong>'));
    }).catch(err('[data-activity]'));

    A.db.from('drafts').select('entity_type, entity_key, updated_at').order('updated_at', { ascending: false }).limit(8).then(function (r) {
      A.ok(r);
      box('[data-drafts]', r.data.length ? '<ul class="a-list">' + r.data.map(function (d) {
        var link = { page: '#/pages/' + d.entity_key, project: '#/work/' + d.entity_key, article: '#/writing/articles/' + d.entity_key, note: '#/writing/notes/' + d.entity_key, profile: '#/profile', settings: '#/appearance' }[d.entity_type] || '#/';
        var name = { page: 'Page: ' + d.entity_key, project: 'Project changes', article: 'Article changes', note: 'Note changes', profile: 'Profile changes', settings: 'Appearance changes' }[d.entity_type] || d.entity_type;
        return '<li><div class="a-list__main"><a class="a-list__title" href="' + link + '">' + esc(name) + '</a><p class="a-list__meta">Draft saved ' + esc(A.ago(d.updated_at)) + '</p></div>' + A.pill('pending') + '</li>';
      }).join('') + '</ul>' : empty('<strong>Nothing waiting.</strong>Saved drafts of live content appear here until you publish them.'));
    }).catch(err('[data-drafts]'));
  }
  var ACTIONS = { created: 'Created', updated: 'Updated', deleted: 'Deleted', published: 'Published', restored: 'Restored', signed_in: 'Signed in', signed_out: 'Signed out', exported: 'Exported' };
  var TYPES = { profile: 'profile', pages: 'page', page_sections: 'page section', projects: 'project', articles: 'article', notes: 'note', site_settings: 'setting',
    media: 'media file', media_collections: 'collection', categories: 'category', contact_messages: 'message', comments: 'comment', page: 'page', session: '', backup: 'backup', mfa: 'two-step verification' };
  function activityItem(a) {
    var t = TYPES[a.entity_type] != null ? TYPES[a.entity_type] : a.entity_type;
    return '<li><div class="a-list__main"><p class="a-list__title">' + esc((ACTIONS[a.action] || a.action.replace(/_/g, ' ')) + (t ? ' ' + t : '')) + (a.summary ? ': ' + esc(a.summary) : '') + '</p>' +
      '<p class="a-list__meta">' + esc(A.date(a.created_at, true)) + '</p></div></li>';
  }

  /* ======================================================================
     Single-record editor (profile, appearance): draft → preview → publish
     ====================================================================== */
  var PREVIEW_PAGES = [['', 'Home'], ['about/', 'About'], ['work/', 'Work'], ['writing/', 'Writing'], ['contact/', 'Contact']];

  function SingleEditor(el, c) {
    // c: { label, draftType, draftKey, load() → {value, updated_at}, publish(work) → promise, tabs(work) → [{label, defs, html}],
    //      validate(work), bundle(work, base), path, historyTypes, historyId, blank }
    el.className = 'a-content a-content--wide';
    el.innerHTML = '<div class="a-editor"><div class="a-editor__side">' +
      '<div class="a-editor__bar"><span class="a-editor__state" data-state>Loading\u2026</span><span class="a-spacer"></span>' +
        '<button type="button" class="a-btn a-btn--sm a-btn--ghost" data-history>' + A.icon('history') + 'History</button>' +
        '<button type="button" class="a-btn a-btn--sm" data-discard disabled>Discard</button>' +
        '<button type="button" class="a-btn a-btn--sm" data-save disabled>Save draft</button>' +
        '<button type="button" class="a-btn a-btn--sm a-btn--solid" data-publish disabled>Publish</button></div>' +
      '<div class="a-editor__scroll" data-scroll><p class="a-muted">Loading\u2026</p></div></div>' +
      '<div class="a-editor__preview" data-preview></div></div>';
    var scroll = A.$('[data-scroll]', el), stateEl = A.$('[data-state]', el);
    var st = { live: null, liveAt: null, work: null, saved: null, draftAt: null, tab: 0 }, base = {}, preview = null;
    function snap() { return JSON.stringify(st.work); }
    function dirty() { return snap() !== st.saved; }
    function differs() { return JSON.stringify(st.work) !== JSON.stringify(st.live); }
    function refresh() {
      var d = dirty();
      stateEl.className = 'a-editor__state' + (d ? ' is-dirty' : '');
      stateEl.textContent = d ? 'Unsaved changes' : st.draftAt ? 'Draft saved ' + A.ago(st.draftAt) + ' \u00b7 not live yet' : 'Live version';
      A.$('[data-save]', el).disabled = !d;
      A.$('[data-discard]', el).disabled = !d && !st.draftAt;
      A.$('[data-publish]', el).disabled = !differs() && !st.draftAt;
      A.$('[data-publish]', el).textContent = st.draftAt || differs() ? 'Publish changes' : 'Published';
      A.setDirty(d ? c.label : null);
    }
    function api() {
      return {
        get: function (f) { var v = A.get(st.work, f.k); return v == null ? (f.type === 'list' ? [] : '') : v; },
        changed: function (f) { return !A.same(A.get(st.work, f.k) == null ? null : A.get(st.work, f.k), A.get(st.live, f.k) == null ? null : A.get(st.live, f.k)); },
        set: function (f, v) { A.set(st.work, f.k, v === '' || v == null ? undefined : v); refresh(); if (preview) preview.update(f.reload ? 'reload' : 'live'); }
      };
    }
    function draw() {
      var tabs = c.tabs(st.work);
      if (st.tab >= tabs.length) st.tab = 0;
      scroll.innerHTML = (st.draftAt ? '<p class="a-note a-note--warn" style="margin-bottom:12px">You are editing a saved draft. The website shows the published version until you publish.</p>' : '') +
        (c.intro || '') +
        (tabs.length > 1 ? '<div class="a-tabs" role="tablist">' + tabs.map(function (t, i) {
          return '<button type="button" role="tab" aria-selected="' + (i === st.tab) + '" data-tab="' + i + '">' + esc(t.label) + '</button>';
        }).join('') + '</div>' : '') +
        tabs.map(function (t, i) { return '<div role="tabpanel" data-panel="' + i + '"' + (i === st.tab ? '' : ' hidden') + '>' + (t.html || '') + '<div class="a-form" data-fields></div></div>'; }).join('') +
        (c.foot || '');
      tabs.forEach(function (t, i) { A.renderFields(A.$('[data-panel="' + i + '"] [data-fields]', scroll), t.defs || [], api()); });
    }
    scroll.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]');
      if (t) {
        st.tab = +t.getAttribute('data-tab');
        A.$$('[data-tab]', scroll).forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        A.$$('[data-panel]', scroll).forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== String(st.tab); });
        if (c.tabPath && preview) { var p = c.tabPath(st.tab); if (p != null) preview.navigate(p); }
        return;
      }
      if (e.target.closest('[data-reset-all]')) {
        A.confirm({ title: 'Go back to the original design?', text: 'Every option returns to the site\u2019s built-in look. You can review it in the preview before publishing.', ok: 'Reset options' }).then(function (y) {
          if (!y) return; st.work = A.clone(c.blank || {}); draw(); refresh(); if (preview) preview.update('live');
        });
      }
    });
    function load() {
      return Promise.all([c.load(), A.drafts.get(c.draftType, c.draftKey), A.bundle().catch(function () { return {}; })]).then(function (r) {
        st.live = r[0].value || {}; st.liveAt = r[0].updated_at; base = r[2] || {};
        var d = r[1];
        st.work = A.clone(d ? d.data : st.live); st.draftAt = d ? d.updated_at : null; st.saved = snap();
        draw(); refresh();
        if (d && d.base_updated_at && st.liveAt && Date.parse(st.liveAt) > Date.parse(d.base_updated_at) + 1000)
          A.toast('The live version changed after this draft was saved. Check the draft before publishing.', true);
        if (!preview) {
          var host = A.$('[data-preview]', el);
          preview = A.Preview(host, { path: c.path || '', getBundle: function () { return c.bundle(A.clone(st.work), A.clone(base)); } });
          var bar = A.$('.a-preview-bar', host);
          var sel = document.createElement('select');
          sel.className = 'a-select'; sel.style.width = 'auto'; sel.setAttribute('aria-label', 'Preview page');
          sel.innerHTML = PREVIEW_PAGES.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === (c.path || '') ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('');
          sel.addEventListener('change', function () { preview.navigate(sel.value); });
          bar.insertBefore(sel, bar.children[1]);
        } else preview.update('reload');
      }).catch(function (e) { scroll.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    function check() { var p = c.validate && c.validate(st.work); if (p) { A.toast(p, true); return false; } return true; }
    A.$('[data-save]', el).addEventListener('click', function () {
      if (!check()) return;
      A.busy(this, A.drafts.save(c.draftType, c.draftKey, st.work, st.liveAt)).then(function (r) {
        st.draftAt = r.updated_at; st.saved = snap(); refresh(); A.toast('Draft saved. The website is unchanged until you publish.');
      }).catch(A.fail);
    });
    A.$('[data-publish]', el).addEventListener('click', function () {
      if (!check()) return;
      var btn = this;
      A.confirm({ title: 'Publish ' + c.label.toLowerCase() + '?', text: 'The changes go live on the website straight away. The current version is kept in the history.', ok: 'Publish' }).then(function (y) {
        if (!y) return;
        A.busy(btn, c.publish(st.work).then(function () { return A.drafts.remove(c.draftType, c.draftKey); })).then(function () {
          clearCache(); A.setDirty(null); A.toast('Published. The website shows the new version now.'); return load();
        }).catch(A.fail);
      });
    });
    A.$('[data-discard]', el).addEventListener('click', function () {
      var btn = this;
      A.confirm({ title: 'Discard changes?', text: 'The draft and any unsaved changes are removed. The live version stays as it is.', ok: 'Discard', danger: true }).then(function (y) {
        if (!y) return;
        A.busy(btn, st.draftAt ? A.drafts.remove(c.draftType, c.draftKey) : Promise.resolve()).then(function () { A.setDirty(null); A.toast('Changes discarded.'); return load(); }).catch(A.fail);
      });
    });
    A.$('[data-history]', el).addEventListener('click', function () {
      A.history({ types: c.historyTypes, id: c.historyId, current: c.historyCurrent ? c.historyCurrent(st.live) : st.live, title: c.label, onRestored: function () { clearCache(); load(); } });
    });
    var off = function () { if (A.isDirty()) return; if (preview) preview.destroy(); window.removeEventListener('hashchange', off); };
    window.addEventListener('hashchange', off);
    load();
  }
  A.SingleEditor = SingleEditor;

  /* ======================================================================
     Profile
     ====================================================================== */
  var PROFILE_COLS = ['full_name', 'headline', 'location', 'public_email', 'profile_image', 'short_bio', 'long_bio', 'social_links', 'data'];
  function profile(el) {
    A.crumbs([['Profile']]);
    var person = SITE.person || {};
    SingleEditor(el, {
      label: 'Profile', draftType: 'profile', draftKey: 'main', path: 'contact/',
      historyTypes: ['profile'], historyId: '1',
      load: function () {
        return A.db.from('profile').select('*').eq('id', 1).maybeSingle().then(function (r) {
          A.ok(r);
          var row = r.data || {}, v = {};
          PROFILE_COLS.forEach(function (k) { if (has(row[k]) && !(k === 'data' && !Object.keys(row[k]).length)) v[k] = row[k]; });
          return { value: v, updated_at: row.updated_at };
        });
      },
      publish: function (w) {
        var row = {};
        PROFILE_COLS.forEach(function (k) { row[k] = has(w[k]) ? w[k] : (k === 'social_links' ? [] : k === 'data' ? {} : null); });
        return A.db.from('profile').update(row).eq('id', 1).select('id').single().then(A.ok);
      },
      validate: function (w) {
        if (has(w.public_email) && !EMAIL.test(w.public_email)) return 'The public email address doesn\u2019t look right.';
        if (has(w.profile_image) && !/^(https:\/\/|assets\/)/.test(w.profile_image)) return 'Choose the profile photo from the Media Library.';
        var bad = (w.social_links || []).filter(function (s) { return s && has(s.url) && !/^https:\/\//i.test(s.url); })[0];
        if (bad) return 'Social links must start with https:// (' + (bad.label || bad.url) + ').';
        return null;
      },
      bundle: function (w, b) { b.profile = Object.assign({ id: 1 }, w); return b; },
      tabPath: function (i) { return ['contact/', '', 'about/', 'about/', ''][i]; },
      tabs: function () {
        return [
          { label: 'Basic information', defs: [
            { k: 'full_name', label: 'Full name', max: 120, placeholder: person.name || 'Bishal Bhatta', hint: 'Used in the footer, article bylines and anywhere the site names you. Empty = the site\u2019s built-in name.' },
            { k: 'headline', label: 'Professional title', max: 200, hint: 'Shown under your name on articles.' },
            { k: 'location', label: 'Location', max: 120, placeholder: person.location || '', hint: 'Shown in the homepage contact section. The Contact page has its own location line in Pages & Sections \u203a Contact.' },
            { k: 'public_email', label: 'Public email address', max: 160, placeholder: person.email || '', hint: 'Shown on the site and in every email link. Empty = the current address.' },
            { k: 'profile_image', label: 'Profile photo (for article bylines)', type: 'image-src', hint: 'Choose a real photo from the Media Library.' }
          ] },
          { label: 'Introduction', html: '<p class="a-note" style="margin-bottom:14px">The introduction on the website is part of the page text. Edit it with a live preview here: ' +
              '<a href="#/pages/home?section=about">Homepage \u00b7 A little about me</a> \u00b7 <a href="#/pages/about?section=intro">About page \u00b7 introduction</a>.</p>',
            defs: [{ k: 'short_bio', label: 'Short bio (a few sentences)', type: 'textarea', rows: 4, max: 2000, hint: 'Kept with your profile for reuse, such as press bios. It is not shown on a page by itself.' }] },
          { label: 'Story', html: '<p class="a-note" style="margin-bottom:14px">The story chapters shown on the About page are edited in <a href="#/pages/about?section=story">About page \u00b7 Story</a>.</p>',
            defs: [{ k: 'long_bio', label: 'Long bio', type: 'textarea', rows: 10, max: 20000, hint: 'Kept with your profile for reuse. It is not shown on a page by itself.' }] },
          { label: 'Professional identity', html: '<p class="a-note" style="margin-bottom:14px">Roles and organisations shown on the site are edited in <a href="#/work">Work & Projects</a> and <a href="#/pages/about?section=what-i-do">About \u00b7 What I do</a>. The lists below are kept with your profile and are not shown on a page yet.</p>',
            defs: [
              { k: 'data.roles', label: 'Current roles', type: 'lines', hint: 'One per line, e.g. \u201cDirector on Board, Note Swift\u201d.' },
              { k: 'data.expertise', label: 'Areas of expertise', type: 'tags', hint: 'Separate with commas.' },
              { k: 'data.languages', label: 'Languages', type: 'tags' }
            ] },
          { label: 'Social links', defs: [
            { k: 'social_links', label: 'Profiles', type: 'list', itemLabel: 'link', titleKey: 'label', hint: 'Shown as icons in the footer of every page, in this order (use the arrows to reorder). Untick \u201cShow on the website\u201d to hide one without deleting it. Only https:// addresses.',
              item: [{ k: 'platform', label: 'Platform (sets the icon)', type: 'select', options: [['', 'Detect from the address'], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['github', 'GitHub'], ['tiktok', 'TikTok'], ['medium', 'Medium'], ['website', 'Website / other']] },
                { k: 'label', label: 'Name shown to screen readers and on hover (e.g. LinkedIn)', max: 40 }, { k: 'url', label: 'Address (https://\u2026)', max: 300 }, { k: 'visible', label: 'Show on the website', type: 'bool' }] }
          ] }
        ];
      }
    });
  }

  /* ======================================================================
     Appearance
     ====================================================================== */
  var LOOK_DEFS = [
    { k: 'themes', label: 'Themes available to visitors', type: 'select', options: [['', 'Light and dark (with the switch)'], ['dark', 'Dark only'], ['light', 'Light only']] },
    { k: 'theme_default', label: 'First-visit theme', type: 'select', options: [['', 'Follow the visitor\u2019s device'], ['dark', 'Dark'], ['light', 'Light']], hint: 'A visitor\u2019s own choice with the switch is always kept.' },
    { k: 'palette_dark', label: 'Dark theme colours', type: 'select', options: [['', 'Soft charcoal (current)'], ['black', 'Deep black'], ['graphite', 'Graphite']] },
    { k: 'palette_light', label: 'Light theme colours', type: 'select', options: [['', 'Warm off-white (current)'], ['paper', 'Clean paper white'], ['stone', 'Stone']] },
    { k: 'font_sans', label: 'Headings and text font', type: 'select', options: [['', 'Manrope (current)'], ['inter', 'Inter'], ['dm-sans', 'DM Sans'], ['helvetica', 'Helvetica Neue (system)']] },
    { k: 'font_serif', label: 'Italic accent font', type: 'select', options: [['', 'Cormorant Garamond (current)'], ['playfair', 'Playfair Display'], ['dm-serif', 'DM Serif Display']] },
    { k: 'width', label: 'Page width', type: 'select', options: [['', 'Standard (current)'], ['narrow', 'Narrower'], ['wide', 'Wider']] },
    { k: 'spacing', label: 'Space between sections', type: 'select', options: [['', 'Standard (current)'], ['compact', 'Compact'], ['spacious', 'Spacious']] },
    { k: 'radius', label: 'Corners', type: 'select', options: [['', 'Standard (current)'], ['sharp', 'Square'], ['soft', 'Slightly rounded']] },
    { k: 'images', label: 'Photos (the hero portrait stays black and white in dark mode)', type: 'select', options: [['', 'Natural colour (current)'], ['mono', 'Black and white']] },
    { k: 'nav', label: 'Top navigation', type: 'select', options: [['', 'Transparent until scrolling (current)'], ['solid', 'Always solid']] }
  ];
  function appearance(el) {
    A.crumbs([['Appearance']]);
    SingleEditor(el, {
      label: 'Appearance', draftType: 'settings', draftKey: 'appearance', path: '', blank: {},
      historyTypes: ['site_settings'], historyId: 'appearance',
      historyCurrent: function (live) { return { setting_key: 'appearance', setting_value: live }; },
      intro: '<p class="a-muted a-small" style="margin-bottom:14px">Curated options that keep the site\u2019s design consistent in both themes. Try them in the preview (use the theme switch inside it), save a draft, and publish when it looks right.</p>',
      foot: '<div class="a-row" style="margin-top:18px"><button type="button" class="a-btn a-btn--sm" data-reset-all>Back to the original design</button></div>',
      load: function () {
        return A.db.from('site_settings').select('setting_value, updated_at').eq('setting_key', 'appearance').maybeSingle().then(function (r) {
          A.ok(r); return { value: (r.data && r.data.setting_value) || {}, updated_at: r.data && r.data.updated_at };
        });
      },
      publish: function (w) { return A.db.from('site_settings').upsert({ setting_key: 'appearance', setting_value: w, is_public: true }).then(A.ok); },
      bundle: function (w, b) { b.settings = Object.assign({}, b.settings || {}, { appearance: w }); return b; },
      tabs: function () {
        return [{ label: 'Theme', defs: LOOK_DEFS }];
      }
    });
  }

  /* ======================================================================
     Settings
     ====================================================================== */
  var SET_TABS = [['general', 'General'], ['seo', 'SEO'], ['social', 'Social sharing'], ['contact', 'Contact form'], ['availability', 'Availability'], ['security', 'Security'], ['backup', 'Backups & activity']];
  function settingsTabs(active) {
    return '<nav class="a-tabs" aria-label="Settings">' + SET_TABS.map(function (t) {
      return '<a href="#/settings/' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('') + '</nav>';
  }
  var SETTING_FORMS = {
    general: { key: 'general', lead: 'Basic details used across the site.', defs: [
      { k: 'site_title', label: 'Site title', max: 120, placeholder: 'Bishal Bhatta \u2014 Not done yet.', hint: 'Used as the homepage title when no SEO title is set.' },
      { k: 'site_description', label: 'Site description', type: 'textarea', max: 300, rows: 3 },
      { k: 'copyright', label: 'Footer copyright text', max: 120, placeholder: 'BISHAL BHATTA \u00a9 2026', hint: 'Empty = the built-in text.' }
    ] },
    seo: { key: 'seo', lead: 'How the site appears in search results. Each page can override these in Pages & Sections \u203a Page settings, and each article has its own SEO fields.', defs: [
      { k: 'default_title', label: 'Homepage search title', max: 70, hint: 'About 50\u201360 characters.' },
      { k: 'default_description', label: 'Homepage search description', type: 'textarea', max: 160, rows: 3, hint: 'About 150 characters.' }
    ] },
    social: { key: 'seo', lead: 'The image and text shown when a page is shared on LinkedIn, WhatsApp or other apps. Your social profile links are in Profile \u203a Social links.', defs: [
      { k: 'default_image', label: 'Default sharing image', type: 'image-src', hint: 'A real photo, ideally 1200 \u00d7 630 pixels. Used when a page has no image of its own.' }
    ] },
    contact: { key: 'contact', lead: 'Messages are always saved to Messages first. Email notifications are sent by FormSubmit to the address below.', defs: [
      { k: 'form_enabled', label: 'Accept messages through the contact form', type: 'bool' },
      { k: 'closed_message', label: 'Message shown when the form is closed', type: 'textarea', max: 300, rows: 2 },
      { k: 'email_notifications', label: 'Also email me each new message (FormSubmit)', type: 'bool' },
      { k: 'recipient_email', label: 'Notification email address', max: 160, placeholder: (SITE.person || {}).email || '', hint: 'Empty = the site\u2019s email. FormSubmit asks this address to confirm once, after the first message. A new address needs confirming again.' }
    ] },
    availability: { key: 'availability', lead: 'Put the public website into maintenance mode. The admin always keeps working, and you (signed in as the owner) still see the site with a banner.', defs: [
      { k: 'maintenance', label: 'Maintenance mode (hide the website from visitors)', type: 'bool' },
      { k: 'message', label: 'Message for visitors', type: 'textarea', max: 300, rows: 3, placeholder: 'The website is being updated. Please check back soon.' }
    ] }
  };
  var SETTING_DEFAULTS = { contact: { form_enabled: true, email_notifications: true }, availability: { maintenance: false } };

  function settingForm(el, tab) {
    var f = SETTING_FORMS[tab];
    var body = A.$('[data-body]', el);
    body.innerHTML = '<p class="a-muted">Loading\u2026</p>';
    var row = null, work = null, saved = null;
    A.db.from('site_settings').select('*').eq('setting_key', f.key).maybeSingle().then(function (r) {
      A.ok(r);
      row = r.data || { setting_key: f.key, setting_value: {} };
      work = Object.assign({}, SETTING_DEFAULTS[f.key] || {}, row.setting_value || {});
      saved = JSON.stringify(work);
      body.innerHTML = '<div class="a-panel"><div class="a-panel__body a-stack"><p class="a-muted">' + esc(f.lead) + '</p>' +
        (tab === 'availability' && work.maintenance ? '<p class="a-banner">Maintenance mode is ON. Visitors see the maintenance message.</p>' : '') +
        '<div class="a-form" data-fields></div>' +
        (tab === 'contact' ? '<p class="a-small a-muted">Spam protection is always on: a hidden honeypot field, length and format checks, at most 5 messages per hour from one connection and 10 per day from one email address, and duplicate messages are rejected.</p>' : '') +
        '<div class="a-row"><button type="button" class="a-btn a-btn--solid" data-save disabled>Save</button><button type="button" class="a-btn a-btn--ghost" data-hist>' + A.icon('history') + 'History</button>' +
        '<span class="a-small a-muted" data-st></span></div></div></div>';
      A.renderFields(A.$('[data-fields]', body), f.defs, {
        get: function (d) { var v = work[d.k]; return v == null ? '' : v; },
        set: function (d, v) {
          if (v === '' || v == null) delete work[d.k]; else work[d.k] = v;
          var dirty = JSON.stringify(work) !== saved;
          A.$('[data-save]', body).disabled = !dirty; A.setDirty(dirty ? 'Settings' : null);
        }
      });
    }).catch(function (e) { body.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });

    body.addEventListener('click', function (e) {
      if (e.target.closest('[data-hist]')) {
        A.history({ types: ['site_settings'], id: f.key, title: 'Settings', current: row, onRestored: function () { clearCache(); A.render(); } });
        return;
      }
      var b = e.target.closest('[data-save]'); if (!b) return;
      if (has(work.recipient_email) && !EMAIL.test(work.recipient_email)) { A.toast('The notification email address doesn\u2019t look right.', true); return; }
      if (work.default_image && !/^(https:\/\/|assets\/)/.test(work.default_image)) { A.toast('Choose the sharing image from the Media Library.', true); return; }
      var turningOn = tab === 'availability' && work.maintenance && !(row.setting_value || {}).maintenance;
      (turningOn ? A.confirm({ title: 'Turn on maintenance mode?', text: 'Visitors will see only the maintenance message until you turn it off here. The admin keeps working.', ok: 'Turn on', danger: true }) : Promise.resolve(true)).then(function (yes) {
        if (!yes) return;
        // setting rows hold the whole object; the SEO and Social tabs share one row, so merge with what is stored
        var fresh = A.db.from('site_settings').select('setting_value').eq('setting_key', f.key).maybeSingle();
        A.busy(b, fresh.then(function (r) {
          A.ok(r);
          var keys = f.defs.map(function (d) { return d.k; });
          var merged = Object.assign({}, (r.data && r.data.setting_value) || {});
          keys.forEach(function (k) { if (work[k] === undefined) delete merged[k]; else merged[k] = work[k]; });
          return A.db.from('site_settings').upsert({ setting_key: f.key, setting_value: merged, is_public: true }).select().single();
        })).then(function (r) {
          A.ok(r); row = r.data; saved = JSON.stringify(work); A.setDirty(null); b.disabled = true; clearCache();
          A.toast('Saved. The website uses it from the next page view.');
          if (tab === 'availability') A.render();
        }).catch(A.fail);
      });
    });
  }

  function security(el) {
    var body = A.$('[data-body]', el);
    var u = A.state.user || {}, s = A.state.status || {};
    body.innerHTML = '<div class="a-grid-2" style="align-items:start">' +
      '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Two-step verification</h2></div><div class="a-panel__body a-stack" data-mfa><p class="a-muted">Loading\u2026</p></div></div>' +
      '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Sign-in</h2></div><div class="a-panel__body a-stack">' +
        '<dl class="a-kv"><dt>Signed in as</dt><dd>' + esc(u.email || '') + '</dd><dt>Method</dt><dd>Google</dd>' +
        '<dt>Session level</dt><dd>' + esc(s.aal === 'aal2' ? 'Verified with two steps' : 'One step (Google)') + '</dd></dl>' +
        '<p class="a-small a-muted">Only the account listed as the owner in the database can use the admin. The database checks this on every change, so no setting in this browser can widen access. You are signed out after 30 minutes without activity.</p>' +
        '<div class="a-row"><button type="button" class="a-btn" data-out-all>Sign out on all devices</button></div>' +
      '</div></div></div>';
    var box = A.$('[data-mfa]', body);
    function drawMfa() {
      A.db.auth.mfa.listFactors().then(function (r) {
        A.ok(r);
        var all = (r.data && r.data.all) || [];
        var on = all.filter(function (f) { return f.factor_type === 'totp' && f.status === 'verified'; });
        if (on.length) {
          box.innerHTML = '<p>' + A.pill('published', 'On') + ' An authenticator app is required after Google sign-in.</p>' +
            '<ul class="a-list a-panel">' + on.map(function (f) {
              return '<li><div class="a-list__main"><p class="a-list__title">' + esc(f.friendly_name || 'Authenticator app') + '</p><p class="a-list__meta">Added ' + esc(A.date(f.created_at)) + '</p></div>' +
                '<button type="button" class="a-btn a-btn--sm a-btn--danger" data-unenroll="' + esc(f.id) + '">Remove</button></li>';
            }).join('') + '</ul>';
        } else {
          box.innerHTML = '<p>' + A.pill('draft', 'Off') + ' Recommended: after Google sign-in, also ask for a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password\u2026).</p>' +
            '<div class="a-row"><button type="button" class="a-btn a-btn--solid" data-enroll>Set up two-step verification</button></div>';
        }
      }).catch(function (e) { box.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    box.addEventListener('click', function (e) {
      var en = e.target.closest('[data-enroll]'), un = e.target.closest('[data-unenroll]');
      if (en) {
        // remove any half-finished setup first, then start a new one
        A.busy(en, A.db.auth.mfa.listFactors().then(function (r) {
          var stale = ((r.data && r.data.all) || []).filter(function (f) { return f.status !== 'verified'; });
          return Promise.all(stale.map(function (f) { return A.db.auth.mfa.unenroll({ factorId: f.id }); }));
        }).then(function () { return A.db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator ' + new Date().toISOString().slice(0, 10) }); })).then(function (r) {
          A.ok(r);
          var t = r.data.totp, factorId = r.data.id;
          var qr = /^data:image\/svg\+xml/.test(t.qr_code || '') ? t.qr_code : 'data:image/svg+xml;utf-8,' + encodeURIComponent(t.qr_code || '');
          var d = A.dialog({
            title: 'Set up two-step verification',
            body: '<div class="a-stack"><p>1. Scan this code with your authenticator app.</p>' +
              '<img src="' + esc(qr) + '" alt="QR code for your authenticator app" width="200" height="200" style="background:#fff;padding:8px;border-radius:6px">' +
              '<p class="a-small a-muted">Can\u2019t scan? Enter this key in the app: <code style="user-select:all">' + esc(t.secret) + '</code></p>' +
              '<div class="a-field"><label for="a-totp">2. Enter the 6-digit code the app shows</label><input id="a-totp" class="a-input a-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>' +
              '<p class="a-note a-note--warn a-small">After this, signing in needs your phone. If you lose it, the owner can remove the factor in Supabase \u203a Authentication \u203a Users.</p></div>',
            foot: '<button type="button" class="a-btn" data-dlg="close">Cancel</button><button type="button" class="a-btn a-btn--solid" data-verify>Turn on</button>',
            onClose: function () { drawMfa(); }
          });
          var input = A.$('#a-totp', d); input.focus();
          A.$('[data-verify]', d).addEventListener('click', function () {
            var code = input.value.trim();
            if (!/^\d{6}$/.test(code)) { input.focus(); A.toast('Enter the 6 digits.', true); return; }
            A.busy(this, A.db.auth.mfa.challengeAndVerify({ factorId: factorId, code: code })).then(function (v) {
              A.ok(v); A.log('enabled', 'mfa'); A.toast('Two-step verification is on.'); d.close();
              A.db.rpc('owner_status').then(function (s2) { if (!s2.error) A.state.status = s2.data; });
            }).catch(function () { A.toast('That code didn\u2019t work. Try the newest code.', true); input.select(); });
          });
        }).catch(A.fail);
      } else if (un) {
        A.confirm({ title: 'Remove two-step verification?', text: 'Signing in will need only Google again.', ok: 'Remove', danger: true }).then(function (y) {
          if (!y) return;
          A.busy(un, A.db.auth.mfa.unenroll({ factorId: un.getAttribute('data-unenroll') })).then(function (r) {
            A.ok(r); A.log('disabled', 'mfa'); A.toast('Two-step verification removed.'); drawMfa();
          }).catch(A.fail);
        });
      }
    });
    A.$('[data-out-all]', body).addEventListener('click', function () {
      A.confirm({ title: 'Sign out everywhere?', text: 'Every device signed in to this account is signed out, including this one.', ok: 'Sign out everywhere' }).then(function (y) {
        if (y) A.db.auth.signOut({ scope: 'global' }).then(function () { location.hash = ''; location.reload(); });
      });
    });
    drawMfa();
  }

  function backup(el) {
    var body = A.$('[data-body]', el);
    body.innerHTML = '<div class="a-panel" style="margin-bottom:20px"><div class="a-panel__head"><h2 class="a-h3">Backups</h2></div><div class="a-panel__body a-stack">' +
      '<p>Download everything managed here (profile, pages, projects, articles, notes, categories, media records, settings, drafts and messages) as one JSON file. Keep it somewhere safe.</p>' +
      '<p class="a-small a-muted">Images and PDFs live in Supabase Storage and are not inside this file: the file lists their addresses. Supabase also keeps its own daily database backups on paid plans; see BACKUP.md for the full routine. A copy saved in this browser is never treated as a backup.</p>' +
      '<div class="a-row"><button type="button" class="a-btn a-btn--solid" data-export>' + A.icon('upload') + 'Download backup</button></div>' +
      '<p class="a-small a-muted">To undo a change, use the History button on the item itself: the last 50 versions of every page, project, article, note, profile and setting are kept.</p>' +
      '</div></div>' +
      '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Activity log</h2><select class="a-select" data-type style="width:auto" aria-label="Filter activity"><option value="">Everything</option>' +
        '<option value="pages,page_sections,page">Pages</option><option value="projects">Projects</option><option value="articles">Articles</option><option value="notes">Notes</option>' +
        '<option value="media,media_collections">Media</option><option value="contact_messages">Messages</option><option value="comments">Comments</option>' +
        '<option value="profile,site_settings">Profile & settings</option><option value="session,mfa,backup">Sign-ins & security</option></select></div><div data-log></div></div>';
    var page = 0, SIZE = 30, types = '';
    function draw() {
      var log = A.$('[data-log]', body);
      var q = A.db.from('activity_log').select('action, entity_type, summary, created_at', { count: 'exact' }).order('id', { ascending: false }).range(page * SIZE, page * SIZE + SIZE - 1);
      if (types) q = q.in('entity_type', types.split(','));
      q.then(function (r) {
        A.ok(r);
        var pages = Math.max(1, Math.ceil((r.count || 0) / SIZE));
        log.innerHTML = r.data.length ? '<ul class="a-list">' + r.data.map(activityItem).join('') + '</ul>' +
          (pages > 1 ? '<div class="a-pager"><span>Page ' + (page + 1) + ' of ' + pages + '</span><span class="a-row"><button type="button" class="a-btn a-btn--sm" data-p="-1"' + (page ? '' : ' disabled') + '>Newer</button>' +
            '<button type="button" class="a-btn a-btn--sm" data-p="1"' + (page < pages - 1 ? '' : ' disabled') + '>Older</button></span></div>' : '')
          : '<div class="a-empty"><strong>No activity recorded.</strong></div>';
      }).catch(function (e) { log.innerHTML = '<p class="a-panel__body a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    body.addEventListener('click', function (e) {
      var p = e.target.closest('[data-p]'); if (p) { page += +p.getAttribute('data-p'); draw(); return; }
      var x = e.target.closest('[data-export]'); if (!x) return;
      A.busy(x, A.db.rpc('export_backup')).then(function (r) {
        A.ok(r);
        var blob = new Blob([JSON.stringify(r.data, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'bishal-website-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        A.log('exported', 'backup'); A.toast('Backup downloaded.');
      }).catch(A.fail);
    });
    A.$('[data-type]', body).addEventListener('change', function (e) { types = e.target.value; page = 0; draw(); });
    draw();
  }

  function settings(el, route) {
    var tab = route.parts[0] || 'general';
    if (!SET_TABS.some(function (t) { return t[0] === tab; })) tab = 'general';
    A.crumbs([['Settings', '#/settings'], [SET_TABS.filter(function (t) { return t[0] === tab; })[0][1]]]);
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">Settings</h1><p class="a-lead">Site-wide details, search and sharing, the contact form, availability, security and backups.</p></div></div>' +
      settingsTabs(tab) + '<div data-body></div>';
    if (tab === 'security') security(el);
    else if (tab === 'backup') backup(el);
    else settingForm(el, tab);
  }

  A.modules.overview = { render: overview };
  A.modules.profile = { render: profile };
  A.modules.appearance = { render: appearance };
  A.modules.settings = { render: settings };
})();
