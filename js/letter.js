/* ==========================================================================
   Bishal Bhatta · Contact page: the letter
   The visitor types straight onto a sheet of cotton paper and a fountain pen
   writes every letter; the headline asks for one thing at a time. After the
   message has really been delivered (BB.deliver in js/main.js) the sheet is
   folded and posted (js/letter-post.js) and Bishal's card writes back.

   Markup and wording: contact/index.html (editable in the admin panel).
   Pen paths of the handwriting: js/letter-strokes.js. Styles: css/contact.css.
   ========================================================================== */
(window.BB_PAGES = window.BB_PAGES || []).push(function (BB) {
  if (!document.getElementById('lt-sheet')) return;
  try {
    letter(BB);
  } catch (err) {
    /* Too old a browser: the email address below the letter always works */
    document.documentElement.classList.add('lt-plain');
    if (window.console) console.error(err);
  }
});

function letter(BB) {
  const $ = (id) => document.getElementById('lt-' + id),
    root = document.documentElement,
    SITE = window.SITE || {},
    STROKES = window.LETTER_STROKES || {},
    calm = BB.reduceMotion,
    wide = matchMedia('(min-width:900px)'),
    fine = matchMedia('(hover:hover)').matches,
    preview = !!(window.BBCMS && window.BBCMS.preview);

  /* The topics are the list under "What can we connect about?" (editable in the admin panel). */
  const topics = () =>
    [...$('topics').children].map((li) => {
      const part = (k) => (li.querySelector(`[data-cms-item="${k}"]`)?.textContent || '').trim();
      const title = part('title');
      return { title, phrase: (part('phrase') || title).replace(/[.\s]+$/, ''), hint: part('hint') };
    });
  const stage = $('stage'),
    sheet = $('sheet'),
    nib = $('nib'),
    pen = $('pen'),
    psh = $('psh'),
    tp = $('tp'),
    sg = $('sg');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    cut = window.Intl && Intl.Segmenter ? (s) => [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : (s) => [...s];
  const spans = (el, s) =>
    cut(s).map((c) => {
      const n = document.createElement('span');
      n.textContent = c;
      el.append(n);
      return n;
    });

  /* ---------- ink: every letter is drawn along its own pen path ---------- */
  const Q = [];
  let P = { x: 0, y: 0, h: 1 },
    cur = null,
    boost = 1,
    idleAt = null,
    asc = 0.9,
    dpr = 1,
    ctx = nib.getContext('2d'),
    drained = [];
  const FN = "'La Belle Aurore',cursive",
    INK = '#1c1b19';
  const place = (x, y, h) => {
    P = { x, y, h };
    const w = wide.matches ? 1 : 0.74;
    pen.style.transform = `translate(${x + h * 5}px,${y - h * 13}px) scale(${w}) rotate(${h * 2.5}deg)`;
    psh.style.transform = `translate(${x + h * 15}px,${y + h * 4}px) scale(${w}) rotate(${60 + h * 3}deg)`;
    psh.style.opacity = pen.classList.contains('gone') ? 0 : 0.24 - 0.1 * h;
  };
  const fsOf = (n) => parseFloat(getComputedStyle(n).fontSize);
  const at = (n) => {
    const r = n.getBoundingClientRect(),
      s = stage.getBoundingClientRect(),
      f = fsOf(n),
      mid = (r.top + r.bottom) / 2 - s.top;
    return { x: r.left - s.left, r: r.right - s.left, y: mid + (asc - 0.5 * (asc + dsc)) * f, f };
  };
  let dsc = 0.4;
  function start(n) {
    const c = n.textContent;
    if (!n.isConnected) return null;
    if (!c.trim()) return { n, segs: [{ t: 0.03 }], i: 0, s: 0 };
    const o = at(n);
    let g = STROKES[c];
    if (!g) {
      const w = ((o.r - o.x) / o.f) * 200;
      g = [[0, -60, w * 0.25, -20, w * 0.5, -60, w * 0.75, -20, w, -50]];
    }
    const segs = [];
    let px = P.x,
      py = P.y;
    g.forEach((s, k) => {
      const pts = [];
      for (let i = 0; i < s.length; i += 2) pts.push([o.x + (s[i] / 200) * o.f, o.y + (s[i + 1] / 200) * o.f]);
      const d = Math.hypot(pts[0][0] - px, pts[0][1] - py);
      segs.push({
        mv: [px, py, pts[0][0], pts[0][1]],
        h0: k ? 0 : P.h,
        d,
        t: d < o.f * 0.12 ? 0.004 : Math.min(0.55, 0.028 + d / 1500),
      });
      let L = 0;
      const cum = [0];
      for (let i = 1; i < pts.length; i++) {
        L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        cum.push(L);
      }
      segs.push({ pts, cum, L, t: Math.max(0.012, L / o.f / 17) });
      [px, py] = pts.at(-1);
    });
    const B = Math.ceil(o.f * 3.4);
    dpr = Math.min(2, devicePixelRatio || 1);
    nib.width = nib.height = B * dpr;
    nib.style.width = nib.style.height = B + 'px';
    nib.style.transform = `translate(${o.x - o.f * 1.1}px,${o.y - o.f * 2}px)`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${o.f}px ${FN}`;
    ctx.lineCap = ctx.lineJoin = 'round';
    return { n, c, o, segs, i: 0, s: 0, fb: !STROKES[c] };
  }
  const ease = (x) => x * x * (3 - 2 * x);
  function paint(j) {
    const { o } = j,
      B = o.f * 3.4,
      ox = o.x - o.f * 1.1,
      oy = o.y - o.f * 2;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, B, B);
    ctx.lineWidth = o.f * (j.fb ? 1.3 : 0.13);
    ctx.strokeStyle = '#000';
    for (let k = 0; k <= j.i && k < j.segs.length; k++) {
      const s = j.segs[k];
      if (!s.pts) continue;
      const L = k < j.i ? s.L : s.L * Math.min(1, j.s / s.t);
      ctx.beginPath();
      ctx.moveTo(s.pts[0][0] - ox, s.pts[0][1] - oy);
      let i = 1;
      for (; i < s.pts.length && s.cum[i] <= L; i++) ctx.lineTo(s.pts[i][0] - ox, s.pts[i][1] - oy);
      if (i < s.pts.length) {
        const u = (L - s.cum[i - 1]) / (s.cum[i] - s.cum[i - 1] || 1),
          a = s.pts[i - 1],
          b = s.pts[i];
        ctx.lineTo(a[0] + (b[0] - a[0]) * u - ox, a[1] + (b[1] - a[1]) * u - oy);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = INK;
    ctx.fillText(j.c, o.x - ox, o.y - oy);
  }
  const spot = (s, L) => {
    let i = 1;
    while (i < s.pts.length - 1 && s.cum[i] < L) i++;
    const a = s.pts[i - 1],
      b = s.pts[i],
      u = Math.min(1, Math.max(0, (L - s.cum[i - 1]) / (s.cum[i] - s.cum[i - 1] || 1)));
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  const dry = (n) => {
    n.classList.add('on', 'wet');
  };
  let last = 0,
    running = false,
    rest = 0;
  function tick(now) {
    let dt = last ? Math.min(0.034, (now - last) / 1000) : 0.016;
    last = now;
    dt *= boost * (1 + Math.max(0, Q.length - (Q[0]?.typed ? 1 : 26)) / (Q[0]?.typed ? 7 : 30));
    let drew = false;
    while (dt > 0) {
      if (!cur) {
        while (Q.length && !cur) {
          const q = Q.shift();
          cur = start(q.n);
        }
        if (!cur) break;
      }
      const s = cur.segs[cur.i],
        left = s.t - cur.s;
      if (dt < left) {
        cur.s += dt;
        dt = 0;
      } else {
        dt -= left;
        cur.s = 0;
        cur.i++;
      }
      if (cur.i >= cur.segs.length) {
        const z = cur.segs.at(-1);
        if (z.pts) P = { x: z.pts.at(-1)[0], y: z.pts.at(-1)[1], h: 0 };
        dry(cur.n);
        if (cur.c) ctx.clearRect(0, 0, 9e3, 9e3);
        cur = null;
        drew = true;
      } else drew = true;
    }
    if (cur) {
      const s = cur.segs[cur.i],
        u = cur.s / s.t;
      if (s.mv) {
        const e = ease(u),
          h = Math.min(1, s.d / 90) * Math.sin(Math.PI * u) + s.h0 * (1 - e);
        place(s.mv[0] + (s.mv[2] - s.mv[0]) * e, s.mv[1] + (s.mv[3] - s.mv[1]) * e, Math.min(1, h));
      } else if (s.pts) {
        const p = spot(s, s.L * u);
        place(p[0], p[1], 0);
      }
      if (cur.c) paint(cur);
      rest = 0;
    } else {
      if (drew) place(P.x, P.y, P.h);
      boost = 1;
      while (drained.length) drained.shift()();
      if (!Q.length) {
        const t = idleAt && idleAt();
        if (t) {
          rest += 0.016;
          const k = 1 - Math.pow(0.0009, Math.min(0.034, 0.016));
          place(P.x + (t.x - P.x) * k, P.y + (t.y - P.y) * k, P.h + (1 - P.h) * k);
          if (Math.hypot(t.x - P.x, t.y - P.y) < 0.4 && P.h > 0.99) {
            running = false;
            last = 0;
            return;
          }
        } else {
          running = false;
          last = 0;
          return;
        }
      }
    }
    requestAnimationFrame(tick);
  }
  const run = () => {
    if (calm) {
      for (const q of Q.splice(0)) q.n.classList.add('on');
      while (drained.length) drained.shift()();
      return;
    }
    if (!running) {
      running = true;
      last = 0;
      requestAnimationFrame(tick);
    }
  };
  const write = (ns, typed) => {
    if (ns.length) pen.classList.remove('gone');
    for (const n of ns) Q.push({ n, typed });
    run();
  };
  const done = () =>
    new Promise((r) => {
      if (!Q.length && !cur) r();
      else drained.push(r);
    });
  const flush = () => {
    for (const q of Q.splice(0)) q.n.classList.add('on');
    if (cur) {
      cur.n.classList.add('on');
      ctx.clearRect(0, 0, 9e3, 9e3);
      cur = null;
    }
  };

  /* ---------- fields: you type, the pen writes ---------- */
  const F = {};
  for (const id of ['nm', 'ms', 'em']) {
    const i = $(id),
      b = i.parentNode,
      m = b.querySelector('.k');
    F[id] = { i, b, m, v: [], z: null };
  }
  F.ms.z = document.createTextNode('\u200b');
  F.ms.m.append(F.ms.z);
  const shrink = (f) => {
    if (f === F.ms) return;
    f.m.style.fontSize = f.i.style.fontSize = '';
    const w = f.m.scrollWidth,
      W = (f === F.nm ? f.b.parentNode : f.b).clientWidth - 4;
    if (w > W) {
      const size = (W / w) * fsOf(f.m);
      f.m.style.fontSize = size.toFixed(2) + 'px';
      f.i.style.fontSize = (fine ? size : Math.max(16, size)).toFixed(2) + 'px'; // under 16px iPhones zoom in
    }
  };
  /* one line of text that must not leave its box: the signature, a name in the headline */
  const fit = (el, spare = 0) => {
    el.style.fontSize = '';
    const over = el.scrollWidth / (el.clientWidth - spare);
    if (over > 1) el.style.fontSize = (fsOf(el) / over).toFixed(2) + 'px';
  };
  const sign = () => {
    sg.replaceChildren();
    const ns = spans(sg, F.nm.i.value.trim());
    fit(sg, 14);
    return ns;
  };
  function sync(f) {
    const a = f.v,
      b = cut(f.i.value);
    let p = 0,
      s = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const kids = [...f.m.querySelectorAll('span')];
    for (const n of kids.slice(p, a.length - s)) {
      if (cur && cur.n === n) {
        ctx.clearRect(0, 0, 9e3, 9e3);
        cur = null;
      }
      const k = Q.findIndex((q) => q.n === n);
      if (k >= 0) Q.splice(k, 1);
      n.remove();
    }
    const add = [],
      ref = kids[a.length - s] || f.z || null;
    for (const c of b.slice(p, b.length - s)) {
      const n = document.createElement('span');
      n.textContent = c;
      f.m.insertBefore(n, ref);
      add.push(n);
    }
    f.v = b;
    shrink(f);
    if (cur && cur.c && add.length && s) {
      const n = cur.n;
      cur = null;
      ctx.clearRect(0, 0, 9e3, 9e3);
      dry(n);
    }
    write(add, true);
    f.b.classList.remove('bad');
    refresh();
  }
  const tail = (f) => () => {
    const l = [...f.m.querySelectorAll('span')].at(-1);
    if (l && l.textContent !== '\n') {
      const o = at(l);
      return { x: o.r + o.f * 0.12, y: o.y - o.f * 0.1 };
    }
    const r = f.b.getBoundingClientRect(),
      s = stage.getBoundingClientRect(),
      z = fsOf(f.m);
    return { x: r.left - s.left + z * 0.12, y: (l ? r.bottom - z * 0.5 : r.top + z * 0.95) - s.top };
  };
  const caret = (i) => {
    let e = true;
    try {
      e = i.selectionStart == null || i.selectionStart >= i.value.length;
    } catch (_) {}
    i.classList.toggle('mid', !e);
  };
  for (const f of Object.values(F)) {
    f.i.addEventListener('input', () => {
      sync(f);
      caret(f.i);
      keep();
    });
    f.i.addEventListener('blur', () => {
      try {
        f.i.setSelectionRange(f.i.value.length, f.i.value.length); // no blue box stays on the paper
      } catch (_) {}
    });
    f.i.addEventListener('focus', () => {
      if (!busy) pen.classList.remove('gone');
      act(f);
      idleAt = tail(f);
      run();
    });
    for (const e of ['keyup', 'click', 'select']) f.i.addEventListener(e, () => caret(f.i));
  }
  const act = (f) => {
    for (const o of Object.values(F)) o.b.classList.toggle('act', o === f);
  };

  /* ---------- the conversation ---------- */
  let step = -1,
    top_ = -1,
    topic = -1,
    busy = false,
    sent = false;
  const mailTo = SITE.person?.email || '',
    HEAD = parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || 72;
  const okMail = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(F.em.i.value.trim());
  const first = () => F.nm.i.value.trim().split(/\s+/)[0];
  const ASK = [
    {
      h: 'What\u2019s your|name?',
      p: 'Write it on the line. The pen follows you.',
      b: 1,
      f: 'nm',
      ok: () => F.nm.i.value.trim(),
      no: 'Please write your name on the line.',
    },
    { h: 'What\u2019s it|about?', o: 1 },
    {
      h: 'Tell me|more.',
      p: () => topics()[topic]?.hint || '',
      b: 1,
      f: 'ms',
      ok: () => F.ms.i.value.trim().length > 9,
      no: 'Please write a few more words first.',
    },
    {
      h: 'Where do I|write back?',
      p: 'Only used to reply to you.',
      b: 1,
      f: 'em',
      ok: okMail,
      no: 'Please check the email address, so I can write back.',
    },
    { h: 'Ready to|send it?', p: 'Read it through. Tap any line to change it.', b: 'Fold and send' },
  ];
  const intro = $('intro'),
    q = $('q');
  let qn = 0,
    shownQ = intro;
  /* Shows a question; ask(null) brings back the page's own heading.
     Wide screens: in the headline beside the letter. Phones: on the paper itself,
     right under the line being written, so it never covers any part of the letter. */
  const home = q.parentNode,
    page = home.parentNode,
    line = (n) => [F.nm.b.parentNode, tp.parentNode, F.ms.b, F.em.b, sg][n];
  let asked = null;
  async function ask(d, quick) {
    const me = ++qn,
      onPaper = !wide.matches && !d?.after && !d?.top;
    asked = d;
    if (!quick) {
      (onPaper ? q : shownQ).classList.add('out');
      await wait(calm ? 0 : onPaper ? 180 : 260);
      if (me !== qn) return;
    }
    const gone = !d || (onPaper && !d.b && !d.o); // nothing to answer while the letter is being folded
    shownQ = d && !onPaper ? q : intro;
    intro.classList.toggle('sr', shownQ === q);
    intro.classList.remove('out');
    page.classList.toggle('sent', !!d?.after);
    q.hidden = gone;
    q.replaceChildren();
    if (onPaper && !gone) line(Math.max(0, step)).after(q);
    else home.append(q);
    if (gone) return;
    const h = document.createElement('h2'),
      [a, b] = d.h.split('|');
    h.append(document.createElement('span'), ' ');
    h.firstChild.textContent = a;
    const e = document.createElement('span');
    e.textContent = b;
    h.append(e);
    q.append(h);
    if (d.b) {
      const g = document.createElement('button');
      g.className = 'go';
      g.id = 'lt-go';
      g.type = 'button';
      g.onclick = d.do || next;
      if (typeof d.b === 'string') g.textContent = d.b;
      const t = typeof d.p === 'function' ? d.p() : d.p;
      if (t) {
        const p = document.createElement('p');
        p.id = 'lt-qp';
        p.textContent = t;
        if (d.mail && mailTo) {
          const a = document.createElement('a');
          a.href = 'mailto:' + mailTo;
          a.textContent = mailTo;
          p.append(' You can also email me at ', a, '.');
        }
        q.append(p);
      }
      q.append(g);
    } else if (d.p) {
      const p = document.createElement('p');
      p.textContent = d.p;
      q.append(p);
    }
    if (d.o) {
      const u = document.createElement('ul');
      u.className = 'op';
      topics().forEach((t, i) => {
        const l = document.createElement('li'),
          x = document.createElement('button');
        x.type = 'button';
        x.textContent = t.title;
        x.setAttribute('aria-pressed', i === topic);
        x.onclick = () => choose(i);
        l.append(x);
        u.append(l);
      });
      q.append(u);
    }
    if (d.after) {
      const n = document.createElement('div');
      n.className = 'wh';
      for (const [t, u] of [
        ['Read my writing', 'writing'],
        ['See my work', 'work'],
      ]) {
        const a = document.createElement('a');
        a.href = BB.asset(SITE.routes?.[u] ?? u + '/');
        a.textContent = t;
        n.append(a);
      }
      q.append(n);
      const l = document.createElement('button');
      l.className = 'lk';
      l.type = 'button';
      l.textContent = 'Write another letter';
      l.onclick = () => begin();
      q.append(l);
    }
    refresh();
    if (d.after && wide.matches) {
      h.style.whiteSpace = 'nowrap';
      fit(h);
    }
    q.classList.remove('out');
  }
  wide.addEventListener('change', () => {
    if (asked) ask(asked, true);
  });
  function refresh() {
    const g = $('go'),
      a = ASK[step];
    if (!g || !a || !a.f || busy) return;
    const ok = a.ok(),
      t = !ok && !fine && document.activeElement !== F[a.f].i ? 'Write here' : 'Continue';
    if (g.textContent !== t) g.textContent = t;
    g.setAttribute('aria-disabled', !ok && t === 'Continue');
  }
  addEventListener('focusin', refresh);
  addEventListener('focusout', () => setTimeout(refresh));
  const lead = (n) => [...sheet.querySelectorAll(`[data-w="${n}"] .k span`)];
  const show = (el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom > innerHeight - 90) scrollBy({ top: r.bottom - innerHeight + 150, behavior: calm ? 'auto' : 'smooth' });
  };
  /* Phones: scrolls only when the line and its question are not already in sight,
     and only as far as needed. The keyboard counts as the end of the screen. */
  function view() {
    if (wide.matches || busy || step < 0 || q.parentNode !== sheet) return;
    const v = window.visualViewport;
    if (v && v.scale > 1.05) return; // zoomed in by hand: leave the page where it is
    const lo = HEAD + 12,
      hi = (v ? v.height : innerHeight) - 14,
      paper = sheet.getBoundingClientRect(),
      row = line(step).getBoundingClientRect(),
      bottom = q.hidden ? row.bottom : q.getBoundingClientRect().bottom;
    let top = Math.max(row.top - 40, row.bottom - 120);
    if (step === 4 && paper.height < hi - lo) top = paper.top;
    let d = bottom > hi ? bottom - hi : 0;
    if (top - d < lo) d = top - lo;
    if (Math.abs(d) > 6) scrollBy({ top: d, behavior: calm ? 'auto' : 'smooth' });
  }
  let vt = 0;
  const viewSoon = () => {
    clearTimeout(vt);
    vt = setTimeout(view, 90);
  };
  window.visualViewport?.addEventListener('resize', () => {
    if (sheet.contains(document.activeElement)) viewSoon();
  });
  for (const f of Object.values(F)) f.i.addEventListener('input', viewSoon);
  /* the fixed words up to step n that the pen has not written yet */
  const unwritten = (n) => {
    const all = [];
    for (let k = 0; k <= n; k++) all.push(...lead(k));
    return all.filter((s) => !s.classList.contains('on') && !Q.some((x) => x.n === s) && !(cur && cur.n === s));
  };
  async function to(n, focus = true) {
    step = n;
    top_ = Math.max(top_, n);
    keep();
    const a = ASK[n],
      p = ask(a);
    if (wide.matches) write(unwritten(n));
    if (a.f) {
      const f = F[a.f];
      f.b.classList.remove('hush');
      act(f);
      idleAt = tail(f);
      if (focus && (fine || n)) f.i.focus({ preventScroll: true });
    } else {
      act(null);
      document.activeElement?.blur?.();
      idleAt =
        n === 1
          ? () => {
              const o = at(lead(1).at(-2));
              return { x: o.r + o.f * 0.6, y: o.y - o.f * 0.1 };
            }
          : null;
    }
    if (!wide.matches) {
      await p; // the question has moved out of the way of the next line
      if (step !== n) return;
      write(unwritten(n));
      viewSoon();
    } else if (n > 0) {
      await p;
      show(n === 1 ? tp.parentNode : n === 4 ? sheet.querySelector('.end') : F[a.f].b);
    }
    if (n === 4) {
      write(sign());
      idleAt = () => {
        const o = at(sg.lastChild || sg);
        return { x: Math.min(o.r + 30, stage.clientWidth - 40), y: o.y + 8 };
      };
    }
    run();
    if (!wide.matches && !a.f) {
      /* nothing to write now: the pen is put away so the whole letter can be read */
      await done();
      await wait(calm ? 0 : 500);
      if (step === n && !Q.length && !cur && !busy && q.parentNode === sheet) {
        pen.classList.add('gone');
        psh.style.opacity = 0;
      }
    }
  }
  let pre = -1;
  function choose(i) {
    topic = i;
    const again = tp.childNodes.length > 0;
    if (again) flush();
    else write(unwritten(1));
    tp.replaceChildren();
    tp.tabIndex = 0;
    const ns = spans(tp, topics()[i].phrase + '.');
    write(ns);
    const n = again && top_ > 1 ? firstOpen() : 2;
    to(n);
  }
  const firstOpen = () => [0, 2, 3].find((k) => !ASK[k].ok()) ?? 4;
  function next() {
    const a = ASK[step];
    if (busy || !a) return;
    if (step === 4) return send();
    if (!a.ok()) {
      const f = F[a.f];
      if (document.activeElement === f.i || fine) {
        f.b.classList.add('bad');
        const p = $('qp');
        if (p) p.textContent = a.no;
      }
      f.i.focus();
      return;
    }
    if (step === 0 && topic < 0 && pre >= 0) {
      const i = pre;
      pre = -1;
      return choose(i);
    }
    to(
      step === 0 && topic < 0
        ? 1
        : firstOpen() === 4
          ? 4
          : Math.max(step + 1, 2) > firstOpen()
            ? firstOpen()
            : step === 0
              ? firstOpen()
              : step + 1,
    );
  }
  tp.onclick = () => {
    if (!busy && topic >= 0) to(1);
  };
  sheet.addEventListener('pointerdown', () => {
    if (Q.length && !Q[0].typed) boost = 7;
  });
  for (const id of ['nm', 'em'])
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const k = id === 'nm' ? 0 : 3;
        if (step !== k && ASK[k].ok()) step = k;
        next();
      }
    });
  $('nm').addEventListener('input', () => {
    if (top_ === 4) {
      sign().forEach((n) => n.classList.add('on'));
    }
  });
  $('nm').addEventListener('focus', () => {
    if (top_ > 0 && step !== 0 && !busy) {
      step = 0;
      ask(ASK[0]);
    }
  });
  $('ms').addEventListener('focus', () => {
    if (top_ > 2 && step !== 2 && !busy) {
      step = 2;
      ask(ASK[2]);
    }
  });
  $('em').addEventListener('focus', () => {
    if (top_ > 3 && step !== 3 && !busy) {
      step = 3;
      ask(ASK[3]);
    }
  });
  sheet.onsubmit = (e) => e.preventDefault();

  const lock = (on) => {
    busy = on;
    for (const f of Object.values(F)) f.i.readOnly = on;
  };
  /* An unsent letter survives a reload (this tab only). */
  const DRAFT = 'bb-letter';
  const forget = () => {
    try {
      sessionStorage.removeItem(DRAFT);
    } catch (_) {}
  };
  function keep() {
    if (sent || preview) return;
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ n: F.nm.i.value, m: F.ms.i.value, e: F.em.i.value, t: topic, s: top_ }));
    } catch (_) {}
  }

  async function send() {
    if (busy) return;
    const o = firstOpen();
    if (o !== 4) return to(o);
    lock(true);
    const g = $('go'),
      t = topics()[topic]?.title || 'A letter';
    if (g) {
      g.textContent = 'Sending\u2026';
      g.setAttribute('aria-disabled', true);
    }
    /* The sheet folds only after the inbox or the email service has accepted the letter. */
    try {
      if ($('trap').value) throw new Error('trap');
      await Promise.all([
        BB.deliver({
          name: F.nm.i.value.trim(),
          email: F.em.i.value.trim(),
          subject: t,
          category: t,
          message: F.ms.i.value.trim(),
          page: 'Contact page',
        }),
        done(),
        wait(700),
      ]);
    } catch (err) {
      lock(false);
      ask({
        h: 'It didn\u2019t|go through.',
        p: (err.userFacing ? err.message + ' ' : '') + 'Your letter is still here, word for word.',
        mail: true,
        b: 'Try again',
        do: send,
      });
      return;
    }
    forget();
    pen.classList.add('gone');
    psh.style.opacity = 0;
    act(null);
    const folding = ask({ h: 'Folding|it up.' });
    if (!wide.matches) await folding;
    if (!calm)
      await post().catch(() =>
        sheet
          .animate([{}, { opacity: 0, transform: 'translateY(-24px)' }], { duration: 600, easing: 'ease-in', fill: 'forwards' })
          .finished.then((a) => {
            sheet.style.visibility = 'hidden';
            a.cancel();
          }),
      );
    sent = true;
    lock(false);
    const n = first(),
      m = F.em.i.value.trim();
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    ask({
      h: `Thank you,|${n}.`,
      p: $('thanks').textContent.trim(),
      after: 1,
    });
    reply([
      `Dear ${n},`,
      ...$('answer')
        .innerHTML.split(/<br\s*\/?>/i)
        .map((t) => plain(t).replace('{email}', m).replace('{name}', n)),
    ]);
  }
  const plain = (h) => {
    const d = document.createElement('div');
    d.innerHTML = h;
    return d.textContent.trim();
  };

  /* Bishal's card writes back */
  const RP = $('reply'),
    RT = $('rt'),
    SIG = $('sig');
  let rid = 0;
  /* a long email address gets a slightly smaller line instead of being cut in two */
  const whole = (k) => {
    const words = [[]];
    for (const n of k.children) n.textContent.trim() ? words.at(-1).push(n) : words.push([]);
    const cutUp = () =>
      words.some((w) => w.length && Math.abs(w[0].getBoundingClientRect().top - w.at(-1).getBoundingClientRect().top) > 4);
    for (let size = 0.95; size > 0.55 && cutUp(); size -= 0.05) k.style.fontSize = size + 'em';
  };
  async function reply(lines, signed = true) {
    const me = ++rid;
    sheet.hidden = true;
    RT.replaceChildren();
    SIG.classList.remove('on');
    RP.hidden = false;
    SIG.hidden = !signed;
    const all = [];
    for (const t of lines.filter(Boolean)) {
      const p = document.createElement('p'),
        a = document.createElement('span'),
        k = document.createElement('span');
      a.className = 'sr';
      a.textContent = t;
      k.className = 'k';
      k.setAttribute('aria-hidden', 'true');
      p.append(a, k);
      RT.append(p);
      all.push(...spans(k, t));
      whole(k);
    }
    if (!calm)
      await RP.animate(
        [
          { opacity: 0, transform: 'translateY(26px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 900, easing: 'cubic-bezier(.22,.61,.36,1)' },
      ).finished;
    if (me !== rid) return;
    const o = at(all[0]);
    place(o.x + 120, o.y + 80, 1);
    idleAt = null;
    pen.classList.remove('gone');
    await wait(calm ? 0 : 350);
    if (me !== rid) return;
    write(all);
    await done();
    if (me !== rid) return;
    if (!signed) return;
    SIG.classList.add('on');
    if (calm) return;
    const b = SIG.getBoundingClientRect(),
      a = stage.getBoundingClientRect(),
      X = b.left - a.left,
      Y = b.top - a.top,
      t0 = performance.now(),
      from = { ...P };
    requestAnimationFrame(function go(t) {
      if (me !== rid) return;
      const u = (t - t0) / 1300;
      if (u < 1) {
        const e = u * u * (3 - 2 * u),
          j = Math.min(1, u * 7);
        place(
          from.x + (X + b.width * e - from.x) * j,
          from.y + (Y + b.height * (0.52 + 0.3 * Math.sin(u * 19) * (1 - u * 0.4)) - from.y) * j,
          0.12,
        );
        requestAnimationFrame(go);
      } else {
        if (!wide.matches) {
          pen.classList.add('gone'); // small paper: nothing lies on Bishal's words
          psh.style.opacity = 0;
          return;
        }
        idleAt = () => ({ x: Math.min(X + b.width + 34, stage.clientWidth - 70), y: Y + b.height * 0.82 });
        run();
      }
    });
  }

  function clear(keep) {
    flush();
    Q.length = 0;
    sent = false;
    step = top_ = topic = -1;
    if (!keep) pre = -1;
    for (const f of Object.values(F)) {
      f.i.value = '';
      f.v = [];
      f.m.replaceChildren(...(f.z ? [f.z] : []));
      f.m.style.fontSize = f.i.style.fontSize = '';
      f.b.classList.add('hush');
      f.b.classList.remove('act', 'bad');
    }
    tp.replaceChildren();
    tp.tabIndex = -1;
    sg.replaceChildren();
    for (const s of sheet.querySelectorAll('[data-w] .k span')) s.className = '';
    rid++;
    RP.hidden = true;
    sheet.hidden = false;
    sheet.style.visibility = '';
  }
  const closed = !!SITE.formClosed;
  let life = 0;
  async function begin(focus = true) {
    const me = ++life;
    const again = sent;
    clear(pre >= 0);
    idleAt = null;
    ask(null, !again);
    if (again && !calm)
      sheet.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 600, easing: 'cubic-bezier(.22,.61,.36,1)' },
      );
    const o = at(lead(0)[0]);
    place(o.x + (wide.matches ? 150 : 90), o.y + 90, 1);
    await wait(calm ? 0 : 500);
    if (me !== life) return;
    pen.classList.remove('gone');
    place(P.x, P.y, 1);
    await wait(calm ? 0 : 350);
    if (me !== life) return;
    write(lead(0));
    await done();
    await wait(calm ? 0 : 250);
    if (me !== life) return;
    to(0, focus);
  }

  /* ---------- fold and post: the letter is painted once, then post.js bends it as real paper ---------- */
  const img = (u) =>
    new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = u;
    });
  const pics = Promise.all([img(BB.asset('assets/img/letter/cotton.webp')), img(BB.asset('assets/img/logo-mark.png'))]).then(
    ([paper, logo]) => {
      const c = document.createElement('canvas');
      c.width = logo.width;
      c.height = logo.height;
      const g = c.getContext('2d');
      g.drawImage(logo, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#f3efe6';
      g.fillRect(0, 0, c.width, c.height);
      return { paper, logo, logoW: c };
    },
  );
  function paintSheet(im, ink) {
    const W = sheet.offsetWidth,
      H = sheet.offsetHeight,
      k = ink ? Math.min(2, Math.max(1.5, devicePixelRatio || 1)) : 1,
      c = document.createElement('canvas');
    c.width = Math.round(W * k);
    c.height = Math.round(H * k);
    const g = c.getContext('2d');
    g.scale(c.width / W, c.height / H);
    const p = g.createPattern(im.paper, 'repeat');
    p.setTransform(new DOMMatrix().scale(384 / im.paper.width));
    g.fillStyle = p;
    g.fillRect(0, 0, W, H);
    for (const [d, a] of [
      [46, 0.1],
      [5, 0.13],
    ])
      for (const [x0, y0, x1, y1] of [
        [0, 0, d, 0],
        [W, 0, W - d, 0],
        [0, 0, 0, d],
        [0, H, 0, H - d],
      ]) {
        const q = g.createLinearGradient(x0, y0, x1, y1);
        q.addColorStop(0, `rgba(90,71,36,${a * 0.62})`);
        q.addColorStop(0.5, `rgba(90,71,36,${a * 0.16})`);
        q.addColorStop(1, 'rgba(90,71,36,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, W, H);
      }
    if (ink) {
      const s = stage.getBoundingClientRect(),
        l = sheet.querySelector('.lh').getBoundingClientRect(),
        r = Math.min(l.width / im.logo.width, l.height / im.logo.height);
      g.globalAlpha = 0.9;
      g.drawImage(
        im.logo,
        l.left - s.left + (l.width - im.logo.width * r) / 2,
        l.top - s.top + (l.height - im.logo.height * r) / 2,
        im.logo.width * r,
        im.logo.height * r,
      );
      g.globalAlpha = 1;
      g.fillStyle = INK;
      let f = 0;
      g.fontKerning = 'none';
      for (const n of sheet.querySelectorAll('.k .on')) {
        if (!n.textContent.trim()) continue;
        const o = at(n);
        if (o.f !== f) g.font = `${(f = o.f)}px ${FN}`;
        g.fillText(n.textContent, o.x, o.y);
      }
    }
    return c;
  }
  async function post() {
    const im = await pics;
    const r0 = stage.getBoundingClientRect(),
      want = wide.matches ? (innerHeight + HEAD) / 2 : innerHeight * 0.54,
      y = scrollY + r0.top + Math.min(sheet.offsetHeight, innerHeight * 1.4) / 2 - want,
      far = !wide.matches || Math.abs(y - scrollY) > 40;
    if (far) {
      const a = scrollY,
        b = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)),
        t0 = performance.now();
      await new Promise((ok) =>
        requestAnimationFrame(function go(t) {
          const u = Math.min(1, Math.max(0, (t - t0) / 520));
          scrollTo({ top: a + (b - a) * u * u * (3 - 2 * u), behavior: 'instant' });
          u < 1 ? requestAnimationFrame(go) : ok();
        }),
      );
    }
    const r = sheet.getBoundingClientRect(),
      sh = document.createElement('div');
    sh.className = 'shd';
    sh.style.height = r.height + 'px';
    await window.postLetter({
      letter: paintSheet(im, true),
      blank: paintSheet(im, false),
      paper: im.paper,
      logo: im.logo,
      logoW: im.logoW,
      rect: { x: r.left, y: r.top, w: r.width, h: r.height },
      from: F.nm.i.value.trim(),
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(),
      dark: root.dataset.theme !== 'light',
      manual: window.__manual, // set only by the animation test
      shown() {
        stage.append(sh);
        sheet.style.visibility = 'hidden';
        requestAnimationFrame(() => requestAnimationFrame(() => (sh.style.opacity = 0)));
        setTimeout(() => sh.remove(), 900);
      },
      phase(n) {
        ask(n === 'seal' ? { h: 'Sealing|it.' } : { h: 'And|it\u2019s away.' });
      },
    });
  }

  /* ---------- what can we connect about ---------- */
  {
    const list = $('topics'),
      nv = $('nv');
    let open = 0;
    const set = (i) => {
      open = i;
      [...list.children].forEach((li, k) => {
        const b = li.querySelector('h3 button'),
          m = li.querySelector('.tm');
        li.classList.toggle('on', k === i);
        m.id = 'lt-topic-' + k;
        b.setAttribute('aria-controls', m.id);
        b.setAttribute('aria-expanded', k === i);
      });
      const t = topics()[i];
      if (!t) return;
      nv.classList.remove('wr');
      nv.textContent = t.phrase + '.';
      nv.style.fontSize = '';
      const over = nv.scrollWidth / nv.clientWidth;
      if (over > 1) nv.style.fontSize = 1 / over + 'em';
      void nv.offsetWidth;
      nv.classList.add('wr');
    };
    list.addEventListener('click', (e) => {
      const li = e.target.closest('li'),
        i = [...list.children].indexOf(li);
      if (e.target.closest('h3 button')) set(li.classList.contains('on') && !wide.matches ? -1 : i);
      else if (e.target.closest('.go')) startWith(i);
    });
    new MutationObserver(() => set(open)).observe(list, { childList: true });
    set(0);
    const c = pen.cloneNode(true),
      z = psh.cloneNode(true);
    for (const e of [c, z]) {
      e.removeAttribute('id');
      e.classList.remove('gone');
    }
    c.style.cssText = 'left:47%;top:84%;transform:rotate(14deg)';
    z.style.cssText = 'left:48.5%;top:85%;transform:rotate(56deg);opacity:.2';
    document.querySelector('.lt .nt').append(z, c);
  }
  async function startWith(i) {
    if (busy || closed) return;
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    pre = i;
    if (sent || step < 0) {
      if (sent) begin();
      return;
    }
    if (top_ > 0) {
      choose(i);
      return;
    }
    if (ASK[0].ok()) choose(i);
    else F.nm.i.focus({ preventScroll: true });
  }

  /* ---------- start ---------- */
  /* fixed lines become ink; screen readers get the plain sentence */
  for (const e of sheet.querySelectorAll('[data-w]')) {
    const t = e.textContent,
      k = document.createElement('span'),
      a = document.createElement('span');
    k.className = 'k';
    k.setAttribute('aria-hidden', 'true');
    a.className = 'sr';
    a.textContent = t;
    e.replaceChildren(a, k);
    spans(k, t);
  }
  stage.classList.add('ready');
  let rw = innerWidth;
  addEventListener('resize', () => {
    if (rw !== innerWidth) {
      rw = innerWidth;
      Object.values(F).forEach(shrink);
      if (sg.firstChild) fit(sg, 14);
      run();
    }
  });
  const draft = () => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT));
      return d && d.s >= 0 && (d.n || d.m) ? d : null;
    } catch (_) {
      return null;
    }
  };
  function resume(d) {
    pen.classList.remove('gone');
    for (const [id, v] of [
      ['nm', d.n],
      ['ms', d.m],
      ['em', d.e],
    ]) {
      F[id].i.value = v || '';
      sync(F[id]);
    }
    const list = topics();
    topic = list[d.t] ? d.t : -1;
    const s = topic < 0 ? Math.min(d.s, 1) : d.s;
    for (let k = 0; k <= s; k++) {
      write(lead(k));
      if (ASK[k].f) F[ASK[k].f].b.classList.remove('hush');
    }
    if (topic >= 0) {
      tp.tabIndex = 0;
      write(spans(tp, list[topic].phrase + '.'));
    }
    flush();
    top_ = s;
    to(s, false);
  }
  const loaded = () =>
    new Promise((ok) => {
      if (!root.classList.contains('has-loader')) return ok();
      const m = new MutationObserver(() => {
        if (root.classList.contains('has-loader')) return;
        m.disconnect();
        ok();
      });
      m.observe(root, { attributes: true, attributeFilter: ['class'] });
    });
  (async () => {
    const fonts = Promise.all([document.fonts.load(`20px ${FN}`, 'Dear'), document.fonts.load('800 20px Manrope', 'SENT')]).catch(
      () => {},
    );
    await Promise.all([loaded(), Promise.race([fonts, wait(2500)])]);
    const m = document.createElement('canvas').getContext('2d');
    m.font = `100px ${FN}`;
    const x = m.measureText('x');
    asc = (x.fontBoundingBoxAscent || 90) / 100;
    dsc = (x.fontBoundingBoxDescent || 40) / 100;
    if (preview) {
      /* inside the admin preview the page stands still, so its own heading can be edited */
      for (const n of sheet.querySelectorAll('[data-w] .k span')) n.classList.add('on');
    } else if (closed) {
      ask({ h: 'Letters are|closed for now.', p: 'My email address is on the card here.', top: true }, true);
      reply([SITE.formClosedNote || 'My letterbox is closed at the moment. Please use my email address instead.'], false);
    } else {
      const d = draft();
      if (d) resume(d);
      else begin();
    }
  })();
}
