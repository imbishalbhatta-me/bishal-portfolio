/* ==========================================================================
   Bishal Bhatta — the Writing page: note cards, featured magazine, shelf of
   books and the book reader. js/writing.js loads the content and calls
   window.BB_BOOKS(x) with it. Styles: css/writing-books.css (all named b-…).
   Every book moves on one clock (run): a slow frame pauses it, never skips.
   ========================================================================== */
window.BB_BOOKS = x => {
  'use strict';
  const { esc, md, src, href, Source, backend, wr } = x;      /* wr: the shared tools of js/writing-pages.js */
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, wide = () => innerWidth > 899;
  const wait = t => new Promise(r => setTimeout(r, still ? 0 : t)), mod = (n, m) => ((n % m) + m) % m;
  const seen = q => $$(q).find(e => e.offsetParent);
  const svg = wr.svg;
  function swipe(el, fn) {
    let p = null, y;
    el.addEventListener('pointerdown', e => { p = e.clientX; y = e.clientY; });
    el.addEventListener('pointercancel', () => { p = null; });
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerup', e => {
      if (p === null) return;
      const dx = e.clientX - p; p = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - y)) { el.dataset.sw = 1; setTimeout(() => delete el.dataset.sw, 60); fn(dx < 0 ? 1 : -1); }
    });
  }

  /* ---------- notes: one deck, the writing on it changes; the reply box answers the note you see ---------- */
  const stack = $('#b-notes'), form = $('#b-reply'), talk = $('#b-talk'), tease = $('#b-tease');
  let cards = [], cur = 0, notes = [];
  const box = form && $('textarea', form);
  function noteCard(n) {
    const to = esc(href('note', n.slug)); let text = String(n.content || '').trim(), more = '';
    if (text.length > 560) { text = text.slice(0, 520).replace(/\s+\S*$/, '') + '…'; more = `<a class="b-full" href="${to}">Read the full note</a>`; }
    return `<article class="b-card${n.title ? '' : ' b-plain'}" data-note="${esc(n.id)}" data-to="${to}">${wr.head(n)}
      <div class="b-say">${n.title ? `<h2><a href="${to}">${esc(n.title)}</a></h2>` : ''}${x.paras(text)}${more}</div>
      <footer class="b-ft">${backend ? wr.likeBtn(n) + wr.replyBtn() : ''}<button type="button" class="b-nx" data-b="next" aria-label="Next note">${svg('arrow')}</button></footer></article>`;
  }
  function show(i) { cur = mod(i, cards.length); cards.forEach((c, k) => { c.classList.toggle('is-on', k === cur); c.inert = k !== cur; }); if (tall.length) stack.style.height = tall[cur] + 'px'; counts(); }
  /* counts come from the database; a zero is simply not shown */
  function counts() {
    if (!cards.length) return;
    $$('[data-like-count],[data-comment-count]', stack).forEach(b => { const none = !+b.textContent; if (b.hidden !== none) b.hidden = none; });
    const n = notes[cur], c = $('[data-comment-count]', cards[cur]), k = c ? +c.textContent : 0, was = told;
    told = (n ? n.id : '') + '|' + k; if (told === was) return;
    if (form) form.hidden = !n || !backend; if (!talk) return; talk.hidden = tease.hidden = !n || !backend; if (talk.hidden) return;
    /* the newest replies stand under the box (phones: a line under the card that opens the conversation) */
    const me = told; talk.innerHTML = '<p class="k-no">' + (k ? '&nbsp;' : 'No replies yet. Yours could be the first.') + '</p>'; tease.classList.toggle('is-0', !k); tease.innerHTML = k ? `<span><b>${wr.many(k)}</b> · Join in</span>` : '<span>What’s your take?</span>';
    if (k) wr.latest(n.id).then(r => { if (told !== me || !r.length) return; talk.innerHTML = `<ul class="k-l">${r.slice(0, 2).map(wr.reply).join('')}</ul><button type="button" class="k-all" data-b="talk">See the conversation</button>`; tease.insertAdjacentHTML('afterbegin', r.slice(0, 2).map(wr.face).join('')); });
  }
  let told = '';
  /* phones: the card is as tall as the note it shows (the change is eased, as in the People cards) and ends above the
     fold; only the text of a long note gives way a little for that */
  let tall = [];
  function fitNotes() {
    tall = []; stack.style.height = ''; cards.forEach(c => c.style.removeProperty('--ns')); if (wide()) return;
    const room = innerHeight - (stack.getBoundingClientRect().top + scrollY) - 18; stack.classList.add('is-measured');
    tall = cards.map(c => { for (const k of [1, .96, .92, .88]) { c.style.setProperty('--ns', k); if (c.offsetHeight <= room) break; } return c.offsetHeight; });
    stack.classList.remove('is-measured'); stack.style.height = tall[cur] + 'px';
  }
  function drawNotes(list) {
    notes = list;
    stack.innerHTML = '<i class="b-pl"></i>'.repeat(3) + (list.length
      ? list.map(noteCard).join('') + `<article class="b-card"><header class="b-hd"><b>You’re all caught up</b></header><div class="b-say"><h2>There are more thoughts where these came from.</h2></div><footer class="b-ft"><a href="${esc(href('notes'))}">See all notes</a><button type="button" class="b-nx" data-b="next" aria-label="Back to the first note">${svg('arrow')}</button></footer></article>`
      : '<article class="b-card"><div class="b-say"><h2>Small thoughts will start appearing here soon.</h2></div></article>');
    cards = $$('.b-card', stack);
    if (list.length < 2) $$('.b-nx', stack).forEach(b => { b.hidden = !list.length; });
    show(0); x.engage(stack); fitNotes(); document.fonts.ready.then(fitNotes);
    new MutationObserver(counts).observe(stack, { subtree: true, childList: true, characterData: true });
    const kept = wr.draft();
    if (kept && form && backend) {      /* back from signing in: the reply is still there */
      const k = list.findIndex(n => n.id === kept.id);
      if (k >= 0) { show(k); box.value = kept.text; if (backend.signedIn()) { backend.say('You’re signed in. Send your reply when you’re ready.'); box.focus({ preventScroll: true }); } }
    }
    swipe(stack, d => show(cur + d));
    /* computers: a sideways two-finger swipe or the arrow keys, one note at a time, as in the People cards */
    let sum = 0, did = false, tm, nw = innerWidth;
    stack.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); clearTimeout(tm); tm = setTimeout(() => { sum = 0; did = false; }, 140); if (did) return;
      sum += e.deltaX * (e.deltaMode ? 16 : 1); if (Math.abs(sum) > 70) { did = true; show(cur + Math.sign(sum)); }
    }, { passive: false });
    stack.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); show(cur + (e.key === 'ArrowRight' ? 1 : -1)); const b = $('.b-nx', cards[cur]); if (b) b.focus({ preventScroll: true }); } });
    addEventListener('resize', () => { if (innerWidth !== nw) { nw = innerWidth; fitNotes(); } });
  }
  if (stack) Promise.all([Source.featuredNotes(), Source.notes({ q: '', limit: 12, offset: 0 })])
    .then(r => { const f = (r[0] || []).slice().sort(x.byFeature), ids = f.map(n => n.id); drawNotes(f.concat(r[1].rows.filter(n => !ids.includes(n.id))).slice(0, 12)); },
      () => { stack.innerHTML = '<i class="b-pl"></i>'.repeat(3) + '<article class="b-card is-on"><div class="b-say"><h2>The notes couldn’t load just now. Please refresh in a moment.</h2></div></article>'; });
  const plus = (id, f) => { const c = $(`[data-note="${id}"] [data-comment-count]`, stack); if (c) c.textContent = f(+c.textContent); told = ''; counts(); };
  if (form) form.addEventListener('submit', e => { e.preventDefault(); const n = notes[cur]; if (n) wr.post(n, box, $('button', form)).then(ok => { if (ok) plus(n.id, k => k + 1); }); });
  x.talked = (n, k) => plus(n.id, () => k);      /* the conversation panel was closed */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-sw]')) return; const b = e.target.closest('[data-b]');
    if (!b) { const c = e.target.closest('#b-notes [data-to]'); if (c && !e.target.closest('a,button,footer') && !String(getSelection())) location.href = c.dataset.to; return; }
    if (b.dataset.b === 'next') show(cur + 1);
    if (b.dataset.b === 'reply' && wide()) box.focus(); else if (/reply|talk/.test(b.dataset.b)) wr.openTalk(notes[cur]);
  });

  /* ---------- the last page: a notepad. It opens for the cursor (phones: when it is reached) and closes without it,
     but never on words that are not sent yet. x.deliver sends the message; the page is only torn off once it has arrived. */
  const lb = $('#b-last');
  if (lb) {
    const f = $('form', lb), [words, who, mail] = $$('textarea,input', f), note = $('.b-snd p', f), go = $('.b-snd button', f), idle0 = note.textContent; let over = false, tm;
    const keep = () => over || lb.contains(document.activeElement) || [words, who, mail].some(e => e.value.trim()) || lb.classList.contains('is-sent');
    const set = (on, ms = 0) => { clearTimeout(tm); tm = setTimeout(() => { if (on || !keep()) { lb.classList.toggle('is-open', on); f.inert = !on; } }, ms); };
    f.inert = true; const flap = $('.b-flap', lb);
    lb.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { over = true; set(true, 60); } });
    lb.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { over = false; set(false, 350); } });
    lb.addEventListener('focusout', () => set(false, 350)); flap.addEventListener('click', () => { set(true); setTimeout(() => words.focus({ preventScroll: true }), still ? 0 : 500); });
    flap.addEventListener('focus', () => set(true));
    if (matchMedia('(hover: none)').matches) new IntersectionObserver(e => set(e[e.length - 1].isIntersecting, 200), { threshold: .7 }).observe(lb);
    const bad = (t, el) => { note.textContent = t; note.className = 'is-bad'; el.focus(); };
    f.addEventListener('input', () => { note.textContent = idle0; note.className = ''; });
    f.addEventListener('submit', e => {
      e.preventDefault(); const m = words.value.trim(), n = who.value.trim(), a = mail.value.trim();
      if (m.length < 10) return bad(m ? 'A few more words, please.' : 'Write a line first.', words); if (!n) return bad('Add your name, please.', who); if (!/^\S+@\S+\.\S{2,}$/.test(a)) return bad('Please check the email.', mail);
      go.disabled = true; note.textContent = 'Sending…';
      x.deliver({ name: n, email: a, subject: 'An idea for your next article', category: 'An idea for your next article', message: m, page: 'Writing page' }).then(() => {
        $('.b-thx h3', lb).textContent = `Thank you, ${n.split(' ')[0]}.`; lb.classList.add('is-sent'); setTimeout(() => { f.reset(); note.textContent = idle0; go.disabled = false; f.inert = true; $('.b-thx button', lb).focus({ preventScroll: true }); }, still ? 0 : 900);
      }, err => { go.disabled = false; bad(err && err.userFacing ? err.message : 'It didn’t go through. Please try again.', go); });
    });
    $('.b-thx button', lb).addEventListener('click', () => { lb.classList.add('is-back'); lb.classList.remove('is-sent'); f.inert = false; words.focus({ preventScroll: true }); setTimeout(() => lb.classList.remove('is-back'), 600); });
  }

  /* ---------- books ---------- */
  const lead = x.featured.length ? x.featured : x.articles.slice(0, 1), F = lead.length;
  const arts = lead.concat(x.articles.filter(a => !lead.includes(a))), fe = $('#b-featured'), shelf = $('#b-shelf'), moreBox = $('#explore');
  if (!fe || !shelf) return;
  fe.hidden = !arts.length; moreBox.hidden = arts.length <= F;
  if (!arts.length) return;
  const long = a => a.title.length > 32;
  const img = (a, c) => a.cover_image && a.cover_image.src ? `<img class="${c}" src="${esc(src(a.cover_image.src))}" alt="" decoding="sync" onerror="this.remove()">` : '';
  const cat = a => esc(a.category || 'Writing');
  const read = (a, i, c = 'b-hit') => `<button type="button" class="${c}" data-read="${i}" aria-label="Read: ${esc(a.title)}"></button>`;
  const cover = wr.cover;
  const title = (a, h, i, end = '') => `<span class="b-cat">${i < F ? 'Featured · ' : ''}${cat(a)}</span><${h}${long(a) ? ' class="is-long"' : ''}>${esc(a.title)}</${h}><p>${esc(a.subtitle || a.excerpt || '')}</p><div class="b-row">${end}<span>${x.minutes(a)} min read</span></div>`;
  const shade = '<i class="b-sh"></i>';

  const bez = (a, b, c, d) => v => { let t = v; for (let i = 0; i < 7; i++) { const u = 1 - t, f = 3 * u * u * t * a + 3 * u * t * t * c + t * t * t - v, g = 3 * u * u * a + 6 * u * t * (c - a) + 3 * t * t * (1 - c); if (Math.abs(g) < 1e-5) break; t -= f / g; } t = Math.min(1, Math.max(0, t)); const u = 1 - t; return 3 * u * u * t * b + 3 * u * t * t * d + t * t * t; };
  const FLY = bez(.5, 0, .12, 1), PAGE = bez(.45, .03, .3, 1);
  function run(ms, ease, step, delay = 0) {
    let dead = false;
    const p = new Promise(done => {
      if (still) { step(1); return done(); }
      let t = -delay, last = null;
      const f = now => { if (dead) return done(); if (last !== null) t += Math.min(now - last, 34); last = now; if (t >= 0) step(ease(Math.min(1, t / ms))); if (t < ms) requestAnimationFrame(f); else done(); };
      requestAnimationFrame(f);
    });
    p.stop = () => { dead = true; };
    return p;
  }
  /* The leaves of one book: a leaf changes pile when it stands upright. fade: phones, where the left page is off screen. */
  function binding(lv, fade) {
    const L = lv.length, ang = lv.map(() => 0), an = [], sh = lv.map(l => [...l.children].map(c => $('.b-sh', c)));
    const set = (j, a) => {
      ang[j] = a; const l = lv[j], s = Math.sin(a * Math.PI / 180);
      l.style.transform = `perspective(calc(var(--w)*15)) rotateY(${-a}deg)`; l.style.zIndex = a > 90 ? j + 1 : L - j + 1;
      sh[j][0].style.opacity = .16 * s; sh[j][1].style.opacity = .13 * s;
      if (fade) for (const c of l.children) c.style.opacity = a > 100 ? Math.max(0, 1 - (a - 100) / 60) : 1;
    };
    return { L, set, put(k) { lv.forEach((l, j) => { if (an[j]) an[j].stop(); set(j, j < k ? 180 : 0); }); },
      to(k, ms = 900, delay = 0, lag = 90) {
        let n = 0; const all = [], order = lv.map((l, j) => j); if (lv.some((l, j) => j >= k && ang[j] > 0)) order.reverse();
        for (const j of order) {
          const b = j < k ? 180 : 0, a = ang[j]; if (Math.abs(a - b) < .01 && !an[j]) continue; if (an[j]) an[j].stop();
          const m = run(ms * Math.max(.55, Math.abs(b - a) / 180), PAGE, v => set(j, a + (b - a) * v), delay + lag * n++); an[j] = m; all.push(m.then(() => { if (an[j] === m) an[j] = null; }));
        }
        return Promise.all(all);
      } };
  }

  /* featured: one magazine, one spread per featured article. A single article has no arrows or dots. */
  let fk = 0; const A = lead, z = F - 1;
  const lf = (a, i, c = '') => `<div class="b-fc b-pap b-L b-tpg ${c}">${title(a, 'h2', i, `<button type="button" class="b-btn b-dk" data-read="${i}">Read article</button>`)}${shade}</div>`;
  const rt = (a, i) => `<div class="b-fc b-pap b-R">${img(a, 'b-im')}${read(a, i)}${shade}</div>`;
  const cv = (a, i) => `<div class="b-fc b-cov">${cover(a)}${read(a, i)}${shade}</div>`;
  const go = (d, t) => `<button type="button" class="b-go ${d < 0 ? 'is-prev' : 'is-next'}" data-ft="${d}" aria-label="${t}">${svg('arrow')}</button>`;
  fe.classList.toggle('is-one', F < 2);
  $('.b-mount', fe).innerHTML = `<div class="b-mz">${go(-1, 'Previous featured article')}<div class="b-spread is-shut" data-book="0"><div class="b-under"></div><div class="b-half b-opn">${lf(A[0], 0)}<div class="b-fc b-cov b-back" aria-hidden="true">${cover(A[0])}</div></div><div class="b-half is-right">${rt(A[z], z)}</div>${A.slice(0, -1).map((a, i) => `<div class="b-leaf">${rt(a, i)}${lf(A[i + 1], i + 1, 'b-back')}</div>`).join('')}</div>${go(1, 'Next featured article')}</div>
    <div class="b-only"><span class="b-cat">Featured</span><article class="b-bk" data-book="0"><div class="b-edge"></div>${cv(A[z], z)}${A.slice(0, -1).map((a, i) => `<div class="b-leaf">${cv(a, i)}<div class="b-fc b-pap b-back b-L">${shade}</div></div>`).join('')}</article><button type="button" class="b-btn" data-read="0" id="b-fr">Read article</button></div>
    <div class="b-ds">${A.map((a, i) => `<button type="button" data-fg="${i}" aria-label="Featured: ${esc(a.title)}"></button>`).join('')}</div>`;
  const fb = [binding($$('.b-mz .b-leaf', fe)), binding($$('.b-only .b-leaf', fe), true)];
  function fmark() {
    $$('[data-book]', fe).forEach(e => { e.dataset.book = fk; }); $('#b-fr').dataset.read = fk;
    $$('[data-fg]', fe).forEach((b, i) => b.setAttribute('aria-current', i === fk)); $('.b-go.is-prev', fe).disabled = !fk; $('.b-go.is-next', fe).disabled = fk === z;
    $$('.b-fc', fe).forEach(c => { const b = $('[data-read]', c); c.inert = !b || +b.dataset.read !== fk; });
  }
  function fgo(k, now) { k = Math.max(0, Math.min(z, k)); if (k === fk) return; fk = k; fmark(); fb.forEach(b => now ? b.put(k) : b.to(k, 1000)); }
  fb.forEach(b => b.put(0)); fmark();
  swipe($('.b-spread', fe), d => fgo(fk + d)); swipe($('.b-only .b-bk', fe), d => fgo(fk + d));

  /* the magazine is closed until it is reached, then it opens by itself */
  const spr = $('.b-spread', fe), unfold = () => spr.classList.remove('is-shut');
  if (still || !window.IntersectionObserver) unfold(); else new IntersectionObserver((e, o) => { if (e.some(v => v.isIntersecting)) { setTimeout(unfold, 250); o.disconnect(); } }, { threshold: .55 }).observe(spr);

  /* shelf: one position that follows the finger, then glides to the nearest book. Five or more books go round;
     up to three stand side by side on a wide screen. */
  const more = arts.slice(F), M = more.length, loop = M > 4, dots = $('#b-dots'), cap = $('#b-cap');
  shelf.innerHTML = more.map((a, i) => `<article class="b-bk" data-book="${i + F}">${wr.book(a, read(a, i + F))}</article>`).join('');
  const mags = [...shelf.children], row = () => wide() && M < 4;
  dots.innerHTML = M > 1 && M < 13 ? more.map((a, i) => `<button type="button" data-pk="${i}" aria-label="Show: ${esc(a.title)}"></button>`).join('') : '';
  let pos = 0, vel = 0, aim = 0, raf = 0, mark = '';
  function draw() {
    const r = row(), w1 = wide() ? 98 : 86, w2 = wide() ? 76 : 60, c = loop ? mod(Math.round(aim), M) : Math.max(0, Math.min(M - 1, Math.round(aim)));
    mags.forEach((m, i) => {
      if (r) { m.style.transform = `translate3d(${(i - (M - 1) / 2) * 156}%,0,0)`; m.style.opacity = 1; m.style.zIndex = 1; return; }
      const d = loop ? mod(i - pos + M / 2, M) - M / 2 : i - pos, a = Math.abs(d), g = Math.sign(d), n = Math.min(a, 1), o = Math.max(0, Math.min(1, (2.5 - a) * 2.4));
      m.style.transform = `translate3d(${g * (w1 * n + w2 * Math.max(0, a - 1))}%,0,${-90 * a}px) rotateY(${-g * 32 * n}deg)`; m.style.opacity = o; m.style.zIndex = 20 - Math.round(a * 4);
    });
    if (mark === r + '|' + c) return; mark = r + '|' + c; shelf.classList.toggle('is-row', r); dots.hidden = r;
    mags.forEach((m, i) => { const off = !r && i !== c; m.classList.toggle('is-off', off); $('.b-hit', m).tabIndex = off ? -1 : 0; });
    $$('button', dots).forEach((b, k) => b.setAttribute('aria-current', k === c));
    cap.hidden = r; cap.classList.remove('is-in'); cap.innerHTML = `<p>${esc(more[c].excerpt || more[c].subtitle || '')}</p><button type="button" class="b-btn" data-read="${c + F}">Read article</button>`; void cap.offsetWidth; cap.classList.add('is-in');
  }
  function glide() {
    if (still) { pos = aim; return draw(); } if (raf) return; let last = null; const W = 8.2;
    const f = now => {
      const dt = last === null ? .016 : Math.min(.034, (now - last) / 1000); last = now;
      for (let n = 0; n < 4; n++) { vel += (W * W * (aim - pos) - 2 * W * vel) * dt / 4; pos += vel * dt / 4; }
      if (Math.abs(aim - pos) < .0006 && Math.abs(vel) < .004) { pos = aim = loop ? mod(aim, M) : aim; vel = 0; raf = 0; return draw(); }
      draw(); raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  }
  const fit = n => loop ? n : Math.max(0, Math.min(M - 1, n)), hold = () => { cancelAnimationFrame(raf); raf = 0; };
  function pick(i, now) { const c = Math.round(aim); let d = loop ? mod(i - c, M) : i - c; if (loop && d > M / 2) d -= M; aim = c + d; if (now) { hold(); pos = aim; vel = 0; draw(); } else { draw(); glide(); } }
  if (M) {
    draw(); let g = null, sum = 0, did = false, tm;
    shelf.addEventListener('dragstart', e => e.preventDefault());
    shelf.addEventListener('pointerdown', e => { if (!e.button && !row() && M > 1) g = { x: e.clientX, y: e.clientY, p: pos, t: e.timeStamp, lx: e.clientX, v: 0, on: false }; });
    addEventListener('pointermove', e => {
      if (!g) return; const dx = e.clientX - g.x;
      if (!g.on) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.on = true; g.x = e.clientX; g.p = pos; hold(); shelf.classList.add('is-drag'); shelf.dataset.sw = 1; }
      const u = mags[0].offsetWidth * .95, dt = Math.max(1, e.timeStamp - g.t); g.v = .7 * (-(e.clientX - g.lx) / u / dt * 1000) + .3 * g.v; g.t = e.timeStamp; g.lx = e.clientX;
      const q = g.p - (e.clientX - g.x) / u, m = fit(q); pos = aim = m + (q - m) * .3; draw();
    });
    const end = e => {
      if (!g) return; const s = g; g = null; if (!s.on) return; shelf.classList.remove('is-drag'); setTimeout(() => delete shelf.dataset.sw, 60);
      vel = e.timeStamp - s.t > 90 ? 0 : Math.max(-7, Math.min(7, s.v)); const b = Math.round(s.p); aim = Math.round(pos + vel * .16); if (aim === b && Math.abs(pos - b) > .14) aim = b + Math.sign(pos - b); aim = fit(aim); draw(); glide();
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    shelf.addEventListener('wheel', e => {
      if (row() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); clearTimeout(tm); tm = setTimeout(() => { sum = 0; did = false; }, 140); if (did) return;
      sum += e.deltaX; if (Math.abs(sum) > 40) { did = true; aim = fit(Math.round(aim) + Math.sign(sum)); draw(); glide(); }
    }, { passive: false });
  }

  /* ---------- reader ---------- */
  const rd = document.createElement('dialog'); rd.className = 'wb b-rd'; rd.setAttribute('aria-label', 'Article');
  rd.innerHTML = `<div class="b-veil" data-close></div><i class="b-pg"></i><button type="button" class="b-cl b-shr" data-menu aria-label="Share this article">${svg('share')}</button><div class="b-shm" hidden></div><a class="b-pln" href="#">Read as a normal page</a><button type="button" class="b-cl" data-close aria-label="Close the book">${svg('x')}</button><button type="button" class="b-tn is-prev" data-turn="-1" aria-label="Previous page">${svg('arrow')}</button><button type="button" class="b-tn is-next" data-turn="1" aria-label="Next page">${svg('arrow')}</button><div></div>`;
  document.body.append(rd);
  const bw = rd.lastChild, prev = $('.b-tn.is-prev', rd), next = $('.b-tn.is-next', rd), kept = {}; let R = null, busy = false, mv = null;
  function size() { const W = innerWidth, H = innerHeight, two = wide(), h = two ? Math.min(H - 76, 780) : H - 150, w = Math.min(h / 1.34, two ? (W - 190) / 2 : W - 28); return { two, w, h: w * 1.34, fs: two ? Math.max(15, Math.min(17, w * .0365)) : 16 }; }
  /* cut a paragraph after k words, keeping its links and emphasis */
  function cut(el, k) {
    const w = document.createTreeWalker(el, 4), r = document.createRange(); let t, n = 0;
    while ((t = w.nextNode())) for (const m of t.data.matchAll(/\S+\s*/g)) if (++n === k) {
      const at = m.index + m[0].length, a = el.cloneNode(false), b = el.cloneNode(false);
      r.setStart(el, 0); r.setEnd(t, at); a.append(r.cloneContents()); r.selectNodeContents(el); r.setStart(t, at); b.append(r.cloneContents());
      a.classList.add('is-cut'); b.classList.remove('b-drop'); return [a, b];
    }
  }
  function flow(list, p) {
    const out = [], q = list.map(e => e.cloneNode(true)), over = () => p.scrollHeight > p.clientHeight + 1, flush = () => { out.push(p.innerHTML); p.innerHTML = ''; };
    p.innerHTML = '';
    while (q.length) {
      const el = q.shift(); p.append(el); if (!over()) continue; el.remove();
      const n = el.tagName === 'P' ? el.textContent.trim().split(/\s+/).length : 0; let lo = 0, hi = n - 6;
      while (lo < hi) { const m = (lo + hi + 1) >> 1, c = cut(el, m); p.append(c[0]); if (over()) hi = m - 1; else lo = m; c[0].remove(); }
      if (lo > 11) { const c = cut(el, lo); p.append(c[0]); q.unshift(c[1]); flush(); }
      else if (!p.children.length) { p.append(el); flush(); }
      else { const l = p.lastElementChild; q.unshift(el); if (/^H\d$/.test(l.tagName) && p.children.length > 1) { l.remove(); q.unshift(l); } flush(); }
    }
    if (p.children.length) flush(); return out;
  }
  /* The article as pages. A line set in bold on its own gets a page to itself, with the short words that lead into it and
     follow it. An open book needs an odd number of pages: the type size gives way by a hair to reach it. */
  function pages(i, s) {
    const key = [i, s.w, s.h] + ''; if (kept[key]) return kept[key];
    const m = document.createElement('div'); m.className = 'wb b-bk b-measure'; m.style.setProperty('--w', s.w + 'px'); m.innerHTML = '<div class="b-fc b-pap b-txp"></div>'; document.body.append(m);
    const d = document.createElement('div'); d.innerHTML = md(arts[i].content); const el = [...d.children], p = m.firstChild, T = l => flow(l, p).map(h => ({ c: 'b-txp', h })); if (el[0] && el[0].tagName === 'P') el[0].classList.add('b-drop');
    const b = el.findIndex(e => e.tagName === 'P' && e.children.length === 1 && e.firstElementChild.tagName === 'STRONG' && e.textContent === e.firstElementChild.textContent && e.textContent.length < 180);
    const near = (e, n) => e && e.tagName === 'P' && e.textContent.length < n, from = b > 1 && near(el[b - 1], 160) && /:\s*$/.test(el[b - 1].textContent) ? b - 1 : b, to = b === el.length - 2 && near(el[b + 1], 160) ? b + 1 : b;
    let out, last;
    for (const fs of s.two ? [s.fs, s.fs - .5, s.fs - 1, s.fs + .5, s.fs - 1.5] : [s.fs]) {
      m.style.setProperty('--fs', fs + 'px');
      const quote = b > 0 && { c: 'b-qt', h: el.slice(from, to + 1).map(e => e === el[b] ? `<p class="b-big">${esc(e.textContent)}</p>` : e.outerHTML).join('') };
      const q = quote ? [...T(el.slice(0, from)), quote, ...T(el.slice(to + 1))] : T(el); q.fs = fs; last = last || q;
      if (!s.two || q.length % 2) { out = q; break; }
    }
    if (!out) { out = [...last, { c: 'b-mk', h: `<img src="${esc(src('assets/img/logo-mark.png'))}" alt="">` }]; out.fs = last.fs; }
    m.remove(); return (kept[key] = out);
  }
  function build(i) {
    const a = arts[i], s = size(), { two, w, h } = s, pg = pages(i, s), n = arts[(i + 1) % arts.length];
    const all = [{ c: 'b-tpg', h: title(a, 'h3', i) }, { c: '', h: img(a, 'b-im') }, ...pg.map(p => ({ ...p })),
      { c: 'b-end', h: `<h4>That’s the last page.</h4>${n !== a ? `<p>Next: ${esc(n.title)}</p><button type="button" class="b-btn b-dk" data-nextbook>Open the next one</button>` : ''}<button type="button" class="b-ln" data-close>Close the book</button>` }];
    all.forEach((p, k) => { if (p.c === 'b-txp') p.h += `<span class="b-no">${k + 1}</span>`; });
    const face = (p, c) => `<div class="b-fc b-pap ${c} ${p.c}">${p.h}${shade}</div>`, blank = `<div class="b-fc b-pap b-back b-L">${shade}</div>`, cv1 = `<div class="b-fc b-cov">${cover(a)}${shade}</div>`, lvs = [];
    if (two) { lvs.push(cv1 + face(all[0], 'b-back b-L')); for (let k = 1; k < all.length - 1; k += 2) lvs.push(face(all[k], 'b-R') + face(all[k + 1], 'b-back b-L')); }
    else { lvs.push(cv1 + blank); for (let k = 0; k < all.length - 1; k++) lvs.push(face(all[k], 'b-R') + blank); }
    bw.innerHTML = `<div class="b-bk" style="--w:${w}px;--fs:${pg.fs}px;--top:${Math.max(two ? 0 : 62, (innerHeight - h) / 2 - (two ? 0 : 8))}px"><div class="b-lsh"></div><div class="b-bkb"></div>${face(all[all.length - 1], 'b-R')}${lvs.map(l => `<div class="b-leaf">${l}</div>`).join('')}</div>`;
    $('.b-pln', rd).href = href('article', a.slug); rd.setAttribute('aria-label', a.title);
    const lv = $$('.b-leaf', bw), el = bw.firstChild; return { i, two, w, k: 0, el, lv, bd: binding(lv, !two), ls: $('.b-lsh', el), base: $(':scope>.b-fc', el) };
  }
  function live() { R.lv.forEach((l, j) => { l.children[0].inert = j !== R.k; l.children[1].inert = !(R.two && j === R.k - 1); }); R.base.inert = R.k !== R.lv.length; $('.b-pg', rd).style.transform = `scaleX(${Math.max(0, R.k - 1) / Math.max(1, R.lv.length - 1)})`; $('.b-shm', rd).hidden = true; prev.disabled = R.k <= 1; next.disabled = R.k >= R.lv.length; }
  const at = p => { R.at = p; R.el.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${p.s})`; R.ls.style.opacity = p.o; };
  const home = k => ({ x: R.two && k ? 0 : -R.w / 2, y: 0, s: 1, o: R.two && k ? 1 : 0 });
  function move(b, ms, delay) { if (mv) mv.stop(); const a = R.at, r = R; return (mv = run(ms, FLY, v => { if (R !== r) return; const q = {}; for (const k in b) q[k] = a[k] + (b[k] - a[k]) * v; at(q); }, delay)); }
  function spot() { const s = seen(`[data-book="${R.i}"]`); if (!s) return null; const r = s.getBoundingClientRect(), sp = s.classList.contains('b-spread'), w = sp ? s.offsetWidth / 2 : s.offsetWidth; return { s, sp, x: r.left + (sp ? r.width / 2 : 0) - innerWidth / 2, y: r.top - R.el.offsetTop, k: w / R.w }; }
  const lift = f => ({ x: f.x, y: f.y, s: f.k, o: f.sp ? 1 : 0 }), face0 = (i, now) => i < F ? fgo(i, now) : pick(i - F, now);
  /* open: the book grows out of its place and is already opening on the way */
  async function openBook(i, swap) {
    if (busy) return; busy = true; unfold();
    const u = '#read=' + arts[i].slug; if (swap) history.replaceState({ book: 1 }, '', u); else history.pushState({ book: 1 }, '', u);
    if (!rd.open) rd.showModal(); R = build(i);
    const f = spot(), sp = !!(f && f.sp), lid = f && $('.b-lid', f.s); R.k = sp ? 1 : 0; R.bd.put(R.k);
    if (lid) { const m = getComputedStyle(lid).transform.match(/matrix3d\(([^,]+)/); if (m) R.bd.set(0, Math.acos(Math.min(1, +m[1])) * 180 / Math.PI); }
    at(f ? lift(f) : home(R.k));
    await Promise.race([Promise.all($$('img', bw).map(m => m.decode().catch(() => {}))), wait(140)]);
    if (f) f.s.classList.add('is-away'); rd.classList.add('is-in'); R.k++; live();
    await Promise.all([move(home(R.k), 950), R.bd.to(R.k, 1050, sp ? 330 : 170)]); busy = false; next.focus({ preventScroll: true });
    if (!(history.state && history.state.book)) closeBook();
  }
  function turn(d) { if (!R || busy) return; const k = Math.max(1, Math.min(R.lv.length, R.k + d)); if (k !== R.k) { R.k = k; live(); R.bd.to(k, 900, 0, 0); } }
  /* close: the same way back, the pages folding while the book travels home */
  async function closeBook(then) {
    if (busy || !R) return; busy = true; const i = R.i; face0(i, true); let f = spot();
    if (f) { const b = f.s.getBoundingClientRect(); if (b.bottom < 120 || b.top > innerHeight - 80) { f.s.scrollIntoView({ block: 'center', behavior: 'instant' }); f = spot(); } }
    rd.classList.remove('is-in'); await Promise.all([move(f ? lift(f) : home(0), 950, 90), R.bd.to(f && f.sp ? 1 : 0, 820, 0, 0)]);
    $$('.is-away').forEach(e => e.classList.remove('is-away')); rd.close(); bw.innerHTML = ''; R = null; busy = false;
    if (then) return then(); const b = $$(`[data-read="${i}"]`).find(e => e.offsetParent && !e.closest('[inert]')); if (b) b.focus({ preventScroll: true });
  }
  /* The browser's Back button closes the book, so closing goes through it */
  const shut = () => { if (!busy && R) { if (history.state && history.state.book) history.back(); else closeBook(); } };
  const linked = () => { const m = location.hash.match(/^#read=([a-z0-9-]+)$/); return m ? arts.findIndex(a => a.slug === m[1]) : -1; };
  const visit = (i, ms) => { face0(i, true); (i < F ? fe : shelf).scrollIntoView({ block: 'center', behavior: 'instant' }); setTimeout(() => openBook(i, ms === 0), ms); };
  addEventListener('popstate', () => { const i = linked(); if (R) { if (i < 0) closeBook(); } else if (i >= 0) visit(i, 0); });
  rd.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  rd.addEventListener('wheel', e => e.preventDefault(), { passive: false }); rd.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  swipe(bw, turn);
  addEventListener('keydown', e => { if (rd.open && /^Arrow(Left|Right)$/.test(e.key)) turn(e.key === 'ArrowRight' ? 1 : -1); });
  const idle = window.requestIdleCallback || (f => setTimeout(f, 60)), ready = () => arts.slice(0, 6).forEach((a, i) => idle(() => pages(i, size())));
  let rw = innerWidth;
  addEventListener('resize', () => { if (M) draw(); if (innerWidth === rw) return; rw = innerWidth; if (R && !busy) { const k = R.k, end = k === R.lv.length; R = build(R.i); R.k = end ? R.lv.length : Math.min(R.lv.length, k); R.bd.put(R.k); at(home(R.k)); live(); } else if (!R) ready(); });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-sw]')) return;
    const off = e.target.closest('.b-shelf .is-off'); if (off) return pick(mags.indexOf(off));
    const b = e.target.closest('.wb button,.b-veil');
    if (!b) { if (R && !e.target.closest('a') && e.target.closest('.b-rd .b-fc')) turn(e.clientX < innerWidth * (R.two ? .5 : .28) ? -1 : 1); return; }
    const d = b.dataset;
    if ('menu' in d) wr.menu($('.b-shm', rd), x.url('article', arts[R.i].slug), arts[R.i].title); else if (d.read) openBook(+d.read); else if ('close' in d) shut(); else if (d.turn) turn(+d.turn); else if (d.ft) fgo(fk + +d.ft); else if (d.fg) fgo(+d.fg); else if (d.pk) pick(+d.pk);
    else if ('nextbook' in d) { const i = (R.i + 1) % arts.length; closeBook(() => { face0(i, true); (i < F ? fe : shelf).scrollIntoView({ block: 'center', behavior: 'instant' }); setTimeout(() => openBook(i, true), still ? 0 : 260); }); }
  });
  document.fonts.ready.then(() => {
    ready(); const i = linked(); if (i < 0) return;
    history.replaceState(null, '', location.pathname + location.search); visit(i, 300);
  });
};
