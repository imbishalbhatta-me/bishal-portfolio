/* ==========================================================================
   Bishal Bhatta - download and share for the People cards (homepage)
   --------------------------------------------------------------------------
   One small menu icon on each card, with Download card and Share card.
   Download saves the card just as it looks on this screen (phone or desktop
   layout, light or dark), without the icons and with the signature at the
   bottom right. Share opens the phone's own share menu with that picture; on a
   computer it offers a link to the person. Nothing is recorded, no sign-in.
   js/people.js draws the cards and calls window.PeopleCard.
   ========================================================================== */
window.PeopleCard = (function () {
  'use strict';

  var root = document.documentElement;
  var BASE = root.getAttribute('data-base') || '';
  var stage, personAt, menu = null, opener = null, noteTimer = null, made = {};

  function svg(d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var DOWN = svg('M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14');
  var SHARE = svg('M12 15V4M7.8 8 12 3.8 16.2 8M7.5 11.5H5.5v8.5h13v-8.5h-2');
  var DONE = svg('M5 12.5l4.6 4.6L19 7.5');
  var MORE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></g></svg>';

  /* Drawn into every card by js/people.js. `name` is already escaped. */
  function tools(name) {
    return '<div class="person__tools"><button type="button" class="person__more" data-card="menu" aria-expanded="false" title="More" aria-label="Download or share ' + name + '\u2019s card">' + MORE + '</button></div>';
  }

  function nameOf(p) { return String(p.full_name || '').trim(); }
  function slug(p) {
    var s = nameOf(p).toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || String(p.id);
  }
  function link(p) { return location.origin + location.pathname + '?person=' + encodeURIComponent(slug(p)) + '#people'; }

  /* ---------- The picture ---------- */
  function photo(url) {
    return new Promise(function (ok, no) {
      var im = new Image();
      if (/^https:/i.test(url)) {
        im.crossOrigin = 'anonymous';
        url += (url.indexOf('?') < 0 ? '?' : '&') + 'card=1';   /* not the copy cached for the page, which can't be drawn */
      }
      im.onload = function () { ok(im); };
      im.onerror = function () { no(new Error('photo')); };
      im.src = url;
    });
  }
  function firstPhoto(urls) {
    return photo(urls[0]).catch(function (e) { if (urls.length < 2) throw e; return firstPhoto(urls.slice(1)); });
  }
  function box(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  /* Every shadow the page gives a box, drawn underneath it */
  function shadows(c, list, x, y, w, h, r, k) {
    (list.match(/rgba?\([^)]*\)( -?[\d.]+px){4}/g) || []).reverse().forEach(function (s) {
      var n = s.slice(s.indexOf(')') + 1).trim().split(' ').map(parseFloat), g = n[3];
      if (w + g * 2 <= 0 || h + g * 2 <= 0) return;
      c.save();
      c.shadowColor = s.slice(0, s.indexOf(')') + 1); c.shadowBlur = n[2] * k;
      c.shadowOffsetX = (n[0] + 9999) * k; c.shadowOffsetY = n[1] * k;   /* only the shadow lands in the picture */
      box(c, x - g - 9999, y - g, w + g * 2, h + g * 2, Math.max(0, r + g)); c.fill();
      c.restore();
    });
  }
  /* The words of an element, each at the very place the browser put it */
  function words(c, el, left, top) {
    var css = getComputedStyle(el), space = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing;
    c.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
    c.fillStyle = css.color;
    var spaced = 'letterSpacing' in c, range = document.createRange();
    if (spaced) c.letterSpacing = space;
    var m = c.measureText('Hg'), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node;
    while ((node = walk.nextNode())) {
      /* Browsers that can't space letters on a canvas get them one by one */
      var part = !spaced && parseFloat(space) && /^[\u0000-\u024f]*$/.test(node.data) ? /\S/g : /\S+/g, hit;
      while ((hit = part.exec(node.data))) {
        range.setStart(node, hit.index); range.setEnd(node, hit.index + hit[0].length);
        var r = range.getBoundingClientRect();
        var up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
        c.fillText(hit[0], r.left - left, r.top - top + (up ? up + (r.height - up - down) / 2 : r.height * .78));
      }
    }
    if (spaced) c.letterSpacing = '0px';
  }

  function draw(p, card) {
    return Promise.all([firstPhoto(p.photos), photo(BASE + 'assets/img/signature-b.png')]).then(function (got) {
      var im = got[0], sign = got[1];
      var theme = getComputedStyle(root), css = getComputedStyle(card);
      var at = card.getBoundingClientRect(), frame = card.querySelector('.person__portrait'), f = frame.getBoundingClientRect();
      var edge = at.width < 560 ? 20 : 32;                          /* a little of the page around the card */
      var left = at.left - edge, top = Math.min(at.top, f.top) - edge;
      var w = at.width + edge * 2, h = at.bottom - top + edge, k = at.width < 560 ? 3 : 2;
      var cv = document.createElement('canvas'), c = cv.getContext('2d');
      cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      c.scale(k, k);
      c.imageSmoothingQuality = 'high';
      c.fillStyle = theme.getPropertyValue('--bg').trim(); c.fillRect(0, 0, w, h);

      /* The card */
      var x = at.left - left, y = at.top - top, r = parseFloat(css.borderTopLeftRadius) || 0;
      shadows(c, css.boxShadow, x, y, at.width, at.height, r, k);
      box(c, x, y, at.width, at.height, r); c.fillStyle = css.borderTopColor; c.fill();
      box(c, x + 1, y + 1, at.width - 2, at.height - 2, r - 1); c.fillStyle = css.backgroundColor; c.fill();

      /* The photo: same crop as on the page, natural colours */
      var fc = getComputedStyle(frame), pos = p.position.split(' ').map(parseFloat);
      var s = Math.max(f.width / im.naturalWidth, f.height / im.naturalHeight), sw = f.width / s, sh = f.height / s;
      x = f.left - left; y = f.top - top; r = parseFloat(fc.borderTopLeftRadius) || 0;
      shadows(c, fc.boxShadow, x, y, f.width, f.height, r, k);
      c.save(); box(c, x, y, f.width, f.height, r); c.clip();
      c.fillStyle = fc.backgroundColor; c.fillRect(x, y, f.width, f.height);
      c.drawImage(im, (im.naturalWidth - sw) * pos[0] / 100, (im.naturalHeight - sh) * pos[1] / 100, sw, sh, x, y, f.width, f.height);
      c.restore();

      /* Name, role and text, with the hairline above the text */
      ['.person__name', '.person__rel', '.person__text'].forEach(function (q) {
        var el = card.querySelector(q);
        if (!el) return;
        var b = el.getBoundingClientRect(), line = getComputedStyle(el);
        if (parseFloat(line.borderTopWidth)) { c.fillStyle = line.borderTopColor; c.fillRect(b.left - left, b.top - top, b.width, 1); }
        words(c, el, left, top);
      });

      /* The signature, in the text colour, where the icons are on the page */
      var row = card.querySelector('.person__foot').getBoundingClientRect();
      var gh = 38, gw = gh * sign.naturalWidth / sign.naturalHeight;
      var tint = document.createElement('canvas'), t = tint.getContext('2d');
      tint.width = Math.round(gw * k); tint.height = gh * k;
      t.imageSmoothingQuality = 'high'; t.drawImage(sign, 0, 0, tint.width, tint.height);
      t.globalCompositeOperation = 'source-in'; t.fillStyle = theme.getPropertyValue('--ink').trim(); t.fillRect(0, 0, tint.width, tint.height);
      c.drawImage(tint, row.right - left - gw, row.top - top + (row.height - gh) / 2, gw, gh);

      return new Promise(function (ok, no) {
        cv.toBlob(function (b) { if (b) ok(b); else no(new Error('image')); }, 'image/jpeg', .95);
      });
    });
  }
  /* Made once per person, theme and card size, then reused */
  function picture(p) {
    var card = opener.closest('.person');
    var key = [p.id, root.getAttribute('data-theme'), card.offsetWidth, card.offsetHeight].join('|');
    if (!made[key]) made[key] = draw(p, card).catch(function (e) { delete made[key]; throw e; });
    return made[key];
  }

  /* ---------- The small menu ---------- */
  function close(refocus) {
    clearTimeout(noteTimer);
    if (!menu) return;
    menu.parentNode.removeChild(menu); menu = null;
    stage.classList.remove('has-menu');
    opener.setAttribute('aria-expanded', 'false');
    if (refocus === true) opener.focus({ preventScroll: true });
  }
  function open(btn, p) {
    opener = btn;
    menu = document.createElement('div');
    menu.className = 'person__menu';
    menu.innerHTML = '<button type="button" data-card="download">' + DOWN + '<span role="status">Download card</span></button>' +
      '<button type="button" data-card="share">' + SHARE + '<span>Share card</span></button>';
    btn.parentNode.appendChild(menu);
    btn.setAttribute('aria-expanded', 'true');
    stage.classList.add('has-menu');   /* js/people.js waits while this is open */
    picture(p).catch(function () {});  /* start now, so it is ready when they choose */
  }
  function note(text) {
    if (!menu) return;
    menu.innerHTML = '<p role="status">' + text + '</p>';
    clearTimeout(noteTimer); noteTimer = setTimeout(close, 3600);
  }
  function choices(p, byKeyboard) {
    if (!menu) return;
    var u = encodeURIComponent(link(p)), t = encodeURIComponent(nameOf(p) + ', one of the people behind the journey.');
    menu.innerHTML = [
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
      ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u],
      ['WhatsApp', 'https://wa.me/?text=' + t + '%20' + u]
    ].map(function (s) {
      return '<a href="' + s[1] + '" target="_blank" rel="noopener noreferrer">' + s[0] + '<span class="visually-hidden"> (opens in a new tab)</span></a>';
    }).join('') + '<button type="button" data-card="copy">Copy link</button>';
    if (byKeyboard) menu.querySelector('a').focus({ preventScroll: true });
  }

  function copy(btn, p) {
    function ok() { btn.textContent = 'Link copied'; clearTimeout(noteTimer); noteTimer = setTimeout(close, 1400); }
    function no() { note('The link couldn\u2019t be copied.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link(p)).then(ok, no); else no();
  }
  function download(btn, p) {
    if (btn.classList.contains('is-busy')) return;
    btn.classList.add('is-busy');
    picture(p).then(function (blob) {
      var a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = slug(p) + '-card.jpg';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
      if (!menu || !menu.contains(btn)) return;
      btn.classList.remove('is-busy');
      btn.innerHTML = DONE + '<span role="status">Downloaded</span>';
      clearTimeout(noteTimer); noteTimer = setTimeout(close, 1400);
    }).catch(function () { note('The image couldn\u2019t be made. Please try again.'); });
  }

  /* Phones and tablets that can share a picture get their own share menu */
  function sharesPictures() {
    if (!navigator.share || !navigator.canShare || !window.File) return false;
    if (!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return false;
    try { return navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; }
  }
  function share(btn, p, byKeyboard) {
    if (!sharesPictures()) { choices(p, byKeyboard); return; }
    if (btn.classList.contains('is-busy')) return;
    btn.classList.add('is-busy');
    picture(p).then(function (blob) {
      return navigator.share({
        files: [new File([blob], slug(p) + '-card.jpg', { type: 'image/jpeg' })],
        title: nameOf(p), text: nameOf(p) + ' ' + link(p)
      });
    }).then(close, function (e) {
      if (e && e.name === 'AbortError') close(); else choices(p);   /* AbortError: closed by the visitor */
    });
  }

  function init(el, get) {
    stage = el; personAt = get;
    stage.addEventListener('click', function (e) {
      if (e.target.closest('.person__menu a')) { close(); return; }
      var b = e.target.closest('[data-card]'), card = b && b.closest('.person'), p = card && personAt(+card.getAttribute('data-i'));
      if (!p) return;
      var kind = b.getAttribute('data-card');
      if (kind === 'copy') copy(b, p);
      else if (kind === 'download') download(b, p);
      else if (kind === 'share') share(b, p, e.detail === 0);
      else if (menu) close(); else open(b, p);
    });
    document.addEventListener('click', function (e) {
      if (menu && e.isTrusted && document.contains(e.target) && !e.target.closest('.person__tools')) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu) close(true); });
  }

  /* A shared link (?person=name) opens on that person */
  function asked(people) {
    var want = null;
    try { want = new URLSearchParams(location.search).get('person'); } catch (e) {}
    return want ? people.map(slug).indexOf(want) : -1;
  }

  return { init: init, tools: tools, close: close, asked: asked };
})();
