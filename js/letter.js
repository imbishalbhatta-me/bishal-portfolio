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
    preview = !!(window.BBCMS && window.BBCMS.preview),
    HEAD = parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || 72;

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
    sg = $('sg'),
    env = $('env');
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
    const w = wide.matches ? 0.86 : 0.7,
      gone = pen.classList.contains('gone');
    /* near the top of the window the hand leans the pen over, so it never slips under the header */
    const room = y - h * 13 + stage.getBoundingClientRect().top - HEAD - 10,
      lean = (Math.acos(Math.min(1, Math.max(0.2, room / (200 * w)))) * 180) / Math.PI,
      a = Math.max(37 + h * 2.5, lean);
    pen.style.transform = `translate(${x + h * 5}px,${y - h * 13}px) scale(${w}) rotate(${a - 37}deg)`;
    pen.style.opacity = room < 26 ? 0 : '';
    psh.style.transform = `translate(${x + h * 11}px,${y + h * 5}px) scale(${w}) rotate(${a + (90 - a) * 0.3}deg)`;
    psh.style.opacity = gone || room < 26 ? 0 : 0.2 - 0.07 * h;
  };
  addEventListener('scroll', () => !cur && !pen.classList.contains('gone') && place(P.x, P.y, P.h), { passive: true });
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
        /* words typed while a fold is still opening wait until there is paper under them */
        while (Q.length && !cur && !(Q[0].typed && sheet.classList.contains('opening'))) {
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
      while (!Q.length && drained.length) drained.shift()();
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

  /* ---------- the letter arrives folded and opens as it is written ---------- */
  let level = 0;
  const creases = [];
  const levelOf = (n) => (wide.matches ? (n < 2 ? 0 : n < 3 ? 1 : 2) : n < 1 ? 0 : 2);
  const setLevel = (l) => {
    level = l;
    sheet.dataset.level = l;
    env.classList.toggle('under', l > 1);
  };
  /* returns a promise only when a fold really opens, so focus stays inside the tap otherwise */
  function unfold(n) {
    const l = levelOf(n);
    if (l <= level) return null;
    const a = sheet.offsetHeight,
      A = stage.offsetHeight;
    setLevel(l);
    env.classList.remove('under');
    const b = sheet.offsetHeight,
      B = stage.offsetHeight,
      pp = sheet.querySelector('.pp');
    if (b - a < 30) return null;
    creases.push(a);
    const c = document.createElement('i');
    c.className = 'crease';
    c.style.top = a + 'px';
    pp.append(c);
    if (calm) {
      env.classList.toggle('under', l > 1);
      return null;
    }
    pp.style.bottom = b - a + 'px';
    c.style.opacity = 0;
    sheet.classList.add('opening');
    const o = { duration: 1000, easing: 'cubic-bezier(.33,.02,.2,1)' };
    if (B !== A) stage.animate([{ height: A + 'px' }, { height: B + 'px' }], o);
    return swing(a, b - a).then((cv) => {
      pp.style.bottom = '';
      c.style.opacity = '';
      sheet.classList.remove('opening');
      env.classList.toggle('under', level > 1);
      cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => cv.remove());
    });
  }
  let cotton = null;
  /* The next panel swings out from behind the letter. The free end trails behind the crease,
     so the paper bends; it falls a little too far, towards the reader, and settles. */
  function swing(top, len) {
    const W = sheet.offsetWidth,
      M = 70,
      k = Math.min(2, devicePixelRatio || 1),
      cv = document.createElement('canvas'),
      hh = Math.round(len * 1.12 + M),
      g = cv.getContext('2d'),
      tex = document.createElement('canvas'),
      tg = tex.getContext('2d');
    cv.className = 'swing';
    cv.width = (W + 2 * M) * k;
    cv.height = hh * k;
    cv.style.cssText = `left:${-M}px;top:${top}px;width:${W + 2 * M}px;height:${hh}px`;
    tex.width = W * k;
    tex.height = Math.ceil(len) * k;
    tg.scale(k, k);
    tg.fillStyle = '#f9f7f1';
    tg.fillRect(0, 0, W, len + 1);
    if (cotton) {
      const p = tg.createPattern(cotton, 'repeat');
      p.setTransform(new DOMMatrix().translate(0, -top).scale(420 / cotton.width));
      tg.fillStyle = p;
      tg.fillRect(0, 0, W, len + 1);
    }
    for (const [x0, x1] of [
      [0, 40],
      [W, W - 40],
    ]) {
      const q = tg.createLinearGradient(x0, 0, x1, 0);
      q.addColorStop(0, 'rgba(90,71,36,.13)');
      q.addColorStop(1, 'rgba(90,71,36,0)');
      tg.fillStyle = q;
      tg.fillRect(0, 0, W, len + 1);
    }
    sheet.querySelector('.pp').after(cv);
    const F = 1300, // distance of the eye
      EYE = -90,
      FALL = 640,
      LAG = 150,
      END = 1650,
      DS = 2,
      n = Math.ceil(len / DS),
      Y = new Float32Array(n + 1),
      S = new Float32Array(n + 1),
      G = new Float32Array(n + 1);
    const angle = (t) => {
      if (t <= 0) return Math.PI;
      if (t < FALL) {
        const u = t / FALL;
        return Math.PI * (1 - u * u * (1.9 - 0.9 * u));
      }
      const u = (t - FALL) / 1000;
      return -0.4 * Math.exp(-u * 5.2) * Math.sin(u * 10.5);
    };
    const draw = (t) => {
      let y = 0,
        z = 0,
        low = 0;
      Y[0] = 0;
      S[0] = 1;
      for (let i = 0; i <= n; i++) {
        const q = i / n,
          a = angle(t - LAG * Math.pow(q, 1.4)) * (t > END - 300 ? Math.max(0, (END - t) / 300) : 1);
        G[i] = a;
        if (!i) continue;
        y += Math.cos(a) * DS;
        z -= Math.sin(a) * DS;
        const s = F / (F - z);
        S[i] = s;
        Y[i] = EYE + (y - EYE) * s;
        low = Math.max(low, Y[i]);
      }
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, W + 2 * M, hh);
      if (low < 1) return;
      /* its shadow on whatever lies below: wide and faint while it is up, close when it is down */
      const up = Math.min(1, Math.abs(z) / len);
      g.save();
      g.shadowColor = `rgba(0,0,0,${0.5 - 0.25 * up})`;
      g.shadowBlur = (16 + 46 * up) * k;
      g.shadowOffsetY = (8 + 26 * up) * k;
      g.fillStyle = '#d9d4c8';
      g.beginPath();
      const w1 = (W * S[n]) / 2;
      g.moveTo(M + 2, 0);
      g.lineTo(M + W - 2, 0);
      g.lineTo(M + W / 2 + w1 - 2, Math.max(1, low - 2));
      g.lineTo(M + W / 2 - w1 + 2, Math.max(1, low - 2));
      g.fill();
      g.restore();
      /* one screen row at a time: which part of the paper is nearest there, how wide and how lit it is */
      g.setTransform(1, 0, 0, 1, 0, 0);
      const px = k > 1.4 ? 2 : 1,
        end = Math.min(hh * k, low * k);
      for (let r = 0; r < end; r += px) {
        const yy = Math.min((r + px / 2) / k, low - 0.01);
        let i = 1;
        while (i <= n && (Y[i - 1] - yy) * (Y[i] - yy) > 0) i++;
        if (i > n) continue;
        const f = Y[i] === Y[i - 1] ? 0 : (yy - Y[i - 1]) / (Y[i] - Y[i - 1]),
          w = W * (S[i - 1] + (S[i] - S[i - 1]) * f) * k,
          x = (M + W / 2) * k - w / 2,
          a = G[i - 1] + (G[i] - G[i - 1]) * f,
          rh = Math.min(px, end - r);
        g.drawImage(tex, 0, Math.min(tex.height - 1, Math.max(0, (i - 1 + f) * DS * k)), tex.width, 1, x, r, w, rh);
        const dim = a > 0 ? 0.6 * Math.pow(Math.sin(Math.min(a, Math.PI / 2)), 0.9) : 0.32 * a;
        g.fillStyle = dim > 0 ? `rgba(38,30,18,${dim})` : `rgba(255,255,255,${-dim * 1.6})`;
        g.fillRect(x, r, w, rh);
      }
      g.setTransform(k, 0, 0, k, 0, 0);
      /* the panel above keeps the light off the crease */
      const ao = Math.max(0, Math.sin(Math.max(0, Math.min(Math.PI / 2, G[4])))) * 0.4;
      if (ao > 0.01) {
        const q = g.createLinearGradient(0, 0, 0, 46);
        q.addColorStop(0, `rgba(20,14,6,${ao})`);
        q.addColorStop(1, 'rgba(20,14,6,0)');
        g.fillStyle = q;
        g.fillRect(M, 0, W, Math.min(46, low));
      }
    };
    return new Promise((ok) => {
      let t = 230, // the part hidden behind the letter is skipped
        l = 0;
      requestAnimationFrame(function go(now) {
        if (l) t += Math.min(40, now - l);
        l = now;
        draw(Math.min(t, END));
        if (window.__swing) window.__swing(t);
        t < END ? requestAnimationFrame(go) : ok(cv);
      });
    });
  }
  function foldUp() {
    creases.length = 0;
    sheet.querySelectorAll('.crease').forEach((c) => c.remove());
    setLevel(0);
  }

  /* ---------- the conversation ---------- */
  let step = -1,
    top_ = -1,
    topic = -1,
    busy = false,
    sent = false;
  const mailTo = SITE.person?.email || '';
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
      if (fine)
        u.addEventListener('keydown', (e) => {
          const s = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!s) return;
          e.preventDefault();
          const all = [...u.querySelectorAll('button')];
          all[(all.indexOf(document.activeElement) + s + all.length) % all.length].focus();
        });
    }
    if (ASK.includes(d) || d.mail) {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'lk cancel';
      c.id = 'lt-cancel';
      c.onclick = () => (dirty() ? cancel() : restore());
      q.append(c);
    }
    if (d.after) {
      const n = document.createElement('div');
      n.className = 'wh';
      if (copy) {
        const k = document.createElement('button');
        k.type = 'button';
        k.id = 'lt-copy';
        k.textContent = 'Keep a copy of your letter';
        k.onclick = () => saveCopy(k);
        n.append(k);
      }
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
  /* ---------- changing your mind ---------- */
  let bin = null;
  const dirty = () => F.nm.i.value.trim() || F.ms.i.value.trim() || F.em.i.value.trim() || topic >= 0;
  async function cancel() {
    if (busy) return;
    bin = { n: F.nm.i.value, m: F.ms.i.value, e: F.em.i.value, t: topic, s: top_ };
    const me = ++life;
    qn++;
    q.classList.add('out');
    pen.classList.add('gone');
    psh.style.opacity = 0;
    act(null);
    document.activeElement?.blur?.();
    Q.length = 0;
    nib.style.opacity = 0;
    if (!calm)
      await sheet.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: 'translate(-3%, 10px) rotate(-1.5deg)', opacity: 1, offset: 0.28, easing: 'cubic-bezier(.5,0,.9,.5)' },
          { transform: 'translate(17%, 74%) rotate(11deg)', opacity: 1, offset: 0.78 },
          { transform: 'translate(24%, 104%) rotate(15deg)', opacity: 0 },
        ],
        { duration: 820, easing: 'ease-out' },
      ).finished;
    if (me !== life) return;
    nib.style.opacity = '';
    pre = -1;
    forget();
    sent = false;
    begin(true);
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }
  function restore() {
    if (!bin || busy) return;
    const d = bin;
    bin = null;
    life++;
    clear();
    act(null);
    resume(d);
    if (!calm)
      sheet.animate([{ transform: 'translate(12%, 40%) rotate(8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: 720,
        easing: 'cubic-bezier(.2,.7,.2,1)',
      });
  }
  /* The first line at the end of the page: a name written there goes on in the letter above. */
  const note = $('note'),
    noteName = $('note-name');
  let noteOwn = false; // a name typed here waits for its button
  noteName?.addEventListener('input', () => (noteOwn = !!noteName.value.trim()));
  function noteSync() {
    if (!note) return;
    note.hidden = closed || preview;
    if (!noteOwn) noteName.value = sent ? '' : F.nm.i.value;
    note.querySelector('.go b').textContent = sent ? 'Write another letter' : F.ms.i.value.trim() || topic >= 0 ? 'Continue my letter' : 'Start my letter';
  }
  note?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy || closed) return;
    const v = noteName.value.trim();
    noteOwn = false;
    called = performance.now() + 4000;
    noteName.blur();
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    if (sent || step < 0) {
      life++;
      clear();
      act(null);
      resume({ n: v, m: '', e: '', t: -1, s: v ? 1 : 0 });
      return;
    }
    if (v && v !== F.nm.i.value.trim()) {
      F.nm.i.value = v;
      sync(F.nm);
      if (top_ === 4) sign().forEach((n) => n.classList.add('on'));
      keep();
    }
    if (step === 0 && ASK[0].ok()) next();
    else if (ASK[step]?.f && fine) F[ASK[step].f].i.focus({ preventScroll: true });
  });
  function refresh() {
    noteSync();
    const c = $('cancel');
    if (c) {
      const w = dirty() ? 'Cancel this letter' : bin ? 'Bring my letter back' : '';
      c.textContent = w;
      c.hidden = !w;
    }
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
    /* whoever has scrolled on past the letter is left alone, unless a button called them back */
    if (paper.bottom < HEAD + 80 && performance.now() > called) return;
    if (step > 0) d = Math.max(d, paper.top - HEAD - 10);
    if (Math.abs(d) > 6) scrollBy({ top: d, behavior: calm ? 'auto' : 'smooth' });
  }
  let vt = 0,
    called = 0;
  const viewSoon = () => {
    clearTimeout(vt);
    vt = setTimeout(view, 90);
  };
  window.visualViewport?.addEventListener('resize', () => {
    if (sheet.contains(document.activeElement)) viewSoon();
  });
  for (const f of Object.values(F)) f.i.addEventListener('input', () => (viewSoon(), refresh()));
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
    const a = ASK[n];
    const opening = unfold(n);
    const p0 = wide.matches || !opening ? ask(a) : null;
    if (a.f) {
      const f = F[a.f];
      if (opening && focus && (fine || n)) {
        f.b.classList.remove('hush');
        f.i.focus({ preventScroll: true });
      }
      if (opening) {
        idleAt = null;
        await opening;
        if (step !== n) return;
      }
      f.b.classList.remove('hush');
      act(f);
      idleAt = tail(f);
      if (focus && (fine || n)) f.i.focus({ preventScroll: true });
    } else {
      if (opening) {
        await opening;
        if (step !== n) return;
      }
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
    const p = p0 || ask(a);
    if (wide.matches) write(unwritten(n));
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
    if (fine && focus && wide.matches && !a.f) {
      await done();
      if (step !== n || busy) return;
      (n === 1 ? q.querySelector('.op [aria-pressed="true"]') || q.querySelector('.op button') : $('go'))?.focus({ preventScroll: true });
    }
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
  /* Enter goes on. In the letter itself Shift and Enter start a new line;
     phones have no Shift there, so their Enter key keeps making new lines. */
  for (const id of ['nm', 'ms', 'em'])
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && !(id === 'ms' && (e.shiftKey || !fine))) {
        e.preventDefault();
        if (e.repeat) return;
        const k = { nm: 0, ms: 2, em: 3 }[id];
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
    let here;
    try {
      if ($('trap').value) throw new Error('trap');
      [here] = await Promise.all([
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
    await keepCopy();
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
      p: [$('thanks').textContent, here?.letters && 'My answer will wait for you here: open this website again on this device.', $('when').textContent].map((t) => (t || '').trim()).filter(Boolean).join(' '),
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
    env.hidden = true;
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
          /* from the side the envelope left to; a pushed sheet slows down by friction */
          { transform: `translateX(${innerWidth - RP.getBoundingClientRect().left + 60}px) rotate(5deg)` },
          { transform: 'none' },
        ],
        { duration: 1250, easing: 'cubic-bezier(.12,.72,.2,1)' },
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
    foldUp();
    env.hidden = false;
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
    if (!calm) {
      const o = { duration: 1000, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' };
      env.animate([{ opacity: 0, transform: 'translateY(70px) rotate(2deg)' }, { opacity: 1 }], { ...o, delay: 160 });
      sheet.animate([{ opacity: 0, transform: 'translateY(46px) rotate(-1.2deg)' }, { opacity: 1, transform: 'none' }], o);
    }
    const o = at(lead(0)[0]);
    place(o.x + (wide.matches ? 150 : 90), o.y + 90, 1);
    await wait(calm ? 0 : 420);
    if (me !== life) return;
    pen.classList.remove('gone');
    place(P.x, P.y, 1);
    await wait(calm ? 0 : 160);
    if (me !== life) return;
    write(lead(0));
    if (focus && fine) {
      /* whoever starts typing straight away is not kept waiting for the pen */
      F.nm.b.classList.remove('hush');
      F.nm.i.focus({ preventScroll: true });
    }
    await done();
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
      cotton = paper;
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
  function paintSheet(im, ink, sharp) {
    const W = sheet.offsetWidth,
      H = sheet.offsetHeight,
      k = sharp || (ink ? Math.min(2, Math.max(1.5, devicePixelRatio || 1)) : 1),
      c = document.createElement('canvas');
    c.width = Math.round(W * k);
    c.height = Math.round(H * k);
    const g = c.getContext('2d');
    g.scale(c.width / W, c.height / H);
    const p = g.createPattern(im.paper, 'repeat');
    p.setTransform(new DOMMatrix().scale(420 / im.paper.width));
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
    for (const y of creases) {
      const q = g.createLinearGradient(0, y - 5, 0, y + 5);
      q.addColorStop(0, 'rgba(90,71,36,0)');
      q.addColorStop(0.45, 'rgba(90,71,36,.11)');
      q.addColorStop(0.55, 'rgba(255,255,255,.55)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, y - 5, W, 10);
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
  /* The visitor's own copy: the letter as it was sent, on the page's colour */
  let copy = null;
  async function keepCopy() {
    copy = null;
    try {
      const im = await pics,
        c = paintSheet(im, true, Math.max(2, Math.min(3, 1300 / sheet.offsetWidth))),
        o = document.createElement('canvas'),
        g = o.getContext('2d'),
        m = Math.round(c.width * 0.09),
        dark = root.dataset.theme !== 'light';
      o.width = c.width + 2 * m;
      o.height = c.height + 2 * m;
      g.fillStyle = dark ? '#1a1a1a' : '#f5f2ec';
      g.fillRect(0, 0, o.width, o.height);
      g.shadowColor = dark ? 'rgba(0,0,0,.7)' : 'rgba(74,60,34,.34)';
      g.shadowBlur = m * 0.6;
      g.shadowOffsetY = m * 0.22;
      g.drawImage(c, m, m);
      copy = await new Promise((ok) => o.toBlob(ok, 'image/jpeg', 0.92));
    } catch (_) {}
  }
  async function saveCopy(b) {
    const name = 'my-letter-to-bishal.jpg';
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare) {
        const f = new File([copy], name, { type: 'image/jpeg' });
        if (navigator.canShare({ files: [f] })) return await navigator.share({ files: [f] });
      }
    } catch (e) {
      if (e.name === 'AbortError') return; // closed by the visitor
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(copy);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    b.textContent = 'Saved';
    setTimeout(() => (b.textContent = 'Keep a copy of your letter'), 2400);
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
        ask({ h: { seal: 'Sealing|it.', press: 'Press|the seal.', away: 'And|it\u2019s away.' }[n] });
      },
    });
  }

  /* ---------- what can we connect about ---------- */
  {
    const list = $('topics'),
      ls = $('ls'),
      ev = $('ev'),
      tv = ev.parentNode,
      home = tv.parentNode;
    let open = -1,
      hov = 0;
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
      [...ls.children].forEach((l, k) => l.classList.toggle('up', k === i));
      ev.classList.toggle('open', i >= 0);
    };
    /* Phones: the envelope travels into the tapped topic, so the name, its letter and the button
       share one screen. The page jumps to its new layout at once and every part glides there
       from where it was, so nothing is measured or laid out while it moves. */
    const go = (i) => {
      const li = list.children[i],
        was = list.children[open],
        parts = [...document.querySelectorAll('.lt-page, .lt-topics, .ct-close, .site-footer')],
        inner = [home.querySelector('h2'), ...list.children],
        y = (e) => e.getBoundingClientRect().top,
        before = new Map([...parts, ...inner, tv].map((e) => [e, y(e)])),
        size = tv.offsetWidth,
        anchor = li || was,
        ease = { duration: 620, easing: 'cubic-bezier(.3,.75,.2,1)' };
      let ghost = null;
      if (was && !calm) {
        ghost = was.querySelector('.tm').cloneNode(true);
        ghost.removeAttribute('id');
        ghost.className = 'tm ghost';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
      }
      set(-1);
      if (li) li.querySelector('.tm > div').prepend(tv);
      else home.append(tv);
      [...list.children].forEach((e, k) => e.classList.toggle('on', k === i));
      const top = li ? HEAD + 6 : before.get(anchor);
      scrollBy({ top: y(anchor) - top, behavior: 'instant' });
      if (calm) return set(i);
      const by = new Map([...before].map(([e, t]) => [e, t - y(e)]));
      const slide = (e, d, more = '') => (d || more) && e.animate([{ transform: `translateY(${d}px)${more}` }, { transform: 'none' }], ease);
      parts.forEach((e) => slide(e, by.get(e)));
      const sec = by.get(home.closest('.lt-topics'));
      inner.forEach((e) => slide(e, by.get(e) - sec));
      if (li && !was) {
        const s = size / tv.offsetWidth;
        tv.style.transformOrigin = '50% 0';
        slide(tv, by.get(tv) - by.get(li), ` scale(${s})`);
      } else tv.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { ...ease, duration: 420 });
      if (li)
        for (const e of li.querySelectorAll('.tm p:not(.ev-s p), .go'))
          e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 240, easing: 'ease-out', fill: 'backwards' });
      if (ghost) {
        was.append(ghost);
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => ghost.remove());
      }
      open = i;
      clearTimeout(hov);
      if (li) hov = setTimeout(() => open === i && set(i), was ? 180 : 380); // it opens as it arrives
    };
    wide.addEventListener('change', () => {
      clearTimeout(hov);
      home.append(tv);
      set(-1);
    });
    const build = () => {
      for (const e of list.querySelectorAll('.tv')) if (e !== tv) e.remove();
      if (!tv.isConnected) home.append(tv);
      /* wide screens: the list keeps its height; the open row takes room from the others */
      const n = list.children.length,
        all = Math.max(n * 66, Math.min(n * 92, innerHeight - HEAD - 84 - home.querySelector('h2').offsetHeight)),
        big = Math.min(158, all);
      list.style.setProperty('--all', all + 'px');
      list.style.setProperty('--big', n > 1 && all > big ? (big * (n - 1)) / (all - big) : 1);
      ls.replaceChildren(
        ...topics().map((t, k) => {
          const l = document.createElement('div');
          l.className = 'ev-s';
          l.style.setProperty('--n', k);
          for (const s of ['Dear Bishal,', "I'm writing about", t.phrase + '.']) {
            const p = document.createElement('p');
            p.textContent = s;
            l.append(p);
          }
          const m = document.createElement('img');
          m.src = BB.asset('assets/img/logo-mark.png');
          m.alt = '';
          l.append(m);
          return l;
        }),
      );
      set(open);
    };
    const start = (i) => {
      const l = ls.children[i];
      clearTimeout(hov);
      if (fine && wide.matches) setTimeout(() => set(-1), 1300);
      if (!calm && l) {
        l.classList.add('off');
        setTimeout(() => l.classList.remove('off'), 1300);
      }
      startWith(i);
    };
    const row = (e) => [...list.children].indexOf(e.target.closest('li'));
    list.addEventListener('click', (e) => {
      const i = row(e);
      if (i < 0) return;
      if (e.target.closest('.go') || (fine && wide.matches)) start(i);
      else if (wide.matches) set(i);
      else if (e.target.closest('.ev-s.up')) start(i);
      else if (e.target.closest('h3 button')) go(open === i ? -1 : i);
    });
    if (fine) {
      list.addEventListener('pointerover', (e) => {
        const i = row(e);
        clearTimeout(hov);
        if (wide.matches && i >= 0 && i !== open) hov = setTimeout(() => set(i), 70);
      });
      const away = () => {
        clearTimeout(hov);
        if (wide.matches) hov = setTimeout(() => set(-1), 260);
      };
      list.addEventListener('pointerleave', away);
      ev.addEventListener('pointerleave', away);
      ev.addEventListener('pointerenter', () => open >= 0 && clearTimeout(hov));
      list.addEventListener('focusout', (e) => !list.contains(e.relatedTarget) && !list.matches(':hover') && away());
      list.addEventListener('focusin', (e) => wide.matches && e.target.matches(':focus-visible') && set(row(e)));
      ls.addEventListener('click', (e) => {
        const i = [...ls.children].indexOf(e.target.closest('.ev-s'));
        if (i < 0 || !wide.matches) return;
        i === open ? start(i) : set(i);
      });
    }
    let bh = innerHeight;
    addEventListener('resize', () => {
      if (wide.matches && bh !== innerHeight) {
        bh = innerHeight;
        build();
      }
    });
    new MutationObserver(build).observe(list, { childList: true });
    build();
  }
  async function startWith(i) {
    if (busy || closed) return;
    called = performance.now() + 4000;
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
    setLevel(levelOf(s));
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
