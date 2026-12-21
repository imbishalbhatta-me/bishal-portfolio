/* ==========================================================================
   Admin · Messages (contact inbox) and Community (comment moderation)
   Nothing here sends anything on its own. "Reply by email" opens the
   owner's own mail app with the reply addressed; marking a message as
   replied is a separate, explicit click. Replies to comments are posted
   only when the owner presses "Post reply".
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;
  var SITE = window.SITE || {};

  function clean(q) { return String(q || '').replace(/[%_,()*\\]/g, ' ').trim(); }
  function noteUrl(slug) { return A.siteUrl(((SITE.routes || {}).note || 'notes/note/?n={slug}').replace('{slug}', encodeURIComponent(slug))); }
  function excerpt(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '\u2026' : t; }
  function tabs(items, active, base) {
    return '<nav class="a-tabs" aria-label="Filter">' + items.map(function (t) {
      return '<a href="' + base + (t[0] ? '?f=' + t[0] : '') + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + esc(t[1]) + '</a>';
    }).join('') + '</nav>';
  }

  /* ======================================================================
     Messages
     ====================================================================== */
  var MSG_TABS = [['', 'All'], ['new', 'Unread'], ['read', 'Read'], ['replied', 'Replied'], ['archived', 'Archived']];

  function messageList(el, route) {
    A.crumbs([['Messages']]);
    var f = route.query.f || '';
    var list = A.listShell(el, {
      title: 'Messages', lead: 'Messages sent through the contact form. They are stored privately in the database; only you can read them.',
      tabs: tabs(MSG_TABS, f, '#/messages'),
      filters: '<label class="a-search">' + A.icon('search') + '<span class="vh">Search messages</span><input class="a-input" type="search" data-q placeholder="Search sender, email, subject or message"></label>'
    });
    var q = '';
    var pg = A.Paged(list, {
      head: '<th>From</th><th>Subject</th><th>Status</th><th class="a-hide-sm">Received</th><th></th>',
      empty: f ? '<strong>Nothing here.</strong>No messages with this status.' : '<strong>No messages yet.</strong>When someone uses the contact form, the message appears here.',
      query: function (page, size) {
        var qq = A.db.from('contact_messages').select('id, sender_name, sender_email, subject, category, message, status, created_at', { count: 'exact' })
          .order('created_at', { ascending: false }).range(page * size, page * size + size - 1);
        if (f) qq = qq.eq('status', f); else qq = qq.neq('status', 'archived');
        var t = clean(q);
        if (t) qq = qq.or('sender_name.ilike.%' + t + '%,sender_email.ilike.%' + t + '%,subject.ilike.%' + t + '%,message.ilike.%' + t + '%');
        return qq.then(function (r) { A.ok(r); return { rows: r.data, total: r.count || 0 }; });
      },
      row: function (m) {
        var unread = m.status === 'new';
        return '<tr><td><a href="#/messages/' + m.id + '">' + (unread ? '<strong>' : '') + esc(m.sender_name) + (unread ? '</strong>' : '') + '</a><br><span class="a-small a-muted">' + esc(m.sender_email) + '</span></td>' +
          '<td>' + (unread ? '<strong>' : '') + esc(m.subject || m.category || '(no subject)') + (unread ? '</strong>' : '') + '<br><span class="a-small a-muted">' + esc(excerpt(m.message, 90)) + '</span></td>' +
          '<td>' + A.pill(m.status) + '</td><td class="a-hide-sm a-small">' + esc(A.date(m.created_at, true)) + '</td>' +
          '<td><a class="a-btn a-btn--sm" href="#/messages/' + m.id + '">Open</a></td></tr>';
      }
    });
    A.$('[data-q]', el).addEventListener('input', A.debounce(function (e) { q = e.target.value; pg.reload(true); }, 250));
    pg.reload(true);
    if (!f) list.insertAdjacentHTML('afterend', '<p class="a-small a-muted" style="margin-top:10px">Archived messages are hidden from \u201cAll\u201d. Open the Archived tab to see them.</p>');
  }

  function messageView(el, id) {
    A.crumbs([['Messages', '#/messages'], ['Message']]);
    el.innerHTML = '<p class="a-muted">Loading\u2026</p>';
    var m = null;
    function load() {
      return A.db.from('contact_messages').select('*').eq('id', id).maybeSingle().then(function (r) {
        A.ok(r);
        if (!r.data) { el.innerHTML = '<div class="a-panel a-empty"><strong>Message not found.</strong>It may have been deleted. <a class="a-btn a-btn--sm" href="#/messages">Back to messages</a></div>'; return; }
        m = r.data;
        if (m.status === 'new') {
          return A.db.from('contact_messages').update({ status: 'read', read_at: new Date().toISOString() }).eq('id', id).select().single()
            .then(function (u) { if (!u.error) m = u.data; A.refreshCounts(); draw(); });
        }
        draw();
      }).catch(function (e) { el.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    function mailto() {
      var subj = 'Re: ' + (m.subject || m.category || 'Your message');
      var quoted = '\n\n\n' + 'On ' + A.date(m.created_at, true) + ', ' + m.sender_name + ' wrote:\n' + m.message.split('\n').map(function (l) { return '> ' + l; }).join('\n');
      return 'mailto:' + encodeURIComponent(m.sender_email) + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(quoted.slice(0, 1800));
    }
    function draw() {
      A.crumbs([['Messages', '#/messages'], [m.subject || m.sender_name]]);
      el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">' + esc(m.subject || m.category || '(no subject)') + '</h1>' +
        '<p class="a-lead">From ' + esc(m.sender_name) + ' \u00b7 ' + esc(A.date(m.created_at, true)) + '</p></div>' +
        '<div class="a-row">' + A.pill(m.status) + '</div></div>' +
        '<div class="a-grid-2" style="align-items:start">' +
          '<div class="a-panel"><div class="a-panel__body a-stack"><div class="a-message">' + esc(m.message) + '</div>' +
            '<div class="a-row">' +
              '<a class="a-btn a-btn--solid" href="' + esc(mailto()) + '" data-reply>' + A.icon('arrow') + 'Reply by email</a>' +
              (m.status !== 'replied' ? '<button type="button" class="a-btn" data-act="replied">Mark as replied</button>' : '') +
              (m.status !== 'new' ? '<button type="button" class="a-btn" data-act="unread">Mark as unread</button>' : '') +
              (m.status !== 'archived' ? '<button type="button" class="a-btn" data-act="archive">Archive</button>' : '<button type="button" class="a-btn" data-act="unarchive">Move back to inbox</button>') +
              '<span class="a-spacer"></span><button type="button" class="a-btn a-btn--danger" data-act="delete">Delete</button>' +
            '</div>' +
            '<p class="a-small a-muted">\u201cReply by email\u201d opens your own email app with the reply addressed. Nothing is sent from here. After you send it, mark the message as replied.</p>' +
          '</div></div>' +
          '<div class="a-panel"><div class="a-panel__head"><h2 class="a-h3">Sender</h2></div><div class="a-panel__body"><dl class="a-kv">' +
            '<dt>Name</dt><dd>' + esc(m.sender_name) + '</dd>' +
            '<dt>Email</dt><dd>' + esc(m.sender_email) + ' <button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-copy aria-label="Copy email address">' + A.icon('copy') + '</button></dd>' +
            (m.category ? '<dt>Purpose</dt><dd>' + esc(m.category) + '</dd>' : '') +
            (m.page ? '<dt>Sent from</dt><dd>' + esc(m.page) + '</dd>' : '') +
            '<dt>Received</dt><dd>' + esc(A.date(m.created_at, true)) + '</dd>' +
            (m.read_at ? '<dt>Read</dt><dd>' + esc(A.date(m.read_at, true)) + '</dd>' : '') +
            (m.replied_at ? '<dt>Replied</dt><dd>' + esc(A.date(m.replied_at, true)) + '</dd>' : '') +
          '</dl></div></div>' +
        '</div>';
    }
    function update(patch, msg) {
      return A.db.from('contact_messages').update(patch).eq('id', id).select().single().then(function (r) {
        A.ok(r); m = r.data; A.toast(msg); A.refreshCounts(); draw();
      });
    }
    el.addEventListener('click', function (e) {
      if (!m) return;
      if (e.target.closest('[data-copy]')) {
        (navigator.clipboard ? navigator.clipboard.writeText(m.sender_email) : Promise.reject()).then(function () { A.toast('Email address copied.'); }, function () { A.toast('Copy failed: select the address and copy it.', true); });
        return;
      }
      if (e.target.closest('[data-reply]')) {
        // the mail app opens; ask afterwards, never assume it was sent
        setTimeout(function () {
          if (m.status === 'replied') return;
          A.confirm({ title: 'Did you send the reply?', text: 'If you sent it from your email app, mark this message as replied so you can keep track.', ok: 'Mark as replied', cancel: 'Not yet' })
            .then(function (yes) { if (yes) update({ status: 'replied', replied_at: new Date().toISOString() }, 'Marked as replied.').catch(A.fail); });
        }, 1200);
        return;
      }
      var b = e.target.closest('[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'replied') A.busy(b, update({ status: 'replied', replied_at: new Date().toISOString() }, 'Marked as replied.')).catch(A.fail);
      else if (act === 'unread') A.busy(b, update({ status: 'new', read_at: null }, 'Marked as unread.')).then(function () { A.go('#/messages'); }).catch(A.fail);
      else if (act === 'archive') A.busy(b, update({ status: 'archived' }, 'Archived.')).catch(A.fail);
      else if (act === 'unarchive') A.busy(b, update({ status: m.replied_at ? 'replied' : 'read' }, 'Moved back to the inbox.')).catch(A.fail);
      else if (act === 'delete') {
        A.confirm({ title: 'Delete this message?', text: 'It is removed from the database permanently. Archive it instead if you might need it later.', ok: 'Delete', danger: true }).then(function (yes) {
          if (!yes) return;
          A.busy(b, A.db.from('contact_messages').delete().eq('id', id)).then(A.ok).then(function () { A.toast('Message deleted.'); A.refreshCounts(); A.go('#/messages'); }).catch(A.fail);
        });
      }
    });
    load();
  }

  A.modules.messages = {
    render: function (el, route) { if (route.parts[0]) messageView(el, route.parts[0]); else messageList(el, route); }
  };

  /* ======================================================================
     Community: comments and replies on notes
     ====================================================================== */
  var COM_TABS = [['', 'All'], ['reported', 'Reported'], ['hidden', 'Hidden'], ['visible', 'Visible']];

  function community(el, route) {
    A.crumbs([['Community']]);
    var f = route.query.f || '', noteSlug = route.query.note || '';
    var list = A.listShell(el, {
      title: 'Community', lead: 'Comments and replies from readers on your notes. Hide anything that breaks the rules, restore it if it was a mistake, or delete it. Counts here are real, never edited.',
      tabs: tabs(COM_TABS, f, '#/community'),
      filters: '<label class="a-search">' + A.icon('search') + '<span class="vh">Search comments</span><input class="a-input" type="search" data-q placeholder="Search comment text"></label>' +
        (noteSlug ? '<span class="a-pill">Note: ' + esc(noteSlug) + '</span><a class="a-btn a-btn--sm a-btn--ghost" href="#/community' + (f ? '?f=' + f : '') + '">Show all notes</a>' : '')
    });
    var q = '', noteId = null, names = {}, reports = {}, byId = {};
    var pg = A.Paged(list, {
      head: '<th>Comment</th><th class="a-hide-sm">Note</th><th>Status</th><th class="a-hide-sm">Posted</th><th></th>',
      empty: '<strong>No comments here.</strong>Readers can comment on published notes after signing in with Google.',
      query: function (page, size) {
        var qq = A.db.from('comments').select('id, note_id, user_id, parent_comment_id, content, status, created_at, notes(slug, content)', { count: 'exact' })
          .order('created_at', { ascending: false }).range(page * size, page * size + size - 1);
        if (f) qq = qq.eq('status', f);
        if (noteId) qq = qq.eq('note_id', noteId);
        var t = clean(q); if (t) qq = qq.ilike('content', '%' + t + '%');
        return qq.then(function (r) {
          A.ok(r);
          var rows = r.data, users = {}, ids = rows.map(function (c) { return c.id; }), parents = {};
          rows.forEach(function (c) { users[c.user_id] = 1; byId[c.id] = c; if (c.parent_comment_id) parents[c.parent_comment_id] = 1; });
          var jobs = [];
          if (rows.length) {
            jobs.push(A.db.from('profiles').select('id, display_name').in('id', Object.keys(users)).then(function (p) { if (!p.error) p.data.forEach(function (u) { names[u.id] = u.display_name; }); }));
            jobs.push(A.db.from('comment_reports').select('comment_id').in('comment_id', ids).then(function (p) {
              if (p.error) return; reports = {}; p.data.forEach(function (x) { reports[x.comment_id] = (reports[x.comment_id] || 0) + 1; });
            }));
            var missing = Object.keys(parents).filter(function (pid) { return !byId[pid]; });
            if (missing.length) jobs.push(A.db.from('comments').select('id, user_id, content').in('id', missing).then(function (p) { if (!p.error) p.data.forEach(function (c) { byId[c.id] = c; }); }));
          }
          return Promise.all(jobs).then(function () { return { rows: rows, total: r.count || 0 }; });
        });
      },
      row: function (c) {
        var owner = A.state.user && c.user_id === A.state.user.id;
        var parent = c.parent_comment_id ? byId[c.parent_comment_id] : null;
        var n = reports[c.id] || 0;
        return '<tr data-row="' + c.id + '"><td style="max-width:440px"><p class="a-small"><strong>' + esc(names[c.user_id] || 'Reader') + '</strong>' + (owner ? ' <span class="a-pill">You</span>' : '') +
            (parent ? ' <span class="a-muted">replying to \u201c' + esc(excerpt(parent.content, 50)) + '\u201d</span>' : '') + '</p>' +
            '<p style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(c.content) + '</p>' +
            (n ? '<p class="a-small" style="color:var(--warn)">Reported by ' + n + (n === 1 ? ' reader' : ' readers') + '</p>' : '') + '</td>' +
          '<td class="a-hide-sm a-small">' + (c.notes ? '<a href="' + esc(noteUrl(c.notes.slug)) + '" target="_blank" rel="noopener">' + esc(excerpt(c.notes.content, 60)) + '</a><br><a href="#/community?note=' + encodeURIComponent(c.notes.slug) + (f ? '&f=' + f : '') + '">All comments on this note</a>' : '\u2014') + '</td>' +
          '<td>' + A.pill(c.status) + '</td><td class="a-hide-sm a-small">' + esc(A.date(c.created_at, true)) + '</td>' +
          '<td><div class="a-row" style="flex-wrap:nowrap">' +
            (c.status === 'hidden' ? '<button type="button" class="a-btn a-btn--sm" data-act="restore" data-id="' + c.id + '">Restore</button>'
              : '<button type="button" class="a-btn a-btn--sm" data-act="hide" data-id="' + c.id + '">Hide</button>') +
            (c.status === 'reported' ? '<button type="button" class="a-btn a-btn--sm" data-act="keep" data-id="' + c.id + '" title="Keep it visible and clear the report flag">Keep</button>' : '') +
            (!c.parent_comment_id && c.status !== 'hidden' ? '<button type="button" class="a-btn a-btn--sm" data-act="reply" data-id="' + c.id + '">Reply</button>' : '') +
            '<button type="button" class="a-btn a-btn--sm a-btn--danger a-btn--icon" data-act="delete" data-id="' + c.id + '" aria-label="Delete comment">' + A.icon('close') + '</button>' +
          '</div></td></tr>';
      }
    });
    A.$('[data-q]', el).addEventListener('input', A.debounce(function (e) { q = e.target.value; pg.reload(true); }, 250));
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var id = b.getAttribute('data-id'), act = b.getAttribute('data-act'), c = byId[id];
      function setStatus(s, msg) {
        return A.busy(b, A.db.from('comments').update({ status: s }).eq('id', id)).then(A.ok).then(function () {
          A.toast(msg); A.refreshCounts(); pg.reload();
        }).catch(A.fail);
      }
      if (act === 'hide') setStatus('hidden', 'Comment hidden from the site.');
      else if (act === 'restore' || act === 'keep') setStatus('visible', act === 'keep' ? 'Kept visible.' : 'Comment restored.');
      else if (act === 'delete') {
        A.confirm({ title: 'Delete this comment?', text: (c && !c.parent_comment_id ? 'Replies to it are deleted too. ' : '') + 'This can\u2019t be undone from the site. Hiding keeps it recoverable.', ok: 'Delete', danger: true }).then(function (yes) {
          if (!yes) return;
          A.busy(b, A.db.from('comments').delete().eq('id', id)).then(A.ok).then(function () { A.toast('Comment deleted.'); A.refreshCounts(); pg.reload(); }).catch(A.fail);
        });
      } else if (act === 'reply') {
        var d = A.dialog({
          title: 'Reply publicly', body: '<div class="a-stack"><div class="a-message a-small">' + esc(c.content) + '</div>' +
            '<div class="a-field"><label for="a-reply">Your reply (shown under the comment, with your name)</label><textarea id="a-reply" class="a-input" rows="4" maxlength="1000"></textarea></div></div>',
          foot: '<button type="button" class="a-btn" data-dlg="close">Cancel</button><button type="button" class="a-btn a-btn--solid" data-post>Post reply</button>'
        });
        var ta = A.$('#a-reply', d); ta.focus();
        A.$('[data-post]', d).addEventListener('click', function () {
          var text = ta.value.trim(); if (!text) { ta.focus(); return; }
          A.busy(this, A.db.from('comments').insert({ note_id: c.note_id, parent_comment_id: c.id, content: text })).then(A.ok).then(function () {
            d.close(); A.toast('Reply posted.'); pg.reload();
          }).catch(function (err) { A.toast(err.code === 'P0001' ? err.message : A.friendly(err), true); });
        });
      }
    });
    if (noteSlug) {
      A.db.from('notes').select('id').eq('slug', noteSlug).maybeSingle().then(function (r) {
        noteId = r.data ? r.data.id : '00000000-0000-0000-0000-000000000000'; pg.reload(true);
      });
    } else pg.reload(true);
  }

  A.modules.community = { render: function (el, route) { community(el, route); } };
})();
