/* ==========================================================================
   Admin · People Behind the Journey
   The people shown one at a time on the homepage (js/people.js).
   Stored in public.people (supabase/people-migration.sql); portraits go to
   the existing "media" bucket through the Media Library.
     - Status: Draft (private) · Published (on the homepage) · Hidden (kept
       here, not shown). Only published people are ever sent to visitors.
     - Order: the list order is the homepage order (move up / down).
   Permissions are enforced by the database; this screen is convenience.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;

  var TABLE = 'people';
  var STATUS = [['draft', 'Draft', 'Private. Not shown on the website.'],
                ['published', 'Published', 'Shown on the homepage.'],
                ['hidden', 'Hidden', 'Kept here, not shown on the website.']];
  var POSITIONS = [['50% 0%', 'Top'], ['50% 25%', 'Upper (default)'], ['50% 50%', 'Centre'], ['50% 100%', 'Bottom']];
  var LINKS = [
    { k: 'linkedin_url', label: 'LinkedIn', placeholder: 'https://www.linkedin.com/in/\u2026', re: /^https:\/\/([a-z0-9-]+\.)*linkedin\.com(\/[^\s"<>]*)?$/i, bad: 'Use a LinkedIn address, e.g. https://www.linkedin.com/in/name' },
    { k: 'instagram_url', label: 'Instagram', placeholder: 'https://www.instagram.com/\u2026', re: /^https:\/\/(www\.)?instagram\.com(\/[^\s"<>]*)?$/i, bad: 'Use an Instagram address, e.g. https://www.instagram.com/name' },
    { k: 'website_url', label: 'Personal website', placeholder: 'https://\u2026', re: /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]+)?(\/[^\s"<>]*)?$/i, bad: 'Use a full web address starting with https://' }
  ];
  var MAX_TEXT = 1500, SUGGEST_TEXT = 600;
  var COLS = 'id, full_name, relationship, description, portrait_url, portrait_card_url, portrait_alt, portrait_position, linkedin_url, instagram_url, website_url, display_order, status, created_at, updated_at';

  function missing(e) {
    var m = (e && (e.message || '')) + ' ' + (e && e.code || '');
    return /PGRST205|42P01|people/.test(m) && /find the table|does not exist|PGRST205|42P01/.test(m);
  }
  function setupNote() {
    return '<div class="a-panel a-panel__body a-stack"><p class="a-h2">One step before you start</p>' +
      '<p class="a-muted">This section needs its database table. In Supabase, open the SQL editor, paste the contents of <code>supabase/people-migration.sql</code> and run it once. Then reload this page.</p></div>';
  }
  function bust() { try { localStorage.removeItem('bb-cms-bundle-v1'); } catch (e) {} }
  function statusLabel(s) { return { draft: 'Draft', published: 'Published', hidden: 'Hidden' }[s] || s; }
  function thumbOf(p) { return p.portrait_card_url || p.portrait_url || ''; }
  function cardPath(path) { var m = /\/storage\/v1\/object\/public\/media\/(people\/[a-z0-9._\/-]+)$/i.exec(path || ''); return m ? m[1] : null; }
  function removeCard(url) { var p = cardPath(url); if (p) A.db.storage.from('media').remove([p]).then(function () {}, function () {}); }

  /* ---------------- list ---------------- */
  function list(el) {
    A.crumbs([['People Behind the Journey']]);
    el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">People Behind the Journey</h1>' +
      '<p class="a-lead">People who have been part of Bishal\u2019s journey. The homepage shows the published ones, one at a time, in this order.</p></div>' +
      '<div class="a-row"><a class="a-btn" href="#/pages/home?section=people">Edit section heading</a>' +
      '<a class="a-btn a-btn--solid" href="#/people/new">' + A.icon('plus') + 'Add person</a></div></div><div data-list><p class="a-muted">Loading\u2026</p></div>';
    var box = A.$('[data-list]', el);
    var rows = [];
    function draw() {
      return A.db.from(TABLE).select(COLS).order('display_order').order('created_at').then(function (r) {
        A.ok(r);
        rows = r.data || [];
        if (!rows.length) {
          box.innerHTML = '<div class="a-panel"><div class="a-empty"><strong>No one here yet.</strong>Add a person, upload their portrait and publish them. The section appears on the homepage as soon as one person is published.</div></div>';
          return;
        }
        var shown = rows.filter(function (p) { return p.status === 'published'; }).length;
        box.innerHTML = '<p class="a-small a-muted" style="margin-bottom:10px">' + (shown ? shown + ' published \u00b7 shown on the homepage in this order.' : 'No one is published yet, so the section is hidden on the homepage.') + '</p>' +
          '<div class="a-panel a-table-wrap"><table class="a-table"><thead><tr><th>Person</th><th>Status</th><th class="a-hide-sm">Updated</th><th>Order</th><th></th></tr></thead><tbody>' +
          rows.map(function (p, i) {
            var t = thumbOf(p);
            return '<tr><td><a class="a-pp-row" href="#/people/' + esc(p.id) + '">' +
                '<span class="a-pp-thumb">' + (t ? '<img src="' + esc(t) + '" alt="" loading="lazy">' : '') + '</span>' +
                '<span><strong>' + esc(p.full_name) + '</strong><br><span class="a-small a-muted">' + esc(p.relationship || 'No relationship yet') + '</span></span></a></td>' +
              '<td>' + A.pill(p.status, statusLabel(p.status)) + '</td>' +
              '<td class="a-hide-sm a-small">' + esc(A.ago(p.updated_at)) + '</td>' +
              '<td class="a-nowrap"><button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-order="' + i + '" data-dir="-1" aria-label="Move ' + esc(p.full_name) + ' up"' + (i ? '' : ' disabled') + '>' + A.icon('up') + '</button>' +
                '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-order="' + i + '" data-dir="1" aria-label="Move ' + esc(p.full_name) + ' down"' + (i < rows.length - 1 ? '' : ' disabled') + '>' + A.icon('down') + '</button></td>' +
              '<td class="a-nowrap">' + (p.status === 'published'
                  ? '<button type="button" class="a-btn a-btn--sm" data-quick="hidden" data-i="' + i + '">Hide</button>'
                  : '<button type="button" class="a-btn a-btn--sm" data-quick="published" data-i="' + i + '">Publish</button>') +
                ' <a class="a-btn a-btn--sm" href="#/people/' + esc(p.id) + '">Edit</a></td></tr>';
          }).join('') + '</tbody></table></div>';
      }).catch(function (e) { box.innerHTML = missing(e) ? setupNote() : '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    box.addEventListener('click', function (e) {
      var q = e.target.closest('[data-quick]');
      if (q) {
        var p = rows[+q.getAttribute('data-i')], to = q.getAttribute('data-quick');
        var problem = to === 'published' ? incomplete(p) : null;
        if (problem) { A.toast(problem + ' Open the person to finish their profile first.', true); return; }
        A.busy(q, A.db.from(TABLE).update({ status: to }).eq('id', p.id).select('id').single()).then(function (r) {
          A.ok(r); bust();
          A.toast(to === 'published' ? p.full_name + ' is now on the homepage.' : p.full_name + ' is hidden from the homepage.');
          draw();
        }).catch(A.fail);
        return;
      }
      var b = e.target.closest('[data-order]');
      if (!b) return;
      var next = rows.slice(), i = +b.getAttribute('data-order'), j = i + (+b.getAttribute('data-dir'));
      if (j < 0 || j >= next.length) return;
      next.splice(j, 0, next.splice(i, 1)[0]);
      A.busy(b, Promise.all(next.map(function (p, k) {
        return p.display_order === (k + 1) * 10 ? null : A.db.from(TABLE).update({ display_order: (k + 1) * 10 }).eq('id', p.id).then(A.ok);
      }))).then(function () {
        bust(); A.toast('Order saved. The homepage uses it now.');
        return draw().then(function () {
          var again = box.querySelector('[data-order="' + j + '"][data-dir="' + b.getAttribute('data-dir') + '"]');
          if (again && !again.disabled) again.focus();
        });
      }).catch(A.fail);
    });
    draw();
  }

  function incomplete(p) {
    if (!p.portrait_url) return 'Add a portrait before publishing.';
    if (!String(p.relationship || '').trim()) return 'Add the relationship before publishing.';
    if (!String(p.description || '').trim()) return 'Add the acknowledgement before publishing.';
    return null;
  }

  /* ---------------- image helpers: a homepage-sized copy of the portrait ---------------- */
  function loadBitmap(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob);
    return new Promise(function (resolve, reject) {
      var img = new Image(); img.onload = function () { resolve(img); }; img.onerror = reject; img.src = URL.createObjectURL(blob);
    });
  }
  /* ≤ 900 px wide WebP for the homepage card (the original stays in the Media Library) */
  function makeCard(blob, name) {
    return loadBitmap(blob).then(function (bmp) {
      var k = Math.min(1, 900 / bmp.width, 1400 / bmp.height);
      var c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (resolve) { c.toBlob(resolve, 'image/webp', 0.85); });
    }).then(function (small) {
      if (!small || small.type !== 'image/webp') return null;
      var path = 'people/' + A.slugify(name || 'portrait').slice(0, 40) + '-' + Math.random().toString(36).slice(2, 8) + '.webp';
      return A.db.storage.from('media').upload(path, small, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' }).then(function (r) {
        A.ok(r);
        return A.db.storage.from('media').getPublicUrl(path).data.publicUrl;
      });
    }).catch(function () { return null; });   // the original is used if this fails
  }

  /* ---------------- editor ---------------- */
  function editor(el, id) {
    A.crumbs([['People Behind the Journey', '#/people'], [id ? 'Edit person' : 'Add person']]);
    /* #a-main is reused by every admin screen, so listeners go on a fresh inner box */
    el.innerHTML = '<div data-pp-editor><p class="a-muted">Loading\u2026</p></div>';
    el = el.firstChild;
    var row = null, work = null, saved = '', busy = false;

    function blank() {
      return { full_name: '', relationship: '', description: '', portrait_url: null, portrait_card_url: null, portrait_alt: '',
        portrait_position: '50% 25%', linkedin_url: '', instagram_url: '', website_url: '', display_order: null, status: 'draft' };
    }
    function snap() { return JSON.stringify(work); }
    function dirty() { return snap() !== saved; }
    function sync() {
      var d = dirty();
      A.setDirty(d ? 'this person' : null);
      var stateEl = A.$('[data-state]', el), btn = A.$('[data-save]', el);
      if (!stateEl) return;
      var live = row ? row.status : null;
      stateEl.className = 'a-editor__state' + (d ? ' is-dirty' : '');
      stateEl.textContent = (d ? 'Unsaved changes \u00b7 ' : '') + (row ? 'Currently ' + statusLabel(live).toLowerCase() + (live === 'published' ? ' (on the homepage)' : ' (not on the website)') : 'New person, not saved yet');
      btn.textContent = work.status === 'published' ? (live === 'published' ? 'Save changes' : 'Publish') : work.status === 'hidden' ? (live === 'hidden' ? 'Save' : 'Save as hidden') : (live === 'draft' ? 'Save draft' : 'Save as draft');
      btn.disabled = busy || (!!row && !d);
    }

    function field(k, label, input, hint, req) {
      return '<div class="a-field" data-k="' + k + '"><label for="pp-' + k + '"><span>' + esc(label) + (req ? ' <span class="a-muted">(required)</span>' : '') + '</span></label>' + input +
        (hint ? '<p class="a-field__hint">' + hint + '</p>' : '') + '<p class="a-pp-err" id="pp-' + k + '-err" role="alert"></p></div>';
    }
    function text(k, max, ph) {
      return '<input type="text" id="pp-' + k + '" data-f="' + k + '" maxlength="' + max + '" value="' + esc(work[k] || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' aria-describedby="pp-' + k + '-err">';
    }
    function portraitHtml() {
      var src = work.portrait_card_url || work.portrait_url;
      return '<div class="a-pp-portrait">' +
        '<div class="a-pp-frame">' + (src ? '<img src="' + esc(src) + '" alt="Preview of the portrait" style="object-position:' + esc(work.portrait_position || '50% 25%') + '">' : '<span>No portrait yet</span>') + '</div>' +
        '<div class="a-stack" style="gap:10px">' +
          '<div class="a-row">' +
            '<label class="a-btn a-btn--sm a-btn--solid">' + A.icon('upload') + '<span>' + (src ? 'Replace photo' : 'Upload photo') + '</span><input type="file" data-upload accept="image/jpeg,image/png,image/webp,image/avif" hidden></label>' +
            '<button type="button" class="a-btn a-btn--sm" data-library>Choose from library</button>' +
            (src ? '<button type="button" class="a-btn a-btn--sm a-btn--ghost" data-unset>Remove</button>' : '') +
          '</div>' +
          '<p class="a-field__hint">A real photograph of the person, ideally portrait-shaped (4:5) with the face clearly visible. JPG, PNG, WebP or AVIF, up to 10 MB. It is also added to the Media Library.</p>' +
          '<div class="a-field"><label for="pp-portrait_position">Crop focus</label><select id="pp-portrait_position" data-f="portrait_position">' +
            POSITIONS.map(function (o) { return '<option value="' + o[0] + '"' + ((work.portrait_position || '50% 25%') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="a-field"><label for="pp-portrait_alt">Image description (alt text)</label>' + text('portrait_alt', 300, work.full_name ? 'Portrait of ' + work.full_name : 'Portrait of \u2026') +
            '<p class="a-field__hint">Leave empty to use \u201cPortrait of&nbsp;[their name]\u201d.</p></div>' +
          '<p class="a-small" data-upmsg role="status" aria-live="polite"></p>' +
        '</div></div>';
    }
    function draw() {
      el.innerHTML =
        '<div class="a-page-head"><div><h1 class="a-h1">' + esc(row ? row.full_name : 'Add person') + '</h1>' +
          '<p class="a-lead">' + (row ? 'Edit this profile. Changes to a published person show on the homepage as soon as you save.' : 'Fill in the profile, then save it as a draft or publish it straight away.') + '</p></div>' +
          '<div class="a-row"><a class="a-btn" href="#/people">Back to the list</a>' + (row && row.status === 'published' ? '<a class="a-btn a-btn--ghost" href="../#people" target="_blank" rel="noopener">' + A.icon('ext') + 'View on the homepage</a>' : '') + '</div></div>' +
        '<form class="a-panel a-panel__body a-form a-pp-form" novalidate data-form>' +
          field('full_name', 'Full name', text('full_name', 120, 'e.g. their full name'), null, true) +
          '<div class="a-field" data-k="portrait"><span class="a-label">Portrait photograph <span class="a-muted">(required to publish)</span></span>' + '<div data-portrait>' + portraitHtml() + '</div><p class="a-pp-err" id="pp-portrait-err" role="alert"></p></div>' +
          field('relationship', 'Relationship / association', text('relationship', 120, 'Mentor, Friend, Collaborator, Co-founder, Teacher, Supporter\u2026'), 'Write it in your own words. Any short text works.', 'publish') +
          field('description', 'Personal acknowledgement', '<textarea id="pp-description" data-f="description" rows="6" maxlength="' + MAX_TEXT + '" aria-describedby="pp-description-err pp-count">' + esc(work.description || '') + '</textarea>',
            'A few honest sentences about how they influenced, guided or supported the journey. <span id="pp-count"></span>', 'publish') +
          '<fieldset class="a-fieldset"><legend>Social links (optional)</legend><p class="a-field__hint" style="margin-bottom:8px">Only the links you add are shown, as small icons.</p>' +
            LINKS.map(function (l) { return field(l.k, l.label, '<input type="url" inputmode="url" id="pp-' + l.k + '" data-f="' + l.k + '" maxlength="300" value="' + esc(work[l.k] || '') + '" placeholder="' + esc(l.placeholder) + '" aria-describedby="pp-' + l.k + '-err">'); }).join('') +
          '</fieldset>' +
          '<div class="a-grid-2">' +
            field('display_order', 'Display order', '<input type="number" id="pp-display_order" data-f="display_order" min="0" max="100000" step="1" value="' + esc(work.display_order == null ? '' : work.display_order) + '">', 'Smaller numbers come first. You can also move people up and down in the list.') +
            '<div class="a-field"><span class="a-label">Visibility status</span><div class="a-pp-status" role="radiogroup" aria-label="Visibility status">' +
              STATUS.map(function (s) {
                return '<label class="a-check"><input type="radio" name="pp-status" value="' + s[0] + '"' + (work.status === s[0] ? ' checked' : '') + '><span><strong>' + esc(s[1]) + '</strong> \u00b7 ' + esc(s[2]) + '</span></label>';
              }).join('') + '</div></div>' +
          '</div>' +
          '<div class="a-pp-bar"><span class="a-editor__state" data-state></span><span class="a-spacer"></span>' +
            (row ? '<button type="button" class="a-btn a-btn--danger" data-delete>Delete permanently</button>' : '') +
            '<button type="submit" class="a-btn a-btn--solid" data-save>Save</button></div>' +
        '</form>';
      count(); sync();
    }
    function count() {
      var c = A.$('#pp-count', el); if (!c) return;
      var n = String(work.description || '').length;
      c.textContent = n + ' characters' + (n > SUGGEST_TEXT ? ' \u00b7 a little shorter reads better on the card' : '');
    }
    function redrawPortrait() { var box = A.$('[data-portrait]', el); if (box) box.innerHTML = portraitHtml(); sync(); }
    function err(k, msg) {
      var e = A.$('#pp-' + k + '-err', el), input = A.$('#pp-' + k, el);
      if (e) e.textContent = msg || '';
      if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }
    function normaliseUrl(v) {
      v = String(v || '').trim();
      if (!v) return '';
      if (/^http:\/\//i.test(v)) v = 'https://' + v.slice(7);
      else if (!/^https:\/\//i.test(v) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(v)) v = 'https://' + v;
      return v;
    }
    function validate() {
      var ok = true, first = null;
      function check(k, msg) { var good = err(k, msg); if (!good) { ok = false; if (!first) first = k; } }
      check('full_name', String(work.full_name || '').trim() ? '' : 'Please enter the person\u2019s full name.');
      var pub = work.status === 'published';
      check('portrait', pub && !work.portrait_url ? 'Add a portrait before publishing (or save as a draft).' : '');
      check('relationship', pub && !String(work.relationship || '').trim() ? 'Add the relationship before publishing.' : '');
      check('description', pub && !String(work.description || '').trim() ? 'Add a short acknowledgement before publishing.'
        : String(work.description || '').length > MAX_TEXT ? 'Please keep it under ' + MAX_TEXT + ' characters.' : '');
      LINKS.forEach(function (l) { var v = work[l.k]; check(l.k, v && !l.re.test(v) ? l.bad : ''); });
      var o = work.display_order;
      check('display_order', o != null && o !== '' && !(Number.isInteger(+o) && +o >= 0 && +o <= 100000) ? 'Use a whole number from 0 to 100000.' : '');
      if (!ok) {
        A.toast('Please check the highlighted fields.', true);
        var f = first === 'portrait' ? A.$('[data-upload]', el) && A.$('[data-upload]', el).closest('label') : A.$('#pp-' + first, el);
        if (f && f.focus) f.focus();
      }
      return ok;
    }
    function toRow() {
      var r = {};
      ['full_name', 'relationship', 'description', 'portrait_alt'].forEach(function (k) { r[k] = String(work[k] || '').trim() || null; });
      r.full_name = r.full_name || '';
      r.portrait_url = work.portrait_url || null;
      r.portrait_card_url = work.portrait_url ? (work.portrait_card_url || null) : null;
      r.portrait_position = work.portrait_position || '50% 25%';
      LINKS.forEach(function (l) { r[l.k] = work[l.k] ? String(work[l.k]).trim() : null; });
      r.status = work.status;
      return r;
    }

    el.addEventListener('input', function (e) {
      var f = e.target.getAttribute && e.target.getAttribute('data-f');
      if (!f) return;
      work[f] = f === 'display_order' ? (e.target.value === '' ? null : +e.target.value) : e.target.value;
      if (f === 'portrait_position') { var img = A.$('.a-pp-frame img', el); if (img) img.style.objectPosition = work.portrait_position; }
      if (f === 'description') count();
      if (e.target.getAttribute('aria-invalid') === 'true') err(f, '');
      sync();
    });
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'pp-status') { work.status = t.value; err('portrait', ''); err('relationship', ''); err('description', ''); sync(); return; }
      var f = t.getAttribute && t.getAttribute('data-f');
      if (f && /_url$/.test(f)) { var v = normaliseUrl(t.value); if (v !== t.value) { t.value = v; } work[f] = v; sync(); }
      if (f === 'portrait_position') { work.portrait_position = t.value; var img = A.$('.a-pp-frame img', el); if (img) img.style.objectPosition = t.value; sync(); }
      if (t.hasAttribute && t.hasAttribute('data-upload') && t.files && t.files[0]) { upload(t.files[0]); t.value = ''; }
    });
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-library]')) {
        A.pickMedia({ kind: 'image', title: 'Choose a portrait' }).then(function (m) {
          if (!m) return;
          if (!/^image\/(jpeg|png|webp|avif)$/.test(m.file_type || '')) { A.toast('Please choose a JPG, PNG, WebP or AVIF photograph.', true); return; }
          var msg = A.$('[data-upmsg]', el); if (msg) msg.textContent = 'Preparing the homepage size\u2026';
          busy = true; sync();
          fetch(m.file_url, { mode: 'cors' }).then(function (r) { if (!r.ok) throw new Error('fetch'); return r.blob(); })
            .then(function (b) { return makeCard(b, work.full_name); }, function () { return null; })
            .then(function (card) {
              work.portrait_url = m.file_url; work.portrait_card_url = card;
              if (!work.portrait_alt && m.alt_text) work.portrait_alt = m.alt_text;
              busy = false; err('portrait', ''); redrawPortrait();
            });
        });
        return;
      }
      if (e.target.closest('[data-unset]')) { work.portrait_url = null; work.portrait_card_url = null; redrawPortrait(); return; }
      if (e.target.closest('[data-delete]')) { remove(e.target.closest('[data-delete]')); }
    });
    el.addEventListener('submit', function (e) { e.preventDefault(); save(); });

    function upload(file) {
      var type = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
      if (!/^image\/(jpeg|png|webp|avif)$/.test(type)) { err('portrait', 'Please choose a JPG, PNG, WebP or AVIF photograph.'); return; }
      if (file.size > 10 * 1048576) { err('portrait', 'This photo is larger than 10 MB.'); return; }
      err('portrait', '');
      var msg = A.$('[data-upmsg]', el);
      if (msg) msg.textContent = 'Uploading\u2026';
      busy = true; sync();
      var alt = String(work.portrait_alt || '').trim() || (work.full_name ? 'Portrait of ' + String(work.full_name).trim() : null);
      Promise.all([A.uploadMedia(file, { alt: alt }), makeCard(file, work.full_name)]).then(function (res) {
        work.portrait_url = res[0].file_url; work.portrait_card_url = res[1];
        busy = false; redrawPortrait();
        A.toast(res[0]._duplicate ? 'This photo was already in the Media Library, so it is reused.' : 'Photo uploaded. Save to use it.');
      }).catch(function (x) {
        busy = false; sync();
        if (msg) msg.textContent = '';
        err('portrait', A.friendly(x));
      });
    }

    function save() {
      if (busy) return;
      if (!validate()) return;
      var btn = A.$('[data-save]', el);
      var data = toRow();
      var order = work.display_order;
      busy = true; sync();
      var orderStep = (order != null && order !== '') ? Promise.resolve(+order)
        : (row ? Promise.resolve(row.display_order)
          : A.db.from(TABLE).select('display_order').order('display_order', { ascending: false }).limit(1).then(function (r) { A.ok(r); return r.data && r.data[0] ? r.data[0].display_order + 10 : 10; }));
      var wasNew = !row;
      A.busy(btn, orderStep.then(function (o) {
        data.display_order = o;
        var q = row ? A.db.from(TABLE).update(data).eq('id', row.id) : A.db.from(TABLE).insert(data);
        return q.select(COLS).single();
      })).then(function (r) {
        busy = false;
        A.ok(r);
        var before = row;
        row = r.data; work = fromRow(row); saved = snap(); bust();
        if (before && before.portrait_card_url && before.portrait_card_url !== row.portrait_card_url) removeCard(before.portrait_card_url);
        A.toast(row.status === 'published' ? (before && before.status === 'published' ? 'Saved. The homepage shows the change now.' : row.full_name + ' is published on the homepage.')
          : row.status === 'hidden' ? 'Saved as hidden. Not shown on the website.' : 'Saved as a draft. Not shown on the website.');
        A.setDirty(null);
        if (wasNew) { history.replaceState(null, '', '#/people/' + row.id); A.crumbs([['People Behind the Journey', '#/people'], ['Edit person']]); }
        draw();
      }).catch(function (x) {
        busy = false; sync();
        var m = (x && x.message) || '';
        if (/people_published_complete/.test(m)) A.toast('A published person needs a portrait, a relationship and an acknowledgement.', true);
        else if (/linkedin_url|instagram_url|website_url/.test(m)) A.toast('One of the links isn\u2019t in the right format.', true);
        else if (missing(x)) A.toast('Run supabase/people-migration.sql in Supabase first.', true);
        else A.fail(x);
      });
    }

    function remove(btn) {
      A.confirm({ title: 'Delete ' + row.full_name + ' permanently?', danger: true, ok: 'Delete permanently',
        html: '<p>This removes the profile from the admin and from the homepage. It can\u2019t be undone.</p><p class="a-muted a-small">To take someone off the homepage but keep the profile, choose <strong>Hidden</strong> instead. The original photo stays in the Media Library.</p>' }).then(function (yes) {
        if (!yes) return;
        A.busy(btn, A.db.from(TABLE).delete().eq('id', row.id).select('id')).then(function (r) {
          A.ok(r);
          if (!r.data || !r.data.length) throw new Error('This person could not be deleted. Your session may have expired: please sign in again.');
          removeCard(row.portrait_card_url);
          bust(); A.setDirty(null); A.toast(row.full_name + ' was deleted.'); A.go('#/people');
        }).catch(A.fail);
      });
    }

    function fromRow(r) {
      var w = blank();
      Object.keys(w).forEach(function (k) { if (r[k] !== undefined && r[k] !== null) w[k] = r[k]; });
      return w;
    }

    var load = id ? A.db.from(TABLE).select(COLS).eq('id', id).maybeSingle().then(function (r) { A.ok(r); if (!r.data) throw new Error('This person no longer exists.'); return r.data; }) : Promise.resolve(null);
    load.then(function (r) {
      row = r; work = r ? fromRow(r) : blank(); saved = snap();
      draw();
      var first = A.$('#pp-full_name', el); if (first && !row) first.focus();
    }).catch(function (e) { el.innerHTML = missing(e) ? setupNote() : '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p><p style="margin-top:12px"><a class="a-btn" href="#/people">Back to the list</a></p>'; });
  }

  A.modules.people = {
    render: function (el, route) {
      var p = route.parts[0];
      if (!p) list(el);
      else editor(el, p === 'new' ? null : p);
    }
  };
})();
