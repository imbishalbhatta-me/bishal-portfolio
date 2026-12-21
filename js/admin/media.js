/* ==========================================================================
   Admin · Media Library
   One place for every image and document. Uploads go to the Supabase
   Storage bucket "media" (owner-only to write, enforced by storage
   policies); each file gets a record in public.media with alt text,
   caption, collection, size and a content hash (to avoid duplicates).
   Large images are resized in the browser before upload, and a small
   thumbnail is made for the library grid.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;

  var TYPES = {
    'image/jpeg': { ext: 'jpg', max: 10 }, 'image/png': { ext: 'png', max: 10 }, 'image/webp': { ext: 'webp', max: 10 },
    'image/avif': { ext: 'avif', max: 10 }, 'image/gif': { ext: 'gif', max: 5 }, 'image/svg+xml': { ext: 'svg', max: 1 },
    'application/pdf': { ext: 'pdf', max: 10 }
  };
  var MAX_SIDE = 2400;            // longest side kept for photos
  var MAX_KEEP_BYTES = 1.5 * 1048576;
  A.mediaAccept = Object.keys(TYPES).join(',');

  function isImage(t) { return /^image\//.test(t || ''); }
  function thumbOf(m) { return (m.variants && m.variants.thumb) || m.file_url; }

  /* ---------------- file processing ---------------- */
  function sha256(blob) {
    if (!window.crypto || !crypto.subtle) return Promise.resolve(null);
    return blob.arrayBuffer().then(function (buf) { return crypto.subtle.digest('SHA-256', buf); }).then(function (h) {
      return Array.prototype.map.call(new Uint8Array(h), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }
  function loadBitmap(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob);
    return new Promise(function (resolve, reject) {
      var img = new Image(); img.onload = function () { resolve(img); }; img.onerror = reject; img.src = URL.createObjectURL(blob);
    });
  }
  function resize(bmp, maxSide, type, quality) {
    var w = bmp.width, h = bmp.height, k = Math.min(1, maxSide / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(function (resolve) { c.toBlob(function (b) { resolve({ blob: b, width: c.width, height: c.height }); }, type, quality); });
  }
  /* SVGs can carry scripts: keep only drawing elements and safe attributes */
  var SVG_OK = /^(svg|g|path|rect|circle|ellipse|line|polyline|polygon|text|tspan|defs|lineargradient|radialgradient|stop|clippath|mask|pattern|symbol|use|title|desc|style)$/i;
  function sanitizeSvg(text) {
    var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== 'svg') throw new Error('This SVG file couldn\u2019t be read.');
    (function walk(node) {
      Array.prototype.slice.call(node.children).forEach(function (el) {
        if (!SVG_OK.test(el.nodeName)) { el.remove(); return; }
        Array.prototype.slice.call(el.attributes).forEach(function (a) {
          var n = a.name.toLowerCase(), v = a.value.trim().toLowerCase();
          if (/^on/.test(n) || ((n === 'href' || n === 'xlink:href') && !/^#/.test(v)) || /javascript:|data:text|expression\(/.test(v)) el.removeAttribute(a.name);
        });
        if (el.nodeName.toLowerCase() === 'style' && /@import|url\(|expression|javascript:/i.test(el.textContent)) el.remove();
        else walk(el);
      });
    })(doc);
    Array.prototype.slice.call(doc.documentElement.attributes).forEach(function (a) { if (/^on/i.test(a.name)) doc.documentElement.removeAttribute(a.name); });
    return new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' });
  }
  function pathFor(name, ext, suffix) {
    var d = new Date();
    var base = A.slugify(name.replace(/\.[^.]+$/, '')).slice(0, 50);
    return 'library/' + d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + base + '-' + Math.random().toString(36).slice(2, 8) + (suffix || '') + '.' + ext;
  }
  function put(path, blob, type) {
    return A.db.storage.from('media').upload(path, blob, { contentType: type, upsert: false, cacheControl: '31536000' }).then(function (r) {
      A.ok(r);
      return A.db.storage.from('media').getPublicUrl(path).data.publicUrl;
    });
  }

  /* Upload one file → media record. Resolves to the record (existing one if it is a duplicate). */
  A.uploadMedia = function (file, opts) {
    opts = opts || {};
    var type = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
    var spec = TYPES[type];
    if (!spec) return Promise.reject(new Error('\u201c' + file.name + '\u201d is not a supported type. Use JPG, PNG, WebP, AVIF, GIF, SVG or PDF.'));
    if (file.size > spec.max * 1048576) return Promise.reject(new Error('\u201c' + file.name + '\u201d is larger than ' + spec.max + ' MB.'));
    var blob = file, width = null, height = null, variants = {}, hash;
    var step = Promise.resolve();
    if (type === 'image/svg+xml') step = file.text().then(function (t) { blob = sanitizeSvg(t); });
    return step.then(function () { return sha256(blob); }).then(function (h) {
      hash = h;
      if (!hash) return null;
      return A.db.from('media').select('*').eq('sha256', hash).limit(1).then(function (r) { return r.data && r.data[0]; });
    }).then(function (dupe) {
      if (dupe) { dupe._duplicate = true; return dupe; }
      var prep = Promise.resolve();
      if (/^image\/(jpeg|png|webp|avif)$/.test(type)) {
        prep = loadBitmap(blob).then(function (bmp) {
          width = bmp.width; height = bmp.height;
          var big = Math.max(width, height) > MAX_SIDE || blob.size > MAX_KEEP_BYTES;
          var keepAlpha = type === 'image/png' || type === 'image/webp';
          var main = big ? resize(bmp, MAX_SIDE, keepAlpha ? 'image/webp' : 'image/jpeg', 0.86).then(function (r) {
            if (r.blob && r.blob.size < blob.size) { blob = r.blob; type = r.blob.type; width = r.width; height = r.height; }
          }) : Promise.resolve();
          return main.then(function () { return resize(bmp, 480, 'image/webp', 0.8); }).then(function (t) {
            variants._thumbBlob = t.blob;
          });
        }).catch(function () { /* the original still uploads if the browser can't decode it */ });
      }
      return prep.then(function () {
        var ext = TYPES[type] ? TYPES[type].ext : spec.ext;
        var path = pathFor(file.name, ext);
        return put(path, blob, type).then(function (url) {
          var thumbBlob = variants._thumbBlob; delete variants._thumbBlob;
          var thumbStep = thumbBlob ? put(path.replace(/\.[a-z0-9]+$/, '') + '-thumb.webp', thumbBlob, 'image/webp').then(function (u) { variants.thumb = u; }, function () {}) : Promise.resolve();
          return thumbStep.then(function () {
            return A.db.from('media').insert({
              file_name: file.name.slice(0, 200), file_path: path, file_url: url, file_type: type, file_size: blob.size,
              width: width, height: height, sha256: hash, variants: variants,
              collection_id: opts.collection || null, alt_text: opts.alt || null
            }).select().single();
          }).then(function (r) {
            if (r.error) { A.db.storage.from('media').remove([path]); throw r.error; }   // no orphan files
            return r.data;
          });
        });
      });
    });
  };

  function loadCollections() {
    return A.db.from('media_collections').select('id, name, position').order('position').order('name').then(function (r) { A.ok(r); return r.data; });
  }

  /* ---------------- shared grid (library page and picker) ---------------- */
  function Library(el, o) {
    o = o || {};
    var st = { q: '', coll: o.collection || '', kind: o.kind || '', page: 0, rows: [], total: 0, selected: null, collections: [] };
    var PAGE = 48;
    el.innerHTML =
      '<div class="a-row" style="margin-bottom:14px">' +
        '<label class="a-search">' + A.icon('search') + '<span class="vh">Search media</span><input class="a-input" type="search" data-q placeholder="Search by name, alt text or caption"></label>' +
        '<select class="a-select" data-coll style="width:auto" aria-label="Collection"><option value="">All collections</option></select>' +
        (o.kind ? '' : '<select class="a-select" data-kind style="width:auto" aria-label="File type"><option value="">All types</option><option value="image">Images</option><option value="application/pdf">PDF documents</option></select>') +
        '<span class="a-spacer"></span>' +
        '<label class="a-btn a-btn--solid">' + A.icon('upload') + '<span>Upload</span><input type="file" data-file multiple accept="' + (o.kind === 'image' ? 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml' : A.mediaAccept) + '" hidden></label>' +
      '</div>' +
      '<div class="a-drop" data-drop>Drop files here to upload \u00b7 JPG, PNG, WebP, AVIF, GIF, SVG, PDF \u00b7 up to 10 MB</div>' +
      '<div data-progress style="margin:10px 0" hidden></div>' +
      '<div class="' + (o.picker ? 'a-media a-media--picker' : 'a-media') + '" style="margin-top:14px">' +
        '<div><div class="a-media__grid" data-grid aria-label="Media files"></div><div data-more style="margin-top:12px"></div></div>' +
        (o.picker ? '' : '<aside class="a-media__detail" data-detail><div class="a-panel a-empty">Select a file to see its details.</div></aside>') +
      '</div>';
    var grid = A.$('[data-grid]', el), detail = A.$('[data-detail]', el), prog = A.$('[data-progress]', el);

    loadCollections().then(function (c) {
      st.collections = c;
      var sel = A.$('[data-coll]', el);
      sel.innerHTML = '<option value="">All collections</option>' + c.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('');
      sel.value = st.coll;
    }).catch(function () {});

    function query(reset) {
      if (reset) { st.page = 0; st.rows = []; }
      var q = A.db.from('media').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(st.page * PAGE, st.page * PAGE + PAGE - 1);
      if (st.coll) q = q.eq('collection_id', +st.coll);
      if (st.kind === 'image') q = q.like('file_type', 'image/%'); else if (st.kind) q = q.eq('file_type', st.kind);
      if (st.q) { var t = st.q.replace(/[%_,()]/g, ' ').trim(); if (t) q = q.or('file_name.ilike.%' + t + '%,alt_text.ilike.%' + t + '%,caption.ilike.%' + t + '%'); }
      if (reset) grid.innerHTML = '<p class="a-muted">Loading\u2026</p>';
      return q.then(function (r) {
        A.ok(r);
        st.rows = st.rows.concat(r.data); st.total = r.count || 0;
        draw();
      }).catch(function (e) { grid.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    function tile(m) {
      return '<button type="button" class="a-tile" data-id="' + m.id + '" aria-pressed="' + (st.selected && st.selected.id === m.id) + '" title="' + esc(m.file_name) + '">' +
        '<span class="a-tile__img">' + (isImage(m.file_type) ? '<img src="' + esc(thumbOf(m)) + '" alt="' + esc(m.alt_text || '') + '" loading="lazy">' : A.icon('file')) + '</span>' +
        '<span class="a-tile__name">' + esc(m.file_name) + '</span></button>';
    }
    function draw() {
      grid.innerHTML = st.rows.length ? st.rows.map(tile).join('')
        : '<div class="a-empty" style="grid-column:1/-1"><strong>' + (st.q || st.coll || st.kind ? 'Nothing matches.' : 'No files yet.') + '</strong>' + (st.q || st.coll ? 'Try another search or collection.' : 'Upload your first image or document above.') + '</div>';
      var more = A.$('[data-more]', el);
      more.innerHTML = st.rows.length < st.total ? '<button type="button" class="a-btn" data-loadmore>Load more (' + (st.total - st.rows.length) + ' more)</button>' : (st.total ? '<p class="a-muted a-small">' + st.total + ' file' + (st.total === 1 ? '' : 's') + '</p>' : '');
    }
    function select(m) {
      st.selected = m;
      A.$$('.a-tile', grid).forEach(function (t) { t.setAttribute('aria-pressed', String(t.getAttribute('data-id') === m.id)); });
      if (o.onSelect) { o.onSelect(m); return; }
      Detail(detail, m, st.collections, function (updated, removed) {
        st.rows = st.rows.map(function (x) { return x.id === m.id ? updated : x; }).filter(function (x) { return !removed || x.id !== m.id; });
        if (removed) { st.selected = null; detail.innerHTML = '<div class="a-panel a-empty">File deleted.</div>'; st.total--; }
        draw();
      });
    }

    function uploadFiles(files) {
      files = Array.prototype.slice.call(files || []);
      if (!files.length) return;
      prog.hidden = false;
      var done = 0, failed = [];
      prog.innerHTML = '<p class="a-small a-muted" data-ptext></p><div class="a-progress"><span style="width:0"></span></div>';
      var bar = A.$('.a-progress span', prog), txt = A.$('[data-ptext]', prog);
      function next(i) {
        if (i >= files.length) return Promise.resolve();
        txt.textContent = 'Uploading ' + (i + 1) + ' of ' + files.length + ': ' + files[i].name;
        return A.uploadMedia(files[i], { collection: st.coll ? +st.coll : null }).then(function (m) {
          done++;
          if (m._duplicate) A.toast('\u201c' + files[i].name + '\u201d is already in the library, so the existing file was used.');
          st.rows = [m].concat(st.rows.filter(function (x) { return x.id !== m.id; }));
          if (!m._duplicate) st.total++;
          draw();
          if (files.length === 1) select(m);
        }, function (e) { failed.push(files[i].name + ': ' + A.friendly(e)); })
          .then(function () { bar.style.width = Math.round(((i + 1) / files.length) * 100) + '%'; return next(i + 1); });
      }
      next(0).then(function () {
        prog.hidden = true;
        if (done) A.toast(done + ' file' + (done === 1 ? '' : 's') + ' uploaded.');
        if (failed.length) A.toast('Not uploaded \u2014 ' + failed.join(' \u00b7 '), true);
      });
    }

    el.addEventListener('click', function (e) {
      var t = e.target.closest('.a-tile');
      if (t) { var m = st.rows.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (m) select(m); return; }
      if (e.target.closest('[data-loadmore]')) { st.page++; query(false); }
    });
    A.$('[data-q]', el).addEventListener('input', A.debounce(function (e) { st.q = e.target.value.trim(); query(true); }, 250));
    A.$('[data-coll]', el).addEventListener('change', function (e) { st.coll = e.target.value; query(true); });
    var kindSel = A.$('[data-kind]', el); if (kindSel) kindSel.addEventListener('change', function (e) { st.kind = e.target.value; query(true); });
    A.$('[data-file]', el).addEventListener('change', function (e) { uploadFiles(e.target.files); e.target.value = ''; });
    var drop = A.$('[data-drop]', el);
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) { uploadFiles(e.dataTransfer.files); });
    query(true);
    return { reload: function () { query(true); } };
  }

  /* ---------------- detail panel ---------------- */
  function Detail(el, m, collections, onChange) {
    var url = m.file_url;
    el.innerHTML = '<div class="a-panel">' +
      '<div class="a-media__preview">' + (isImage(m.file_type) ? '<img src="' + esc(url) + '" alt="">' : A.icon('file')) + '</div>' +
      '<form class="a-panel__body a-form" data-meta novalidate>' +
        '<div class="a-field"><label for="m-name">Name</label><input id="m-name" type="text" name="file_name" maxlength="200" value="' + esc(m.file_name) + '"></div>' +
        (isImage(m.file_type) ? '<div class="a-field"><label for="m-alt">Alt text</label><input id="m-alt" type="text" name="alt_text" maxlength="300" value="' + esc(m.alt_text) + '"><p class="a-field__hint">Describe the image for people who can\u2019t see it.</p></div>' : '') +
        '<div class="a-field"><label for="m-cap">Caption</label><textarea id="m-cap" name="caption" rows="2" maxlength="500">' + esc(m.caption) + '</textarea></div>' +
        '<div class="a-field"><label for="m-coll">Collection</label><select id="m-coll" name="collection_id"><option value="">None</option>' +
          collections.map(function (c) { return '<option value="' + c.id + '"' + (c.id === m.collection_id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' +
        '<button type="submit" class="a-btn a-btn--solid">Save details</button>' +
        '<dl class="a-kv"><dt>Type</dt><dd>' + esc(m.file_type) + '</dd><dt>Size</dt><dd>' + A.bytes(m.file_size) + '</dd>' +
          (m.width ? '<dt>Dimensions</dt><dd>' + m.width + ' \u00d7 ' + m.height + '</dd>' : '') +
          '<dt>Uploaded</dt><dd>' + esc(A.date(m.created_at, true)) + '</dd><dt>Address</dt><dd>' + esc(url) + '</dd></dl>' +
        '<div class="a-row"><button type="button" class="a-btn a-btn--sm" data-copy>' + A.icon('copy') + 'Copy URL</button>' +
          '<a class="a-btn a-btn--sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + A.icon('ext') + 'Open</a>' +
          '<button type="button" class="a-btn a-btn--sm" data-usage>Where is it used?</button></div>' +
        '<div data-usage-out></div>' +
        '<div class="a-row"><label class="a-btn a-btn--sm">Replace file<input type="file" data-replace hidden accept="' + esc(m.file_type) + '"></label>' +
          '<button type="button" class="a-btn a-btn--sm a-btn--danger" data-delete>Delete</button></div>' +
      '</form></div>';
    var form = A.$('[data-meta]', el);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var row = { file_name: form.file_name.value.trim() || m.file_name, caption: form.caption.value.trim() || null,
        collection_id: form.collection_id.value ? +form.collection_id.value : null };
      if (form.alt_text) row.alt_text = form.alt_text.value.trim() || null;
      A.busy(form.querySelector('[type="submit"]'), A.db.from('media').update(row).eq('id', m.id).select().single()).then(function (r) {
        A.ok(r); A.toast('Details saved.'); onChange(r.data);
      }).catch(A.fail);
    });
    function usage() { return A.db.rpc('media_usage', { p_url: url }).then(function (r) { A.ok(r); return r.data || []; }); }
    function usageList(rows) {
      return rows.length ? '<ul class="a-small" style="margin:0;padding-left:18px">' + rows.map(function (u) { return '<li>' + esc(u.label) + '</li>'; }).join('') + '</ul>' : '<p class="a-small a-muted">Not used anywhere in the CMS content.</p>';
    }
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-copy]')) {
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { A.toast('Address copied.'); }, function () { A.toast('Copy failed. Select the address above instead.', true); });
      } else if (e.target.closest('[data-usage]')) {
        A.busy(e.target.closest('[data-usage]'), usage()).then(function (rows) { A.$('[data-usage-out]', el).innerHTML = usageList(rows); }).catch(A.fail);
      } else if (e.target.closest('[data-delete]')) {
        var btn = e.target.closest('[data-delete]');
        A.busy(btn, usage()).then(function (rows) {
          return A.confirm({
            title: 'Delete \u201c' + m.file_name + '\u201d?', danger: true, ok: rows.length ? 'Delete anyway' : 'Delete',
            html: rows.length ? '<p class="a-note a-note--warn">This file is still used in ' + rows.length + ' place' + (rows.length === 1 ? '' : 's') + '. Those places will show a broken image until you choose another one:</p>' + usageList(rows)
                              : '<p>The file is not used in any CMS content. It will be removed permanently.</p>'
          });
        }).then(function (yes) {
          if (!yes) return;
          var paths = [m.file_path];
          if (m.variants && m.variants.thumb) paths.push(m.file_path.replace(/\.[a-z0-9]+$/, '') + '-thumb.webp');
          return A.db.from('media').delete().eq('id', m.id).then(A.ok).then(function () {
            return A.db.storage.from('media').remove(paths);
          }).then(function () { A.toast('File deleted.'); onChange(m, true); });
        }).catch(A.fail);
      }
    });
    A.$('[data-replace]', el).addEventListener('change', function (e) {
      var file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      A.confirm({ title: 'Replace this file?', text: 'The new file is uploaded and every place that uses the old one (pages, projects, articles, notes, settings and drafts) is switched to it. The old file is then removed.', ok: 'Replace' }).then(function (yes) {
        if (!yes) return;
        A.toast('Uploading the replacement\u2026');
        A.uploadMedia(file, { collection: m.collection_id, alt: m.alt_text }).then(function (nm) {
          if (nm.id === m.id) { A.toast('That is the same file.'); return; }
          return A.db.rpc('replace_media_url', { p_old: url, p_new: nm.file_url }).then(function (r) {
            A.ok(r);
            return A.db.from('media').update({ caption: m.caption, alt_text: nm.alt_text || m.alt_text, file_name: m.file_name }).eq('id', nm.id).select().single();
          }).then(function (r) {
            A.ok(r);
            var paths = [m.file_path]; if (m.variants && m.variants.thumb) paths.push(m.file_path.replace(/\.[a-z0-9]+$/, '') + '-thumb.webp');
            return A.db.from('media').delete().eq('id', m.id).then(function () { return A.db.storage.from('media').remove(paths); }).then(function () {
              A.toast('File replaced everywhere it was used.');
              onChange(r.data, true);
            });
          });
        }).catch(A.fail);
      });
    });
  }

  /* ---------------- picker (used by every image field) ---------------- */
  A.pickMedia = function (o) {
    o = o || {};
    return new Promise(function (resolve) {
      var chosen = null;
      var d = A.dialog({
        title: o.title || 'Choose from the Media Library', wide: true, body: '<div data-lib></div>',
        foot: '<p class="a-small a-muted" data-picked style="margin-right:auto">Nothing selected</p><button type="button" class="a-btn" data-dlg="close">Cancel</button><button type="button" class="a-btn a-btn--solid" data-use disabled>Use this file</button>',
        onClose: function () { resolve(chosen); }
      });
      var use = A.$('[data-use]', d), picked = A.$('[data-picked]', d);
      var pending = null;
      Library(A.$('[data-lib]', d), { picker: true, kind: o.kind || '', onSelect: function (m) { pending = m; use.disabled = false; picked.textContent = m.file_name + (m.width ? ' \u00b7 ' + m.width + '\u00d7' + m.height : ''); } });
      use.addEventListener('click', function () { chosen = pending; d.close(); });
      A.$('[data-lib]', d).addEventListener('dblclick', function (e) { if (e.target.closest('.a-tile') && pending) { chosen = pending; d.close(); } });
    });
  };

  /* ---------------- page ---------------- */
  A.modules.media = {
    render: function (el) {
      A.crumbs([['Media Library']]);
      el.innerHTML = '<div class="a-page-head"><div><h1 class="a-h1">Media Library</h1><p class="a-lead">Every image and document used on the website. Select a file to edit its alt text and caption, see where it is used, replace or delete it.</p></div>' +
        '<button type="button" class="a-btn" data-colls>Manage collections</button></div><div data-lib></div>';
      var lib = Library(A.$('[data-lib]', el), {});
      A.$('[data-colls]', el).addEventListener('click', function () { Collections(function () { lib.reload(); }); });
    }
  };

  function Collections(onDone) {
    var d = A.dialog({ title: 'Collections', body: '<p class="a-muted">Loading\u2026</p>', onClose: onDone });
    var body = A.$('.a-dialog__body', d);
    function draw() {
      loadCollections().then(function (c) {
        body.innerHTML = '<ul class="a-list a-panel">' + c.map(function (x) {
          return '<li><input class="a-input" value="' + esc(x.name) + '" maxlength="60" aria-label="Collection name" data-name="' + x.id + '">' +
            '<button type="button" class="a-btn a-btn--sm" data-save="' + x.id + '">Rename</button>' +
            '<button type="button" class="a-btn a-btn--sm a-btn--danger" data-del="' + x.id + '">Remove</button></li>';
        }).join('') + '</ul>' +
          '<form class="a-row" data-add style="margin-top:12px"><input class="a-input" name="name" maxlength="60" placeholder="New collection" aria-label="New collection name" style="flex:1"><button class="a-btn" type="submit">Add</button></form>' +
          '<p class="a-small a-muted" style="margin-top:10px">Removing a collection keeps its files; they just lose the label.</p>';
      }).catch(function (e) { body.innerHTML = '<p class="a-note a-note--bad">' + esc(A.friendly(e)) + '</p>'; });
    }
    body.addEventListener('click', function (e) {
      var s = e.target.closest('[data-save]'), x = e.target.closest('[data-del]');
      if (s) {
        var name = A.$('[data-name="' + s.getAttribute('data-save') + '"]', body).value.trim();
        if (!name) return;
        A.busy(s, A.db.from('media_collections').update({ name: name }).eq('id', +s.getAttribute('data-save'))).then(A.ok).then(function () { A.toast('Collection renamed.'); }).catch(A.fail);
      } else if (x) {
        A.confirm({ title: 'Remove this collection?', text: 'Its files stay in the library.', ok: 'Remove', danger: true }).then(function (yes) {
          if (yes) A.db.from('media_collections').delete().eq('id', +x.getAttribute('data-del')).then(A.ok).then(draw).catch(A.fail);
        });
      }
    });
    body.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, name = f.name.value.trim();
      if (!name) return;
      A.db.from('media_collections').insert({ name: name, position: 99 }).then(A.ok).then(draw).catch(A.fail);
    });
    draw();
  }
})();
