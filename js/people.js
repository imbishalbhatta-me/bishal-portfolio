/* ==========================================================================
   Bishal Bhatta — "People Behind the Journey" (homepage)
   --------------------------------------------------------------------------
   The people are managed in the admin panel (People Behind the Journey) and
   stored in the Supabase table public.people. This script reads ONLY the
   published ones, in the order set in the admin, and shows one profile at a
   time. There is no built-in list of people: if none are published, or the
   database can't be reached, the section stays hidden.

   Security: it uses the public (anon) key, so the database's row-level
   security returns published rows only. Every value is escaped and links
   must be https:// addresses on the expected sites.
   ========================================================================== */
(function () {
  'use strict';

  var section = document.getElementById('people');
  var stage = document.getElementById('people-carousel');
  if (!section || !stage) return;

  var SITE = window.SITE || {};
  var cfg = SITE.supabase || {};
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BASE = root.getAttribute('data-base') || '';

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function state(s) { section.setAttribute('data-people-state', s); }

  /* Only https links on the sites they claim to be (the database checks this too) */
  var LINK_RULES = {
    linkedin: /^https:\/\/([a-z0-9-]+\.)*linkedin\.com(\/[^\s"<>]*)?$/i,
    instagram: /^https:\/\/(www\.)?instagram\.com(\/[^\s"<>]*)?$/i,
    website: /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]+)?(\/[^\s"<>]*)?$/i
  };
  var ICONS = {
    linkedin: '<g fill="currentColor"><rect x="4" y="9.5" width="3.2" height="10"/><circle cx="5.6" cy="5.6" r="1.9"/><path d="M10 9.5h3.05v1.4c.45-.83 1.6-1.65 3.3-1.65 3.3 0 3.65 2.2 3.65 4.9v5.35h-3.2v-4.75c0-1.15-.03-2.6-1.6-2.6-1.6 0-1.85 1.25-1.85 2.52v4.83H10z"/></g>',
    instagram: '<g fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/>',
    website: '<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z"/></g>'
  };
  var LINK_NAMES = { linkedin: 'LinkedIn', instagram: 'Instagram', website: 'Website' };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function imgSrc(u) {
    if (typeof u !== 'string') return null;
    if (/^https:\/\//i.test(u)) return u;
    if (/^assets\/[a-z0-9._\/-]+$/i.test(u) && u.indexOf('..') < 0) return BASE + u;
    return null;
  }
  function position(p) { return typeof p === 'string' && /^[0-9]{1,3}% [0-9]{1,3}%$/.test(p) ? p : '50% 25%'; }

  function Person(p, i) {
    var name = String(p.full_name || '').trim();
    var src = imgSrc(p.portrait_card_url) || imgSrc(p.portrait_url);
    var alt = String(p.portrait_alt || '').trim() || 'Portrait of ' + name;
    var links = ['linkedin', 'instagram', 'website'].map(function (k) {
      var url = String(p[k + '_url'] || '').trim();
      if (!LINK_RULES[k].test(url)) return '';
      return '<li><a class="social__link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(name + ' on ' + LINK_NAMES[k]) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[k] + '</svg>' +
        '<span class="visually-hidden">' + esc(name) + (k === 'website' ? '\u2019s website' : ' on ' + LINK_NAMES[k]) + ' (opens in a new tab)</span></a></li>';
    }).join('');
    return '<article class="person" role="group" aria-roledescription="slide" aria-label="' + esc(name) + '" data-i="' + i + '">' +
      '<figure class="person__portrait">' +
        (src ? '<img src="' + esc(src) + '" alt="' + esc(alt) + '" width="800" height="1000" loading="lazy" decoding="async" style="object-position:' + position(p.portrait_position) + '">' : '') +
      '</figure>' +
      '<div class="person__body">' +
        '<h3 class="person__name">' + esc(name) + '</h3>' +
        (p.relationship ? '<p class="person__rel">' + esc(p.relationship) + '</p>' : '') +
        (p.description ? '<p class="person__text">' + esc(p.description) + '</p>' : '') +
        (links ? '<ul class="social person__links" aria-label="' + esc(name) + ' online">' + links + '</ul>' : '') +
      '</div>' +
    '</article>';
  }

  /* The slider. `pos` is where the row of cards is, in cards (0 = first card
     centred, 0.4 = 40% of the way to the next). A drag or a trackpad swipe
     moves it directly; letting go, the buttons, the dots and the rotation set
     a `target` and it glides there. The row loops, so there is no end. */
  var current = 0, slides = [], dots = [], track = null;
  var pos = 0, target = 0, speed = 0, frame = 0, last = 0, heights = null;
  var phone = window.matchMedia ? window.matchMedia('(max-width: 639px)') : { matches: false };
  function wrap(i) { var n = slides.length; return ((i % n) + n) % n; }

  function paint() {
    var n = slides.length, rest = pos === target && !drag;
    slides.forEach(function (s, k) {
      var d = ((k - pos + n / 2) % n + n) % n - n / 2, off = Math.abs(d);   /* cards away from the centre */
      if (rest) { s.style.transform = s.style.opacity = s.style.visibility = ''; return; }
      s.style.visibility = off < 1 ? 'visible' : 'hidden';
      s.style.opacity = off < 1 ? String(1 - off * off) : '0';
      s.style.transform = 'translate3d(calc(' + (d * 100).toFixed(3) + '% + ' + (d * 28).toFixed(2) + 'px), 0, 0)';
    });
    /* Phones size the card to the person shown, so the height follows the slide */
    if (rest || !phone.matches) { heights = null; track.style.height = track.style.clipPath = ''; return; }
    if (!heights) heights = slides.map(function (s) { return s.offsetHeight; });
    var from = Math.floor(pos), h0 = heights[wrap(from)], h1 = heights[wrap(from + 1)];
    track.style.height = (h0 + (h1 - h0) * (pos - from)).toFixed(1) + 'px';
    track.style.clipPath = 'inset(-120px -100vw 0 -100vw)';   /* clip only the bottom: the lifted portrait stays whole */
  }
  function glide(now) {
    var dt = Math.min((now - last) / 1000, 0.034); last = now;
    for (var i = 0; i < 4; i++) {   /* a soft spring that never overshoots */
      speed += ((target - pos) * 110 - speed * 21) * dt / 4;
      pos += speed * dt / 4;
    }
    if (Math.abs(target - pos) < 0.0008 && Math.abs(speed) < 0.01) {
      pos = target = wrap(target); speed = 0; frame = 0;
    } else frame = requestAnimationFrame(glide);
    paint();
  }
  function settle(v) {
    speed = v || 0;
    if (reduceMotion) { cancelAnimationFrame(frame); frame = 0; pos = target = wrap(target); speed = 0; paint(); return; }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(glide); }
  }
  function show(moveFocus) {
    current = wrap(target);
    slides.forEach(function (s, k) {
      var on = k === current;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    dots.forEach(function (d, k) {
      if (k === current) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    if (moveFocus && dots[current]) dots[current].focus({ preventScroll: true });
  }
  function step(by, moveFocus, v) { if (!slides.length) return; target += by; show(moveFocus); settle(v === undefined ? speed : v); }
  function go(i) {
    var n = slides.length, by = wrap(i) - current;
    if (Math.abs(by) > n / 2) by -= by > 0 ? n : -n;   /* the shorter way round */
    step(by);
  }

  /* Names and roles stay on one line: the type shrinks just enough to fit. If a
     name would get too small beside the photo on a phone, every card puts its
     name and role below the photo instead, across the whole card. */
  function fitLine(el, min) {
    el.style.fontSize = ''; el.style.whiteSpace = '';
    var room = el.clientWidth, need = el.scrollWidth;
    if (!room || need <= room) return true;
    var size = Math.floor(parseFloat(getComputedStyle(el).fontSize) * room / need * 4) / 4 - 0.25;
    el.style.fontSize = Math.max(size, min) + 'px';
    return size >= min;
  }
  function fit() {
    if (!slides.length) return;
    function all(minName, minRole) {
      return slides.map(function (s) {
        var name = s.querySelector('.person__name'), role = s.querySelector('.person__rel');
        var a = fitLine(name, minName), b = !role || fitLine(role, minRole);
        if (!a) name.style.whiteSpace = 'normal';
        if (!b) role.style.whiteSpace = 'normal';
        return a && b;
      }).every(Boolean);
    }
    stage.classList.remove('is-stacked');
    if (!all(phone.matches ? 16 : 18, 12) && phone.matches) { stage.classList.add('is-stacked'); all(16, 12); }
    heights = null;
  }

  function render(rows) {
    var people = rows.filter(function (p) { return p && String(p.full_name || '').trim() && (imgSrc(p.portrait_card_url) || imgSrc(p.portrait_url)); });
    if (!people.length) {
      stage.innerHTML = root.classList.contains('cms-preview')
        ? '<p class="people__empty">No one is published here yet. Add people in the admin panel under People Behind the Journey.</p>' : '';
      slides = []; dots = []; track = null;
      state(root.classList.contains('cms-preview') ? 'ready' : 'empty');
      return;
    }
    var many = people.length > 1;
    stage.innerHTML =
      '<div class="people__carousel"' + (many ? ' role="region" aria-roledescription="carousel" aria-label="People behind the journey"' : '') + '>' +
        '<div class="people__track"' + (many ? ' aria-live="polite"' : '') + '>' + people.map(Person).join('') + '</div>' +
        (many
          ? '<div class="people__nav">' +
              '<button type="button" class="people__btn people__btn--prev" data-step="-1" aria-label="Previous person">' + ARROW + '</button>' +
              '<div class="people__dots">' + people.map(function (p, k) {
                return '<button type="button" class="people__dot" data-go="' + k + '" aria-label="Show ' + esc(String(p.full_name).trim()) + '"></button>';
              }).join('') + '</div>' +
              '<button type="button" class="people__btn people__btn--next" data-step="1" aria-label="Next person">' + ARROW + '</button>' +
            '</div>'
          : '') +
      '</div>';
    slides = Array.prototype.slice.call(stage.querySelectorAll('.person'));
    dots = Array.prototype.slice.call(stage.querySelectorAll('.people__dot'));
    stage.classList.toggle('is-single', !many);
    track = stage.querySelector('.people__track');
    pos = target = Math.min(current, slides.length - 1);
    show(); paint();
    state('ready');
    fit();
    schedule();
  }

  /* Controls: buttons, dots, arrow keys, dragging, trackpad swipe. */
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step], [data-go]');
    if (!b || !stage.contains(b)) return;
    if (b.hasAttribute('data-go')) go(+b.getAttribute('data-go'));
    else step(+b.getAttribute('data-step'));
    schedule();
  });
  stage.addEventListener('keydown', function (e) {
    if (slides.length < 2 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1, !!(e.target.closest && e.target.closest('.people__dots')));
  });

  /* Drag with a finger, pen or mouse: the card follows, then moves on or
     returns. Up-and-down gestures still scroll the page (touch-action: pan-y). */
  var drag = null, dragged = false;
  stage.addEventListener('pointerdown', function (e) {
    dragged = false;
    if (slides.length < 2 || !e.isPrimary || e.button || !track.contains(e.target)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, from: 0, at: e.timeStamp, lx: e.clientX, v: 0 };
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, width = track.offsetWidth + 28;
    if (!drag.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(e.clientY - drag.y)) return;
      drag.on = dragged = true;
      cancelAnimationFrame(frame); frame = 0; speed = 0;
      drag.x = e.clientX; drag.from = pos; dx = 0;   /* start from here: no jump */
      try { track.setPointerCapture(e.pointerId); } catch (err) {}
      track.classList.add('is-dragging');
    }
    var dt = e.timeStamp - drag.at;
    if (dt > 0) { drag.v = drag.v * 0.6 + (drag.lx - e.clientX) / width / dt * 1000 * 0.4; drag.at = e.timeStamp; drag.lx = e.clientX; }
    pos = drag.from + Math.max(-1, Math.min(1, -dx / width));
    paint();
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (!d.on) return;
    track.classList.remove('is-dragging');
    var v = e.type === 'pointerup' && e.timeStamp - d.at < 90 ? Math.max(-6, Math.min(6, d.v)) : 0;
    var moved = pos - target, by = 0;
    if (e.type === 'pointerup') {
      if (moved > 0.2 || (moved > 0.03 && v > 0.6)) by = 1;
      else if (moved < -0.2 || (moved < -0.03 && v < -0.6)) by = -1;
    }
    step(by, false, v);
    schedule(DELAY * 1.6);
  }
  ['pointerup', 'pointercancel'].forEach(function (t) { stage.addEventListener(t, drop); });
  stage.addEventListener('dragstart', function (e) { if (slides.length > 1) e.preventDefault(); });
  stage.addEventListener('click', function (e) { if (dragged && track.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } dragged = false; }, true);

  /* Trackpad: a sideways two-finger swipe moves one card per swipe */
  var swipe = 0, swiped = false, swipeEnd = null;
  stage.addEventListener('wheel', function (e) {
    if (slides.length < 2 || drag || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !track.contains(e.target)) return;
    e.preventDefault();
    clearTimeout(swipeEnd);
    swipeEnd = setTimeout(function () { if (!swiped) step(0); swipe = 0; swiped = false; }, 140);
    if (swiped) return;
    var by = e.deltaX * (e.deltaMode ? 16 : 1);
    swipe += by;
    if (Math.abs(swipe) > 70) { swiped = true; step(swipe > 0 ? 1 : -1); return; }
    cancelAnimationFrame(frame); frame = 0;
    pos += by / (track.offsetWidth + 28);
    paint();
  }, { passive: false });

  /* Refit the names when the width or the font changes */
  var fitted = 0;
  function refit() { if (stage.offsetWidth !== fitted) { fitted = stage.offsetWidth; fit(); } }
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(stage); else window.addEventListener('resize', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  /* Gentle auto-rotation: the next person every 5 seconds, only with two or
     more people and only while the section is on screen. Pauses while the
     mouse is over it, while a control has keyboard focus, during a touch and
     when the tab is hidden. Off for visitors who prefer reduced motion. */
  var DELAY = 5000, timer = null, hovering = false, focused = false, held = false, onScreen = !('IntersectionObserver' in window);
  function canRun() { return !reduceMotion && slides.length > 1 && onScreen && !hovering && !focused && !held && !document.hidden; }
  function schedule(wait) {
    clearTimeout(timer); timer = null;
    var t = stage.querySelector('.people__track');
    if (t && slides.length > 1) t.setAttribute('aria-live', canRun() ? 'off' : 'polite');
    if (!canRun()) return;
    timer = setTimeout(function () {
      timer = null;
      if (canRun()) step(1);
      schedule();
    }, wait || DELAY);
  }
  stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
  stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
  stage.addEventListener('focusin', function (e) {
    var t = e.target;
    try { focused = !!(t && t.matches && t.matches(':focus-visible')); } catch (err) { focused = true; }
    schedule();
  });
  stage.addEventListener('focusout', function (e) {
    if (!e.relatedTarget || !stage.contains(e.relatedTarget)) { focused = false; schedule(); }
  });
  stage.addEventListener('touchstart', function () { held = true; schedule(); }, { passive: true });
  stage.addEventListener('touchend', function () { held = false; schedule(DELAY * 1.6); }, { passive: true });
  stage.addEventListener('touchcancel', function () { held = false; schedule(DELAY * 1.6); }, { passive: true });
  document.addEventListener('visibilitychange', function () { schedule(); });
  if (!onScreen) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { onScreen = en.isIntersecting && en.intersectionRatio >= 0.35; });
      schedule();
    }, { threshold: [0, 0.35, 0.6] }).observe(stage);
  }

  /* Published people, in the admin's order */
  function load() {
    if (!cfg.url || !cfg.anonKey || !window.fetch) { state('empty'); return; }
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    var cols = 'id,full_name,relationship,description,portrait_url,portrait_card_url,portrait_alt,portrait_position,linkedin_url,instagram_url,website_url';
    fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/people?select=' + cols + '&status=eq.published&order=display_order.asc,created_at.asc', {
      headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, Accept: 'application/json' },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error('people ' + r.status);
      return r.json();
    }).then(function (rows) {
      render(Array.isArray(rows) ? rows : []);
    }).catch(function () {
      clearTimeout(t);
      render([]);
    });
  }
  state('loading');
  load();
})();
