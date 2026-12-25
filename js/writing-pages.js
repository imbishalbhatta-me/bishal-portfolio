/* ==========================================================================
   Bishal Bhatta — the Writing section: what its pages share
   window.BB_WR(x) returns the book covers, the share menu, the replies and
   the conversation panel, and draws the Notes page and an article page.
   js/writing.js loads the content and calls it; js/writing-books.js (the
   Writing page) uses the same tools. Styles: css/writing-books.css (b-…)
   and css/writing-pages.css (k- conversation, n- notes, r- article).
   ========================================================================== */
window.BB_WR = x => {
  'use strict';
  const { esc, md, src, href, Source, backend } = x;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, wide = () => innerWidth > 899;
  const ic = { arrow: 'M4 12h15M13 6l6 6-6 6', heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z', talk: 'M4 5h16v11H10l-4 4v-4H4z', x: 'M6 6l12 12M18 6 6 18', share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6' };
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[n]}"/></svg>`;
  const say = t => { if (backend) backend.say(t); };

  /* ---------- books ---------- */
  const img = (a, c) => a.cover_image && a.cover_image.src ? `<img class="${c}" src="${esc(src(a.cover_image.src))}" alt="" decoding="sync" onerror="this.remove()">` : '';
  const cat = a => esc(a.category || 'Writing');
  const mark = c => `<img class="${c}" src="${esc(src('assets/img/logo-mark.png'))}" alt="">`;
  /* the title in the site's own voice: its first words bold, the rest thin */
  function titled(t) { const w = t.split(' '); let k = 1; while (k < w.length - 1 && w.slice(0, k).join(' ').length < 11) k++; return `<b>${esc(w.slice(0, k).join(' '))}</b> ${esc(w.slice(k).join(' '))}`; }
  /* a book cover is small, so the site's own covers have a light copy in /small/; without one, the full picture is shown */
  const small = a => { const s = a.cover_image && a.cover_image.src, l = s && s.replace(/(assets\/img\/writing\/)([\w-]+\.webp)/, '$1small/$2'); return !s || l === s ? img(a, 'b-im') : `<img class="b-im" src="${esc(src(l))}" data-full="${esc(src(s))}" alt="" decoding="sync" onerror="const f = this.dataset.full; if (f) { this.dataset.full = ''; this.src = f; } else this.remove()">`; };
  const cover = a => `<div class="b-ph">${small(a)}</div>${mark('b-lg')}<span class="b-tp">${cat(a)}</span><h3 class="${a.title.length > 64 ? 'is-longer' : a.title.length > 42 ? 'is-long' : ''}">${titled(a.title)}</h3>`;
  function first(a) { const d = document.createElement('div'); d.innerHTML = md(a.content); return `<div class="b-in" aria-hidden="true">${[...d.children].filter(e => e.tagName === 'P').slice(0, 5).map(e => `<p>${esc(e.textContent)}</p>`).join('')}</div><span class="b-kr" aria-hidden="true">Keep reading</span>`; }
  /* a closed book: pages, the jacket that opens on the first lines, and what a click does (hit) */
  const book = (a, hit) => `<div class="b-edge">${first(a)}</div><div class="b-lid"><div class="b-fc b-cov">${cover(a)}</div><div class="b-fc b-pap b-back b-L">${mark('')}</div></div>${hit}`;

  /* ---------- share menu ---------- */
  function copy(url) {
    const old = () => { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; ($('dialog[open]') || document.body).append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok; };
    return navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(url).then(() => true, old) : Promise.resolve(old());
  }
  function menu(box, url, title) {
    if (!box.hidden) { box.hidden = true; return; }
    const u = encodeURIComponent(url), t = encodeURIComponent(title);
    box.innerHTML = `<div class="k-sh"><button type="button">Copy link</button><a href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener">WhatsApp</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a></div>`;
    const b = $('button', box); b.addEventListener('click', () => copy(url).then(ok => { b.textContent = ok ? 'Link copied' : 'Couldn’t copy the link'; }));
    box.hidden = false;
  }
  document.addEventListener('click', e => { $$('.b-shm:not([hidden])').forEach(m => { if (!m.contains(e.target) && !e.target.closest('[data-menu]')) m.hidden = true; }); });

  /* ---------- notes ---------- */
  const day = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  function head(n) {
    const pic = n.author_image || (x.isOwn(n) ? x.avatar : null), web = /^https?:\/\//i.test(n.source_url || '');
    const from = n.source ? ` · ${web ? `<a href="${esc(n.source_url)}" target="_blank" rel="noopener">${esc(n.source)}</a>` : esc(n.source)}` : '';
    return `<header class="b-hd">${pic ? `<img src="${esc(src(pic))}" alt="">` : ''}<span><b>${esc(x.authorOf(n))}</b><small>${esc(n.category || day(n.published_at))}${from}</small></span></header>`;
  }
  const likeBtn = n => `<button type="button" data-like="${esc(n.id)}" aria-pressed="false">${svg('heart')}<span class="b-off">Like</span><span class="b-on">Liked</span><b data-like-count hidden>0</b></button>`;
  const replyBtn = () => `<button type="button" data-b="reply">${svg('talk')}Reply<b data-comment-count hidden>0</b></button>`;
  /* the newest replies of a note, kept until something is posted */
  const kept = {};
  const latest = id => kept[id] || (kept[id] = backend && backend.replies ? backend.replies(id).catch(() => { delete kept[id]; return []; }) : Promise.resolve([]));
  const forget = id => { delete kept[id]; };
  const face = r => r.profile_image ? `<i><img src="${esc(r.profile_image)}" alt="" referrerpolicy="no-referrer"></i>` : `<i>${esc((r.display_name || 'R')[0])}</i>`;
  const reply = r => `<li>${face(r)}<b>${esc(r.display_name || 'Reader')}</b><span>${esc(r.content)}</span></li>`;
  const many = k => k === 1 ? '1 reply' : k + ' replies';

  /* the whole conversation: beside the page on a computer, from the bottom on a phone */
  let panel;
  function openTalk(n) {
    if (!backend) return;
    if (!panel) {
      panel = document.createElement('dialog'); panel.className = 'wb k-p'; panel.setAttribute('aria-labelledby', 'k-title');
      panel.innerHTML = `<div class="k-h"><h2 id="k-title"></h2><button type="button" class="k-x" aria-label="Close">${svg('x')}</button></div><div class="k-s"></div>`; document.body.append(panel);
      const shut = () => { if (!panel.classList.contains('is-in')) return; panel.classList.remove('is-in'); setTimeout(() => { panel.close(); panel.dispatchEvent(new Event('done')); }, still ? 0 : 380); };
      $('.k-x', panel).addEventListener('click', shut); panel.addEventListener('cancel', e => { e.preventDefault(); shut(); });
      panel.addEventListener('click', e => { if (e.target !== panel) return; const r = panel.getBoundingClientRect(); if (e.clientX < r.left || e.clientY < r.top) shut(); });
    }
    $('h2', panel).textContent = n.title || 'The conversation';
    const box = document.createElement('div'); $('.k-s', panel).replaceChildren(box); backend.mountDiscussion(box, n);
    panel.onDone && panel.removeEventListener('done', panel.onDone);
    panel.onDone = () => { forget(n.id); if (x.talked) x.talked(n, $$('.cmt:not(.cmt--hidden)', box).length); }; panel.addEventListener('done', panel.onDone);
    panel.showModal(); requestAnimationFrame(() => panel.classList.add('is-in'));
  }
  /* a reply typed on the page itself. The words survive signing in with Google. */
  const KEY = 'bb-reply';
  function post(n, box, btn) {
    const text = box.value.trim(); if (!text) { box.focus(); return Promise.resolve(false); }
    if (!backend.signedIn()) { try { sessionStorage.setItem(KEY, JSON.stringify({ id: n.id, text })); } catch (e) {} backend.askToSignIn('Sign in to post your reply. Your words stay here while you do.'); return Promise.resolve(false); }
    btn.disabled = true;
    return backend.reply(n.id, text).then(() => { box.value = ''; box.blur(); try { sessionStorage.removeItem(KEY); } catch (e) {} forget(n.id); say('Your reply is posted.'); return true; }, e => { say(e.message); return false; }).then(ok => { btn.disabled = false; return ok; });
  }
  const draft = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } };

  /* ---------- the Notes page (also a note's own address: ?n=slug) ----------
     Every note lies on the desk as a sticky note, the same as on the Writing page. A click picks one up: it grows out of
     its place and can be liked, answered and shared. The arrow, a swipe or the arrow keys bring the next one. */
  function notesPage(root, slug) {
    const side = $('.n-side', root), tone = i => 't' + i % 3; let list = [], total = 0, at = -1, tiles = [], leaving = false, busy = false, late = false;
    const name = n => n.title || String(n.content).trim().split('\n')[0].slice(0, 70);
    const figure = n => n.image && n.image.src ? `<img class="n-im" src="${esc(src(n.image.src))}" alt="${esc(n.image.alt || '')}">` : '';
    /* Bishal's own notes carry his handwritten B; a quotation carries the name of the person */
    const from = n => n.source ? ' · ' + (/^https?:\/\//i.test(n.source_url || '') ? `<a href="${esc(n.source_url)}" target="_blank" rel="noopener">${esc(n.source)}</a>` : esc(n.source)) : '';
    const top = n => `<header class="d-hd"><span>${x.isOwn(n) ? '' : `<b>${esc(x.authorOf(n))}</b> · `}${esc(n.category || day(n.published_at))}${from(n)}</span>${x.isOwn(n) ? `<img src="${esc(src('assets/img/signature-b.png'))}" alt="">` : ''}</header>`;
    const send = n => `<button type="button" data-share="${esc(x.url('note', n.slug))}" data-share-title="${esc(n.title || 'A note by Bishal Bhatta')}">${svg('share')}<span>Share</span></button>`;
    const foot = n => `<footer class="b-ft">${backend ? likeBtn(n) + replyBtn() : ''}${send(n)}${list.length > 1 ? `<button type="button" class="b-nx" data-next aria-label="Next note">${svg('arrow')}</button>` : ''}</footer>`;
    const card = (n, i) => `<article class="d-note ${tone(i)}${n.title ? '' : ' b-plain'}" data-s="f" data-note="${esc(n.id)}"><div class="d-full">${top(n)}<div class="b-say" tabindex="-1">${n.title ? `<h2 id="n-name">${esc(n.title)}</h2>` : ''}${x.paras(n.content)}${figure(n)}</div>${foot(n)}</div></article>`;
    function draw() {
      side.innerHTML = `<div class="d-grid">${list.map((n, i) => `<button type="button" class="d-tile ${tone(i)}" data-pick="${i}" style="--i:${Math.min(i, 14)}"><b>${esc(name(n))}</b><span>${esc(String(n.content).trim())}</span></button>`).join('')}</div>${list.length < total ? '<button type="button" class="b-btn n-old" data-older>Older notes</button>' : ''}`;
      tiles = $$('.d-tile', side);
    }

    /* ---------- the note in the hand ---------- */
    const up = document.createElement('dialog'); up.className = 'wb n-up'; up.setAttribute('aria-label', 'Note');
    up.innerHTML = `<button type="button" class="d-x" data-shut aria-label="Back to all notes">${svg('x')}</button><div class="n-lay"><div class="n-pad"></div>${backend ? `<div class="n-say"><form class="b-reply"><label for="n-text">What’s your take?</label><div class="b-box"><textarea id="n-text" maxlength="1000" placeholder="Reply to this note"></textarea><button class="b-send" aria-label="Send your reply">${svg('arrow')}</button></div></form><div class="k-talk"></div></div>` : ''}</div>`;
    document.body.append(up);
    const pad = $('.n-pad', up), box = $('#n-text', up), talk = $('.k-talk', up), EASE = 'cubic-bezier(.3,.1,.2,1)';
    const now = () => $('.d-note:not(.is-out)', pad);
    /* counts come from the database; a zero is simply not shown */
    const count = () => $$('[data-like-count],[data-comment-count]', pad).forEach(b => { const none = !+b.textContent; if (b.hidden !== none) b.hidden = none; });
    new MutationObserver(count).observe(pad, { subtree: true, childList: true, characterData: true });
    function people() {
      const n = list[at]; if (!n || !backend) return; const empty = '<p class="k-no">No replies yet. Yours could be the first.</p>'; talk.innerHTML = '<p class="k-no">&nbsp;</p>';
      latest(n.id).then(r => { if (n === list[at]) talk.innerHTML = r.length ? `<ul class="k-l">${r.slice(0, 2).map(reply).join('')}</ul><button type="button" class="k-all" data-talk>See the conversation</button>` : empty; });
    }
    const url = i => { const h = '#read=' + encodeURIComponent(list[i].slug); return location.pathname + location.search + h; };
    function put(i) { at = i; const old = now(); pad.insertAdjacentHTML('afterbegin', card(list[i], i)); pad.style.setProperty('--next', `var(--t${(i + 1) % list.length % 3})`); const c = pad.firstElementChild; x.engage(pad); count(); people(); return [c, old]; }
    /* from its place on the desk to the hand, or back */
    function fly(c, back) {
      const t = tiles[at], r = t && t.getBoundingClientRect(), b = c.getBoundingClientRect(), seen = r && r.bottom > 0 && r.top < innerHeight; if (still) return Promise.resolve();
      const a = { transform: seen ? `translate(${r.left + r.width / 2 - b.left - b.width / 2}px,${r.top + r.height / 2 - b.top - b.height / 2}px) scale(${r.width / b.width},${r.height / b.height})` : 'translateY(40px)', opacity: seen ? 1 : 0 }, z = { transform: 'none', opacity: 1 };
      $('.d-full', c).animate(back ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: back ? 180 : 560, fill: 'both' });
      return c.animate(back ? [z, a] : [a, z], { duration: back ? 420 : 560, easing: EASE, fill: back ? 'forwards' : 'none' }).finished.catch(() => {});
    }
    const hide = i => tiles.forEach((t, k) => t.classList.toggle('is-up', k === i));
    function open(i, quiet) {
      if (busy || up.open) return; busy = true; late = false; if (!quiet) history.pushState({ note: 1 }, '', url(i));
      pad.innerHTML = ''; up.showModal(); document.documentElement.classList.add('d-lock'); const [c] = put(i); hide(i); requestAnimationFrame(() => up.classList.add('is-in'));
      fly(c).then(() => { busy = false; pad.classList.add('is-set'); $('.b-say', c).focus({ preventScroll: true }); if (late) close(); });
    }
    function close() {
      if (busy) { late = true; return; } if (!up.open) return; busy = true; const c = now(), i = at; pad.classList.remove('is-set'); up.classList.remove('is-in');
      fly(c, true).then(() => { hide(-1); up.close(); pad.innerHTML = ''; document.documentElement.classList.remove('d-lock'); busy = false; at = -1; if (tiles[i]) tiles[i].focus({ preventScroll: true }); });
    }
    /* the browser's Back button puts the note down, so closing goes through it */
    const shut = () => { if (leaving) return; if (history.state && history.state.note) { leaving = true; history.back(); } else close(); };
    addEventListener('popstate', () => { leaving = false; const i = linked(); if (i < 0) close(); else if (!up.open) open(i, true); });
    const linked = () => { const m = location.hash.match(/^#read=([^&]+)$/); return m ? list.findIndex(n => n.slug === decodeURIComponent(m[1])) : -1; };
    /* the note in the hand peels away and the next one lies under it; going back, the last one returns */
    function turn(d, dx) {
      if (busy || list.length < 2) return; const i = (at + d + list.length) % list.length, [c, old] = put(i); hide(i);
      if (history.state && history.state.note) history.replaceState({ note: 1 }, '', url(i));
      $$('.d-note.is-out', pad).forEach(e => e.remove()); old.inert = true;
      if (still) return old.remove();
      if (dx) { old.style.setProperty('--fx', dx + 'px'); old.style.setProperty('--fr', dx * .035 + 'deg'); old.style.setProperty('--to', Math.sign(dx)); } else old.style.setProperty('--to', -d);
      old.style.transform = ''; old.classList.add('is-out'); setTimeout(() => old.remove(), 560);
    }
    up.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    let g = null; pad.addEventListener('dragstart', e => e.preventDefault());
    pad.addEventListener('pointerdown', e => { if (!e.button && list.length > 1 && !busy && !e.target.closest('button,a') && (e.pointerType !== 'mouse' || !e.target.closest('p,h2'))) g = { x: e.clientX, y: e.clientY, c: now(), on: false }; });
    addEventListener('pointermove', e => {
      if (!g) return; const dx = e.clientX - g.x;
      if (!g.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.on = true; g.c.classList.add('is-held'); }
      g.c.style.transform = `translate3d(${dx}px,${-Math.abs(dx) * .05}px,0) rotate(${dx * .035}deg)`;
    });
    const drop = e => { if (!g) return; const s = g; g = null; if (!s.on) return; const dx = e.type === 'pointercancel' ? 0 : e.clientX - s.x; s.c.classList.remove('is-held'); if (Math.abs(dx) > 48) turn(1, dx); else s.c.style.transform = ''; };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    up.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key) && !e.target.closest('textarea')) { e.preventDefault(); turn(e.key === 'ArrowRight' ? 1 : -1); $('.b-nx', now()).focus({ preventScroll: true }); } });
    up.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === up || e.target.classList.contains('n-lay')) shut(); return; }
      if ('shut' in b.dataset) shut(); else if ('next' in b.dataset) { turn(1); $('.b-nx', now()).focus({ preventScroll: true }); }
      else if ('talk' in b.dataset) openTalk(list[at]); else if (b.dataset.b === 'reply') { if (wide() && box) box.focus(); else openTalk(list[at]); }
    });
    if (backend) $('form', up).addEventListener('submit', e => { e.preventDefault(); const n = list[at]; post(n, box, $('.b-send', up)).then(ok => { if (!ok) return; const c = $('[data-comment-count]', now()); if (c && n === list[at]) c.textContent = +c.textContent + 1; if (n === list[at]) people(); }); });
    x.talked = (n, k) => { if (n !== list[at]) return; const c = $('[data-comment-count]', now()); if (c) c.textContent = k; people(); };

    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pick) open(+b.dataset.pick);
      else if ('older' in b.dataset) { b.disabled = true; Source.notes({ q: '', limit: 60, offset: list.length }).then(r => { list = list.concat(r.rows.filter(n => !list.some(o => o.id === n.id))); total = r.rows.length ? r.total : list.length; draw(); }, () => { b.disabled = false; say('More notes couldn’t load. Please try again.'); }); }
    });
    const note = t => { side.innerHTML = `<p class="n-no">${t}</p>`; };
    Promise.all([Source.notes({ q: '', limit: 60, offset: 0 }), slug ? Source.note(slug).catch(() => null) : null]).then(([r, one]) => {
      list = r.rows; total = r.total;
      if (one && (one.status !== 'published' || !one.content)) one = null;
      if (one) { const k = list.findIndex(n => n.id === one.id || n.slug === one.slug); if (k < 0) { list.unshift(one); total++; } else list[k] = one; }
      root.removeAttribute('aria-busy'); if (!list.length) return note('Small thoughts will start appearing here soon.');
      const d = draft(), k = one ? list.indexOf(one) : d ? list.findIndex(n => n.id === d.id) : linked(); draw(); requestAnimationFrame(() => root.classList.add('is-in'));
      if (one && x.meta) x.meta(one); else if (slug) say('That note isn’t available any more. Here are the others.');
      if (k < 0) return; open(k, true);
      if (d && d.id === list[k].id && backend && box) { box.value = d.text; if (backend.signedIn()) say('You’re signed in. Send your reply when you’re ready.'); }
      if (location.hash === '#discussion') openTalk(list[k]);
    }, () => { root.removeAttribute('aria-busy'); note('The notes couldn’t load just now. Please refresh in a moment.'); });
  }

  /* ---------- an article as a page ----------
     The book lies open on the desk at its first two pages; under it the whole text runs on long sheets of the same paper. */
  function articlePage(el, a, others) {
    const d = document.createElement('div'); d.innerHTML = md(a.content); const all = [...d.children], url = x.url('article', a.slug);
    const f = all[0]; if (f && f.tagName === 'P') f.classList.add(f.textContent.length > 130 ? 'r-cap' : 'r-first');
    /* a line set in bold on its own becomes the big line of the page */
    const q = all.findIndex(e => e.tagName === 'P' && e.children.length === 1 && e.firstElementChild.tagName === 'STRONG' && e.textContent === e.firstElementChild.textContent && e.textContent.length < 180);
    const sub = a.subtitle || (a.excerpt && !(f && f.textContent.startsWith(a.excerpt.replace(/…$/, ''))) ? a.excerpt : ''), pic = a.cover_image && a.cover_image.src;
    const text = l => l.map(e => e.outerHTML).join(''), sheet = (l, end) => l.length || end ? `<div class="p-sheet b-pap">${l.length ? `<div class="prose">${text(l)}</div>` : ''}${end || ''}</div>` : '';
    const words = h => `<span class="b-cat">${cat(a)}</span><${h}${a.title.length > 42 ? ' class="is-long"' : ''}>${esc(a.title)}</${h}>${sub ? `<p>${esc(sub)}</p>` : ''}`;
    const end = `<div class="p-end"><div><h2>What did it make you think?</h2><p>Your letter goes straight to Bishal.</p></div><div class="p-do"><a class="b-btn" href="${esc(href('contact'))}">Write to Bishal</a><button type="button" class="b-btn b-o" data-menu>Share</button><div class="b-shm" hidden></div></div></div>`;
    el.innerHTML = `<div class="wb p-desk"><div class="p-wood"></div>
      <header class="p-open container"><a class="p-back" href="${esc(href('writing'))}"><i>${svg('arrow')}</i>Writing</a>
        <div class="p-book"><div class="p-u"></div>
          <div class="p-l b-pap b-L">${words('h1')}<div class="p-m"><a class="b-btn" href="${esc(href('writing'))}#read=${esc(a.slug)}">Turn the pages</a><span>${esc(day(a.published_at))}<br>${x.minutes(a)} min read</span></div></div>
          <div class="p-r b-pap b-R">${pic ? `<img src="${esc(src(pic))}" alt="${esc(a.cover_image.alt || '')}">` : mark('p-mk')}</div>
          <div class="p-lid" aria-hidden="true"><div class="b-fc b-cov">${cover(a)}</div><div class="b-fc b-pap b-back b-L p-l">${words('h3')}</div></div></div></header>
      ${sheet(q < 0 ? all : all.slice(0, q), q < 0 ? end : '')}
      ${q < 0 ? '' : `<section class="p-q"><p>${all[q].textContent.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ')}</p></section>${sheet(all.slice(q + 1), end)}`}
      ${others.length ? `<section class="p-more container" aria-labelledby="p-more"><div class="p-mt"><h2 class="d-title" id="p-more">Keep reading.</h2><p class="b-lead">Open the next book.</p></div><div class="r-row">${others.slice(0, 2).map(b => `<article class="b-bk">${book(b, `<a class="b-hit" href="${esc(href('article', b.slug))}" aria-label="Read: ${esc(b.title)}"></a>`)}</article>`).join('')}</div></section>` : ''}</div>`;
    $('[data-menu]', el).addEventListener('click', () => menu($('.b-shm', el), url, a.title));
    /* the cover opens once, on a computer; then only the two flat pages are left, so the words stay sharp */
    const bk = $('.p-book', el), lid = $('.p-lid', el), flat = () => { lid.remove(); bk.classList.remove('is-shut', 'is-opening'); };
    if (still || !wide() || scrollY > 40) flat();
    else { bk.classList.add('is-shut'); const photo = $('.b-im', lid), root = document.documentElement.classList, go = () => root.contains('has-loader') && !root.contains('loader-done') ? setTimeout(go, 80) : setTimeout(() => { bk.classList.add('is-opening'); setTimeout(flat, 1250); }, 260); Promise.race([photo ? photo.decode().catch(() => {}) : 0, new Promise(r => setTimeout(r, 900))]).then(go); }
    const line = document.createElement('i'); line.className = 'r-line'; ($('#site-header') || document.body).append(line);
    const lit = $$('.p-q span', el), band = $('.p-q', el), art = $('.wb', el), more = $('.p-more', el);
    let asked = false;
    const move = () => {
      asked = false; const b = art.getBoundingClientRect(), end = more ? more.getBoundingClientRect().top - b.top : b.height;
      line.style.transform = `scaleX(${Math.min(1, Math.max(0, -b.top / Math.max(1, end - innerHeight)))})`;
      if (band) { const r = band.getBoundingClientRect(), t = (innerHeight * .82 - r.top) / (innerHeight * .28 + r.height * .5) * lit.length; lit.forEach((s, j) => s.classList.toggle('on', still || t > j)); }
    };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(move); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); move();
  }

  return { svg, cover, book, menu, head, likeBtn, replyBtn, latest, forget, face, reply, many, openTalk, post, draft, notesPage, articlePage };
};
