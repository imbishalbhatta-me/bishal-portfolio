/* Letters from Bishal: his answer to a message, read here on the website.
   js/main.js loads this file only when a letter is waiting for this browser:
     BB_LETTERS(letters, { asset, call, popup })
   letters = [{ id, to_name, body, created_at }], oldest first. On the homepage the envelope
   comes over the page once per visit; closed unread, it waits in the corner; once read, it is gone. */
window.BB_LETTERS = (list, api) => {
  'use strict';
  const root = document.documentElement,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms)),
    make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return document.body.appendChild(t.content.firstChild); };
  const box = make(`<div class="rp" tabindex="-1" role="dialog" aria-modal="true" aria-label="A letter from Bishal">
    <div class="rp-dim"></div>
    <div class="rp-say" role="status"><b>It's on its way.</b><span>My reply will be waiting for you here. Come back and visit.</span></div>
    <div class="rp-paper"><div class="rp-ink"></div></div>
    <p class="rp-err" role="alert"></p><div class="rp-foot"></div>
    <button class="rp-x" type="button" aria-label="Close the letter"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>`),
    mini = make('<button class="rp-mini" type="button" aria-label="Open your unread letter from Bishal"><canvas width="264" height="164"></canvas><span>An unread letter from Bishal</span></button>'),
    q = (c) => box.querySelector('.rp-' + c), paper = q('paper'), ink = q('ink'), foot = q('foot'), say = q('say'), err = q('err');
  /* the letter being read stays in this tab until it is closed, so a reload does not lose it */
  const NOW = 'bb-letter-now', keep = (v) => { try { v ? sessionStorage.setItem(NOW, JSON.stringify(v)) : sessionStorage.removeItem(NOW); } catch (e) {} };
  let reply = { to: '', text: '' }, draft = '';
  const next = () => { const l = list[0]; if (l) { reply = { to: l.to_name, text: l.body, at: new Date(l.created_at) }; draft = l.draft || ''; read = false; front(); } return l; };
  let run = 0, engine = null, read = false;
  const dark = () => root.dataset.theme !== 'light';

  /* the handwriting: its stylesheet may still be on its way, so ask until the font is really there (never longer than 5 seconds) */
  const hand = (async () => { for (let i = 0; i < 50; i++) { if ((await document.fonts.load('24px "La Belle Aurore"').catch(() => [])).length) return; await new Promise((ok) => setTimeout(ok, 100)); } })();

  /* pictures */
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const tone = (img, color) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; };
  const pics = Promise.all([load(api.asset('assets/img/letter/cotton.webp')), load(api.asset('assets/img/logo-mark.png')), load(api.asset('assets/img/signature-b.png'))]).then(([cotton, logo, sign]) => ({ sign: tone(sign, '#1c1b19'), paper: cotton, logo: tone(logo, '#1c1b19'), logoW: tone(logo, '#fff') }));

  /* the front of the envelope, as it waits in the corner */
  async function front() {
    const c = mini.firstChild, g = c.getContext('2d'), who = reply.to; let im; await hand; im = await pics.catch(() => null); if (!im || who !== reply.to) return;
    const W = c.width, H = c.height, d = dark(), pen = (n) => { g.font = n + 'px "La Belle Aurore", cursive'; }; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = 'left';
    g.fillStyle = d ? '#3a3939' : '#fffdf8'; g.fillRect(0, 0, W, H);
    const p = g.createPattern(im.paper, 'repeat'); p.setTransform(new DOMMatrix().scale(300 / im.paper.width)); g.globalCompositeOperation = 'multiply'; g.fillStyle = p; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    g.fillStyle = d ? '#efebe1' : '#1c1b19'; pen(21); g.fillText('Bishal Bhatta', 16, 32);
    pen(40); pen(40 * Math.min(1, (W - 96) / g.measureText(who).width)); g.fillText(who, 60, H * .74);
    const w = 44, h = 54, x = W - w - 16, y = 14; g.fillStyle = '#fffefb'; g.shadowColor = '#0005'; g.shadowBlur = 4; g.fillRect(x, y, w, h); g.shadowBlur = 0;
    g.fillStyle = '#1c1b19'; g.fillRect(x + 4, y + 4, w - 8, h - 8); const l = 19; g.drawImage(im.logoW, x + w / 2 - l / 2, y + 14, l, l * im.logoW.height / im.logoW.width);
    g.strokeStyle = d ? '#d9d4c8' : '#2c2a27'; g.globalAlpha = .7; g.lineWidth = 1.6; for (const r of [19, 13]) { g.beginPath(); g.arc(x - 16, y + 30, r, 0, 7); g.stroke(); }
    for (const k of [0, 8, 16]) { g.beginPath(); g.moveTo(x + 4, y + 22 + k); g.quadraticCurveTo(x + 14, y + 17 + k, x + 24, y + 22 + k); g.strokeStyle = '#d9d4c8'; g.stroke(); } g.globalAlpha = 1;
  }
  new MutationObserver(front).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* the sheet: cotton paper with two folds; the same picture is folded in the envelope and lies on the page */
  function paint(im, w, h, mark) {
    const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d');
    c.width = Math.round(w * k); c.height = Math.round(h * k); g.scale(c.width / w, c.height / h);
    g.fillStyle = '#f9f7f1'; g.fillRect(0, 0, w, h);
    const p = g.createPattern(im.paper, 'repeat'); p.setTransform(new DOMMatrix().scale(420 / im.paper.width)); g.fillStyle = p; g.fillRect(0, 0, w, h);
    for (const [a, b] of [[0, 40], [w, w - 40]]) { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, 'rgba(90,71,36,.11)'); q.addColorStop(1, 'rgba(90,71,36,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    for (const y of [h / 3, h * 2 / 3]) { const q = g.createLinearGradient(0, y - 5, 0, y + 5); q.addColorStop(0, 'rgba(90,71,36,0)'); q.addColorStop(.45, 'rgba(90,71,36,.11)'); q.addColorStop(.55, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, y - 5, w, 10); }
    if (mark) { const z = +(paper.style.getPropertyValue('--s') || 1), l = Math.min(34, w * .075) * z; g.globalAlpha = .9; g.drawImage(im.logo, w / 2 - l / 2, Math.min(32, w * .07) * z, l, l * im.logo.height / im.logo.width); g.globalAlpha = 1; }
    return c;
  }
  const cut = (s) => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : [...s];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* The letter, already written. It always shows whole: a short one gets a little smaller until it
     fits its sheet, a long one goes on over more sheets, and the reader turns them. */
  let pages = [], at = 0;
  const words = () => ['Dear ' + reply.to + ',', ...reply.text.trim().split(/\n\s*\n/)].flatMap((t, p) => t.split(/(\s+)/).filter(Boolean).map((w) => ({ p, w, gap: /^\s+$/.test(w) })));
  function lay(list, signed) {
    ink.className = 'rp-ink'; ink.replaceChildren(); ink.scrollTop = 0; let p = null, last = -1;
    const out = list.map((o) => {
      if (o.p !== last) { p = el('p'); ink.append(p); last = o.p; }
      const n = o.gap ? (/\n/.test(o.w) ? el('br') : document.createTextNode(' ')) : el('span', 'w', o.w); p.append(n); return n;
    });
    if (signed) { const sig = el('div', 'rp-sig'); sig.setAttribute('role', 'img'); sig.setAttribute('aria-label', "Bishal Bhatta's signature"); ink.append(sig); out.push(sig); }
    return out;
  }
  const size = (k) => paper.style.setProperty('--s', k);
  function fit() {
    const all = words(), small = innerWidth < 900 ? .86 : .8;
    paper.style.height = '9999px'; const H = paper.offsetHeight; paper.style.height = '';
    at = 0; pages = [all];
    for (let k = 1; k > small - .01; k -= .04) { size(k.toFixed(2)); lay(all, true); if (ink.scrollHeight <= H) { paper.classList.remove('more'); return; } }
    /* more than one sheet: as few as possible, and all about equally full */
    size(.92); const n = lay(all, true), cs = getComputedStyle(ink), edge = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    paper.style.height = '9999px'; ink.style.flex = 'none';
    const spot = n.map((e, i) => all[i]?.gap ? null : e.getBoundingClientRect()); ink.style.flex = '';
    const deal = (room) => {
      const out = [[]]; let top = null;
      n.forEach((e, i) => {
        const o = all[i], q = spot[i]; if (!q) { out.at(-1).push(o); return; }
        if (top === null) top = q.top;
        if (q.bottom - top > room && out.at(-1).length) {
          const page = out.at(-1), keep = []; top = q.top;
          if (!o) {                                                   /* the signature never lies on a sheet alone: the last two lines go with it */
            const lines = [...new Set(page.map((x) => spot[all.indexOf(x)]).filter(Boolean).map((x) => Math.round(x.top)))].sort((x, y) => x - y).slice(-2);
            if (lines.length) { const from = page.findIndex((x) => { const z = spot[all.indexOf(x)]; return z && Math.round(z.top) >= lines[0]; }); if (from > 0) { keep.push(...page.splice(from)); top = lines[0]; } }
          }
          out.push(keep);
        }
        if (o) out.at(-1).push(o);
      });
      return out;
    };
    let room = H - edge; pages = deal(room);
    for (let t = room - 12; t > room * .5; t -= 12) { const d = deal(t); if (d.length > pages.length ) break; pages = d; paper.style.height = t + edge + 'px'; }
    if (paper.style.height === '9999px') paper.style.height = H + 'px';
  }
  function sheet(i) { at = i; let l = pages[i]; while (l[0]?.gap) l = l.slice(1); lay(l, i === pages.length - 1); paper.classList.toggle('more', i < pages.length - 1); }
  const fill = () => { fit(); sheet(0); };

  /* the same words, at the same places, on the paper that comes out of the envelope */
  function inked(sheet, im) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), b = paper.getBoundingClientRect(), k = sheet.width / b.width, f = parseFloat(getComputedStyle(ink).fontSize);
    c.width = sheet.width; c.height = sheet.height; g.scale(k, k); g.fillStyle = '#1c1b19'; g.font = f + 'px "La Belle Aurore", cursive';
    const m = g.measureText('x'), up = m.fontBoundingBoxAscent, dn = m.fontBoundingBoxDescent;
    for (const w of ink.querySelectorAll('.w')) {
      const n = w.getClientRects();
      if (n.length === 1) g.fillText(w.textContent, n[0].left - b.left, (n[0].top + n[0].bottom) / 2 - b.top + (up - dn) / 2);
      else { const t = w.firstChild, q = document.createRange(); let i = 0; for (const ch of cut(w.textContent)) { q.setStart(t, i); q.setEnd(t, i += ch.length); const o = q.getBoundingClientRect(); g.fillText(ch, o.left - b.left, (o.top + o.bottom) / 2 - b.top + (up - dn) / 2); } }
    }
    const o = ink.querySelector('.rp-sig')?.getBoundingClientRect(); if (o) g.drawImage(im.sign, o.left - b.left, o.top - b.top, o.width, o.width * im.sign.height / im.sign.width);
    const all = document.createElement('canvas'); all.width = sheet.width; all.height = sheet.height; const h = all.getContext('2d'); h.drawImage(sheet, 0, 0); h.drawImage(c, 0, 0); return all;
  }

  /* open and close */
  let before = null;
  let held = [];
  const lock = (on) => {
    if (on === !!held.length) return;
    if (on) { root.style.scrollbarGutter = innerWidth > root.clientWidth ? 'stable' : ''; held = [...document.body.children].filter((e) => e !== box && !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName)); held.forEach((e) => { e.inert = true; }); }
    else { held.forEach((e) => { e.inert = false; }); held = []; root.style.scrollbarGutter = ''; }
    root.style.overflow = on ? 'hidden' : '';
  };
  function reset() {
    run++; engine?.stop?.(); engine = null; turning = false; document.querySelectorAll('.lt-post, .lt-seal, .rp-turn').forEach((e) => e.remove());
    err.textContent = ''; foot.classList.remove('on'); say.classList.remove('on'); paper.getAnimations().forEach((a) => a.cancel()); paper.style.visibility = '';
    return run;
  }
  function start() { before = document.activeElement; box.classList.add('on'); mini.classList.remove('on'); lock(true); }
  const buttons = (a) => { foot.replaceChildren(...a.map(([t, fn, main]) => { const b = el('button', main ? 'main' : '', t); b.type = 'button'; b.onclick = () => fn(b); return b; })); foot.classList.add('on'); };
  async function face(mark) { const im = await pics; paper.querySelector(':scope > canvas')?.remove(); paper.prepend(paint(im, paper.offsetWidth, paper.offsetHeight, mark)); return im; }
  const reading = () => {
    const lastOne = at === pages.length - 1;
    buttons([at ? ['Previous page', () => turn(-1)] : ['Close', () => shut()], lastOne ? ['Write back', writeBack, true] : ['Next page', () => turn(1), true]]);
  };
  /* the front sheet is drawn aside and laid behind the others; going back brings it round again */
  let turning = false;
  async function turn(d) {
    const to = at + d; if (turning || !read || to < 0 || to >= pages.length || ink.classList.contains('new')) return;
    turning = true; const id = run, im = await pics, now = () => { const c = inked(paint(im, paper.offsetWidth, paper.offsetHeight, at === 0), im); c.className = 'rp-turn'; return c; };
    const show = async (i) => { sheet(i); await face(i === 0); }; let ghost;
    if (calm) await show(to);
    else {
      if (d > 0) { ghost = now(); } else { const was = at; sheet(to); ghost = now(); sheet(was); }
      box.insertBefore(ghost, paper.nextSibling); const b = paper.getBoundingClientRect(); ghost.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
      if (d > 0) await show(to);
      const side = Math.min(b.width * .78, innerWidth * .8), out = `translate(${side}px,10px) rotate(5deg)`, rest = 'translate(5px,5px) rotate(1deg)';
      const go = (a, b, e, ms) => ghost.animate([{ transform: a }, { transform: b }], { duration: ms, easing: e, fill: 'forwards' }).finished.catch(() => {});
      if (d < 0) ghost.style.zIndex = 0;
      await go(d > 0 ? 'none' : rest, out, 'cubic-bezier(.45,.05,.55,.95)', 380); ghost.style.zIndex = d > 0 ? 0 : 6;
      await go(out, d > 0 ? rest : 'none', 'cubic-bezier(.35,.05,.2,1)', 460);
      if (id === run && d < 0) await show(to);
      ghost.remove();
    }
    turning = false; if (id === run) reading();
  }

  async function arrive() {
    if (box.classList.contains('on') || !list.length) return;
    const id = reset(); start(); box.focus({ preventScroll: true }); try { sessionStorage.setItem('bb-letter-came', '1'); } catch (e) {}
    await hand; if (id !== run) return; fill(); const im = await face(true); if (id !== run) return;
    if (!calm && window.openLetter) {
      await wait(450); if (id !== run) return;                       /* the page is dim before anything moves */
      const r = paper.getBoundingClientRect(), c = paper.querySelector('canvas');
      engine = { letter: inked(c, im), blank: paint(im, r.width, r.height), paper: im.paper, logo: im.logo, logoW: im.logoW, rect: { x: r.left, y: r.top, w: r.width, h: r.height }, to: reply.to, date: reply.at.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(), dark: dark(), manual: window.__manual, shown() {}, phase(n) { if (n === 'read' && id === run) paper.style.visibility = 'visible'; } };
      try { await window.openLetter(engine); } catch (e) { console.warn('letter animation not available', e); }
      if (id !== run) return;
    }
    engine = null; paper.style.visibility = 'visible'; read = true; opened(); reading(); foot.lastChild.focus({ preventScroll: true });
  }
  const opened = () => { const l = list[0]; if (l.opened) return; l.opened = true; keep(l); api.call('open_letter', { p_id: l.id }).catch(() => {}); };
  /* closed before it was read: the envelope waits in the corner. Read: it is gone (and the next letter, if there is one, waits). */
  async function shut() {
    if (busy) return;
    if (ink.querySelector('textarea')?.value.trim() && !say.classList.contains('on')) return backToLetter();   /* never throw away a letter half written */
    const seen = getComputedStyle(paper).visibility === 'visible', e = engine;
    if (!read && e?.tuck) {
      engine = null; run++; box.classList.remove('on'); lock(false); const w = mini.offsetWidth, x = mini.offsetLeft + w / 2, y = mini.offsetTop + mini.offsetHeight / 2;
      setTimeout(() => { if (!box.classList.contains('on')) mini.classList.add('on'); }, 600); await e.tuck(x, y, w);
    } else {
      const id = reset(); box.classList.remove('on'); lock(false);
      if (read) { keep(null); list.shift(); if (seen && !calm) { paper.style.visibility = 'visible'; await paper.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(36px)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.4,0,.7,.4)' }).finished.catch(() => {}); if (id === run) paper.style.visibility = ''; } next(); }
      mini.classList.toggle('on', list.length > 0 && !box.classList.contains('on'));
    }
    before?.focus?.({ preventScroll: true });
  }

  /* the visitor answers on a fresh sheet; it leaves the way every letter on the Contact page does */
  const js = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = api.asset(src); s.onload = ok; s.onerror = no; document.head.append(s); });
  let busy = false;
  const backToLetter = () => { reset(); fill(); sheet(pages.length - 1); face(at === 0); paper.style.visibility = 'visible'; reading(); foot.lastChild.focus({ preventScroll: true }); };
  async function writeBack() {
    if (!window.postLetter && !calm) js('js/letter-post.js').catch(() => {});
    const id = reset(); paper.classList.remove('more'); paper.style.visibility = 'visible';
    if (!calm) await paper.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60px) rotate(-3deg)', opacity: 0 }], { duration: 320, easing: 'ease-in' }).finished.catch(() => {}); if (id !== run) return;
    size(1); paper.style.height = ''; ink.className = 'rp-ink new'; ink.replaceChildren(el('p', '', 'Dear Bishal,'));
    const t = el('textarea'); t.placeholder = 'Write your letter here'; t.setAttribute('aria-label', 'Your letter to Bishal'); t.maxLength = 5000; t.value = draft; t.rows = 6; ink.append(t, el('p', '', reply.to));
    const grow = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }; grow(); await face(false); if (id !== run) return;
    if (!calm) paper.animate([{ transform: 'translateY(70px) rotate(2deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' });
    buttons([['Back', backToLetter], ['Send it to Bishal', () => post(t), true]]);
    const go = foot.lastChild; go.disabled = !t.value.trim();
    let h = paper.offsetHeight; t.oninput = () => { draft = list[0].draft = t.value; keep(list[0]); err.textContent = ''; go.disabled = !t.value.trim(); grow(); if (paper.offsetHeight !== h) { h = paper.offsetHeight; face(false); } }; t.focus({ preventScroll: true });
  }
  /* the sheet folds only once the letter has really arrived in Bishal's inbox */
  async function post(t) {
    if (busy) return; busy = true; err.textContent = ''; const go = foot.lastChild; go.textContent = 'Sending\u2026'; go.disabled = foot.firstChild.disabled = t.readOnly = true;
    try { await api.call('answer_letter', { p_id: list[0].id, p_message: t.value.trim() }); }
    catch (e) { busy = false; go.textContent = 'Send it to Bishal'; go.disabled = foot.firstChild.disabled = t.readOnly = false; err.textContent = (e.userFacing ? e.message : "It didn't go through. Please try again in a moment.") + ' Your words are still here.'; return; }
    draft = ''; delete list[0].draft; keep(null);
    const id = run, im = await pics, r = paper.getBoundingClientRect(), c = paint(im, r.width, r.height), g = c.getContext('2d'), cs = getComputedStyle(ink), f = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight), x = parseFloat(cs.paddingLeft), W = r.width - 2 * x;
    g.fillStyle = '#1c1b19'; g.font = f + 'px "La Belle Aurore", cursive'; let y = parseFloat(cs.paddingTop) + f; g.fillText('Dear Bishal,', x, y); y += lh + f * .62;
    for (const line of t.value.split('\n')) { let s = ''; for (const w of line.split(' ')) { if (s && g.measureText(s + ' ' + w).width > W) { g.fillText(s, x, y); y += lh; s = w; } else s += (s ? ' ' : '') + w; } g.fillText(s, x, y); y += lh; }
    g.fillText(reply.to, x, Math.min(y + f * .6, r.height - 20)); foot.classList.remove('on');
    if (!calm && window.postLetter) { try { await window.postLetter({ letter: c, blank: paint(im, r.width, r.height), paper: im.paper, logo: im.logo, logoW: im.logoW, rect: { x: r.left, y: r.top, w: r.width, h: r.height }, from: reply.to, date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(), dark: dark(), shown() { paper.style.visibility = 'hidden'; }, phase() {} }); } catch (e) { console.warn(e); } }
    busy = false; if (id !== run) return; ink.replaceChildren(); paper.style.visibility = ''; say.classList.add('on'); buttons([['Back to the website', () => shut(), true]]);
  }

  q('x').onclick = shut; box.querySelector('.rp-dim').onclick = () => { if (foot.classList.contains('on') && !ink.querySelector('textarea')) shut(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('on')) shut(); });
  /* arrow keys, a swipe or the mouse wheel turn the page too */
  addEventListener('keydown', (e) => { if (box.classList.contains('on') && !/TEXTAREA|INPUT/.test(e.target.tagName)) { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); } });
  let sx = null, wheel = 0;
  paper.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  paper.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 45) turn(d < 0 ? 1 : -1); }, { passive: true });
  box.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) < 12 || e.timeStamp - wheel < 900) return; wheel = e.timeStamp; turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  let wide = innerWidth + 'x' + innerHeight;
  addEventListener('resize', () => { const n = innerWidth + 'x' + innerHeight; if (n === wide) return; wide = n; if (read && foot.classList.contains('on') && ink.querySelector('.w') && !turning) { const i = at; fit(); sheet(Math.min(i, pages.length - 1)); face(at === 0); reading(); } });
  mini.onclick = arrive;

  /* the homepage: once per visit, when the page is ready and the visitor is not in the middle of something */
  const typing = () => root.classList.contains('menu-open') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || !!document.querySelector('dialog[open], [aria-modal="true"]:not(.rp):not([hidden])');
  const settled = () => new Promise((ok) => { const look = () => (document.hidden || /has-loader/.test(root.className) ? setTimeout(look, 250) : setTimeout(ok, 1100)); look(); });
  next();
  settled().then(() => { if (box.classList.contains('on')) return; if (api.popup && !typing()) arrive(); else mini.classList.add('on'); });
};
