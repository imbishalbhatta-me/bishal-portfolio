/* ==========================================================================
   Admin core: client, helpers, UI kit, router, layout, sign-in gate
   Every permission is enforced by the database (supabase/schema.sql and
   supabase/cms-migration.sql). Hiding something here is only convenience.
   ========================================================================== */
(function () {
  'use strict';

  var A = (window.ADM = window.ADM || {});
  var SITE = window.SITE || {};
  var cfg = SITE.supabase || {};
  A.cfg = cfg;
  A.modules = {};
  A.state = { user: null, status: null, counts: {} };

  /* ---------------- helpers ---------------- */
  var esc = A.esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  A.$ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  A.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  A.icon = function (id) { return '<svg aria-hidden="true"><use href="#a-' + id + '"/></svg>'; };
  A.clone = function (v) { return v == null ? v : JSON.parse(JSON.stringify(v)); };
  A.same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  A.slugify = function (t) {
    return String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'untitled';
  };
  A.get = function (obj, path) { return String(path).split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj); };
  A.set = function (obj, path, val) {
    var keys = String(path).split('.'), o = obj;
    for (var i = 0; i < keys.length - 1; i++) { if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {}; o = o[keys[i]]; }
    if (val === undefined) delete o[keys[keys.length - 1]]; else o[keys[keys.length - 1]] = val;
  };
  A.date = function (iso, withTime) {
    if (!iso) return '\u2014';
    var d = new Date(iso);
    var s = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return withTime ? s + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : s;
  };
  A.ago = function (iso) {
    if (!iso) return '';
    var s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.round(s / 86400) + ' d ago';
    return A.date(iso);
  };
  A.toLocalInput = function (iso) {
    if (!iso) return '';
    var d = new Date(iso), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  };
  A.fromLocalInput = function (v) { return v ? new Date(v).toISOString() : null; };
  A.bytes = function (n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; };
  A.siteUrl = function (path) { return new URL('../' + (path || ''), location.href).href; };
  A.assetUrl = function (src) {
    if (!src) return '';
    if (/^(https?:)?\/\//i.test(src) || /^data:/i.test(src)) return src;
    var p = String(src).replace(/^\//, '');
    if (!/\.[a-z0-9]{2,4}(\?.*)?$/i.test(p)) p += '.jpg';      // built-in images are stored without extension
    return '../' + p;
  };
  A.isUrl = function (u) { return /^https?:\/\//i.test(u || ''); };
  A.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; };

  /* Database calls: one place for errors in plain words */
  A.ok = function (r) { if (r && r.error) throw r.error; return r; };
  A.friendly = function (err) {
    var m = (err && (err.message || err.error_description)) || String(err || '');
    var code = err && err.code;
    if (code === '23505') return /slug/.test(m) ? 'That web address (slug) is already used. Choose another one.' : 'Something with the same name already exists.';
    if (code === '42501' || /row-level security|permission denied|Only the site owner/i.test(m)) return 'Not allowed. Your session may have expired: please sign in again.';
    if (code === 'PGRST202' || code === '42883' || code === '42P01' || /Could not find the (function|table)|does not exist/i.test(m)) return 'This part of the database is missing. Run supabase/cms-migration.sql in Supabase (see CMS-SETUP.md).';
    if (code === '23514') return 'One of the values isn\u2019t allowed (too long, or the wrong format).';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'The database couldn\u2019t be reached. Check your connection and try again.';
    if (/JWT|expired/i.test(m)) return 'Your session expired. Please sign in again.';
    return m || 'Something went wrong.';
  };

  /* ---------------- toasts, dialogs ---------------- */
  A.toast = function (text, bad) {
    var box = document.getElementById('a-toasts');
    var t = document.createElement('div');
    t.className = 'a-toast' + (bad ? ' a-toast--bad' : '');
    t.textContent = text;
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, bad ? 7000 : 3200);
  };
  A.fail = function (err) { if (window.console) console.error(err); A.toast(A.friendly(err), true); };

  A.dialog = function (o) {
    var d = document.createElement('dialog');
    d.className = 'a-dialog' + (o.wide ? ' a-dialog--wide' : '');
    d.setAttribute('aria-labelledby', 'a-dlg-title');
    d.innerHTML = '<div class="a-dialog__head"><h2 class="a-h2" id="a-dlg-title">' + esc(o.title) + '</h2>' +
      '<button type="button" class="a-btn a-btn--ghost a-btn--icon" data-dlg="close" aria-label="Close">' + A.icon('close') + '</button></div>' +
      '<div class="a-dialog__body">' + (o.body || '') + '</div>' +
      (o.foot !== false ? '<div class="a-dialog__foot">' + (o.foot || '<button type="button" class="a-btn" data-dlg="close">Close</button>') + '</div>' : '');
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.closest('[data-dlg="close"]')) d.close();
    });
    d.addEventListener('close', function () { setTimeout(function () { d.remove(); }, 0); if (o.onClose) o.onClose(); });
    d.showModal();
    return d;
  };
  A.confirm = function (o) {
    return new Promise(function (resolve) {
      var done = false;
      var d = A.dialog({
        title: o.title || 'Are you sure?',
        body: '<div class="a-stack">' + (o.html || '<p>' + esc(o.text || '') + '</p>') + '</div>',
        foot: '<button type="button" class="a-btn" data-dlg="close">' + esc(o.cancel || 'Cancel') + '</button>' +
              '<button type="button" class="a-btn ' + (o.danger ? 'a-btn--danger' : 'a-btn--solid') + '" data-ok>' + esc(o.ok || 'Confirm') + '</button>',
        onClose: function () { if (!done) resolve(false); }
      });
      d.querySelector('[data-ok]').addEventListener('click', function () { done = true; d.close(); resolve(true); });
      setTimeout(function () { var b = d.querySelector('[data-ok]'); if (b && !o.danger) b.focus(); }, 30);
    });
  };
  A.busy = function (btn, promise) {
    if (!btn) return promise;
    btn.classList.add('is-busy'); btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    return Promise.resolve(promise).then(function (v) { done(); return v; }, function (e) { done(); throw e; });
    function done() { btn.classList.remove('is-busy'); btn.disabled = false; btn.removeAttribute('aria-busy'); }
  };

  /* Status pill for any publishable row */
  A.statusOf = function (row) {
    if (!row) return 'draft';
    if (row.status === 'published' && row.published_at && Date.parse(row.published_at) > Date.now()) return 'scheduled';
    return row.status || 'draft';
  };
  A.pill = function (status, label) {
    var names = { published: 'Published', draft: 'Draft', archived: 'Archived', scheduled: 'Scheduled', hidden: 'Hidden', visible: 'Visible',
      reported: 'Reported', new: 'New', read: 'Read', replied: 'Replied', pending: 'Unpublished changes' };
    return '<span class="a-pill a-pill--' + esc(status) + '">' + esc(label || names[status] || status) + '</span>';
  };

  /* ---------------- unsaved-changes guard ---------------- */
  var dirty = null;
  A.setDirty = function (label) { dirty = label || null; };
  A.isDirty = function () { return !!dirty; };
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------- activity (actions that are not row changes) ---------------- */
  A.log = function (action, type, id, summary) {
    return A.db.rpc('log_activity', { p_action: action, p_entity_type: type, p_entity_id: id ? String(id) : null, p_summary: summary || null })
      .then(function () {}, function () {});
  };

  /* ---------------- drafts table helpers ---------------- */
  A.drafts = {
    get: function (type, key) {
      return A.db.from('drafts').select('data, updated_at, base_updated_at').eq('entity_type', type).eq('entity_key', String(key)).maybeSingle()
        .then(function (r) { A.ok(r); return r.data; });
    },
    save: function (type, key, data, base) {
      return A.db.from('drafts').upsert({ entity_type: type, entity_key: String(key), data: data, base_updated_at: base || null },
        { onConflict: 'entity_type,entity_key' }).select('updated_at').single().then(function (r) { A.ok(r); return r.data; });
    },
    remove: function (type, key) {
      return A.db.from('drafts').delete().eq('entity_type', type).eq('entity_key', String(key)).then(A.ok);
    }
  };

  /* The public bundle as the owner sees it (published only; drafts are merged by each editor) */
  A.bundle = function () {
    return A.db.rpc('site_bundle').then(function (r) { A.ok(r); return r.data || {}; });
  };

  /* ---------------- version history dialog ---------------- */
  function flat(obj, prefix, out) {
    out = out || {};
    Object.keys(obj || {}).forEach(function (k) {
      var v = obj[k], key = prefix ? prefix + '.' + k : k;
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length && key.split('.').length < 4) flat(v, key, out);
      else out[key] = v;
    });
    return out;
  }
  function show(v) {
    if (v == null || v === '') return '\u2014';
    if (typeof v === 'object') return JSON.stringify(v, null, 1);
    return String(v);
  }
  A.diff = function (before, after) {
    var a = flat(before), b = flat(after), keys = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) { keys[k] = 1; });
    var rows = Object.keys(keys).filter(function (k) { return !/(^|\.)updated_at$|^id$/.test(k) && !A.same(a[k], b[k]); });
    if (!rows.length) return '<p class="a-muted">No differences from the current version.</p>';
    return '<div class="a-diff">' + rows.map(function (k) {
      return '<div class="a-diff__row"><p class="a-diff__k">' + esc(k) + '</p><div class="a-diff__v">' +
        '<div class="a-diff__old" aria-label="That version">' + esc(show(a[k])) + '</div>' +
        '<div class="a-diff__new" aria-label="Current">' + esc(show(b[k])) + '</div></div></div>';
    }).join('') + '</div>';
  };
  /* o: { types: ['projects'] or ['page'], id, current (object), title, onRestored } */
  A.history = function (o) {
    var d = A.dialog({ title: 'History \u00b7 ' + (o.title || ''), wide: true, body: '<p class="a-muted">Loading\u2026</p>' });
    var body = d.querySelector('.a-dialog__body');
    A.db.from('content_versions').select('id, entity_type, action, label, data, created_at').in('entity_type', o.types)
      .eq('entity_id', String(o.id)).order('id', { ascending: false }).limit(50).then(function (r) {
        A.ok(r);
        if (!r.data.length) { body.innerHTML = '<div class="a-empty"><strong>No earlier versions yet.</strong>Every time this is saved or published, the version before is kept here (the last 50).</div>'; return; }
        body.innerHTML = '<p class="a-muted a-small" style="margin-bottom:12px">Left: that version. Right: what is live now. Restoring makes that version live again; the current one is kept in this history.</p>' +
          '<ul class="a-list a-panel">' + r.data.map(function (v) {
            return '<li><div class="a-list__main"><p class="a-list__title">' + esc(v.label || v.entity_type) + '</p>' +
              '<p class="a-list__meta">' + esc(A.date(v.created_at, true)) + ' \u00b7 ' + esc(v.action === 'snapshot' ? 'before a publish' : v.action === 'delete' ? 'before it was deleted' : 'before a change') + '</p></div>' +
              '<button class="a-btn a-btn--sm" type="button" data-compare="' + v.id + '">Compare</button>' +
              '<button class="a-btn a-btn--sm" type="button" data-restore="' + v.id + '">Restore</button></li>' +
              '<li hidden data-diff="' + v.id + '"><div style="width:100%"></div></li>';
          }).join('') + '</ul>';
        var byId = {}; r.data.forEach(function (v) { byId[v.id] = v; });
        body.addEventListener('click', function (e) {
          var c = e.target.closest('[data-compare]');
          if (c) {
            var row = body.querySelector('[data-diff="' + c.getAttribute('data-compare') + '"]');
            row.hidden = !row.hidden;
            if (!row.hidden) row.firstChild.innerHTML = A.diff(byId[c.getAttribute('data-compare')].data, o.current || {});
            return;
          }
          var b = e.target.closest('[data-restore]');
          if (!b) return;
          A.confirm({ title: 'Restore this version?', text: 'It becomes the live version straight away. What is live now stays in the history, so you can switch back.', ok: 'Restore' }).then(function (yes) {
            if (!yes) return;
            A.busy(b, A.db.rpc('restore_version', { p_id: +b.getAttribute('data-restore') })).then(function (r2) {
              A.ok(r2); A.toast('Version restored.'); d.close(); if (o.onRestored) o.onRestored();
            }).catch(A.fail);
          });
        });
      }).catch(function (e) { body.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
  };

  /* ---------------- router ---------------- */
  A.route = { name: 'overview', parts: [], query: {} };
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var q = {}, qi = h.indexOf('?');
    if (qi > -1) { h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, qi); }
    var parts = h.split('/').filter(Boolean);
    return { name: parts[0] || 'overview', parts: parts.slice(1), query: q };
  }
  A.go = function (hash) { if (location.hash === hash) render(); else location.hash = hash; };
  var lastHash = location.hash;
  window.addEventListener('hashchange', function () {
    if (dirty && location.hash !== lastHash) {
      var target = location.hash;
      history.replaceState(null, '', lastHash || '#/');
      A.confirm({ title: 'Leave without saving?', text: 'You have unsaved changes in ' + dirty + '. If you leave now they will be lost.', ok: 'Leave', danger: true }).then(function (yes) {
        if (yes) { dirty = null; location.hash = target; }
      });
      return;
    }
    lastHash = location.hash;
    render();
  });

  /* ---------------- layout ---------------- */
  var root = document.getElementById('admin');
  A.crumbs = function (items) {
    var el = document.getElementById('a-crumbs');
    if (!el) return;
    el.innerHTML = items.map(function (it, i) {
      var last = i === items.length - 1;
      return (i ? '<span aria-hidden="true">/</span>' : '') + (it[1] && !last ? '<a href="' + esc(it[1]) + '">' + esc(it[0]) + '</a>' : '<span>' + esc(it[0]) + '</span>');
    }).join('');
    document.title = items[items.length - 1][0] + ' \u2014 Admin \u2014 Bishal Bhatta';
  };
  function layout() {
    var u = A.state.user || {};
    var meta = u.user_metadata || {};
    var name = meta.full_name || meta.name || u.email || 'Owner';
    var pic = /^https:\/\//.test(meta.avatar_url || '') ? meta.avatar_url : null;
    root.innerHTML =
      '<div class="a-app" id="a-app">' +
        '<aside class="a-side" id="a-side" aria-label="Admin navigation">' +
          '<a class="a-brand" href="#/overview"><span class="a-brand__mark" aria-hidden="true"></span><span class="a-brand__name">BISHAL BHATTA</span><span class="a-brand__tag">Admin</span></a>' +
          '<nav class="a-nav"><ul>' + window.CMS_SCHEMA.nav.map(function (n) {
            return '<li><a href="#/' + n[0] + '" data-nav="' + n[0] + '"><span>' + esc(n[1]) + '</span><span class="a-badge" data-count="' + n[0] + '" hidden></span></a></li>';
          }).join('') + '</ul></nav>' +
          '<div class="a-side__foot"><strong>Not done yet.</strong>Not even close\u2026</div>' +
        '</aside>' +
        '<div class="a-main">' +
          '<header class="a-top">' +
            '<button type="button" class="a-btn a-btn--ghost a-btn--icon a-top__menu" id="a-menu" aria-label="Open navigation" aria-expanded="false">' + A.icon('menu') + '</button>' +
            '<nav class="a-crumbs" id="a-crumbs" aria-label="Breadcrumb"></nav>' +
            '<div class="a-top__actions">' +
              '<a class="a-btn a-btn--ghost a-top__site" href="../" target="_blank" rel="noopener">' + A.icon('ext') + '<span>View website</span></a>' +
              '<button type="button" class="a-btn a-btn--ghost a-btn--icon" id="a-theme" aria-label="Switch admin theme">' + A.icon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon') + '</button>' +
              '<div class="a-account"><button type="button" class="a-btn a-btn--ghost" id="a-acct" aria-expanded="false" aria-haspopup="true">' +
                '<span class="a-avatar">' + (pic ? '<img src="' + esc(pic) + '" alt="" referrerpolicy="no-referrer">' : esc(name.charAt(0))) + '</span><span class="vh">Account</span></button>' +
                '<div class="a-account__menu" id="a-acct-menu" hidden><p><strong>' + esc(name) + '</strong>' + esc(u.email || '') + '</p>' +
                  '<a href="#/settings/security">Security & sign-in</a><a href="#/settings/backup">Backups & activity</a>' +
                  '<button type="button" data-signout>Sign out</button></div></div>' +
            '</div>' +
          '</header>' +
          '<main id="a-main" class="a-content" tabindex="-1"></main>' +
        '</div>' +
      '</div>';
    var app = document.getElementById('a-app');
    document.getElementById('a-menu').addEventListener('click', function () {
      var open = !app.classList.contains('is-nav-open');
      app.classList.toggle('is-nav-open', open);
      this.setAttribute('aria-expanded', String(open));
      var scrim = document.querySelector('.a-scrim');
      if (open && !scrim) { scrim = document.createElement('div'); scrim.className = 'a-scrim'; scrim.addEventListener('click', closeNav); document.body.appendChild(scrim); }
      if (!open && scrim) scrim.remove();
    });
    function closeNav() { app.classList.remove('is-nav-open'); var s = document.querySelector('.a-scrim'); if (s) s.remove(); }
    A.$$('.a-nav a').forEach(function (a) { a.addEventListener('click', closeNav); });
    var acct = document.getElementById('a-acct'), menu = document.getElementById('a-acct-menu');
    acct.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; acct.setAttribute('aria-expanded', String(!menu.hidden)); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.a-account')) { menu.hidden = true; acct.setAttribute('aria-expanded', 'false'); } });
    menu.addEventListener('click', function (e) { if (e.target.closest('[data-signout]')) A.signOut(); else menu.hidden = true; });
    document.getElementById('a-theme').addEventListener('click', function () {
      var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', t);
      try { localStorage.setItem('bb-admin-theme', t); } catch (e) {}
      this.innerHTML = A.icon(t === 'dark' ? 'sun' : 'moon');
    });
  }

  A.refreshCounts = function () {
    return A.db.rpc('dashboard_stats').then(function (r) {
      if (r.error) return;
      var s = r.data || {};
      A.state.counts = s;
      var set = function (k, n) { var b = document.querySelector('[data-count="' + k + '"]'); if (b) { b.textContent = n; b.hidden = !n; } };
      set('messages', s.messages_unread || 0);
      set('community', s.comments_reported || 0);
    });
  };

  function render() {
    if (!document.getElementById('a-app')) return;
    var r = A.route = parseHash();
    var mod = A.modules[r.name] || A.modules.overview;
    A.$$('.a-nav a').forEach(function (a) {
      if (a.getAttribute('data-nav') === r.name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var main = document.getElementById('a-main');
    main.className = 'a-content';
    main.innerHTML = '<p class="a-muted">Loading\u2026</p>';
    dirty = null;
    try { mod.render(main, r); } catch (e) { A.fail(e); }
    if (A.db) A.refreshCounts();
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  A.render = render;

  /* ---------------- sign-in gate ---------------- */
  function gate(title, sub, text, actions, fine) {
    root.innerHTML = '<div class="a-gate"><div class="a-gate__card">' +
      '<p class="a-gate__mark">BISHAL BHATTA</p><h1 class="a-gate__title">' + esc(title) + '</h1>' +
      (sub ? '<p class="a-gate__sub">' + esc(sub) + '</p>' : '') +
      '<div class="a-gate__text">' + text + '</div><div class="a-gate__actions">' + (actions || '') + '</div>' +
      (fine ? '<p class="a-gate__fine">' + fine + '</p>' : '') + '</div></div>';
  }
  A.signIn = function () {
    return A.db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
  };
  A.signOut = function () {
    return A.log('signed_out', 'session').then(function () { return A.db.auth.signOut(); }).then(function () { location.hash = ''; location.reload(); });
  };

  function signInScreen(note) {
    gate('Admin', 'Not done yet.', (note ? '<p class="a-note a-note--warn" style="margin-bottom:14px">' + esc(note) + '</p>' : '') +
      '<p>Sign in with the site owner\u2019s Google account to manage the website.</p>',
      '<button class="a-btn a-btn--solid" type="button" id="a-signin">Continue with Google</button>',
      'There is no public sign-up for the admin. Only the account listed as the owner in the database can open it.');
    document.getElementById('a-signin').addEventListener('click', function () { A.busy(this, A.signIn()); });
  }
  function notOwnerScreen() {
    gate('Not the owner', null, '<p>You are signed in as <strong>' + esc((A.state.user || {}).email) + '</strong>, which isn\u2019t the site owner, so there is nothing to manage here.</p>',
      '<button class="a-btn" type="button" id="a-out">Sign out</button>');
    document.getElementById('a-out').addEventListener('click', function () { A.db.auth.signOut().then(function () { location.reload(); }); });
  }
  function mfaScreen() {
    gate('Two-step verification', null, '<p>Enter the 6-digit code from your authenticator app.</p>' +
      '<form id="a-mfa" class="a-form" style="margin-top:16px" novalidate><div class="a-field"><label for="a-mfa-code">Code</label>' +
      '<input id="a-mfa-code" class="a-input a-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></div>' +
      '<p class="a-field__err" id="a-mfa-err" role="alert"></p><button class="a-btn a-btn--solid" type="submit">Verify</button></form>',
      '<button class="a-btn a-btn--ghost" type="button" id="a-out">Sign out</button>');
    document.getElementById('a-out').addEventListener('click', function () { A.db.auth.signOut().then(function () { location.reload(); }); });
    var form = document.getElementById('a-mfa'), input = document.getElementById('a-mfa-code');
    input.focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type="submit"]'), err = document.getElementById('a-mfa-err');
      if (!/^\d{6}$/.test(input.value.trim())) { err.textContent = 'Enter the 6 digits.'; return; }
      A.busy(btn, A.db.auth.mfa.listFactors().then(function (r) {
        A.ok(r);
        var f = (r.data.totp || []).filter(function (x) { return x.status === 'verified'; })[0];
        if (!f) throw new Error('No authenticator is set up.');
        return A.db.auth.mfa.challengeAndVerify({ factorId: f.id, code: input.value.trim() });
      })).then(function (r) { A.ok(r); start(); })
        .catch(function () { err.textContent = 'That code didn\u2019t work. Check the time on your phone and try the newest code.'; input.select(); });
    });
  }

  /* Sign out after 30 minutes without any activity in the admin */
  var IDLE_MS = 30 * 60 * 1000, idleTimer, warnTimer;
  function idle() {
    clearTimeout(idleTimer); clearTimeout(warnTimer);
    warnTimer = setTimeout(function () { A.toast('You will be signed out in 2 minutes because of inactivity.'); }, IDLE_MS - 120000);
    idleTimer = setTimeout(function () {
      if (dirty) { A.toast('Signed out soon: save your work.', true); idleTimer = setTimeout(A.signOut, 120000); return; }
      A.signOut();
    }, IDLE_MS);
  }
  ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { window.addEventListener(ev, A.debounce(idle, 1000), { passive: true, capture: true }); });

  var started = false, inflight = null;
  function start() {
    if (inflight) return inflight;
    inflight = run().then(function () { inflight = null; }, function () { inflight = null; });
    return inflight;
  }
  function run() {
    return A.db.auth.getSession().then(function (r) {
      var session = r.data && r.data.session;
      if (!session) { signInScreen(); return; }
      A.state.user = session.user;
      return A.db.rpc('owner_status').then(function (s) {
        if (s.error) {
          // migration not run yet: fall back to the original owner check
          return A.db.rpc('is_owner').then(function (o) {
            A.ok(o);
            return { listed: o.data === true, owner: o.data === true, mfa_enrolled: false, aal: 'aal1', legacy: true };
          });
        }
        return s.data;
      }).then(function (st) {
        A.state.status = st;
        if (!st.listed) { notOwnerScreen(); return; }
        if (!st.owner && st.mfa_enrolled) { mfaScreen(); return; }
        if (!st.owner) { notOwnerScreen(); return; }
        layout();
        idle();
        if (!started) { started = true; A.log('signed_in', 'session', null, A.state.user.email); }
        render();
      });
    }).catch(function (e) {
      gate('Admin', null, '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>', '<button class="a-btn" type="button" id="a-retry">Try again</button>');
      document.getElementById('a-retry').addEventListener('click', function () { location.reload(); });
    });
  }

  A.boot = function () {
    if (!cfg.url || !cfg.anonKey) {
      gate('Admin', null, '<p>The database isn\u2019t connected. Add the Supabase project URL and publishable key to <code>js/content.js</code>.</p>');
      return;
    }
    if (!window.supabase || !window.supabase.createClient) {
      gate('Admin', null, '<p class="a-note a-note--bad">The database library didn\u2019t load. Reload the page.</p>');
      return;
    }
    A.db = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce', autoRefreshToken: true } });
    A.db.auth.onAuthStateChange(function (event) {
      if (event === 'SIGNED_OUT') { if (started) location.reload(); }
      else if (event === 'SIGNED_IN' && !started) start();
    });
    start();
  };
})();
