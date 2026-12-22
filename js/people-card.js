/* ==========================================================================
   Bishal Bhatta - download and share for the People cards (homepage)
   --------------------------------------------------------------------------
   Two quiet icons on each card. Download saves the card as a picture: photo,
   name, role and words, no social icons, the B logo at the bottom. Share opens
   the phone's own share menu with that picture; on a computer it opens a small
   menu that shares a link to the person. Nothing is recorded, no sign-in.
   js/people.js draws the cards and calls window.PeopleCard.
   ========================================================================== */
window.PeopleCard = (function () {
  'use strict';

  var root = document.documentElement;
  var BASE = root.getAttribute('data-base') || '';
  var W = 1080, H = 1350, PAD = 80;   /* 4:5, the tallest shape a feed shows whole */
  var stage, personAt, menu = null, opener = null, noteTimer = null, made = {};

  function svg(d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var DOWN = svg('M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14');
  var SHARE = svg('M12 15V4M7.8 8 12 3.8 16.2 8M7.5 11.5H5.5v8.5h13v-8.5h-2');
  var DONE = svg('M5 12.5l4.6 4.6L19 7.5');

  /* Drawn into every card by js/people.js. `name` is already escaped. */
  function tools(name) {
    return '<div class="social person__tools">' +
      '<button type="button" class="social__link" data-card="download" title="Download card" aria-label="Download ' + name + '\u2019s card as an image">' + DOWN + '</button>' +
      '<button type="button" class="social__link" data-card="share" title="Share card" aria-label="Share ' + name + '\u2019s card">' + SHARE + '</button>' +
    '</div>';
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
  function wrap(c, text, width) {
    var lines = [];
    String(text || '').trim().split(/\s*\n\s*/).forEach(function (para) {
      var line = '';
      para.split(/\s+/).forEach(function (word) {
        var next = line ? line + ' ' + word : word;
        if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
      });
      if (line) lines.push(line);
    });
    return lines;
  }
  /* The largest size at which the text wraps between words into `most` lines */
  function sized(c, text, weight, family, from, to, width, most) {
    for (var s = from; ; s -= 2) {
      c.font = weight + ' ' + s + 'px ' + family;
      var l = wrap(c, text, width);
      if (s <= to || (l.length <= most && l.every(function (x) { return c.measureText(x).width <= width; }))) return { size: s, lines: l };
    }
  }

  function draw(p) {
    var css = getComputedStyle(root);
    function v(n) { return css.getPropertyValue(n).trim(); }
    var family = getComputedStyle(stage.querySelector('.person__name') || document.body).fontFamily;
    var fonts = document.fonts && document.fonts.load
      ? Promise.all([800, 500, 400].map(function (w) { return document.fonts.load(w + ' 40px ' + family, nameOf(p)); })).catch(function () {})
      : null;
    return Promise.all([firstPhoto(p.photos), photo(BASE + 'assets/img/logo-mark.png'), fonts]).then(function (got) {
      var im = got[0], logo = got[1];
      var cv = document.createElement('canvas'), c = cv.getContext('2d');
      var inner = W - PAD * 2;
      var words = String(p.description || '');
      var ts = words.length > 700 ? 26 : words.length > 380 ? 29 : 33, tl = Math.round(ts * 1.58);
      c.font = '400 ' + ts + 'px ' + family;
      var text = wrap(c, words, inner);

      /* The photo takes the room the words leave; very long words make a taller picture */
      var gap = 52, foot = 150;
      var rest = PAD + (text.length ? gap * 2 + text.length * tl : gap) + foot;
      var ph = Math.max(600, Math.min(780, H - rest)), pw = Math.round(ph * .8);
      cv.width = W; cv.height = Math.max(H, rest + ph);
      var spare = cv.height - rest - ph, top = PAD + Math.round(spare / 2);

      c.fillStyle = v('--bg-2'); c.fillRect(0, 0, W, cv.height);
      c.textBaseline = 'alphabetic';

      /* Photo: same crop as on the page, natural colours */
      var pos = p.position.split(' ').map(parseFloat);
      var k = Math.max(pw / im.naturalWidth, ph / im.naturalHeight), sw = pw / k, sh = ph / k;
      c.save(); box(c, PAD, top, pw, ph, 22); c.clip();
      c.fillStyle = v('--bg-3'); c.fillRect(PAD, top, pw, ph);
      c.imageSmoothingQuality = 'high';
      c.drawImage(im, (im.naturalWidth - sw) * pos[0] / 100, (im.naturalHeight - sh) * pos[1] / 100, sw, sh, PAD, top, pw, ph);
      c.restore();

      /* Name and role, resting on the photo's bottom edge */
      var x = PAD + pw + 44, room = W - PAD - x;
      if ('letterSpacing' in c) c.letterSpacing = '-1.5px';
      var name = sized(c, nameOf(p), 800, family, 68, 30, room, 3);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      var role = p.relationship ? sized(c, p.relationship, 500, family, 32, 22, room, 3) : { size: 0, lines: [] };
      var y = top + ph - 8 - role.lines.length * role.size * 1.35 - (role.lines.length ? 14 : 0) - (name.lines.length - 1) * name.size * 1.08;
      if ('letterSpacing' in c) c.letterSpacing = '-1.5px';
      c.fillStyle = v('--ink'); c.font = '800 ' + name.size + 'px ' + family;
      name.lines.forEach(function (l, i) { c.fillText(l, x, y + i * name.size * 1.08); });
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      y = top + ph - 8 - (role.lines.length - 1) * role.size * 1.35;
      c.fillStyle = v('--ink-2'); c.font = '500 ' + role.size + 'px ' + family;
      role.lines.forEach(function (l, i) { c.fillText(l, x, y + i * role.size * 1.35); });

      /* Words, under a hairline */
      if (text.length) {
        y = top + ph + gap;
        c.fillStyle = v('--line'); c.fillRect(PAD, y, inner, 2);
        c.fillStyle = v('--ink-2'); c.font = '400 ' + ts + 'px ' + family;
        text.forEach(function (l, i) { c.fillText(l, PAD, y + gap + ts * .8 + i * tl); });
      }

      /* The small B, in the text colour, and the address */
      var lh = 58, lw = Math.round(lh * logo.naturalWidth / logo.naturalHeight);
      var tint = document.createElement('canvas'), t = tint.getContext('2d');
      tint.width = lw; tint.height = lh;
      t.imageSmoothingQuality = 'high'; t.drawImage(logo, 0, 0, lw, lh);
      t.globalCompositeOperation = 'source-in'; t.fillStyle = v('--ink'); t.fillRect(0, 0, lw, lh);
      c.drawImage(tint, PAD, cv.height - 64 - lh);
      c.font = '500 24px ' + family; c.fillStyle = v('--muted'); c.textAlign = 'right';
      c.fillText(location.host.replace(/^www\./, ''), W - PAD, cv.height - 64 - lh / 2 + 8);

      return new Promise(function (ok, no) {
        cv.toBlob(function (b) { if (b) ok(b); else no(new Error('image')); }, 'image/jpeg', .94);
      });
    });
  }
  /* Made once per person and theme, then reused */
  function picture(p) {
    var key = p.id + '|' + root.getAttribute('data-theme');
    if (!made[key]) made[key] = draw(p).catch(function (e) { delete made[key]; throw e; });
    return made[key];
  }

  /* ---------- Small panel above the icons: share choices or a short note ---------- */
  function close(refocus) {
    clearTimeout(noteTimer);
    if (!menu) return;
    menu.parentNode.removeChild(menu); menu = null;
    stage.classList.remove('has-menu');
    opener.removeAttribute('aria-expanded');
    if (refocus) opener.focus({ preventScroll: true });
  }
  function panel(btn, html, cls) {
    close();
    opener = btn;
    menu = document.createElement('div');
    menu.className = 'person__menu' + (cls ? ' ' + cls : '');
    menu.innerHTML = html;
    btn.parentNode.appendChild(menu);
    stage.classList.add('has-menu');   /* js/people.js waits while this is open */
  }
  function note(btn, text) {
    panel(btn, '<p role="status">' + text + '</p>', 'person__menu--note');
    noteTimer = setTimeout(close, 3600);
  }
  function choices(btn, p) {
    var u = encodeURIComponent(link(p)), t = encodeURIComponent(nameOf(p) + ', one of the people behind the journey.');
    panel(btn, [
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
      ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u],
      ['WhatsApp', 'https://wa.me/?text=' + t + '%20' + u]
    ].map(function (s) {
      return '<a href="' + s[1] + '" target="_blank" rel="noopener noreferrer">' + s[0] + '<span class="visually-hidden"> (opens in a new tab)</span></a>';
    }).join('') + '<button type="button" data-card="copy">Copy link</button>');
    btn.setAttribute('aria-expanded', 'true');
  }

  function copy(btn, p) {
    var from = opener;
    function ok() { btn.textContent = 'Link copied'; noteTimer = setTimeout(close, 1400); }
    function no() { note(from, 'The link couldn\u2019t be copied.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link(p)).then(ok, no); else no();
  }
  function busy(btn, on) {
    btn.classList.toggle('is-busy', on);
    if (on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
  }
  function download(btn, p) {
    busy(btn, true);
    picture(p).then(function (blob) {
      var a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = slug(p) + '-card.jpg';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
      busy(btn, false);
      btn.innerHTML = DONE;
      setTimeout(function () { btn.innerHTML = DOWN; }, 1800);
    }).catch(function () { busy(btn, false); note(btn, 'The image couldn\u2019t be made. Please try again.'); });
  }

  /* Phones and tablets that can share a picture get their own share menu */
  function sharesPictures() {
    if (!navigator.share || !navigator.canShare || !window.File) return false;
    if (!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return false;
    try { return navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; }
  }
  function share(btn, p) {
    if (!sharesPictures()) { choices(btn, p); return; }
    busy(btn, true);
    picture(p).then(function (blob) {
      busy(btn, false);
      return navigator.share({
        files: [new File([blob], slug(p) + '-card.jpg', { type: 'image/jpeg' })],
        title: nameOf(p), text: nameOf(p) + ' ' + link(p)
      });
    }).catch(function (e) {
      busy(btn, false);
      if (!e || e.name !== 'AbortError') choices(btn, p);   /* closed by the visitor: nothing to do */
    });
  }

  function init(el, get) {
    stage = el; personAt = get;
    function who(t) { var a = t.closest('.person'); return a && personAt(+a.getAttribute('data-i')); }
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-card]'), p = b && who(b);
      if (!p) { if (e.target.closest('.person__menu a')) close(); return; }
      var kind = b.getAttribute('data-card');
      if (kind === 'copy') { copy(b, p); return; }
      var again = menu && opener === b;
      close();
      if (again || b.classList.contains('is-busy')) return;
      if (kind === 'download') download(b, p); else share(b, p);
    });
    /* Start on the picture as the finger lands, so it is ready sooner */
    stage.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-card="download"], [data-card="share"]'), p = b && who(b);
      if (p && (b.getAttribute('data-card') === 'download' || sharesPictures())) picture(p).catch(function () {});
    });
    document.addEventListener('click', function (e) { if (menu && !e.target.closest('.person__tools')) close(); });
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
