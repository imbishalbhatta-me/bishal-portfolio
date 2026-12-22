/* ==========================================================================
   Admin · Work & Projects, Articles, Notes
   One editing workflow for all three:
     - Not yet public (draft / archived): "Save" writes the row; still private.
     - Public (published or scheduled): "Save draft" keeps the changes in
       public.drafts (owner-only); the live version stays as it is until
       "Publish changes".
     - Publish now, schedule (a future date), unpublish, archive, duplicate,
       delete, and a version history for every item.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;
  var SITE = window.SITE || {};

  /* ======================================================================
     Generic editor
     ====================================================================== */
  function EntityEditor(el, c) {
    // c: { table, type, id, label, listHash, blank(), tabs: [{label, defs}], validate(work), toRow(work),
    //      preview: { path(work), bundle(work, base) } , extraActions, afterLoad(work) }
    el.className = 'a-content a-content--wide';
    el.innerHTML = '<div class="a-editor">' +
      '<div class="a-editor__side">' +
        '<div class="a-editor__bar"><span class="a-editor__state" data-state>Loading\u2026</span><span class="a-spacer"></span>' +
          '<button type="button" class="a-btn a-btn--sm a-btn--ghost" data-history hidden>' + A.icon('history') + 'History</button>' +
          '<button type="button" class="a-btn a-btn--sm" data-discard disabled>Discard</button>' +
          '<button type="button" class="a-btn a-btn--sm" data-save disabled>Save draft</button>' +
          '<button type="button" class="a-btn a-btn--sm a-btn--solid" data-publish>Publish</button></div>' +
        '<div class="a-editor__scroll" data-scroll><p class="a-muted">Loading\u2026</p></div>' +
      '</div><div class="a-editor__preview" data-preview></div></div>';
    var scroll = A.$('[data-scroll]', el), stateEl = A.$('[data-state]', el);
    var st = { row: null, work: null, saved: null, draftAt: null, base: null, autosaveAt: null, tab: 0 };
    var preview = null;

    function live() { return st.row && st.row.status === 'published'; }
    function snap() { return JSON.stringify(st.work); }
    function dirty() { return st.work && snap() !== st.saved; }
    function pendingLive() { return live() && st.row && JSON.stringify(c.toRow(st.work)) !== JSON.stringify(c.toRow(rowToWork(st.row))); }
    function rowToWork(row) { return A.clone(row); }

    function refresh() {
      var d = dirty(), s = A.statusOf(st.row);
      stateEl.className = 'a-editor__state' + (d ? ' is-dirty' : '');
      var when = st.work && st.work.published_at && Date.parse(st.work.published_at) > Date.now();
      if (!st.row) stateEl.textContent = d ? 'New \u00b7 not saved' : 'New';
      else stateEl.textContent = (d ? 'Unsaved changes \u00b7 ' : st.draftAt && live() ? 'Draft saved ' + A.ago(st.draftAt) + ' \u00b7 ' : st.autosaveAt ? 'Autosaved ' + A.ago(st.autosaveAt) + ' \u00b7 ' : '') +
        ({ published: 'Published', scheduled: 'Scheduled for ' + A.date(st.row.published_at, true), draft: 'Draft (private)', archived: 'Archived (private)' })[s];
      var save = A.$('[data-save]', el), pub = A.$('[data-publish]', el);
      save.textContent = live() ? 'Save draft' : 'Save';
      save.disabled = !d && !!st.row;
      pub.textContent = live() ? (when ? 'Update schedule' : 'Publish changes') : (when ? 'Schedule' : 'Publish');
      pub.disabled = live() && !d && !st.draftAt && !pendingLive();
      A.$('[data-discard]', el).disabled = !d && !st.draftAt;
      A.$('[data-history]', el).hidden = !st.row;
      A.setDirty(d ? (c.label + ' \u201c' + (c.titleOf(st.work) || 'untitled') + '\u201d') : null);
    }
    function changed(reload) { refresh(); if (preview) preview.update(reload ? 'reload' : 'live'); autosave(); }

    var autosave = A.debounce(function () {
      if (!dirty() || !st.row || !c.autosave) return;
      saveDraft(true);
    }, 20000);

    function api() {
      return {
        get: function (f) { var v = A.get(st.work, f.k); return v == null ? (f.type === 'list' ? [] : '') : v; },
        changed: function () { return false; },
        set: function (f, v) { A.set(st.work, f.k, v === '' && f.nullable !== false ? null : v); if (c.onField) c.onField(f, st.work, scroll); changed(f.reload); }
      };
    }
    function draw() {
      var tabs = c.tabs(st.work, st.row);
      scroll.innerHTML = (st.draftAt && live() ? '<p class="a-note a-note--warn" style="margin-bottom:12px">You are editing a saved draft. The public site still shows the published version until you publish the changes.</p>' : '') +
        (c.banner ? c.banner(st.work, st.row) : '') +
        '<div class="a-tabs" role="tablist">' + tabs.map(function (t, i) {
          return '<button type="button" role="tab" aria-selected="' + (i === st.tab) + '" data-tab="' + i + '">' + esc(t.label) + '</button>';
        }).join('') + '</div>' +
        tabs.map(function (t, i) { return '<div class="a-form" role="tabpanel" data-panel="' + i + '"' + (i === st.tab ? '' : ' hidden') + '></div>'; }).join('') +
        '<details class="a-group" style="margin-top:20px"><summary>More actions</summary><div class="a-group__body a-row">' +
          (st.row && live() ? '<button type="button" class="a-btn a-btn--sm" data-act="unpublish">Unpublish (back to draft)</button>' : '') +
          (st.row && st.row.status !== 'archived' ? '<button type="button" class="a-btn a-btn--sm" data-act="archive">Archive</button>' : '') +
          (st.row && st.row.status === 'archived' ? '<button type="button" class="a-btn a-btn--sm" data-act="unarchive">Move back to drafts</button>' : '') +
          (st.row ? '<button type="button" class="a-btn a-btn--sm" data-act="duplicate">Duplicate</button>' : '') +
          (c.extraActions ? c.extraActions(st.row) : '') +
          (st.row ? '<button type="button" class="a-btn a-btn--sm a-btn--danger" data-act="delete">Delete permanently</button>' : '<p class="a-small a-muted">Save first to see more actions.</p>') +
        '</div></details>';
      tabs.forEach(function (t, i) { A.renderFields(A.$('[data-panel="' + i + '"]', scroll), t.defs, api()); });
      if (c.afterDraw) c.afterDraw(scroll, st.work, api());
    }
    scroll.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]');
      if (t) {
        st.tab = +t.getAttribute('data-tab');
        A.$$('[data-tab]', scroll).forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        A.$$('[data-panel]', scroll).forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== String(st.tab); });
        return;
      }
      var a = e.target.closest('[data-act]');
      if (a) action(a.getAttribute('data-act'), a);
    });

    function writeRow(row) {
      var q = st.row ? A.db.from(c.table).update(row).eq('id', st.row.id) : A.db.from(c.table).insert(row);
      return q.select().single().then(function (r) { A.ok(r); return r.data; });
    }
    function after(row, msg) {
      st.row = row; st.work = rowToWork(row); st.saved = snap();
      if (!st.id) { st.id = row.id; history.replaceState(null, '', c.listHash + '/' + row.id); }
      A.toast(msg);
      draw(); refresh(); if (preview) preview.update('reload');
      try { localStorage.removeItem('bb-cms-bundle-v1'); } catch (e) {}
      A.refreshCounts();
    }
    function check() {
      var problem = c.validate(st.work);
      if (problem) { A.toast(problem, true); return false; }
      return true;
    }
    function saveDraft(auto) {
      if (!check()) return Promise.resolve();
      if (live()) {
        return A.drafts.save(c.type, st.row.id, st.work, st.row.updated_at).then(function (r) {
          st.draftAt = r.updated_at; st.saved = snap();
          if (auto) st.autosaveAt = new Date().toISOString(); else A.toast('Draft saved. The live version is unchanged.');
          refresh();
        });
      }
      var row = c.toRow(st.work);
      if (!st.row) row.status = 'draft';
      return writeRow(row).then(function (saved) {
        if (auto) { st.row = saved; st.saved = snap(); st.autosaveAt = new Date().toISOString(); refresh(); return; }
        after(saved, 'Saved. It stays private until you publish it.');
      });
    }
    A.$('[data-save]', el).addEventListener('click', function () { A.busy(this, saveDraft(false)).catch(A.fail); });
    A.$('[data-publish]', el).addEventListener('click', function () {
      if (!check()) return;
      var btn = this, when = st.work.published_at;
      var future = when && Date.parse(when) > Date.now();
      A.confirm({
        title: future ? 'Schedule for ' + A.date(when, true) + '?' : (live() ? 'Publish the changes?' : 'Publish now?'),
        text: future ? 'It becomes public automatically at that time. Until then only you can see it.' : 'It goes live on the public website straight away. The previous version is kept in History.',
        ok: future ? 'Schedule' : 'Publish'
      }).then(function (yes) {
        if (!yes) return;
        var row = c.toRow(st.work);
        row.status = 'published';
        row.published_at = when || new Date().toISOString();
        A.busy(btn, writeRow(row).then(function (saved) {
          return (st.draftAt ? A.drafts.remove(c.type, saved.id) : Promise.resolve()).then(function () { st.draftAt = null; return saved; });
        })).then(function (saved) { after(saved, future ? 'Scheduled.' : 'Published.'); }).catch(A.fail);
      });
    });
    A.$('[data-discard]', el).addEventListener('click', function () {
      A.confirm({ title: 'Discard changes?', danger: true, ok: 'Discard', text: st.draftAt ? 'The saved draft is deleted and the editor shows the live version again.' : 'Unsaved edits are thrown away.' }).then(function (yes) {
        if (!yes) return;
        (st.draftAt && st.row ? A.drafts.remove(c.type, st.row.id) : Promise.resolve()).then(function () {
          st.draftAt = null;
          st.work = st.row ? rowToWork(st.row) : c.blank(); st.saved = snap();
          draw(); refresh(); if (preview) preview.update('reload');
        }).catch(A.fail);
      });
    });
    A.$('[data-history]', el).addEventListener('click', function () {
      A.history({ types: [c.table], id: st.row.id, title: c.titleOf(st.row), current: st.row, onRestored: function () { load(); } });
    });

    function action(name, btn) {
      if (name === 'unpublish') {
        A.confirm({ title: 'Unpublish?', text: 'It disappears from the public website and becomes a private draft again.', ok: 'Unpublish' }).then(function (y) {
          if (y) A.busy(btn, writeRow({ status: 'draft' })).then(function (r) { after(r, 'Unpublished. It is a draft again.'); }).catch(A.fail);
        });
      } else if (name === 'archive') {
        A.confirm({ title: 'Archive?', text: 'It is removed from the public website but kept here, so you can bring it back.', ok: 'Archive' }).then(function (y) {
          if (y) A.busy(btn, writeRow({ status: 'archived' })).then(function (r) { after(r, 'Archived.'); }).catch(A.fail);
        });
      } else if (name === 'unarchive') {
        A.busy(btn, writeRow({ status: 'draft' })).then(function (r) { after(r, 'Moved back to drafts.'); }).catch(A.fail);
      } else if (name === 'duplicate') {
        var copy = c.toRow(st.work);
        copy.status = 'draft'; copy.published_at = null;
        if (copy.title) copy.title = (copy.title + ' (copy)').slice(0, 200);
        if ('slug' in copy) copy.slug = A.slugify(copy.slug + '-copy-' + Math.random().toString(36).slice(2, 6));
        if (c.duplicate) c.duplicate(copy);
        A.busy(btn, A.db.from(c.table).insert(copy).select('id').single()).then(function (r) {
          A.ok(r); A.toast('Duplicated as a draft.'); A.setDirty(null); A.go(c.listHash + '/' + r.data.id);
        }).catch(A.fail);
      } else if (name === 'delete') {
        A.confirm({ title: 'Delete permanently?', danger: true, ok: 'Delete', text: (c.deleteWarning || 'This cannot be undone from here (the last version stays in the database history).') }).then(function (y) {
          if (!y) return;
          A.busy(btn, A.db.from(c.table).delete().eq('id', st.row.id).then(A.ok).then(function () { return A.drafts.remove(c.type, st.row.id).catch(function () {}); })).then(function () {
            A.toast('Deleted.'); A.setDirty(null); A.refreshCounts(); A.go(c.listHash);
          }).catch(A.fail);
        });
      } else if (c.onAction) c.onAction(name, st, btn, after);
    }

    function load() {
      var p = c.id ? A.db.from(c.table).select('*').eq('id', c.id).maybeSingle().then(function (r) { A.ok(r); return r.data; }) : Promise.resolve(null);
      return p.then(function (row) {
        if (c.id && !row) throw new Error('This item no longer exists.');
        st.row = row; st.id = row && row.id;
        return row ? A.drafts.get(c.type, row.id).catch(function () { return null; }) : null;
      }).then(function (d) {
        st.draftAt = d ? d.updated_at : null;
        st.work = d ? d.data : (st.row ? rowToWork(st.row) : c.blank());
        st.saved = snap();
        if (c.afterLoad) return c.afterLoad(st.work, st.row);
      }).then(function () { draw(); refresh(); });
    }
    return load().then(function () {
      if (!c.preview) { el.querySelector('.a-editor').classList.add('a-editor--single'); A.$('[data-preview]', el).remove(); return; }
      return A.bundle().catch(function () { return {}; }).then(function (base) {
        preview = A.Preview(A.$('[data-preview]', el), { path: c.preview.path(st.work), getBundle: function () { return c.preview.bundle(st.work, base); } });
        var lastPath = c.preview.path(st.work);
        c._repath = function () { var p = c.preview.path(st.work); if (p !== lastPath) { lastPath = p; preview.navigate(p); } };
        var stop = function () { if (A.isDirty()) return; if (preview) preview.destroy(); window.removeEventListener('hashchange', stop); };
        window.addEventListener('hashchange', stop);
      });
    }).catch(function (e) { scroll.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; stateEl.textContent = ''; });
  }
  A.EntityEditor = EntityEditor;

  function listShell(el, o) {
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">' + esc(o.title) + '</h1><p class="a-lead">' + esc(o.lead) + '</p></div>' +
      '<div class="a-row">' + (o.actions || '') + '</div></div>' + (o.tabs || '') +
      '<div class="a-row" style="margin-bottom:12px">' + (o.filters || '') + '</div><div data-list><p class="a-muted">Loading\u2026</p></div>';
    return A.$('[data-list]', el);
  }

  /* ======================================================================
     Work & Projects
     ====================================================================== */
  var PROJECT_STATUS = [['', 'Not shown'], ['ongoing', 'Ongoing'], ['completed', 'Completed'], ['in_development', 'In development'], ['archived', 'Archived']];
  var BLOCKS = [['overview', 'Overview'], ['context', 'Background'], ['challenge', 'Challenge'], ['approach', 'Approach'], ['contribution', 'My contribution'],
    ['journey', 'Journey'], ['outcomes', 'Outcomes'], ['documentation', 'Gallery'], ['links', 'External links']];

  function projectFromStatic(p, i) {
    return {
      title: p.name, slug: p.slug, legal_name: p.legalName || null, wordmark: p.wordmark || null, wordmark_light: p.wordmarkLight || null,
      category: p.category || [], role: p.role || null, previous_role: p.previousRole || null, relationship: p.relationship || null,
      headline: p.headline || null, description: p.summary || null, contribution: p.involvement || null,
      website: p.url || null, website_label: p.urlLabel || null, plate: p.plate || 'a',
      cover_image: p.image && p.image.src ? p.image.src : null, cover_alt: p.image ? p.image.alt || null : null,
      content: { context: p.context || [], approach: p.approach || [], contribution: p.contribution || {}, journey: p.journey || [],
        outcomes: p.outcomes || [], gallery: p.gallery || [], links: p.links || [] },
      featured: true, display_order: (i + 1) * 10, status: 'published', published_at: new Date().toISOString()
    };
  }

  function projectList(el) {
    A.crumbs([['Work & Projects']]);
    var list = listShell(el, {
      title: 'Work & Projects', lead: 'Projects and organisations shown on the Work page, each with its own case-study page. Reorder them to change the order on the site.',
      actions: '<a class="a-btn" href="#/pages/work">Edit Work page text</a><a class="a-btn a-btn--solid" href="#/work/new">' + A.icon('plus') + 'Add project</a>'
    });
    function draw() {
      A.db.from('projects').select('id, title, slug, status, featured, display_order, published_at, updated_at, project_status').order('display_order').order('created_at').then(function (r) {
        A.ok(r);
        var rows = r.data;
        if (!rows.length) {
          var stat = (SITE.work && SITE.work.projects) || [];
          list.innerHTML = '<div class="a-panel a-panel__body a-stack"><p class="a-h2">Bring in your current projects first</p>' +
            '<p class="a-muted">The Work page currently shows ' + stat.length + ' projects from the site\u2019s built-in content (' + stat.map(function (p) { return esc(p.name); }).join(', ') + '). ' +
            'Import them once so you can edit them here. They stay published exactly as they are now.</p>' +
            '<p class="a-note a-note--warn">Once any project is published from here, the Work page lists only projects from this list, so import before adding new ones.</p>' +
            '<div class="a-row"><button type="button" class="a-btn a-btn--solid" data-import>Import ' + stat.length + ' projects</button></div></div>';
          return;
        }
        list.innerHTML = '<div class="a-panel a-table-wrap"><table class="a-table"><thead><tr><th>Project</th><th>Status</th><th class="a-hide-sm">Featured</th><th class="a-hide-sm">Updated</th><th>Order</th><th></th></tr></thead><tbody>' +
          rows.map(function (p, i) {
            return '<tr><td><a href="#/work/' + p.id + '"><strong>' + esc(p.title) + '</strong></a><br><span class="a-small a-muted">/work/' + esc(p.slug) + '/</span></td>' +
              '<td>' + A.pill(A.statusOf(p)) + '</td><td class="a-hide-sm">' + (p.featured ? 'Yes' : '\u2014') + '</td><td class="a-hide-sm a-small">' + esc(A.ago(p.updated_at)) + '</td>' +
              '<td><button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-order="' + i + '" data-dir="-1" aria-label="Move ' + esc(p.title) + ' up"' + (i ? '' : ' disabled') + '>' + A.icon('up') + '</button>' +
              '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-order="' + i + '" data-dir="1" aria-label="Move ' + esc(p.title) + ' down"' + (i < rows.length - 1 ? '' : ' disabled') + '>' + A.icon('down') + '</button></td>' +
              '<td><a class="a-btn a-btn--sm" href="#/work/' + p.id + '">Edit</a></td></tr>';
          }).join('') + '</tbody></table></div>';
        list._rows = rows;
      }).catch(function (e) { list.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    list.addEventListener('click', function (e) {
      var imp = e.target.closest('[data-import]');
      if (imp) {
        var rows = ((SITE.work && SITE.work.projects) || []).map(projectFromStatic);
        A.busy(imp, A.db.from('projects').upsert(rows, { onConflict: 'slug', ignoreDuplicates: true })).then(A.ok).then(function () {
          A.toast(rows.length + ' projects imported.'); try { localStorage.removeItem('bb-cms-bundle-v1'); } catch (x) {} draw();
        }).catch(A.fail);
        return;
      }
      var b = e.target.closest('[data-order]');
      if (!b) return;
      var rows2 = list._rows.slice(), i = +b.getAttribute('data-order'), j = i + (+b.getAttribute('data-dir'));
      rows2.splice(j, 0, rows2.splice(i, 1)[0]);
      A.busy(b, Promise.all(rows2.map(function (p, k) {
        return p.display_order === (k + 1) * 10 ? null : A.db.from('projects').update({ display_order: (k + 1) * 10 }).eq('id', p.id).then(A.ok);
      }))).then(function () { A.toast('Order saved. The Work page uses it now.'); draw(); }).catch(A.fail);
    });
    draw();
  }

  function projectEditor(el, id) {
    A.crumbs([['Work & Projects', '#/work'], [id ? 'Edit project' : 'New project']]);
    var c = {
      table: 'projects', type: 'project', id: id, label: 'the project', listHash: '#/work',
      titleOf: function (w) { return w && w.title; },
      blank: function () { return { title: '', slug: '', category: [], content: { context: [], approach: [], contribution: {}, journey: [], outcomes: [], gallery: [], links: [], hidden: [] }, featured: true, plate: 'a', display_order: 999, status: 'draft' }; },
      tabs: function () {
        return [
          { label: 'Basics', defs: [
            { k: 'title', label: 'Project name', max: 200, reload: true }, { k: 'slug', label: 'Web address (slug)', hint: 'bishalbhatta.name.np/work/<slug>/ \u00b7 lowercase letters, numbers and hyphens', reload: true },
            { k: 'legal_name', label: 'Full or legal name (optional)' },
            { k: 'wordmark', label: 'Bold part of the name (optional)' }, { k: 'wordmark_light', label: 'Light part of the name (optional)' },
            { k: 'category', label: 'Categories', type: 'tags', hint: 'Comma separated, e.g. Education, EdTech' },
            { k: 'role', label: 'My role' }, { k: 'previous_role', label: 'Previous role (optional)' },
            { k: 'relationship', label: 'My involvement, if not a formal role (optional)' },
            { k: 'headline', label: 'Headline', type: 'textarea' }, { k: 'description', label: 'Short description', type: 'textarea', max: 1000 },
            { k: 'contribution', label: 'My contribution (summary on the Work page)', type: 'textarea' },
            { k: 'content.home_descriptor', label: 'Homepage card: short company descriptor (optional)' },
            { k: 'content.home_text', label: 'Homepage card: my contribution (optional)', type: 'textarea', hint: 'Shown under the role in Where I Contribute. Empty = the short description.' },
            { k: 'project_status', label: 'Project status', type: 'select', options: PROJECT_STATUS },
            { k: 'start_date', label: 'Start date', type: 'date' }, { k: 'end_date', label: 'End date (if it has ended)', type: 'date' },
            { k: 'website', label: 'External website', type: 'link' }, { k: 'website_label', label: 'Website label (optional)' }
          ] },
          { label: 'Case study', defs: [
            { k: 'full_description', label: 'Overview', type: 'textarea', rows: 5, hint: 'Leave a blank line between paragraphs.' },
            { k: 'content.context', label: 'Background', type: 'paragraphs' },
            { k: 'content.challenge', label: 'Challenge', type: 'paragraphs' },
            { k: 'content.approach', label: 'Approach', type: 'paragraphs' },
            { k: 'content.contribution.current.label', label: 'Current contribution \u2014 label', placeholder: 'Now \u00b7 Board of Directors' },
            { k: 'content.contribution.current.text', label: 'Current contribution \u2014 text', type: 'textarea' },
            { k: 'content.contribution.current.list', label: 'Current contribution \u2014 points', type: 'lines', hint: 'One per line.' },
            { k: 'content.contribution.previous.label', label: 'Previous contribution \u2014 label (optional)' },
            { k: 'content.contribution.previous.text', label: 'Previous contribution \u2014 text', type: 'textarea' },
            { k: 'content.contribution.previous.list', label: 'Previous contribution \u2014 points', type: 'lines' },
            { k: 'content.journey', label: 'Journey', type: 'list', titleKey: 'title', itemLabel: 'step', item: [
              { k: 'when', label: 'When (e.g. 2024, Now, Planned)' }, { k: 'title', label: 'Title' }, { k: 'text', label: 'Text', type: 'textarea' }] },
            { k: 'content.outcomes', label: 'Outcomes (verified only)', type: 'lines', hint: 'One per line. Leave empty and the page says results will be added when confirmed.' },
            { k: 'content.hidden', label: 'Hide these sections on the case-study page', type: 'checks', options: BLOCKS }
          ] },
          { label: 'Images & links', defs: [
            { k: 'cover_image', label: 'Cover image', type: 'image-src', hint: 'Without one, the page shows a typographic title card.' },
            { k: 'cover_alt', label: 'Cover image description (alt text)' },
            { k: 'logo', label: 'Logo (official files only)', type: 'image-src' },
            { k: 'content.logo_dark', label: 'Logo for the dark theme (optional)', type: 'image-src', hint: 'Only if you want your own version instead of the automatic white one.' },
            { k: 'content.logo_bg', label: 'Homepage card: logo background', type: 'select', options: [['', 'Theme surface (default)'], ['none', 'No background'], ['light', 'Light, in both themes'], ['dark', 'Dark, in both themes']] },
            { k: 'plate', label: 'Title-card style (when there is no cover image)', type: 'select', options: [['a', 'Style A'], ['b', 'Style B'], ['c', 'Style C'], ['d', 'Style D']] },
            { k: 'content.gallery', label: 'Image gallery', type: 'list', titleKey: 'caption', itemLabel: 'image', item: [
              { k: 'src', label: 'Image', type: 'image-src', dims: true }, { k: 'alt', label: 'Description (alt text)' }, { k: 'caption', label: 'Caption' }] },
            { k: 'content.links', label: 'Supporting links', type: 'list', titleKey: 'label', itemLabel: 'link', item: [
              { k: 'label', label: 'Label' }, { k: 'value', label: 'Text shown (optional)' }, { k: 'url', label: 'Address', type: 'link' }] }
          ] },
          { label: 'Publishing', defs: [
            { k: 'featured', label: 'Featured on the Work page', type: 'bool' },
            { k: 'content.home_hidden', label: 'Hide from the homepage (Where I Contribute)', type: 'bool', hint: 'Applies when that section lists published projects. Order follows Display order.' },
            { k: 'display_order', label: 'Display order (smaller first)', type: 'number', nullable: false },
            { k: 'published_at', label: 'Publication date (a future date schedules it)', type: 'datetime' }
          ] }
        ];
      },
      onField: function (f, w) {
        if (f.k === 'title' && (!st0.slugTouched)) { w.slug = A.slugify(w.title); var s = A.$('[data-panel="0"] [data-fi="1"] input'); if (s) s.value = w.slug; }
        if (f.k === 'slug') st0.slugTouched = true;
        if (c._repath && (f.k === 'slug' || f.k === 'title')) c._repath();
      },
      afterLoad: function (w, row) { st0.slugTouched = !!(row && row.slug); },
      validate: function (w) {
        if (!w.title || !String(w.title).trim()) return 'Add a project name.';
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.slug || '')) return 'The web address (slug) may only use lowercase letters, numbers and single hyphens.';
        if (w.website && !/^https?:\/\//.test(w.website)) return 'The website must start with https://';
        if (w.start_date && w.end_date && w.end_date < w.start_date) return 'The end date is before the start date.';
        return null;
      },
      toRow: function (w) {
        var keys = ['title', 'slug', 'legal_name', 'wordmark', 'wordmark_light', 'logo', 'cover_image', 'cover_alt', 'headline', 'description', 'full_description',
          'content', 'category', 'role', 'previous_role', 'relationship', 'contribution', 'start_date', 'end_date', 'project_status', 'website', 'website_label',
          'plate', 'featured', 'display_order', 'published_at'];
        var row = {};
        keys.forEach(function (k) { var v = w[k]; row[k] = typeof v === 'string' ? (v.trim() || null) : (v === undefined ? null : v); });
        row.title = (row.title || '').slice(0, 200); row.category = row.category || []; row.content = row.content || {};
        row.plate = row.plate || 'a'; row.featured = row.featured !== false; row.display_order = row.display_order == null ? 999 : +row.display_order;
        var con = row.content.contribution || {};
        ['current', 'previous'].forEach(function (g) { if (con[g] && !con[g].label && !con[g].text && !(con[g].list || []).length) delete con[g]; });
        return row;
      },
      preview: {
        path: function (w) { return 'work/project/?p=' + encodeURIComponent(w.slug || 'new'); },
        bundle: function (w, base) {
          var b = A.clone(base) || {};
          var mine = c.toRow(w); mine.slug = mine.slug || 'new'; mine.title = mine.title || 'Untitled project';
          var list = (b.projects || []).filter(function (p) { return p.slug !== mine.slug && (!id || p.id !== id); });
          if (!list.length && !(b.projects || []).length) list = ((SITE.work && SITE.work.projects) || []).map(projectFromStatic);
          list.push(mine);
          b.projects = list;
          return b;
        }
      },
      deleteWarning: 'The project and its case-study page are removed from the website. The last version stays in the database history.'
    };
    var st0 = {};
    EntityEditor(el, c);
  }

  A.modules.work = {
    render: function (el, route) {
      var p = route.parts[0];
      if (!p) projectList(el);
      else projectEditor(el, p === 'new' ? null : p);
    }
  };

  /* ======================================================================
     Writing: Articles · Notes · Categories
     ====================================================================== */
  var cats = [];
  function loadCats() {
    return A.db.from('categories').select('id, kind, name, position').order('kind').order('position').then(function (r) { A.ok(r); cats = r.data; return cats; });
  }
  function catOptions(kind) { return [['', 'No category']].concat(cats.filter(function (c) { return c.kind === kind; }).map(function (c) { return [String(c.id), c.name]; })); }
  function catName(id) { var c = cats.filter(function (x) { return x.id === +id; })[0]; return c ? c.name : null; }

  /* Featured writing needs supabase/writing-featured-migration.sql. Until it
     has run, the new fields are left out of saves so nothing else breaks. */
  var featureReady = null;
  function probeFeatured() {
    if (!featureReady) featureReady = A.db.from('notes').select('id, title, featured, featured_order, featured_primary, author_name, source').limit(1)
      .then(function (r) { return !r.error; }, function () { return false; });
    return featureReady;
  }
  var FEATURE_OK = false;
  function ready() { return probeFeatured().then(function (ok) { FEATURE_OK = ok; return ok; }); }
  var MIGRATION_NOTE = '<p class="a-note a-note--bad">Featured writing and note attribution need a one-time database update: run <code>supabase/writing-featured-migration.sql</code> in the Supabase SQL editor (see CMS-SETUP.md), then reload this page.</p>';

  function writingTabs(active) {
    return '<nav class="a-tabs" aria-label="Writing">' + [['articles', 'Articles'], ['notes', 'Notes'], ['featured', 'Featured'], ['categories', 'Categories']].map(function (t) {
      return '<a href="#/writing/' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('') + '</nav>';
  }

  function Paged(list, o) {
    // o: { query(page, size) → promise {rows, total}, row(r), head, empty }
    var page = 0, SIZE = 20;
    function draw() {
      list.innerHTML = '<p class="a-muted">Loading\u2026</p>';
      o.query(page, SIZE).then(function (r) {
        if (!r.rows.length) { list.innerHTML = '<div class="a-panel a-empty">' + o.empty + '</div>'; return; }
        var pages = Math.max(1, Math.ceil(r.total / SIZE));
        list.innerHTML = '<div class="a-panel"><div class="a-table-wrap"><table class="a-table"><thead><tr>' + o.head + '</tr></thead><tbody>' + r.rows.map(o.row).join('') + '</tbody></table></div>' +
          (pages > 1 ? '<div class="a-pager"><span>Page ' + (page + 1) + ' of ' + pages + ' \u00b7 ' + r.total + ' in total</span><span class="a-row">' +
            '<button type="button" class="a-btn a-btn--sm" data-page="-1"' + (page ? '' : ' disabled') + '>Previous</button>' +
            '<button type="button" class="a-btn a-btn--sm" data-page="1"' + (page < pages - 1 ? '' : ' disabled') + '>Next</button></span></div>' : '') + '</div>';
      }).catch(function (e) { list.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    list.addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (b) { page += +b.getAttribute('data-page'); draw(); } });
    return { reload: function (reset) { if (reset) page = 0; draw(); } };
  }

  function statusFilter(q, f) {
    var now = new Date().toISOString();
    if (f === 'published') return q.eq('status', 'published').lte('published_at', now);
    if (f === 'scheduled') return q.eq('status', 'published').gt('published_at', now);
    if (f === 'draft' || f === 'archived') return q.eq('status', f);
    return q;
  }
  function filterBar(name) {
    return '<label class="a-search">' + A.icon('search') + '<span class="vh">Search</span><input class="a-input" type="search" data-q placeholder="Search ' + name + '"></label>' +
      '<select class="a-select" data-f style="width:auto" aria-label="Status"><option value="">All statuses</option><option value="published">Published</option><option value="scheduled">Scheduled</option><option value="draft">Drafts</option><option value="archived">Archived</option></select>';
  }

  function articleList(el) {
    A.crumbs([['Writing', '#/writing'], ['Articles']]);
    var list = listShell(el, { title: 'Writing', lead: 'Long-form articles and short notes. Drafts and scheduled pieces stay private until their time.',
      actions: '<a class="a-btn a-btn--solid" href="#/writing/articles/new">' + A.icon('plus') + 'Create article</a>', tabs: writingTabs('articles'), filters: filterBar('articles') + '<span class="a-spacer"></span><span class="a-small a-muted" data-featured></span>' });
    var f = '', q = '';
    loadCats().catch(function () {});
    var pg = Paged(list, {
      head: '<th>Title</th><th>Status</th><th class="a-hide-sm">Date</th><th class="a-hide-sm">Updated</th><th></th>',
      empty: '<strong>No articles yet.</strong><a class="a-btn a-btn--sm" href="#/writing/articles/new">Create the first article</a>',
      query: function (page, size) {
        var qq = A.db.from('articles').select('id, title, slug, status, published_at, featured, updated_at', { count: 'exact' }).order('updated_at', { ascending: false }).range(page * size, page * size + size - 1);
        qq = statusFilter(qq, f);
        if (q) { var t = q.replace(/[%_,()]/g, ' ').trim(); if (t) qq = qq.or('title.ilike.%' + t + '%,excerpt.ilike.%' + t + '%,content.ilike.%' + t + '%'); }
        return qq.then(function (r) { A.ok(r); return { rows: r.data, total: r.count || 0 }; });
      },
      row: function (a) {
        return '<tr><td><a href="#/writing/articles/' + a.id + '"><strong>' + esc(a.title) + '</strong></a>' + (a.featured ? ' <span class="a-pill">Featured</span>' : '') + '</td><td>' + A.pill(A.statusOf(a)) + '</td>' +
          '<td class="a-hide-sm a-small">' + esc(A.date(a.published_at, true)) + '</td><td class="a-hide-sm a-small">' + esc(A.ago(a.updated_at)) + '</td>' +
          '<td><a class="a-btn a-btn--sm" href="#/writing/articles/' + a.id + '">Edit</a></td></tr>';
      }
    });
    A.$('[data-q]', el).addEventListener('input', A.debounce(function (e) { q = e.target.value.trim(); pg.reload(true); }, 250));
    A.$('[data-f]', el).addEventListener('change', function (e) { f = e.target.value; pg.reload(true); });
    pg.reload(true);
    A.db.from('articles').select('id', { count: 'exact', head: true }).eq('status', 'published').lte('published_at', new Date().toISOString()).eq('featured', true).then(function (r) {
      var lbl = A.$('[data-featured]', el); if (!lbl || r.error) return;
      lbl.innerHTML = (r.count ? r.count + ' featured on Writing' : 'Nothing featured yet') + ' \u00b7 <a href="#/writing/featured">Manage featured</a>';
    });
  }

  function mdTools(scroll, api) {
    var ta = A.$('[data-panel="1"] textarea', scroll);
    if (!ta || ta.previousElementSibling && ta.previousElementSibling.classList.contains('a-md-tools')) return;
    var bar = document.createElement('div');
    bar.className = 'a-md-tools'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Formatting');
    var tools = [['H2', 'Heading', '## ', ''], ['H3', 'Subheading', '### ', ''], ['B', 'Bold', '**', '**'], ['I', 'Italic', '*', '*'],
      ['\u2022', 'Bulleted list', '- ', ''], ['1.', 'Numbered list', '1. ', ''], ['\u201c', 'Quote', '> ', ''], ['Link', 'Link', '[', '](https://)'],
      ['Image', 'Image from the Media Library', null, null], ['\u2014', 'Divider', '\n\n---\n\n', '']];
    bar.innerHTML = tools.map(function (t, i) { return '<button type="button" data-tool="' + i + '" title="' + t[1] + '" aria-label="' + t[1] + '">' + esc(t[0]) + '</button>'; }).join('');
    ta.parentNode.insertBefore(bar, ta);
    function wrap(before, after, line) {
      var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, sel = v.slice(s, e);
      if (line) {
        var ls = v.lastIndexOf('\n', s - 1) + 1;
        var block = v.slice(ls, e).split('\n').map(function (l, i) { return before.replace('1.', (i + 1) + '.') + l; }).join('\n');
        ta.value = v.slice(0, ls) + block + v.slice(e);
        ta.setSelectionRange(ls, ls + block.length);
      } else {
        ta.value = v.slice(0, s) + before + (sel || 'text') + after + v.slice(e);
        ta.setSelectionRange(s + before.length, s + before.length + (sel || 'text').length);
      }
      ta.focus();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tool]'); if (!b) return;
      var t = tools[+b.getAttribute('data-tool')];
      if (t[0] === 'Image') {
        A.pickMedia({ kind: 'image' }).then(function (m) {
          if (!m) return;
          var cap = m.caption ? ' "' + m.caption.replace(/"/g, '\u201d') + '"' : '';
          var s = ta.selectionStart, v = ta.value;
          var ins = '\n\n![' + (m.alt_text || '').replace(/[\[\]]/g, '') + '](' + m.file_url + cap + ')\n\n';
          ta.value = v.slice(0, s) + ins + v.slice(s);
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        });
        return;
      }
      wrap(t[2], t[3], /^(H2|H3|\u2022|1\.|\u201c)$/.test(t[0]));
    });
  }

  function articleEditor(el, id) {
    A.crumbs([['Writing', '#/writing'], ['Articles', '#/writing/articles'], [id ? 'Edit article' : 'New article']]);
    var st0 = {};
    function mapForPage(w) {
      var now = new Date().toISOString();
      return {
        id: w.id || 'preview', slug: w.slug || 'preview', title: w.title || 'Untitled article', subtitle: w.subtitle, excerpt: w.excerpt, content: w.content || '',
        cover_image: w.cover_image ? { src: w.cover_image, alt: w.cover_alt || '' } : null, category: catName(w.category_id), tags: w.tags || [],
        published_at: w.published_at && w.published_at < now ? w.published_at : now, reading_time: w.reading_time, status: 'published', featured: !!w.featured,
        featured_primary: !!w.featured_primary, featured_order: w.featured_order == null ? null : +w.featured_order,
        seo_title: w.seo_title, seo_description: w.seo_description
      };
    }
    EntityEditor(el, {
      table: 'articles', type: 'article', id: id, label: 'the article', listHash: '#/writing/articles', autosave: true,
      titleOf: function (w) { return w && w.title; },
      blank: function () { return { title: '', slug: '', content: '', tags: [], featured: false, status: 'draft' }; },
      afterLoad: function (w, row) { st0.slugTouched = !!(row && row.slug); return Promise.all([loadCats(), ready()]); },
      banner: function () { return FEATURE_OK ? '' : MIGRATION_NOTE; },
      tabs: function () {
        return [
          { label: 'Details', defs: [
            { k: 'title', label: 'Title', max: 200 }, { k: 'slug', label: 'Web address (slug)', hint: 'writing/article/?a=<slug>' },
            { k: 'subtitle', label: 'Subtitle', max: 300 }, { k: 'excerpt', label: 'Excerpt', type: 'textarea', max: 500 },
            { k: 'cover_image', label: 'Cover image', type: 'image-src' }, { k: 'cover_alt', label: 'Cover description (alt text)', max: 300 },
            { k: 'category_id', label: 'Category', type: 'select', options: catOptions('article') },
            { k: 'tags', label: 'Tags', type: 'tags', hint: 'Comma separated' }
          ] },
          { label: 'Content', defs: [
            { k: 'content', label: 'Article', type: 'textarea', rows: 22, hint: 'Formatting: ## heading \u00b7 **bold** \u00b7 *italic* \u00b7 - list \u00b7 1. list \u00b7 > quote \u00b7 [link](https://\u2026) \u00b7 ![description](address "caption") \u00b7 --- divider. Blank line = new paragraph.' }
          ] },
          { label: 'Publishing & SEO', defs: [
            { k: 'published_at', label: 'Publication date (a future date schedules it)', type: 'datetime' },
            { k: 'reading_time', label: 'Reading time in minutes (empty = automatic)', type: 'number', min: 1, maxn: 240 },
            { k: 'featured', label: 'Featured at the top of Writing', type: 'bool', hint: 'Featured articles appear before the regular list. Order them in Writing \u203a Featured.' },
            { k: 'featured_primary', label: 'Primary featured article (the large lead story)', type: 'bool', hint: 'Only one article can be primary; choosing this one replaces the previous primary.' },
            { k: 'featured_order', label: 'Featured order (smaller first)', type: 'number', min: 0, maxn: 9999 },
            { k: 'seo_title', label: 'Search title (optional)', max: 200 }, { k: 'seo_description', label: 'Search description (optional)', type: 'textarea', max: 400 }
          ] }
        ];
      },
      afterDraw: function (scroll, w, api) { mdTools(scroll, api); },
      onField: function (f, w) {
        if (f.k === 'title' && !st0.slugTouched) { w.slug = A.slugify(w.title); var s = document.querySelector('[data-panel="0"] [data-fi="1"] input'); if (s) s.value = w.slug; }
        if (f.k === 'slug') st0.slugTouched = true;
      },
      validate: function (w) {
        if (!w.title || !String(w.title).trim()) return 'Add a title first.';
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.slug || '')) return 'The web address (slug) may only use lowercase letters, numbers and single hyphens.';
        if (w.content && w.content.length > 200000) return 'The article is too long.';
        return null;
      },
      toRow: function (w) {
        var row = {
          title: String(w.title || '').trim().slice(0, 200), slug: w.slug, subtitle: w.subtitle || null, excerpt: w.excerpt || null, content: w.content || '',
          cover_image: w.cover_image || null, cover_alt: w.cover_alt || null, category_id: w.category_id ? +w.category_id : null, tags: w.tags || [],
          published_at: w.published_at || null, reading_time: w.reading_time ? +w.reading_time : null, featured: !!(w.featured || w.featured_primary),
          seo_title: w.seo_title || null, seo_description: w.seo_description || null
        };
        if (FEATURE_OK) { row.featured_primary = !!w.featured_primary; row.featured_order = w.featured_order == null || w.featured_order === '' ? 0 : +w.featured_order; }
        return row;
      },
      extraActions: function (row) {
        if (!row || row.status !== 'published') return '';
        return row.featured
          ? '<button type="button" class="a-btn a-btn--sm" data-act="unfeature">Remove from featured</button>'
          : '<button type="button" class="a-btn a-btn--sm" data-act="feature">Feature on Writing</button>';
      },
      onAction: function (name, st, btn, after) {
        if (name !== 'feature' && name !== 'unfeature') return;
        var on = name === 'feature', patch = { featured: on };
        if (!on && FEATURE_OK) patch.featured_primary = false;
        A.busy(btn, A.db.from('articles').update(patch).eq('id', st.row.id).select().single())
          .then(function (r) { A.ok(r); after(r.data, on ? 'Featured at the top of Writing.' : 'Removed from featured. It stays in the article list.'); }).catch(A.fail);
      },
      preview: {
        path: function (w) { return 'writing/article/?a=' + encodeURIComponent(w.slug || 'preview'); },
        bundle: function (w, base) { var b = A.clone(base) || {}; b.preview_writing = { article: mapForPage(w) }; return b; }
      }
    });
  }

  function noteList(el) {
    A.crumbs([['Writing', '#/writing'], ['Notes']]);
    var list = listShell(el, { title: 'Writing', lead: 'Short notes. Likes, comments and replies are counted from the database.',
      actions: '<a class="a-btn a-btn--solid" href="#/writing/notes/new">' + A.icon('plus') + 'Publish a note</a>', tabs: writingTabs('notes'), filters: filterBar('notes') });
    var f = '', q = '';
    var pg = Paged(list, {
      head: '<th>Note</th><th>Status</th><th class="a-hide-sm">Date</th><th>Likes</th><th>Comments</th><th class="a-hide-sm">Replies</th><th></th>',
      empty: '<strong>No notes yet.</strong><a class="a-btn a-btn--sm" href="#/writing/notes/new">Write the first note</a>',
      query: function (page, size) {
        var qq = A.db.from('notes').select('*', { count: 'exact' }).order('updated_at', { ascending: false }).range(page * size, page * size + size - 1);
        qq = statusFilter(qq, f);
        if (q) { var t = q.replace(/[%_,()]/g, ' ').trim(); if (t) qq = qq.ilike('content', '%' + t + '%'); }
        return qq.then(function (r) {
          A.ok(r);
          var ids = r.data.map(function (n) { return n.id; });
          if (!ids.length) return { rows: [], total: r.count || 0 };
          return Promise.all([
            A.db.from('note_stats').select('note_id, likes, comments').in('note_id', ids),
            A.db.from('comments').select('note_id').in('note_id', ids).not('parent_comment_id', 'is', null)
          ]).then(function (x) {
            var stats = {}; (x[0].data || []).forEach(function (s) { stats[s.note_id] = s; });
            var replies = {}; (x[1].data || []).forEach(function (c) { replies[c.note_id] = (replies[c.note_id] || 0) + 1; });
            r.data.forEach(function (n) { var s = stats[n.id] || {}; n._likes = s.likes || 0; n._comments = s.comments || 0; n._replies = replies[n.id] || 0; });
            return { rows: r.data, total: r.count || 0 };
          });
        });
      },
      row: function (n) {
        return '<tr><td class="a-clip"><a href="#/writing/notes/' + n.id + '">' + esc((n.title || n.content).slice(0, 110)) + '</a>' + (n.featured ? ' <span class="a-pill">Featured</span>' : '') + (n.author_name ? ' <span class="a-small a-muted">\u2014 ' + esc(n.author_name) + '</span>' : '') + '</td><td>' + A.pill(A.statusOf(n)) + '</td>' +
          '<td class="a-hide-sm a-small">' + esc(A.date(n.published_at, true)) + '</td><td>' + n._likes + '</td><td>' + n._comments + '</td><td class="a-hide-sm">' + n._replies + '</td>' +
          '<td><a class="a-btn a-btn--sm" href="#/writing/notes/' + n.id + '">Edit</a></td></tr>';
      }
    });
    A.$('[data-q]', el).addEventListener('input', A.debounce(function (e) { q = e.target.value.trim(); pg.reload(true); }, 250));
    A.$('[data-f]', el).addEventListener('change', function (e) { f = e.target.value; pg.reload(true); });
    pg.reload(true);
  }

  function noteEditor(el, id) {
    A.crumbs([['Writing', '#/writing'], ['Notes', '#/writing/notes'], [id ? 'Edit note' : 'New note']]);
    var engagement = '';
    EntityEditor(el, {
      table: 'notes', type: 'note', id: id, label: 'the note', listHash: '#/writing/notes', autosave: true,
      titleOf: function (w) { return w && (w.title || w.content) ? (w.title || w.content).slice(0, 40) : ''; },
      blank: function () { return { content: '', slug: '', status: 'draft' }; },
      afterLoad: function (w, row) {
        if (!row) return Promise.all([loadCats(), ready()]);
        return Promise.all([loadCats(), ready(), A.db.from('note_stats').select('likes, comments').eq('note_id', row.id).maybeSingle(),
          A.db.from('comments').select('id', { count: 'exact', head: true }).eq('note_id', row.id).not('parent_comment_id', 'is', null)]).then(function (x) {
          var s = (x[1] && x[1].data) || { likes: 0, comments: 0 };
          engagement = '<p class="a-note" style="margin-bottom:12px"><strong>' + s.likes + '</strong> likes \u00b7 <strong>' + s.comments + '</strong> comments \u00b7 <strong>' + (x[2].count || 0) + '</strong> replies \u00b7 <a href="#/community?note=' + row.id + '">Moderate comments</a></p>';
        });
      },
      banner: function () { return (FEATURE_OK ? '' : MIGRATION_NOTE) + engagement; },
      tabs: function () {
        return [{ label: 'Note', defs: [
          { k: 'title', label: 'Title (optional)', max: 120, hint: 'Shown large on the card.' },
          { k: 'author_image', label: 'Picture at the top left of the card (optional)', type: 'image-src', hint: 'Choose a different picture for this note. Leave empty to use your usual one.' },
          { k: 'content', label: 'Note', type: 'textarea', rows: 9, max: 5000, hint: 'Plain text. A blank line starts a new paragraph; links are detected automatically. Up to 5,000 characters.' },
          { k: 'image_url', label: 'Image (optional)', type: 'image-src' }, { k: 'image_alt', label: 'Image description (alt text)', max: 300 },
          { k: 'category_id', label: 'Category', type: 'select', options: catOptions('note') },
          { k: 'slug', label: 'Unique address (slug)', hint: 'Created automatically from the first words.' },
          { k: 'published_at', label: 'Publication date (a future date schedules it)', type: 'datetime' }
        ] }, { label: 'Author & source', defs: [
          { k: 'author_name', label: 'Author', max: 120, placeholder: 'Bishal Bhatta', hint: 'Leave empty for your own notes. For a quotation, the name of the person quoted.' },
          { k: 'source', label: 'Attribution / source (optional)', max: 200, hint: 'For example a book, talk, interview or article title.' },
          { k: 'source_url', label: 'Link to the source (optional)', type: 'link' }
        ] }, { label: 'Featuring', defs: [
          { k: 'featured', label: 'Featured at the top of Writing', type: 'bool' },
          { k: 'featured_primary', label: 'Show this note first', type: 'bool', hint: 'Only one note can be primary; choosing this one replaces the previous primary.' },
          { k: 'featured_order', label: 'Featured order (smaller first)', type: 'number', min: 0, maxn: 9999 }
        ] }];
      },
      onField: function (f, w) {
        if (f.k === 'content' && !id && !w._slugTouched) {
          w.slug = A.slugify(String(w.content || '').split(/\s+/).slice(0, 6).join(' ')) + '-' + (w._suffix || (w._suffix = Math.random().toString(36).slice(2, 7)));
          var s = document.querySelector('[data-panel="0"] [data-fi="6"] input'); if (s) s.value = w.slug;
        }
        if (f.k === 'slug') w._slugTouched = true;
      },
      validate: function (w) {
        if (!w.content || !String(w.content).trim()) return 'Write the note first.';
        if (w.content.length > 5000) return 'Notes can be up to 5,000 characters.';
        if (w.source_url && !/^https:\/\//i.test(w.source_url)) return 'The source link must start with https://';
        if (w.author_image && !/^(https:\/\/|assets\/)/i.test(w.author_image)) return 'The author image must be an uploaded image (https://\u2026).';
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(w.slug || '')) return 'The address (slug) may only use lowercase letters, numbers and single hyphens.';
        return null;
      },
      toRow: function (w) {
        var row = { content: String(w.content || '').trim(), slug: w.slug, image_url: w.image_url || null, image_alt: w.image_alt || null,
          category_id: w.category_id ? +w.category_id : null, published_at: w.published_at || null };
        if (FEATURE_OK) {
          row.title = w.title ? String(w.title).trim() : null;
          row.author_name = w.author_name ? String(w.author_name).trim() : null; row.author_image = w.author_image || null;
          row.source = w.source ? String(w.source).trim() : null; row.source_url = w.source_url || null;
          row.featured = !!(w.featured || w.featured_primary); row.featured_primary = !!w.featured_primary;
          row.featured_order = w.featured_order == null || w.featured_order === '' ? 0 : +w.featured_order;
        }
        return row;
      },
      duplicate: function (copy) { copy.slug = A.slugify(copy.content.split(/\s+/).slice(0, 6).join(' ')) + '-' + Math.random().toString(36).slice(2, 7); },
      deleteWarning: 'The note, its likes and its comments are removed permanently.',
      preview: {
        path: function (w) { return 'notes/note/?n=' + encodeURIComponent(w.slug || 'preview'); },
        bundle: function (w, base) {
          var b = A.clone(base) || {};
          var now = new Date().toISOString();
          b.preview_writing = { note: { id: w.id || '00000000-0000-0000-0000-000000000000', slug: w.slug || 'preview', title: w.title || null, content: w.content || ' ',
            image: w.image_url ? { src: w.image_url, alt: w.image_alt || '' } : null, category: catName(w.category_id), status: 'published',
            published_at: w.published_at && w.published_at < now ? w.published_at : now,
            author_name: w.author_name || null, author_image: w.author_image || null, source: w.source || null, source_url: w.source_url || null } };
          return b;
        }
      }
    });
  }

  /* Writing › Featured: choose which published articles and notes lead the
     Writing page, which one of each is primary, and their order. Writes the
     same featured / featured_primary / featured_order columns the editors
     use, so there is one source of truth. */
  function featuredManager(el) {
    A.crumbs([['Writing', '#/writing'], ['Featured']]);
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">Writing</h1><p class="a-lead">Featured articles lie open in the magazine on the Writing page, the primary one first. Featured notes come first in the note cards.</p></div></div>' +
      writingTabs('featured') + '<div data-feat class="a-grid-2"><p class="a-muted">Loading\u2026</p></div>';
    var box = A.$('[data-feat]', el);
    var KINDS = [
      { table: 'articles', label: 'Articles', one: 'article', cols: 'id, title, status, published_at, featured, featured_primary, featured_order', name: function (r) { return r.title || 'Untitled'; }, href: '#/writing/articles/' },
      { table: 'notes', label: 'Notes', one: 'note', cols: 'id, title, content, author_name, status, published_at, featured, featured_primary, featured_order', name: function (r) { var t = String(r.title || r.content || '').replace(/\s+/g, ' ').trim(); return (t.length > 90 ? t.slice(0, 89) + '\u2026' : t) + (r.author_name ? ' \u2014 ' + r.author_name : ''); }, href: '#/writing/notes/' }
    ];
    var data = {};
    function sortFeat(a, b) {
      return (b.featured_primary ? 1 : 0) - (a.featured_primary ? 1 : 0) || (a.featured_order || 0) - (b.featured_order || 0) ||
        String(b.published_at || '').localeCompare(String(a.published_at || ''));
    }
    function draw() {
      ready().then(function (ok) {
        if (!ok) { box.outerHTML = MIGRATION_NOTE; return; }
        var now = new Date().toISOString();
        return Promise.all(KINDS.map(function (k) {
          return A.db.from(k.table).select(k.cols).eq('status', 'published').lte('published_at', now).order('published_at', { ascending: false }).limit(500)
            .then(function (r) { A.ok(r); data[k.table] = r.data; });
        })).then(function () {
          box.innerHTML = KINDS.map(function (k) {
            var rows = data[k.table], feat = rows.filter(function (r) { return r.featured; }).sort(sortFeat), rest = rows.filter(function (r) { return !r.featured; });
            return '<section class="a-panel"><div class="a-panel__head"><h2 class="a-h2">Featured ' + k.label.toLowerCase() + '</h2></div>' +
              (feat.length ? '<ul class="a-list">' + feat.map(function (r, i) {
                return '<li><span style="flex:1;min-width:0"><a href="' + k.href + r.id + '">' + esc(k.name(r)) + '</a>' + (r.featured_primary ? ' <span class="a-pill">Primary</span>' : '') + '</span>' +
                  (r.featured_primary ? '' : '<button type="button" class="a-btn a-btn--sm" data-k="' + k.table + '" data-id="' + r.id + '" data-do="primary">Make primary</button>') +
                  '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-k="' + k.table + '" data-i="' + i + '" data-do="move" data-dir="-1" aria-label="Move up"' + (i ? '' : ' disabled') + '>' + A.icon('up') + '</button>' +
                  '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-k="' + k.table + '" data-i="' + i + '" data-do="move" data-dir="1" aria-label="Move down"' + (i < feat.length - 1 ? '' : ' disabled') + '>' + A.icon('down') + '</button>' +
                  '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-k="' + k.table + '" data-id="' + r.id + '" data-do="remove" aria-label="Remove from featured">' + A.icon('close') + '</button></li>';
              }).join('') + '</ul>' : '<p class="a-panel__body a-muted">No featured ' + k.label.toLowerCase() + ' yet.' + (k.table === 'articles' ? ' The Writing page then leads with the newest article.' : '') + '</p>') +
              (rest.length ? '<form class="a-row a-panel__body" data-add="' + k.table + '"><select class="a-input" name="pick" aria-label="Published ' + k.one + ' to feature" style="flex:1;min-width:0">' +
                rest.map(function (r) { return '<option value="' + r.id + '">' + esc(k.name(r)) + '</option>'; }).join('') +
                '</select><button type="submit" class="a-btn">' + A.icon('plus') + 'Add to featured</button></form>'
                : '<p class="a-panel__body a-small a-muted">Every published ' + k.one + ' is already featured.</p>') + '</section>';
          }).join('');
        });
      }).catch(function (e) { box.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    function featList(table) { return data[table].filter(function (r) { return r.featured; }).sort(sortFeat); }
    function done(msg) { A.toast(msg); try { localStorage.removeItem('bb-cms-bundle-v1'); } catch (x) {} draw(); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-do]'); if (!b) return;
      var table = b.getAttribute('data-k'), act = b.getAttribute('data-do'), id = b.getAttribute('data-id');
      if (act === 'primary') {
        // The database trigger clears the previous primary; doing it here too keeps older setups correct.
        A.busy(b, A.db.from(table).update({ featured_primary: false }).eq('featured_primary', true).neq('id', id).then(A.ok).then(function () {
          return A.db.from(table).update({ featured: true, featured_primary: true }).eq('id', id).then(A.ok);
        })).then(function () { done('Primary changed. The Writing page shows it now.'); }).catch(A.fail);
      } else if (act === 'remove') {
        A.busy(b, A.db.from(table).update({ featured: false, featured_primary: false }).eq('id', id).then(A.ok))
          .then(function () { done('Removed from featured. It stays in the list on the Writing page.'); }).catch(A.fail);
      } else if (act === 'move') {
        var rows = featList(table), i = +b.getAttribute('data-i'), j = i + (+b.getAttribute('data-dir'));
        if (j < 0 || j >= rows.length) return;
        // Moving onto the primary slot makes that item primary, so order and lead always agree.
        rows.splice(j, 0, rows.splice(i, 1)[0]);
        var hadPrimary = rows.some(function (r) { return r.featured_primary; });
        A.busy(b, Promise.all(rows.map(function (r, k) {
          var patch = { featured_order: (k + 1) * 10 };
          if (hadPrimary) patch.featured_primary = k === 0;
          if (r.featured_order === patch.featured_order && (!hadPrimary || !!r.featured_primary === patch.featured_primary)) return null;
          return A.db.from(table).update(patch).eq('id', r.id).then(A.ok);
        }))).then(function () { done('Order saved.'); }).catch(A.fail);
      }
    });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, table = f.getAttribute('data-add'), id = f.elements.pick.value; if (!id) return;
      var last = featList(table).reduce(function (m, r) { return Math.max(m, r.featured_order || 0); }, 0);
      A.busy(f.querySelector('button'), A.db.from(table).update({ featured: true, featured_order: last + 10 }).eq('id', id).then(A.ok))
        .then(function () { done('Added to featured.'); }).catch(A.fail);
    });
    draw();
  }

  function categories(el) {
    A.crumbs([['Writing', '#/writing'], ['Categories']]);
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">Writing</h1><p class="a-lead">Categories for articles and notes.</p></div></div>' + writingTabs('categories') + '<div data-cats class="a-grid-2"></div>';
    var box = A.$('[data-cats]', el);
    function draw() {
      loadCats().then(function () {
        box.innerHTML = ['article', 'note'].map(function (kind) {
          var list = cats.filter(function (c) { return c.kind === kind; });
          return '<section class="a-panel"><div class="a-panel__head"><h2 class="a-h2">' + (kind === 'article' ? 'Article' : 'Note') + ' categories</h2></div><ul class="a-list">' +
            list.map(function (c) {
              return '<li><input class="a-input" value="' + esc(c.name) + '" maxlength="40" aria-label="Category name" data-name="' + c.id + '">' +
                '<button type="button" class="a-btn a-btn--sm" data-save="' + c.id + '">Save</button><button type="button" class="a-btn a-btn--sm a-btn--danger" data-del="' + c.id + '">Remove</button></li>';
            }).join('') + '</ul><form class="a-row a-panel__body" data-add="' + kind + '"><input class="a-input" name="name" maxlength="40" placeholder="New category" aria-label="New ' + kind + ' category" style="flex:1"><button type="submit" class="a-btn">Add</button></form></section>';
        }).join('');
      }).catch(function (e) { box.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    box.addEventListener('click', function (e) {
      var s = e.target.closest('[data-save]'), d = e.target.closest('[data-del]');
      if (s) {
        var name = A.$('[data-name="' + s.getAttribute('data-save') + '"]', box).value.trim(); if (!name) return;
        A.busy(s, A.db.from('categories').update({ name: name }).eq('id', +s.getAttribute('data-save'))).then(A.ok).then(function () { A.toast('Category saved.'); }).catch(A.fail);
      } else if (d) {
        A.confirm({ title: 'Remove this category?', text: 'Posts using it keep their content but lose the label.', ok: 'Remove', danger: true }).then(function (y) {
          if (y) A.db.from('categories').delete().eq('id', +d.getAttribute('data-del')).then(A.ok).then(draw).catch(A.fail);
        });
      }
    });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, name = f.name.value.trim(), kind = f.getAttribute('data-add'); if (!name) return;
      A.db.from('categories').insert({ kind: kind, name: name, position: cats.filter(function (c) { return c.kind === kind; }).length + 1 }).then(A.ok).then(draw)
        .catch(function (err) { A.toast(err.code === '23505' ? 'That category already exists.' : A.friendly(err), true); });
    });
    draw();
  }

  A.listShell = listShell; A.Paged = Paged;

  A.modules.writing = {
    render: function (el, route) {
      var tab = route.parts[0] || 'articles', id = route.parts[1];
      if (tab === 'notes') { if (id) noteEditor(el, id === 'new' ? null : id); else noteList(el); }
      else if (tab === 'categories') categories(el);
      else if (tab === 'featured') featuredManager(el);
      else if (id) articleEditor(el, id === 'new' ? null : id);
      else articleList(el);
    }
  };
})();
