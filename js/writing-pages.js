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
  const cover = a => `<div class="b-ph">${img(a, 'b-im')}</div>${mark('b-lg')}<span class="b-tp">${cat(a)}</span><h3 class="${a.title.length > 64 ? 'is-longer' : a.title.length > 42 ? 'is-long' : ''}">${titled(a.title)}</h3>`;
  function first(a) { const d = document.createElement('div'); d.innerHTML = md(a.content); return `<div class="b-in" aria-hidden="true">${[...d.children].filter(e => e.tagName === 'P').slice(0, 5).map(e => `<p>${esc(e.textContent)}</p>`).join('')}</div><span class="b-kr" aria-hidden="true">Keep reading</span>`; }
  /* a closed book: pages, the jacket that opens on the first lines, and what a click does (hit) */
  const book = (a, hit) => `<div class="b-edge">${first(a)}</div><div class="b-lid"><div class="b-fc b-cov">${cover(a)}</div><div class="b-fc b-pap b-back b-L">${mark('')}</div></div>${hit}`;

  /* ---------- share menu ---------- */
  function copy(url) {
    const old = () => { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; ($('dialog[open]') || document.body).append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok; };
    return navigator.clipboard && isSecureContext ? navigator.clipboard.writeText(url).then(() => true, old) : Promise.resolve(old());
  }
  /* articles with a fixed page of their own (writing/article/<slug>/): sharing sites find the title and picture there */
  const OWN = ['where-you-start-shouldnt-decide-how-far-you-can-go', 'are-students-really-not-interested-in-learning', 'sometimes-you-just-have-to-start-building'];
  function menu(box, url, title) {
    if (!box.hidden) { box.hidden = true; return; }
    const own = OWN.find(s => url.endsWith('?a=' + s)); if (own) url = url.replace('?a=' + own, own + '/');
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
     Computers: the titles on the left, the open note stays beside them. Phones: the cards slide over each other. */
  function notesPage(root, slug) {
    const ix = $('.n-ix', root), side = $('.n-side', root), ink = i => i % 5 === 2 ? ' n-ink' : ''; let list = [], total = 0, at = 0, cards = [], rows = [], big = wide();
    const figure = n => n.image && n.image.src ? `<img class="n-im" src="${esc(src(n.image.src))}" alt="${esc(n.image.alt || '')}">` : '';
    const words = n => `<div class="b-say">${n.title ? `<h2>${esc(n.title)}</h2>` : ''}${x.paras(n.content)}${figure(n)}</div>`;
    const send = n => `<button type="button" data-share="${esc(x.url('note', n.slug))}" data-share-title="${esc(n.title || 'A note by Bishal Bhatta')}">${svg('share')}<span>Share</span></button>`;
    const foot = n => `<footer class="b-ft">${backend ? likeBtn(n) + replyBtn() : ''}${send(n)}</footer>`;
    const name = n => n.title || String(n.content).trim().split('\n')[0].slice(0, 70);
    function draw() {
      big = wide(); ix.innerHTML = big ? list.map((n, i) => `<button type="button" data-pick="${i}"><span>${esc(name(n))}</span><b aria-hidden="true">${esc(name(n))}</b></button>`).join('') : '';
      const older = list.length < total ? '<button type="button" class="b-btn n-old" data-older>Older notes</button>' : '';
      side.innerHTML = big
        ? `<div class="n-stk"><div class="b-stack"><i class="b-pl"></i><i class="b-pl"></i>${list.map((n, i) => `<article class="b-card${n.title ? '' : ' b-plain'}${ink(i)}" data-note="${esc(n.id)}">${head(n)}${words(n)}${foot(n)}</article>`).join('')}</div>
          ${backend ? `<div class="n-say"><form class="b-reply"><div class="b-box"><textarea id="n-text" maxlength="1000" aria-label="Your reply" placeholder="What’s your take?"></textarea><button class="b-send" aria-label="Send your reply">${svg('arrow')}</button></div></form><button type="button" class="n-who" data-talk hidden></button></div>` : ''}</div>`
        : list.map((n, i) => `<article class="n-m${n.title ? '' : ' b-plain'}${ink(i)}" data-note="${esc(n.id)}" style="--i:${Math.min(i, 9)}">${head(n)}${words(n)}<button type="button" class="n-last" data-talk hidden></button>${foot(n)}</article>`).join('');
      if (older) (big ? ix : side).insertAdjacentHTML('beforeend', older);
      cards = $$('article', side); rows = $$('[data-pick]', ix); if (big) pick(at, true); x.engage(side);
      if (!big && backend) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); people(cards.indexOf(e.target)); } }), { rootMargin: '300px' }); cards.forEach(c => io.observe(c)); }
    }
    /* who has replied: on a computer beside the reply box, on a phone the newest words on the card */
    function people(i) {
      const n = list[i]; if (!n || !backend) return;
      latest(n.id).then(r => {
        const b = big ? (i === at && $('.n-who', side)) : $('.n-last', cards[i]); if (!b) return; b.hidden = !r.length; if (!r.length) return;
        b.innerHTML = big ? r.slice(0, 2).map(face).join('') + '<span>See replies</span>' : `${face(r[0])}<span><b>${esc(r[0].display_name || 'Reader')}</b> ${esc(r[0].content)}</span>`;
      });
    }
    function pick(i, force) {
      if (i === at && !force) return; at = i;
      cards.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.inert = k !== i; }); rows.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      const w = $('.n-who', side); if (w) w.hidden = true; people(i);
    }
    /* counts come from the database; a zero is simply not shown */
    new MutationObserver(() => $$('[data-like-count],[data-comment-count]', side).forEach(b => { const none = !+b.textContent; if (b.hidden !== none) b.hidden = none; })).observe(side, { subtree: true, childList: true, characterData: true });
    const reach = () => ix.getBoundingClientRect().bottom + scrollY - innerHeight + 70;
    function goTo(i, how = 'smooth') {
      if (big) { const s = reach(); pick(i, true); if (s > 0) { hush = Date.now() + (how === 'smooth' ? 900 : 60); scrollTo({ top: s * i / Math.max(1, list.length - 1), behavior: still ? 'auto' : how }); } return; }
      let y = side.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(cards[0]).top); for (let k = 0; k < i; k++) y += cards[k].offsetHeight + 18 - (k < 9 ? 5 : 0); scrollTo({ top: i ? y : 0, behavior: 'instant' });
    }
    let hush = 0;
    addEventListener('scroll', () => { if (!big || !list.length || Date.now() < hush) return; const s = reach(); if (s > 0) pick(Math.round(Math.min(1, Math.max(0, scrollY / s)) * (list.length - 1))); }, { passive: true });
    ix.addEventListener('pointermove', e => { const b = e.target.closest('[data-pick]'); if (b && e.pointerType === 'mouse' && (e.movementX || e.movementY)) pick(+b.dataset.pick); });
    ix.addEventListener('focusin', e => { const b = e.target.closest('[data-pick]'); if (b && b.matches(':focus-visible')) pick(+b.dataset.pick); });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const i = big ? at : cards.indexOf(b.closest('article'));
      if (b.dataset.pick) goTo(+b.dataset.pick);
      else if (b.dataset.b === 'reply') { if (big) $('#n-text').focus(); else openTalk(list[i]); }
      else if ('talk' in b.dataset) openTalk(list[i]);
      else if ('older' in b.dataset) { b.disabled = true; Source.notes({ q: '', limit: 60, offset: list.length }).then(r => { list = list.concat(r.rows.filter(n => !list.some(o => o.id === n.id))); total = r.rows.length ? r.total : list.length; const y = scrollY; draw(); scrollTo({ top: y, behavior: 'instant' }); }, () => { b.disabled = false; say('More notes couldn’t load. Please try again.'); }); }
    });
    side.addEventListener('submit', e => { e.preventDefault(); const n = list[at], i = at; post(n, $('#n-text'), $('.b-send', side)).then(ok => { if (!ok) return; const c = $('[data-comment-count]', cards[i]); if (c) c.textContent = +c.textContent + 1; people(i); }); });
    x.talked = (n, k) => { const i = list.findIndex(o => o.id === n.id), c = i >= 0 && $('[data-comment-count]', cards[i]); if (c) c.textContent = k; if (i >= 0) people(i); };
    addEventListener('resize', () => { if (wide() !== big && list.length) { const i = at; draw(); goTo(i, 'instant'); } });
    const note = t => { side.innerHTML = `<p class="n-no">${t}</p>`; };
    Promise.all([Source.notes({ q: '', limit: 60, offset: 0 }), slug ? Source.note(slug).catch(() => null) : null]).then(([r, one]) => {
      list = r.rows; total = r.total;
      if (one && (one.status !== 'published' || !one.content)) one = null;
      if (one) { const k = list.findIndex(n => n.id === one.id || n.slug === one.slug); if (k < 0) { list.unshift(one); total++; } else list[k] = one; }
      root.removeAttribute('aria-busy'); if (!list.length) return note('Small thoughts will start appearing here soon.');
      const d = draft(), k = Math.max(0, list.findIndex(n => one ? n === one : d && n.id === d.id)); at = k; draw();
      document.fonts.ready.then(() => { if (k) goTo(k, 'instant'); });
      if (one && x.meta) x.meta(one); else if (slug) say('That note isn’t available any more. Here are the others.');
      if (d && big && d.id === list[k].id && backend) { $('#n-text').value = d.text; if (backend.signedIn()) say('You’re signed in. Send your reply when you’re ready.'); }
      if (location.hash === '#discussion') openTalk(list[k]);
    }, () => { root.removeAttribute('aria-busy'); note('The notes couldn’t load just now. Please refresh in a moment.'); });
  }

  /* ---------- an article as a page ---------- */
  function articlePage(el, a, others) {
    const d = document.createElement('div'); d.innerHTML = md(a.content); const all = [...d.children], url = x.url('article', a.slug), P = l => l.length ? `<div class="container"><div class="prose r-b">${l.map(e => e.outerHTML).join('')}</div></div>` : '';
    const f = all[0]; if (f && f.tagName === 'P') f.classList.add(f.textContent.length > 130 ? 'r-cap' : 'r-first'); all.forEach(e => e.classList.add('r-in'));
    /* a line set in bold on its own becomes the big line of the page */
    const q = all.findIndex(e => e.tagName === 'P' && e.children.length === 1 && e.firstElementChild.tagName === 'STRONG' && e.textContent === e.firstElementChild.textContent && e.textContent.length < 180);
    const sub = a.subtitle || (a.excerpt && !(f && f.textContent.startsWith(a.excerpt.replace(/…$/, ''))) ? a.excerpt : ''), pic = a.cover_image && a.cover_image.src;
    el.innerHTML = `<div class="wb"><header class="r-hero${pic ? '' : ' is-bare'}"><div class="r-t"><a class="r-back" href="${esc(href('writing'))}">← Writing</a><span class="b-cat">${cat(a)}</span>
        <h1 aria-label="${esc(a.title)}">${a.title.split(' ').map((w, k) => `<span aria-hidden="true"><i style="--i:${k}">${esc(w)}</i></span>`).join(' ')}</h1>${sub ? `<p class="r-sub">${esc(sub)}</p>` : ''}
        <div class="r-m"><a class="b-btn" href="${esc(href('writing'))}#read=${esc(a.slug)}">Read it as a book</a><span>${esc(day(a.published_at))} · ${x.minutes(a)} min read</span></div></div>${pic ? `<div class="r-p"><img src="${esc(src(pic))}" alt="${esc(a.cover_image.alt || '')}"></div>` : ''}</header>
      <div class="r-s">${P(q < 0 ? all : all.slice(0, q))}</div>${q < 0 ? '' : `<section class="r-q"><p>${all[q].textContent.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ')}</p></section>${P(all.slice(q + 1))}`}
      <div class="container"><div class="r-end"><div><h2>What did it make you think?</h2><p>Your letter goes straight to Bishal.</p></div><div class="r-do"><a class="b-btn" href="${esc(href('contact'))}">Write to Bishal</a><button type="button" class="b-btn b-o" data-menu>Share</button><div class="b-shm" hidden></div></div></div></div>
      ${others.length ? `<section class="r-more" aria-labelledby="r-more"><h2 class="b-mast" id="r-more">Keep <em>reading.</em></h2><div class="r-row">${others.slice(0, 2).map(b => `<article class="b-bk">${book(b, `<a class="b-hit" href="${esc(href('article', b.slug))}" aria-label="Read: ${esc(b.title)}"></a>`)}</article>`).join('')}</div></section>` : ''}</div>`;
    $('[data-menu]', el).addEventListener('click', () => menu($('.b-shm', el), url, a.title));
    const line = document.createElement('i'); line.className = 'r-line'; ($('#site-header') || document.body).append(line);
    const lit = $$('.r-q span', el), band = $('.r-q', el), art = $('.wb', el), more = $('.r-more', el), photo = $('.r-p img', el);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.r-in', el).forEach(e => io.observe(e));
    let asked = false;
    const move = () => {
      asked = false; const b = art.getBoundingClientRect(), end = more ? more.getBoundingClientRect().top - b.top : b.height;
      line.style.transform = `scaleX(${Math.min(1, Math.max(0, (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) - b.top) / Math.max(1, end - innerHeight)))})`;
      if (band) { const r = band.getBoundingClientRect(), t = (innerHeight * .82 - r.top) / (innerHeight * .28 + r.height * .5) * lit.length; lit.forEach((s, j) => s.classList.toggle('on', still || t > j)); }
      if (photo && !still && scrollY < innerHeight * 1.2) photo.style.transform = `translate3d(0,${-Math.min(scrollY, innerHeight) * .09}px,0)`;
    };
    const ask = () => { if (!asked) { asked = true; requestAnimationFrame(move); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); move();
  }

  return { svg, cover, book, menu, head, likeBtn, replyBtn, latest, forget, face, reply, many, openTalk, post, draft, notesPage, articlePage };
};
