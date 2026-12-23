/* ==========================================================================
   Bishal Bhatta — Writing & Notes backend (Supabase)
   Turns on only when SITE.supabase.url and SITE.supabase.anonKey are set
   in js/content.js. The anon key is public by design: what anyone can do
   with it is limited by the database rules in supabase/schema.sql.

   Provides window.BB_WRITING_READY (a promise that loads published content)
   and window.BB_WRITING_BACKEND (notes paging/search, likes, comments,
   sign-in) for js/writing.js, and window.BB_SUPABASE for the admin page.
   ========================================================================== */
(function () {
  'use strict';

  var cfg = (window.SITE || {}).supabase || {};
  if (!cfg.url || !cfg.anonKey) return;              // static mode: nothing to do

  var VENDOR = 'js/vendor/supabase-js-2.120.1.min.js';
  var base = document.documentElement.getAttribute('data-base') || '';
  var client = null, user = null, profile = null, owner = false;
  var authListeners = [];

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = function () { reject(new Error('script')); };
      document.head.appendChild(s);
    });
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nowIso() { return new Date().toISOString(); }
  function check(r) { if (r.error) throw r.error; return r; }

  /* ---------- mapping database rows to the page's shapes ---------- */
  function mapArticle(a) {
    return {
      id: a.id, slug: a.slug, title: a.title, subtitle: a.subtitle, excerpt: a.excerpt, content: a.content || '',
      cover_image: a.cover_image ? { src: a.cover_image, alt: a.cover_alt || '' } : null,
      category: a.categories ? a.categories.name : null, tags: a.tags || [],
      published_at: a.published_at, reading_time: a.reading_time, status: a.status, featured: a.featured,
      featured_primary: a.featured_primary === true, featured_order: a.featured_order == null ? null : a.featured_order,
      seo_title: a.seo_title || null, seo_description: a.seo_description || null
    };
  }
  function mapNote(n) {
    return {
      id: n.id, slug: n.slug, title: n.title || null, content: n.content,
      image: n.image_url ? { src: n.image_url, alt: n.image_alt || '' } : null,
      category: n.categories ? n.categories.name : null, status: n.status, published_at: n.published_at,
      /* added by supabase/writing-featured-migration.sql; absent until it runs */
      author_name: n.author_name || null, author_image: n.author_image || null,
      source: n.source || null, source_url: n.source_url || null,
      featured: n.featured === true, featured_primary: n.featured_primary === true,
      featured_order: n.featured_order == null ? null : n.featured_order
    };
  }

  var categoryIds = {};

  /* ---------- auth ---------- */
  function refreshUser(session) {
    user = session && session.user ? session.user : null;
    profile = null; owner = false;
    if (!user) return Promise.resolve();
    return Promise.all([
      client.from('profiles').select('id, display_name, profile_image').eq('id', user.id).maybeSingle(),
      client.rpc('is_owner')
    ]).then(function (r) {
      profile = r[0].data || { id: user.id, display_name: 'Reader' };
      owner = r[1].data === true;
    });
  }
  function signIn() {
    var back = location.href.split('#')[0];
    return client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } });
  }
  function signOut() { return client.auth.signOut(); }
  function onAuth(fn) { authListeners.push(fn); }

  /* A small sign-in prompt, shown when someone tries to like or comment */
  var dialog;
  function askToSignIn(reason) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'w-signin';
      dialog.setAttribute('aria-labelledby', 'w-signin-title');
      dialog.innerHTML = '<h2 class="w-signin__title" id="w-signin-title">Join the conversation</h2>' +
        '<p class="w-signin__text"></p>' +
        '<div class="w-signin__actions"><button type="button" class="btn-solid" data-signin><span class="btn-solid__label">Continue with Google</span></button>' +
        '<button type="button" class="w-clear" data-close>Not now</button></div>' +
        '<p class="w-signin__fine">Only your name and profile picture are shown. Your email is never displayed.</p>';
      document.body.appendChild(dialog);
      dialog.addEventListener('click', function (e) {
        if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
        if (e.target.closest('[data-signin]')) signIn();
      });
    }
    dialog.querySelector('.w-signin__text').textContent = reason || 'Sign in to like notes and join the discussion.';
    if (dialog.showModal) dialog.showModal(); else signIn();
  }

  /* ---------- content ---------- */
  function loadContent() {
    var W = (window.SITE.writing = window.SITE.writing || {});
    return Promise.all([
      client.from('categories').select('id, kind, name, position').order('position'),
      client.from('articles').select('*, categories(name)')
        .eq('status', 'published').lte('published_at', nowIso()).order('published_at', { ascending: false })
    ]).then(function (r) {
      check(r[0]); check(r[1]);
      W.articleCategories = r[0].data.filter(function (c) { return c.kind === 'article'; }).map(function (c) { return c.name; });
      W.noteCategories = r[0].data.filter(function (c) { return c.kind === 'note'; }).map(function (c) { return c.name; });
      r[0].data.forEach(function (c) { categoryIds[c.kind + ':' + c.name] = c.id; });
      W.articles = r[1].data.map(mapArticle);
      W.notes = [];
      if (window.BBCMS && window.BBCMS.previewWriting) window.BBCMS.previewWriting(W);
    });
  }

  function listNotes(o) {
    var q = client.from('notes').select('*, categories(name)', { count: 'exact' })
      .eq('status', 'published').lte('published_at', nowIso()).order('published_at', { ascending: false })
      .range(o.offset || 0, (o.offset || 0) + o.limit - 1);
    if (o.cat && o.cat !== 'All' && categoryIds['note:' + o.cat]) q = q.eq('category_id', categoryIds['note:' + o.cat]);
    if (o.q) q = q.ilike('content', '%' + o.q.replace(/[%_\\]/g, '\\$&') + '%');
    return q.then(function (r) { check(r); return { rows: r.data.map(mapNote), total: r.count || 0 }; });
  }
  /* Notes marked featured in the admin panel (Writing › Featured). Before the
     featured migration runs the column does not exist: then nothing is featured. */
  function featuredNotes() {
    var pv = window.BBCMS && window.BBCMS.previewFeaturedNotes && window.BBCMS.previewFeaturedNotes();
    if (pv) return Promise.resolve(pv);
    return client.from('notes').select('*, categories(name)')
      .eq('status', 'published').lte('published_at', nowIso()).eq('featured', true)
      .order('featured_order', { ascending: true }).order('published_at', { ascending: false }).limit(12)
      .then(function (r) { if (r.error) return []; return r.data.map(mapNote); }, function () { return []; });
  }
  function getNote(slug) {
    if (!slug) return Promise.resolve(null);
    var pv = window.BBCMS && window.BBCMS.previewNote && window.BBCMS.previewNote(slug);
    if (pv) return Promise.resolve(pv);
    return client.from('notes').select('*, categories(name)')
      .eq('slug', slug).eq('status', 'published').lte('published_at', nowIso()).maybeSingle()
      .then(function (r) { check(r); return r.data ? mapNote(r.data) : null; });
  }

  /* ---------- likes & counts ---------- */
  function mountEngagement(scope) {
    var cards = Array.prototype.slice.call((scope || document).querySelectorAll('[data-note]'))
      .filter(function (c) { return !c.hasAttribute('data-engaged'); });
    if (!cards.length) return;
    cards.forEach(function (c) { c.setAttribute('data-engaged', ''); });
    var ids = cards.map(function (c) { return c.getAttribute('data-note'); });
    var mineQ = user ? client.from('likes').select('note_id').eq('user_id', user.id).in('note_id', ids) : Promise.resolve({ data: [] });
    Promise.all([client.from('note_stats').select('note_id, likes, comments').in('note_id', ids), mineQ]).then(function (r) {
      var stats = {}; (r[0].data || []).forEach(function (s) { stats[s.note_id] = s; });
      var mine = {}; (r[1].data || []).forEach(function (l) { mine[l.note_id] = true; });
      cards.forEach(function (c) {
        var id = c.getAttribute('data-note'), s = stats[id] || { likes: 0, comments: 0 };
        var lc = c.querySelector('[data-like-count]'), cc = c.querySelector('[data-comment-count]');
        if (lc) lc.textContent = s.likes;
        if (cc) cc.textContent = s.comments;
        var btn = c.querySelector('[data-like]');
        if (btn) btn.setAttribute('aria-pressed', mine[id] ? 'true' : 'false');
      });
    });
    cards.forEach(function (c) {
      var btn = c.querySelector('[data-like]'); if (!btn) return;
      btn.addEventListener('click', function () {
        if (!user) { askToSignIn('Sign in to like this note.'); return; }
        if (btn.getAttribute('aria-busy') === 'true') return;     // one request at a time
        var on = btn.getAttribute('aria-pressed') !== 'true';
        var countEl = btn.querySelector('[data-like-count]');
        var before = +countEl.textContent || 0;
        btn.setAttribute('aria-busy', 'true');
        btn.setAttribute('aria-pressed', String(on));
        countEl.textContent = Math.max(0, before + (on ? 1 : -1));
        var id = c.getAttribute('data-note');
        var req = on ? client.from('likes').insert({ note_id: id, user_id: user.id })
                     : client.from('likes').delete().eq('note_id', id).eq('user_id', user.id);
        req.then(function (r) {
          if (r.error && !(on && r.error.code === '23505')) throw r.error;   // already liked counts as liked
        }).catch(function () {
          btn.setAttribute('aria-pressed', String(!on));
          countEl.textContent = before;
          announce('That didn\u2019t go through. Please try again.');
        }).then(function () { btn.removeAttribute('aria-busy'); });
      });
    });
  }

  var liveRegion;
  function announce(text) {
    if (!liveRegion) {
      liveRegion = document.createElement('p'); liveRegion.className = 'w-toast'; liveRegion.setAttribute('role', 'status');
      document.body.appendChild(liveRegion);
    }
    liveRegion.textContent = text; liveRegion.classList.add('is-on');
    clearTimeout(announce.t); announce.t = setTimeout(function () { liveRegion.classList.remove('is-on'); }, 3200);
  }

  /* ---------- discussion ---------- */
  function friendly(err, fallback) {
    var m = err && err.message || '';
    return /quickly|already posted|Replies can only|Please sign in|Too many/i.test(m) ? m : fallback;
  }

  function mountDiscussion(el, note) {
    if (!el) return;
    var comments = [], replyTo = null, editing = null, busy = false, draft = '';

    function when(iso) {
      var d = new Date(iso);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' \u00b7 ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
    function avatar(c) {
      return '<span class="w-avatar w-avatar--sm" aria-hidden="true">' +
        (c.profile_image ? '<img src="' + esc(c.profile_image) + '" alt="" width="32" height="32" referrerpolicy="no-referrer">' : '<span>' + esc((c.display_name || 'R').charAt(0)) + '</span>') + '</span>';
    }
    function Comment(c, isReply) {
      var mine = user && c.user_id === user.id;
      var hiddenNote = c.status === 'hidden' ? '<p class="cmt__flag">Hidden from the public</p>' : '';
      var actions = [];
      if (user && !isReply) actions.push('<button type="button" data-act="reply" data-id="' + c.id + '">Reply</button>');
      if (mine) actions.push('<button type="button" data-act="edit" data-id="' + c.id + '">Edit</button>', '<button type="button" data-act="delete" data-id="' + c.id + '">Delete</button>');
      if (user && !mine && !owner && c.status === 'visible') actions.push('<button type="button" data-act="report" data-id="' + c.id + '">Report</button>');
      if (owner && !mine) actions.push('<button type="button" data-act="' + (c.status === 'hidden' ? 'unhide' : 'hide') + '" data-id="' + c.id + '">' + (c.status === 'hidden' ? 'Show' : 'Hide') + '</button>', '<button type="button" data-act="delete" data-id="' + c.id + '">Delete</button>');
      var body = editing === c.id
        ? Form('edit', c.content)
        : '<div class="cmt__text">' + esc(c.content).replace(/\n/g, '<br>') + '</div>';
      var replies = isReply ? '' : comments.filter(function (r) { return r.parent_comment_id === c.id; }).map(function (r) { return Comment(r, true); }).join('');
      return '<li class="cmt' + (isReply ? ' cmt--reply' : '') + (c.status === 'hidden' ? ' cmt--hidden' : '') + '" id="comment-' + c.id + '">' +
        '<div class="cmt__head">' + avatar(c) + '<p class="cmt__name">' + esc(c.display_name || 'Reader') + '</p>' +
          '<p class="cmt__date"><time datetime="' + esc(c.created_at) + '">' + esc(when(c.created_at)) + '</time>' + (c.updated_at && c.updated_at !== c.created_at ? ' \u00b7 edited' : '') + '</p></div>' +
        hiddenNote + body +
        (actions.length && editing !== c.id ? '<div class="cmt__actions">' + actions.join('') + '</div>' : '') +
        (replyTo === c.id ? Form('reply') : '') +
        (replies ? '<ol class="cmt__replies">' + replies + '</ol>' : '') +
      '</li>';
    }
    function Form(mode, value) {
      var id = 'cmt-input-' + mode;
      var label = mode === 'reply' ? 'Your reply' : mode === 'edit' ? 'Edit your comment' : 'Add a comment';
      return '<form class="cmt-form" data-form="' + mode + '" novalidate>' +
        '<label class="visually-hidden" for="' + id + '">' + label + '</label>' +
        '<textarea id="' + id + '" name="content" rows="' + (mode === 'new' ? 3 : 2) + '" maxlength="1000" required placeholder="' + (mode === 'reply' ? 'Write a reply\u2026' : 'Share a thought\u2026') + '">' + esc(value != null ? value : (mode === 'new' ? draft : '')) + '</textarea>' +
        '<div class="cmt-form__row"><p class="cmt-form__msg" role="status" aria-live="polite"></p>' +
        (mode !== 'new' ? '<button type="button" class="w-clear" data-act="cancel">Cancel</button>' : '') +
        '<button type="submit" class="btn-solid btn-solid--sm"><span class="btn-solid__label">' + (mode === 'edit' ? 'Save' : mode === 'reply' ? 'Reply' : 'Post comment') + '</span></button></div>' +
      '</form>';
    }

    function render() {
      var top = comments.filter(function (c) { return !c.parent_comment_id; });
      var visibleCount = comments.filter(function (c) { return c.status !== 'hidden'; }).length;
      var who = user
        ? '<p class="cmt-who">Signed in as <strong>' + esc(profile && profile.display_name || 'Reader') + '</strong> <button type="button" class="w-clear" data-act="signout">Sign out</button></p>' + Form('new')
        : '<div class="cmt-signin"><p>Sign in to join the discussion. Reading is open to everyone.</p><button type="button" class="btn-outline" data-act="signin">Continue with Google</button></div>';
      el.innerHTML = '<p class="cmt-count">' + (visibleCount ? visibleCount + (visibleCount === 1 ? ' comment' : ' comments') : '') + '</p>' + who +
        (top.length ? '<ol class="cmts">' + top.map(function (c) { return Comment(c, false); }).join('') + '</ol>'
                    : '<p class="cmt-empty">No comments yet. Start the conversation.</p>');
    }

    function load() {
      return client.from('comment_feed').select('id, note_id, parent_comment_id, content, status, created_at, updated_at, user_id, display_name, profile_image')
        .eq('note_id', note.id).order('created_at', { ascending: true })
        .then(function (r) { check(r); comments = r.data; render(); })
        .catch(function () { el.innerHTML = '<p class="cmt-empty">Comments couldn\u2019t load just now. Please refresh in a moment.</p>'; });
    }

    el.addEventListener('input', function (e) { if (e.target.closest('[data-form="new"]')) draft = e.target.value; });

    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
      if (act === 'signin') return signIn();
      if (act === 'signout') return signOut();
      if (act === 'cancel') { replyTo = null; editing = null; return render(); }
      if (act === 'reply') { replyTo = id; editing = null; render(); var t = el.querySelector('[data-form="reply"] textarea'); if (t) t.focus(); return; }
      if (act === 'edit') { editing = id; replyTo = null; render(); var t2 = el.querySelector('[data-form="edit"] textarea'); if (t2) t2.focus(); return; }
      if (busy) return;
      var op;
      if (act === 'delete') { if (!window.confirm('Delete this comment?')) return; op = client.from('comments').delete().eq('id', id); }
      if (act === 'report') op = client.rpc('report_comment', { target: id });
      if (act === 'hide' || act === 'unhide') op = client.from('comments').update({ status: act === 'hide' ? 'hidden' : 'visible' }).eq('id', id);
      if (!op) return;
      busy = true;
      op.then(function (r) {
        check(r);
        if (act === 'report') announce('Thanks. The comment has been reported for review.');
        return load();
      }).catch(function (err) { announce(friendly(err, 'That didn\u2019t go through. Please try again.')); })
        .then(function () { busy = false; });
    });

    el.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-form]'); if (!form) return;
      e.preventDefault();
      if (busy) return;                                         // no duplicate submissions
      if (!user) { askToSignIn(); return; }
      var mode = form.getAttribute('data-form');
      var ta = form.querySelector('textarea'), msg = form.querySelector('.cmt-form__msg'), btn = form.querySelector('[type="submit"]');
      var text = ta.value.trim();
      if (!text) { msg.textContent = 'Write something first.'; ta.focus(); return; }
      if (text.length > 1000) { msg.textContent = 'Please keep it under 1,000 characters.'; return; }
      busy = true; btn.disabled = true; msg.textContent = mode === 'edit' ? 'Saving\u2026' : 'Posting\u2026';
      var req = mode === 'edit'
        ? client.from('comments').update({ content: text }).eq('id', editing)
        : client.from('comments').insert({ note_id: note.id, user_id: user.id, content: text, parent_comment_id: mode === 'reply' ? replyTo : null });
      req.then(function (r) {
        check(r);
        if (mode === 'new') draft = '';
        replyTo = null; editing = null;
        return load().then(function () { announce(mode === 'edit' ? 'Comment updated.' : 'Comment posted.'); });
      }).catch(function (err) {
        msg.textContent = friendly(err, 'Your comment couldn\u2019t be posted. Your text is still here, so please try again.');
        btn.disabled = false;
      }).then(function () { busy = false; });
    });

    onAuth(function () { load(); });
    load();
  }

  /* A reply from the Writing page: the same comment as in the note's discussion */
  function reply(noteId, text) {
    return client.from('comments').insert({ note_id: noteId, user_id: user && user.id, content: text }).then(check)
      .catch(function (err) { throw new Error(friendly(err, 'Your reply couldn\u2019t be posted. It is still here, so please try again.')); });
  }

  /* The newest visible replies of a note, for the note cards */
  function replies(noteId) {
    return client.from('comment_feed').select('id, content, display_name, profile_image, created_at')
      .eq('note_id', noteId).eq('status', 'visible').order('created_at', { ascending: false }).limit(2)
      .then(function (r) { check(r); return r.data; });
  }

  /* ---------- boot ---------- */
  window.BB_WRITING_BACKEND = {
    listNotes: listNotes, getNote: getNote, featuredNotes: featuredNotes,
    mountEngagement: mountEngagement, mountDiscussion: mountDiscussion,
    signIn: signIn, signOut: signOut, askToSignIn: askToSignIn,
    reply: reply, replies: replies, say: announce, signedIn: function () { return !!user; }
  };

  var VENDOR_READY = window.supabase && window.supabase.createClient ? Promise.resolve() : loadScript(base + VENDOR);
  window.BB_WRITING_READY = VENDOR_READY.then(function () {
    client = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
    window.BB_SUPABASE = {
      client: client, signIn: signIn, signOut: signOut, onAuth: onAuth,
      user: function () { return user; }, profile: function () { return profile; }, isOwner: function () { return owner; },
      categoryIds: categoryIds
    };
    client.auth.onAuthStateChange(function (event, session) {
      if (event === 'INITIAL_SESSION') return;
      refreshUser(session).then(function () {
        authListeners.forEach(function (fn) { fn(user); });
        if (event === 'SIGNED_IN' && dialog && dialog.open) dialog.close();
      });
    });
    return client.auth.getSession().then(function (r) { return refreshUser(r.data && r.data.session); });
  }).then(loadContent);
})();
