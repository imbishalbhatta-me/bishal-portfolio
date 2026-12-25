/* Media & Press: the press kit. Content: SITE.media in js/content-about.js,
   or what the admin has published. js/main.js runs this with its helpers. */
(function () {
  'use strict';
  (window.BB_PAGES = window.BB_PAGES || []).push(function (BB) {
    var M = (window.SITE || {}).media || {}, esc = BB.esc, icon = BB.icon, $ = BB.$, $$ = BB.$$;
    function fill(id, html) { var el = $(id); if (el) el.innerHTML = html; }
    function href(u) { return BB.isWebUrl(u) ? u : /^[a-z0-9][\w.\/#?=&%-]*$/i.test(u || '') && u.indexOf('..') < 0 ? BB.asset(u) : ''; }
    function out(u) { return BB.isWebUrl(u) ? ' target="_blank" rel="noopener"' : ''; }
    function img(src, alt, w, h) { return '<img src="' + esc(BB.asset(src)) + '" alt="' + esc(alt || '') + '"' + (w ? ' width="' + w + '" height="' + h + '"' : '') + ' loading="lazy" decoding="async">'; }

    /* ---------- Films and research ---------- */
    var PLAY = '<i class="pk-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.5 5.6v12.8L18.8 12z" fill="currentColor"/></svg></i>';
    fill('#pk-pubs', (M.publications || []).map(function (p, i) {
      var u = href(p.url), film = /youtu/.test(p.url || ''), T = u ? 'a' : 'div';
      return '<article class="pk-pub reveal' + (film ? ' is-film' : '') + (i ? '' : ' pk-pub--lead') + '">' +
        '<' + T + ' class="pk-pub__main"' + (u ? ' href="' + esc(u) + '"' + out(u) : '') + '>' +
          (p.image ? '<span class="pk-pub__img">' + img(p.image, '') + (film ? PLAY : '') + '</span>' : '') +
          '<span class="pk-pub__text"><small>' + esc([p.type, p.year].filter(Boolean).join(', ')) + '</small>' +
          '<strong>' + esc(p.title) + '</strong><span>' + esc(p.outlet) + '</span>' +
          (u ? '<em>' + esc(p.action || 'Open') + icon('arrow') + '</em>' : '') + '</span></' + T + '>' +
        ((p.more || []).length ? '<p class="pk-pub__more">' + p.more.map(function (m) { return '<a href="' + esc(href(m[1])) + '"' + out(m[1]) + '>' + esc(m[0]) + '</a>'; }).join('') + '</p>' : '') +
      '</article>';
    }).join(''));

    /* Films play inside the page. Without support for <dialog>, or with Ctrl or Cmd held, the link opens YouTube. */
    var film = $('#pk-film'), screen = $('#pk-film-screen');
    function videoId(u) {
      var m = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u || '');
      return m && m[1];
    }
    if (film && film.showModal) {
      $('#pk-pubs').addEventListener('click', function (e) {
        var a = e.target.closest('a'), id = a && videoId(a.href);
        if (!id || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        var title = $('strong', a.closest('.pk-pub')).textContent + (a.closest('.pk-pub__more') ? ', ' + a.textContent : '');
        $('#pk-film-title').textContent = title;
        $('#pk-film-out').href = a.href;
        screen.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="' + esc(title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
        film.showModal();
      });
      film.addEventListener('close', function () { screen.innerHTML = ''; });
      film.addEventListener('click', function (e) { if (e.target === film) film.close(); });
      $('#pk-film-close').addEventListener('click', function () { film.close(); });
      $('#pk-film-out').addEventListener('click', function () { film.close(); });
    }

    /* ---------- Achievements: the objects from the Work desk ---------- */
    /* Lists published from the admin have no field for the English name, so it is kept here too */
    function english(a) { return a.english || (/सपनाको उडान/.test(a.title || '') ? 'Where Dreams Take Off' : ''); }
    fill('#pk-wins', (M.achievements || []).map(function (a) {
      return '<li class="reveal"><a class="pk-win" href="' + esc(href(a.href)) + '">' +
        '<span class="pk-win__img">' + (a.photo ? img(a.photo, '') : !a.image ? '' : ['l', 'd'].map(function (t) { return '<img class="venture__still venture__still--' + t + '" src="' + esc(BB.asset('assets/img/media/' + a.image + '-' + t + '.webp')) + '" width="1000" height="820" alt="" loading="lazy" decoding="async">'; }).join('')) + '</span>' +
        '<small>' + esc(a.year) + '</small><strong>' + esc(a.title) + '</strong>' + (english(a) ? '<span class="pk-win__en">' + esc(english(a)) + '</span>' : '') + '<b>' + esc(a.result) + '</b><span>' + esc(a.text) + '</span></a></li>';
    }).join(''));

    /* ---------- Biography ---------- */
    var bios = M.bios || [], now = 0, tabs = $('#pk-tabs'), text = $('#pk-bio-text');
    function count(t) { return String(t || '').trim().split(/\s+/).length; }
    fill('#pk-tabs', bios.map(function (b, i) { return '<button type="button" role="tab" id="pk-tab-' + i + '" aria-controls="pk-paper"><b>' + esc(b.label) + '</b><span>' + count(b.text) + ' words</span></button>'; }).join(''));
    function show(i) {
      now = i;
      $$('button', tabs).forEach(function (b, k) { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
      $('#pk-paper').setAttribute('aria-labelledby', 'pk-tab-' + i);
    }
    if (bios.length) {
      fill('#pk-bio-text', bios.map(function (b) { return '<div>' + b.text.split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>'; }).join(''));
      var pick = function (i) { show(i); $$('#pk-bio-text > div').forEach(function (d, k) { d.classList.toggle('is-on', k === i); d.inert = k !== i; }); };
      tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick($$('button', tabs).indexOf(b)); });
      tabs.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); pick((now + d + bios.length) % bios.length); $$('button', tabs)[now].focus();
      });
      pick(window.matchMedia('(min-width: 900px)').matches ? Math.min(1, bios.length - 1) : 0);
    }

    /* ---------- Copying ---------- */
    function copy(t) {
      function old() {
        var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok ? Promise.resolve() : Promise.reject();
      }
      return navigator.clipboard ? navigator.clipboard.writeText(t).catch(old) : old();
    }
    function copier(btn, get) {
      if (!btn) return;
      var label = $('span', btn), was = label.textContent, t;
      label.setAttribute('aria-live', 'polite');
      btn.addEventListener('click', function () {
        copy(get()).then(function () { label.textContent = 'Copied'; }, function () { label.textContent = 'Select the text to copy'; })
          .then(function () { clearTimeout(t); t = setTimeout(function () { label.textContent = was; }, 2200); });
      });
    }
    copier($('#pk-copy'), function () { return bios[now].text; });
    $$('[data-copy]').forEach(function (b) { copier(b, function () { return b.getAttribute('data-copy'); }); });

    /* ---------- Photos and files ----------
       A photo added in the admin (Media & Press > Downloads) joins the wall by itself. */
    var all = (M.downloads || []).filter(function (d) { return d.file; });
    function isPhoto(d) { return /\.(jpe?g|webp|png|avif)(\?|$)/i.test(d.file) && !/logo|signature/i.test(d.file + ' ' + d.title); }
    function name(f) { return f.split('/').pop().split('?')[0]; }
    function stem(f) { return name(f).replace(/\.\w+$/, ''); }
    fill('#pk-photos', all.filter(isPhoto).map(function (p) {
      /* When the admin swaps the file, the old small copy, size and details no longer belong to it */
      var d = !p.image || stem(p.image) === stem(p.file).replace(/^bishal-bhatta-/, '') ? p : { title: p.title, detail: '', file: p.file, alt: p.title };
      return '<li class="reveal" style="--r:' + ((d.w && d.h ? d.w / d.h : 1).toFixed(3)) + '"><a href="' + esc(BB.asset(d.file)) + '" download="' + esc(name(d.file)) + '" aria-label="Download ' + esc(d.title) + '">' +
        '<span class="pk-photo">' + img(d.image || d.file, d.alt || d.title, d.w, d.h) + '</span><span class="pk-photo__cap"><b>' + esc(d.title) + '</b><small>' + esc(d.detail) + '</small>' + icon('download') + '</span></a></li>';
    }).join(''));
    $$('#pk-photos img').forEach(function (im) {   /* photos without a stored size measure themselves */
      if (im.getAttribute('width')) return;
      function fit() { if (im.naturalWidth) im.closest('li').style.setProperty('--r', im.naturalWidth / im.naturalHeight); }
      im.loading = 'eager'; im.addEventListener('load', fit); fit();
    });
    fill('#pk-files', all.filter(function (d) { return !isPhoto(d); }).map(function (d) {
      return '<li><a href="' + esc(BB.asset(d.file)) + '" download="' + esc(name(d.file)) + '"><b>' + esc(d.title) + '</b><small>' + esc(d.detail) + '</small>' + icon('download') + '</a></li>';
    }).join(''));

    /* ---------- Speaking topics ---------- */
    fill('#pk-topics', (M.topics || []).map(function (t) {
      var k = t.indexOf(': '), a = k < 0 ? t : t.slice(0, k), b = k < 0 ? '' : t.slice(k + 2);
      return '<li class="reveal"><button class="pk-cue" type="button" data-topic="' + esc(a) + '" aria-pressed="false"><span class="brand__mark" aria-hidden="true"></span>' +
        '<strong>' + esc(a) + '</strong>' + (b ? '<span>' + esc(b) + '</span>' : '') + '<em><i>Invite on this topic</i>' + icon('arrow') + '</em></button></li>';
    }).join(''));
    /* A chosen card is written into the invitation below, and into the letter on the Contact page.
       js/letter.js opens the draft kept under "bb-letter": m = the message, t = 3 = its topic
       "Media & Speaking", s = 2 = open at the message; the name and the email are asked next. A letter already begun is left alone. */
    function startLetter(chosen) {
      try {
        var was = JSON.parse(sessionStorage.getItem('bb-letter')) || {};
        if (was.m && was.m.indexOf(INVITE) !== 0) return false;
        sessionStorage.setItem('bb-letter', JSON.stringify({ n: was.n || '', e: was.e || '', m: INVITE + chosen + '. ', t: 3, s: 2 }));
        return true;
      } catch (e) { return false; }
    }
    var INVITE = 'I would like to invite you to speak about ';
    $$('.pk-cue').forEach(function (b) {
      b.addEventListener('click', function () {
        var chosen = b.getAttribute('data-topic');
        var written = startLetter(chosen);
        $$('.pk-cue').forEach(function (x) {
          x.setAttribute('aria-pressed', x === b);
          $('em i', x).textContent = x !== b ? 'Invite on this topic' : written ? 'Added to your letter' : 'Chosen';
        });
        $('#pk-line').textContent = 'please speak about ' + chosen + '.';
        $('#pk-ask').innerHTML = 'You picked <b>' + esc(chosen) + '</b>. ' + (written ? 'It is already in your letter. Just add the date and the place.' : 'Add the date and the place in your letter.');
        $('#invite').scrollIntoView({ behavior: BB.reduceMotion ? 'auto' : 'smooth' });
      });
    });
  });
})();
