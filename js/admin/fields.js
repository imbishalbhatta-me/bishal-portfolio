/* ==========================================================================
   Admin · schema-driven form fields
   A.renderFields(container, defs, api) draws the fields described in
   js/cms-schema.js (or by an editor) and reports every change through api:
     api.get(def)        current value (saved value or the site's default)
     api.changed(def)    true if it differs from the site's default
     api.set(def, value) store a new value
     api.reset(def)      go back to the site's default (optional)
   ========================================================================== */
(function () {
  'use strict';
  var A = window.ADM, esc = A.esc;
  var uid = 0;

  function toText(def, v) {
    if (v == null) return '';
    if (def.type === 'lines' || def.type === 'strings') return Array.isArray(v) ? v.join('\n') : String(v);
    if (def.type === 'paragraphs') return Array.isArray(v) ? v.join('\n\n') : String(v);
    if (def.type === 'tags') return Array.isArray(v) ? v.join(', ') : String(v);
    if (def.type === 'datetime') return A.toLocalInput(v);
    return typeof v === 'object' ? '' : String(v);
  }
  function fromText(def, t) {
    if (def.type === 'lines' || def.type === 'strings') return t.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (def.type === 'paragraphs') return t.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (def.type === 'number') return t === '' ? null : +t;
    if (def.type === 'tags') return t.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (def.type === 'datetime') return A.fromLocalInput(t);
    if (def.type === 'date') return t || null;
    return t;
  }
  A.fieldText = toText; A.fieldValue = fromText;

  function thumb(src, isFile) {
    if (!src) return '<span class="a-thumb" aria-hidden="true">' + A.icon(isFile ? 'file' : 'upload') + '</span>';
    if (isFile && !/\.(jpe?g|png|webp|gif|avif|svg)(\?.*)?$/i.test(src)) return '<span class="a-thumb" aria-hidden="true">' + A.icon('file') + '</span>';
    return '<span class="a-thumb"><img src="' + esc(A.assetUrl(src)) + '" alt="" loading="lazy"></span>';
  }

  function control(def, value, id, attrs) {
    var t = def.type || 'text';
    var a = ' id="' + id + '" ' + attrs;
    if (t === 'textarea' || t === 'lines' || t === 'strings' || t === 'paragraphs') {
      var rows = def.rows || (t === 'paragraphs' ? 6 : t === 'strings' ? 5 : 3);
      return '<textarea' + a + ' rows="' + rows + '"' + (def.max ? ' maxlength="' + def.max + '"' : '') + '>' + esc(toText(def, value)) + '</textarea>';
    }
    if (t === 'select') {
      return '<select' + a + '>' + (def.options || []).map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (String(value == null ? '' : value) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
      }).join('') + '</select>';
    }
    if (t === 'bool') return '<label class="a-switch"><input type="checkbox"' + a + (value ? ' checked' : '') + '><span>' + esc(def.label) + '</span></label>';
    if (t === 'number') return '<input type="number"' + a + ' value="' + esc(value == null ? '' : value) + '"' + (def.min != null ? ' min="' + def.min + '"' : '') + (def.maxn != null ? ' max="' + def.maxn + '"' : '') + '>';
    if (t === 'date') return '<input type="date"' + a + ' value="' + esc(value || '') + '">';
    if (t === 'datetime') return '<input type="datetime-local"' + a + ' value="' + esc(A.toLocalInput(value)) + '">';
    if (t === 'checks') {
      var cur = Array.isArray(value) ? value : [];
      return '<div class="a-row" style="gap:6px 16px">' + (def.options || []).map(function (o, oi) {
        return '<label class="a-check"><input type="checkbox" data-check="' + esc(o[0]) + '" ' + (oi === 0 ? 'id="' + id + '" ' : '') + attrs + (cur.indexOf(o[0]) > -1 ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
      }).join('') + '</div>';
    }
    if (t === 'image-src' || t === 'file-src') {
      var isFile = t === 'file-src';
      return '<div class="a-imgfield">' + thumb(value, isFile) + '<div class="a-imgfield__side">' +
        '<input type="text"' + a + ' value="' + esc(value || '') + '" placeholder="' + (isFile ? 'Choose a file or paste its address' : 'Choose an image or paste its address') + '">' +
        '<div class="a-row"><button type="button" class="a-btn a-btn--sm" data-pick="' + (isFile ? 'file' : 'image') + '">' + (value ? 'Change' : 'Choose') + '</button>' +
        (value ? '<button type="button" class="a-btn a-btn--sm a-btn--ghost" data-clear>Remove</button>' : '') + '</div></div></div>';
    }
    if (t === 'image') {
      var v = value && typeof value === 'object' ? value : { src: value || '' };
      return '<div class="a-imgfield">' + thumb(v.src) + '<div class="a-imgfield__side">' +
        '<div class="a-row"><button type="button" class="a-btn a-btn--sm" data-pick="image">' + (v.src ? 'Change image' : 'Choose image') + '</button></div>' +
        '<label class="a-small a-muted" for="' + id + '-alt">Alt text</label><input type="text" class="a-input" id="' + id + '-alt" data-alt value="' + esc(v.alt || '') + '" maxlength="300" placeholder="Describe the image">' +
        '</div></div>';
    }
    return '<input type="text"' + a + ' value="' + esc(value == null ? '' : value) + '"' + (def.max ? ' maxlength="' + def.max + '"' : '') + (def.placeholder ? ' placeholder="' + esc(def.placeholder) + '"' : '') + '>';
  }

  function itemTitle(def, item, j) {
    var t = item && (A.get(item, def.titleKey || 'title') || A.get(item, 'name') || A.get(item, 'label'));
    if (Array.isArray(t)) t = t[0];
    return t ? String(t).slice(0, 80) : 'Item ' + (j + 1);
  }

  function listHtml(def, list, fi) {
    list = Array.isArray(list) ? list : [];
    return '<div class="a-items" data-list="' + fi + '">' + list.map(function (item, j) {
      return '<details class="a-item"' + (def._open === j ? ' open' : '') + ' data-j="' + j + '"><summary>' +
        '<span class="a-item__n">' + String(j + 1).padStart(2, '0') + '</span><span class="a-item__title" data-title>' + esc(itemTitle(def, item, j)) + '</span>' +
        '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-move="-1" aria-label="Move up"' + (j === 0 ? ' disabled' : '') + '>' + A.icon('up') + '</button>' +
        '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon" data-move="1" aria-label="Move down"' + (j === list.length - 1 ? ' disabled' : '') + '>' + A.icon('down') + '</button>' +
        '<button type="button" class="a-btn a-btn--ghost a-btn--sm a-btn--icon a-btn--danger" data-remove aria-label="Remove this item">' + A.icon('close') + '</button>' +
        '</summary><div class="a-item__body">' + (def.item || []).map(function (sub, si) {
          var id = 'f' + (++uid);
          var v = typeof item === 'object' && item !== null ? A.get(item, sub.k) : item;
          return '<div class="a-field">' + (sub.type === 'bool' ? '' : '<label for="' + id + '">' + esc(sub.label) + '</label>') +
            control(sub, v, id, 'data-sub="' + si + '"') + (sub.hint ? '<p class="a-field__hint">' + esc(sub.hint) + '</p>' : '') + '</div>';
        }).join('') + '</div></details>';
    }).join('') + '</div>' +
      '<button type="button" class="a-btn a-btn--sm" data-add style="justify-self:start">' + A.icon('plus') + 'Add ' + esc((def.itemLabel || 'item')) + '</button>';
  }

  function fieldHtml(def, fi, api) {
    var id = 'f' + (++uid), value = api.get(def), changed = api.changed && api.changed(def);
    var reset = changed && api.reset ? '<button type="button" class="a-reset" data-reset>Reset</button>' : '';
    if (def.type === 'list') {
      return '<div class="a-field' + (changed ? ' is-changed' : '') + '" data-fi="' + fi + '"><span class="a-label">' + esc(def.label) + ' ' + reset + '</span>' +
        (def.hint ? '<p class="a-field__hint">' + esc(def.hint) + '</p>' : '') + listHtml(def, value, fi) + '</div>';
    }
    return '<div class="a-field' + (changed ? ' is-changed' : '') + '" data-fi="' + fi + '">' +
      (def.type === 'bool' ? '' : '<label for="' + id + '"><span>' + esc(def.label) + '</span>' + reset + '</label>') +
      control(def, value, id, 'data-main') +
      (def.hint ? '<p class="a-field__hint">' + esc(def.hint) + '</p>' : '') + '</div>';
  }

  A.renderFields = function (container, defs, api) {
    container.innerHTML = defs.map(function (d, i) { return fieldHtml(d, i, api); }).join('');
    if (container._bound) { container._defs = defs; container._api = api; return; }
    container._bound = true; container._defs = defs; container._api = api;

    function ctx(el) {
      var f = el.closest('[data-fi]');
      if (!f || !container.contains(f)) return null;
      var def = container._defs[+f.getAttribute('data-fi')];
      return { wrap: f, def: def, api: container._api, fi: +f.getAttribute('data-fi') };
    }
    function redraw(c, open) {
      c.def._open = open;
      var tmp = document.createElement('div');
      tmp.innerHTML = fieldHtml(c.def, c.fi, c.api);
      c.wrap.replaceWith(tmp.firstChild);
    }
    function mark(c) { c.wrap.classList.toggle('is-changed', !!(c.api.changed && c.api.changed(c.def))); }
    function readControl(def, el) {
      if (def.type === 'bool') return el.checked;
      if (def.type === 'checks') {
        var box = el.closest('.a-row');
        return Array.prototype.filter.call(box.querySelectorAll('[data-check]'), function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-check'); });
      }
      return fromText(def, el.value);
    }

    function onInput(e) {
      var el = e.target, c = ctx(el);
      if (!c) return;
      if (el.hasAttribute('data-main')) {
        if (c.def.type === 'image') return;
        c.api.set(c.def, readControl(c.def, el));
        mark(c);
      } else if (el.hasAttribute('data-alt')) {
        var v = A.clone(c.api.get(c.def)) || {};
        if (typeof v !== 'object') v = { src: v };
        v.alt = el.value;
        c.api.set(c.def, v); mark(c);
      } else if (el.hasAttribute('data-sub')) {
        var j = +el.closest('[data-j]').getAttribute('data-j'), sub = c.def.item[+el.getAttribute('data-sub')];
        var list = A.clone(c.api.get(c.def)) || [];
        if (typeof list[j] !== 'object' || list[j] === null) list[j] = {};
        A.set(list[j], sub.k, readControl(sub, el));
        c.api.set(c.def, list); mark(c);
        var t = el.closest('[data-j]').querySelector('[data-title]');
        if (t) t.textContent = itemTitle(c.def, list[j], j);
      }
    }
    container.addEventListener('input', onInput);
    container.addEventListener('change', function (e) { if (e.target.matches('select, input[type="checkbox"], input[type="date"], input[type="datetime-local"]')) onInput(e); });

    container.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !container.contains(b)) return;
      var c = ctx(b);
      if (!c) return;
      if (b.hasAttribute('data-reset')) { e.preventDefault(); c.api.reset(c.def); redraw(c); return; }
      var itemEl = b.closest('[data-j]');
      if (c.def.type === 'list' && (b.hasAttribute('data-move') || b.hasAttribute('data-remove') || b.hasAttribute('data-add'))) {
        e.preventDefault();
        var list = A.clone(c.api.get(c.def)) || [];
        if (b.hasAttribute('data-add')) {
          var blank = {};
          (c.def.item || []).forEach(function (s) { A.set(blank, s.k, s.type === 'bool' ? false : s.type === 'lines' || s.type === 'paragraphs' ? [] : ''); });
          list.push(blank);
          c.api.set(c.def, list); redraw(c, list.length - 1); return;
        }
        var j = +itemEl.getAttribute('data-j');
        if (b.hasAttribute('data-remove')) {
          A.confirm({ title: 'Remove this item?', text: '\u201c' + itemTitle(c.def, list[j], j) + '\u201d will be removed when you save or publish.', ok: 'Remove', danger: true }).then(function (yes) {
            if (!yes) return;
            list.splice(j, 1); c.api.set(c.def, list); redraw(c);
          });
          return;
        }
        var k = j + (+b.getAttribute('data-move'));
        if (k < 0 || k >= list.length) return;
        var tmp = list[j]; list[j] = list[k]; list[k] = tmp;
        c.api.set(c.def, list); redraw(c, k);
        var moved = container.querySelector('[data-fi="' + c.fi + '"] [data-j="' + k + '"] [data-move="' + b.getAttribute('data-move') + '"]');
        if (moved && !moved.disabled) moved.focus(); else { var s = container.querySelector('[data-fi="' + c.fi + '"] [data-j="' + k + '"] summary'); if (s) s.focus(); }
        return;
      }
      if (b.hasAttribute('data-pick') || b.hasAttribute('data-clear')) {
        e.preventDefault();
        var subIdx = itemEl ? b.closest('.a-field').querySelector('[data-sub]') : null;
        var sub = subIdx ? c.def.item[+subIdx.getAttribute('data-sub')] : null;
        var target = sub || c.def;
        var apply = function (val, media) {
          if (itemEl) {
            var list2 = A.clone(c.api.get(c.def)) || [], jj = +itemEl.getAttribute('data-j');
            if (typeof list2[jj] !== 'object' || list2[jj] === null) list2[jj] = {};
            A.set(list2[jj], sub.k, val);
            if (media && sub.dims && media.width) { list2[jj].w = media.width; list2[jj].h = media.height; }
            if (media && media.alt_text && !A.get(list2[jj], 'alt')) {
              var altKey = (c.def.item || []).filter(function (x) { return /(^|\.)alt$/.test(x.k) && x.k.split('.').slice(0, -1).join('.') === sub.k.split('.').slice(0, -1).join('.'); })[0];
              if (altKey) A.set(list2[jj], altKey.k, media.alt_text);
            }
            c.api.set(c.def, list2); redraw(c, jj);
          } else {
            if (c.def.type === 'image') {
              var cur = A.clone(c.api.get(c.def)) || {};
              if (typeof cur !== 'object') cur = {};
              val = val ? { src: val, alt: (media && media.alt_text) || cur.alt || '' } : null;
              if (val === null && c.api.reset) { c.api.reset(c.def); redraw(c); return; }
            }
            c.api.set(c.def, val); redraw(c);
          }
        };
        if (b.hasAttribute('data-clear')) { apply(''); return; }
        A.pickMedia({ kind: target.type === 'file-src' ? '' : 'image' }).then(function (m) { if (m) apply(m.file_url, m); });
      }
    });
  };
})();
