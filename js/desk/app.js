import { THREE, applyTheme, setAniso, picture, damp, ease } from './kit.js';
import { RoomEnvironment } from 'room';
import { ITEMS, SPLIT } from './content.js';
import { makeWorld } from './world.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches, FOV = 30, story = $('#story'), stage = $('#stage'), hot = $('#hot'), page = $('#page');
const pageTitle = document.title; let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { body.classList.add('no-gl'); }
if (renderer) start();

async function start() {
  // the light of the room is made while the fonts are still on their way
  renderer.debug.checkShaderErrors = false; renderer.toneMapping = THREE.NeutralToneMapping; const room = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  try { await Promise.race([Promise.all(['800 90px Manrope', 'italic 600 90px "Cormorant Garamond"', '90px "La Belle Aurore"', '800 90px Mukta'].map(f => document.fonts.load(f, /Mukta/.test(f) ? 'सपनाको उडान सङ्गत' : undefined))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, .5, 90);
  scene.environment = room; scene.fog = new THREE.Fog('#fff', 12, 36);
  const dpr = Math.min(devicePixelRatio || 1, 2), long = Math.max(stage.clientWidth, stage.clientHeight * .6) * dpr;
  let away = 1, vd = 0, d = 0, wantD = 0, spots = []; const side = i => i < SPLIT ? 0 : 1, after = i => i === SPLIT - 1 ? 0 : i === ITEMS.length - 1 ? SPLIT : i + 1;
  const world = makeWorld(scene, picture('../assets/img/desk/wood.webp', [10, 2]), long > 1100 ? 2048 : 1024);
  renderer.shadowMap.autoUpdate = false;
  let W = 1, H = 1, dark = false, cur = 0, open = false, f = 0, q = 0, wantQ = 0, l = 0, hover = -1, intro = calm ? 1 : 0, dirty = 3, last = 0, slow = .012, tops = [], px = 0, py = 0, tx = 0, ty = 0;
  const draw = () => { dirty = 3; }; addEventListener('sk:draw', draw);

  /* ---- light and dark: the desk lamp is the switch ---- */
  function theme(d) { dark = d; $('#lamp').setAttribute('aria-label', d ? 'Switch to light theme' : 'Switch to dark theme'); applyTheme(d); scene.environmentIntensity = d ? .3 : .6; const bg = d ? '#1a1a1a' : '#f0ece4'; scene.background = new THREE.Color(bg); scene.fog.color.set(bg); draw(); }
  // the site's own switch (js/main.js) changes the theme; the desk follows it, and the lamp presses that switch
  $('#lamp').onclick = () => $('#theme-toggle').click();
  new MutationObserver(() => { const d = root.dataset.theme !== 'light'; if (d === dark) return; if (calm) return theme(d); $('#dim').animate([{ opacity: 0 }, { opacity: .85, offset: .3 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }); setTimeout(() => theme(root.dataset.theme !== 'light'), 190); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---- the objects ---- */
  const boxes = [], btn = ITEMS.map((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hot'; b.setAttribute('aria-label', `${c.name}, ${c.en ? c.en + ', ' : ''}${c.role}. Open`);
    b.innerHTML = `<span class="tag"><b></b>${c.en ? `<small>${c.en}</small>` : ''}<i></i></span>`; b.querySelector('b').textContent = c.big; if (c.ne || c.tag) b.querySelector('b').lang = 'ne'; b.querySelector('i').textContent = c.role;
    const on = () => { hover = i; tour = 99; draw(); }, off = () => { if (hover === i) { hover = -1; draw(); } };
    b.onclick = () => { location.hash = c.slug; }; b.onfocus = () => { if (!b.matches(':focus-visible')) return; if (Math.abs(wantD - side(i)) > .02) glide(page, spots[side(i)].a, 900); on(); }; b.onblur = off;
    hot.append(b); return b;
  });
  // The buttons above are for keyboards and screen readers. A finger or a mouse always touches the page itself,
  // so every swipe scrolls, wherever it starts, and only a real tap opens something
  let lampBox = null, movedAt = 0;
  const under = (x, y) => { let best = -1, near = 1e9; const g = Math.abs(d) < .5 ? 0 : Math.abs(d - 1) < .5 ? 1 : 9; boxes.forEach((b, i) => { if (!b || side(i) !== g || x < b[0] || x > b[2] || y < b[1] || y > b[3]) return; const n = Math.hypot((x - (b[0] + b[2]) / 2) / (b[2] - b[0]), (y - (b[1] + b[3]) / 2) / (b[3] - b[1])); if (n < near) { near = n; best = i; } }); return best; };
  const onLamp = (x, y) => d < .5 && lampBox && x > lampBox[0] && x < lampBox[2] && y > lampBox[1] && y < lampBox[3];
  page.addEventListener('click', e => { if (open || e.target.closest('button') || performance.now() - movedAt < 120) return; const i = under(e.clientX, e.clientY); if (i >= 0) location.hash = ITEMS[i].slug; else if (onLamp(e.clientX, e.clientY)) $('#lamp').click(); });
  page.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || open) return; const i = under(e.clientX, e.clientY); page.style.cursor = i >= 0 || onLamp(e.clientX, e.clientY) ? 'pointer' : ''; if (i !== hover) { hover = i; tour = 99; draw(); } }, { passive: true });
  page.addEventListener('pointerleave', () => { if (!touch && hover >= 0) { hover = -1; draw(); } });
  // on a phone there is no hovering, so each object wakes once by itself
  let tour = touch && !calm ? 0 : 99, tourAt = 0, seen2 = !touch || calm;

  /* ---- the story of a company ---- */
  function write(i) {
    const c = ITEMS[i], n = ITEMS[after(i)];
    $('#chapters').innerHTML = `<div class="words"><section class="ch film"><div class="cap"><p class="role"></p><p class="line"></p><i class="hint" aria-hidden="true"></i></div></section>`
      + c.chapters.map(h => `<section class="ch ${h.side}"><div class="hold"><div class="txt">${h.html}</div>${h.parts ? '<ul class="parts">' + h.parts.map(p => `<li>${p}</li>`).join('') + '</ul>' : ''}</div></section>`).join('')
      + `<section class="ch film end"><button class="cap next" type="button" aria-label="Open ${n.big}"><span class="nx">Next</span><span class="role"></span><span class="line"></span></button></section></div>` + '<div class="sp"></div>'.repeat(c.chapters.length + 2);
    steps = [.55, ...c.chapters.map(h => h.step || 1), 1];
    [c, n].forEach((o, k) => { $$('#chapters .role')[k].textContent = o.role; const e = $$('#chapters .line')[k]; e.textContent = o.line; if (o.line2) { const s = document.createElement('span'); s.className = 'en'; s.textContent = o.line2; e.append(s); } }); $('#s-name').textContent = c.name; films($('#chapters')); $$('#chapters [data-read]').forEach(e => { e.onclick = paper; });
    $('.next').onclick = () => { location.hash = n.slug; }; $('#chapters .end').onclick = e => { if (!e.target.closest('button')) location.hash = n.slug; }; 
    story.scrollTop = 0; was = 0; dir = 1; q = wantQ = l = 0; world.reset(); parts = $$('.parts li'); turns = $$('.turns li').map(e => [e, $$('#chapters .ch').indexOf(e.closest('.ch')), [...e.parentNode.children].indexOf(e), e.closest('.big')]); said = 0; panes = $$('#chapters .ch').map(e => ({ e, on: null, kids: [...e.querySelectorAll('.txt>*,.cap>*')] })); panes.forEach((p, k) => { p.e.addEventListener('focusin', () => { if (Math.abs(wantQ - k) > .3 && p.e.querySelector(':focus-visible')) story.scrollTop = tops[k].a; }); }); measure(); words();
  }
  let panes = [], steps = [], rest = [], T = 1, parts = [], turns = [], say = -1, said = 0;
  // the three words of OFFSCRIPT fill with ink from left to right, exactly as far as the visitor has scrolled
  const ink = () => turns.forEach(([e, , j]) => { const k = Math.min(1, Math.max(0, said * 3.3 - j * 1.05 + .3)), t = Math.min(1, Math.max(0, (k - .3) / .55)); e.style.setProperty('--k', k.toFixed(3)); e.style.setProperty('--t', (t * t * (3 - 2 * t)).toFixed(3)); });
  // The words never travel. Each group stays in its place and only fades, in step with the camera, line after line
  const soft = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  function words() { panes.forEach((p, n) => { const x = q - n, on = x > -.42 && x < .32;
    if (on || p.on !== on) p.kids.forEach((e, j) => { const late = Math.min(j, 3) * .06; e.style.opacity = !on ? 0 : x < 0 ? soft(x, -.4 + late, -.2 + late) : 1 - soft(x, .04, .3); });
    if (p.on !== on) { p.on = on; p.e.classList.toggle('on', on); if (!on) p.e.querySelectorAll('iframe').forEach(f => f.remove()); } }); }
  // every chapter: a rest, where the words can be read, and then the camera's move to the next one
  function measure() { const v = story.clientHeight, sp = $$('#chapters .sp'); T = Math.round(v * .8); rest = steps.map(k => Math.round(v * (k - .5))); sp.forEach((e, n) => { e.style.height = (n < sp.length - 1 ? rest[n] + T : v) + 'px'; }); let a = 0; tops = sp.map((e, n) => { const t = { a, h: n < sp.length - 1 ? rest[n] + T : v }; a += t.h; return t; }); world.fitWords(cur, $$('#chapters .ch').map(e => { const t = e.querySelector('.txt'); return t ? (t.getBoundingClientRect().top - story.getBoundingClientRect().top) / v : 1; })); scrolled(); }
  let was = 0, dir = 1, idle = 0, held = false;
  function scrolled() { if (!open || !tops.length) return; const s = story.scrollTop, v = story.clientHeight; let n = 0; while (n < tops.length - 1 && s >= tops[n + 1].a - 1) n++;
    if (Math.abs(s - was) > 1) { dir = s > was ? 1 : -1; was = s; }
    const t = tops[n], end = n < tops.length - 1 ? rest[n] : 1e9, k = Math.min(1, Math.max(0, (s - t.a - end) / T)); wantQ = n + k * k * (3 - 2 * k); l = steps[n] > 1 ? Math.min(1, Math.max(0, (s - t.a - v * .08) / (rest[n] - v * .3))) : 0; if (k > .5) l = 1;
    say = turns.length && turns[0][3] ? n < turns[0][1] ? 0 : n > turns[0][1] ? 1 : l : -1; turns.forEach(([e, c, j]) => { const at = n < c ? 0 : n > c ? 2 : l < .34 ? 0 : l < .67 ? 1 : 2; e.classList.toggle('on', j === at); }); body.classList.toggle('reading', s > v * .3); draw(); clearTimeout(idle); idle = setTimeout(settle, 130); }
  // when a swipe ends between two chapters, the camera finishes its move in the same direction
  function settle() { if (calm || !open || held || wheel.el) return; const s = story.scrollTop; let n = 0; while (n < tops.length - 1 && s >= tops[n + 1].a - 1) n++; if (n >= tops.length - 1) return;
    const a = tops[n].a + rest[n], k = (s - a) / T; if (k <= .005 || k >= .995) return; const on = dir > 0 ? k > .12 : k > .88, to = on ? tops[n + 1].a + 1 : a; glide(story, to, 420 + 620 * Math.abs(to - s) / T, true); }
  story.addEventListener('touchstart', () => { held = true; }, { passive: true }); ['touchend', 'touchcancel'].forEach(n => story.addEventListener(n, e => { held = e.touches.length > 0; clearTimeout(idle); idle = setTimeout(settle, 130); }, { passive: true }));
  story.addEventListener('scroll', scrolled, { passive: true });

  /* ---- the page: the desk, its second half, and the ending ---- */
  // the page is as long as the desk: one swipe moves the desk by exactly the same distance
  let run = 1, leave = 1;
  function measureP() { const v = page.clientHeight, c = $$('#page>.ch'); run = Math.round(world.reach * world.per); leave = Math.round(v * .45); c[0].style.height = run + 'px'; c[1].style.height = leave + v * .55 + 'px'; c[2].style.height = Math.round(v * 2.6) + 'px'; spots = [{ a: 0 }, { a: run }, { a: c[2].offsetTop }]; wander(); }
  const veil = () => { $('#gl').style.opacity = open || f > 0 ? '' : d <= 2 ? 1 - Math.min(1, Math.max(0, (d - 1.3) / .6)) : Math.min(1, (d - 2) / .5); };
  function wander() { if (open) return; const s = page.scrollTop, v = page.clientHeight, end = spots[2].a;
    // 0 the desk, 1 its second half, 2 to 3 the ending, 3 to 4 the lamp and the note
    movedAt = performance.now(); wantD = s <= run ? s / run : s < run + leave ? 1 + (s - run) / leave : 2 + Math.min(1, (s - run - leave) / Math.max(1, end - run - leave - 2)) + Math.min(1, Math.max(0, (s - end - v * .4) / (v * .85))); body.classList.toggle('done', wantD > 2.8 && wantD < 3.2); body.classList.toggle('next-on', wantD > 3.6); body.classList.toggle('last', wantD > 1.25); away = Math.max(0, 1 - Math.max(0, wantD - 1) * 5); $('#cue').style.opacity = Math.max(0, 1 - s / (v * .16));
    if (tour < SPLIT && s > 20) { tour = 99; hover = -1; } if (touch && tour === 99 && Math.abs(wantD - Math.round(wantD)) > .05) hover = -1; if (!seen2 && wantD === 1) { seen2 = true; tour = SPLIT; tourAt = 0; } else if (tour >= SPLIT && tour < 99 && seen2 && Math.abs(wantD - 1) > .1) { tour = 99; hover = -1; } draw(); }
  page.addEventListener('scroll', wander, { passive: true });
  const reader = $('#reader');
  // films play in their own place. If a browser refuses the player, the link opens YouTube
  const tube = u => window.open(u, '_blank', 'noopener');
  const films = el => { el.querySelectorAll('[data-yt]').forEach(a => { a.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = a.getAttribute('aria-label'); f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0`;
    document.addEventListener('securitypolicyviolation', v => { if (v.blockedURI.includes('youtube') && f.isConnected) { f.remove(); $$('[data-yt]').forEach(x => { x.onclick = null; }); tube(a.href); } }, { once: true }); a.after(f); }; }); };
  // a mouse wheel moves in steps; this turns the steps into one even glide. Touch, trackpads with fine steps and keys work as always
  const wheel = { el: null, to: 0, at: 0, v: 0 };
  function roll(now) { const w = wheel; if (!w.el) return; const dt = Math.min(.05, (now - w.t) / 1000 || .016); w.t = now; for (let k = 0; k < 4; k++) { w.v += ((w.to - w.at) * 196 - w.v * 28) * dt / 4; w.at += w.v * dt / 4; } if (Math.abs(w.to - w.at) < .5 && Math.abs(w.v) < 20) { w.el.scrollTop = w.to; w.el = null; clearTimeout(idle); idle = setTimeout(settle, 90); return; } w.el.scrollTop = w.at; requestAnimationFrame(roll); }
  if (!calm) addEventListener('wheel', e => { if (e.ctrlKey || e.shiftKey || reader.open || root.classList.contains('menu-open') || !e.deltaY) return; const el = open ? story : page; e.preventDefault(); const w = wheel, by = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientHeight : 1), max = el.scrollHeight - el.clientHeight;
    if (w.el !== el) { w.at = w.to = el.scrollTop; w.v = 0; w.t = performance.now(); w.el = el; requestAnimationFrame(roll); } w.to = Math.min(max, Math.max(0, w.to + by)); }, { passive: false });
  ['keydown', 'pointerdown', 'touchstart', 'hashchange'].forEach(n => addEventListener(n, () => { wheel.el = null; }, { passive: true, capture: true }));
  // the research paper opens on the page
  const paper = () => { const p = reader.querySelector('.pages'); if (!p.children.length) p.innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n => `<img src="../assets/img/desk/paper/${n}.webp" width="1108" height="1571" loading="lazy" alt="Page ${n + 61}">`).join(''); reader.showModal(); reader.scrollTop = 0; };
  reader.querySelector('button').onclick = () => reader.close(); reader.onclick = e => { if (e.target === reader || e.target.classList.contains('pages')) reader.close(); };

  // a scroll with a slow start and a slow end; the visitor can take over at any time
  let gl = 0; const drop = () => { gl++; }; ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(n => addEventListener(n, drop, { passive: true, capture: true }));
  function glide(el, to, ms, out) { const me = ++gl, a = el.scrollTop, t0 = performance.now(); if (calm) { el.scrollTop = to; return; } const go = t => { if (me !== gl) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)); el.scrollTop = a + (to - a) * (out ? 1 - (1 - k) ** 3 : k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }

  const home = () => { location.hash = 'desk'; };
  let busyCut = 0;
  function show(i) { cur = i; open = true; hover = -1; write(i); body.classList.add('is-open'); page.inert = true; story.inert = false; $('#home').inert = false; $('.site-header .brand').inert = true; page.scrollTop = spots[side(i)].a; d = wantD = side(i); vd = 0; document.title = ITEMS[i].name + ' — Work — Bishal Bhatta'; story.focus({ preventScroll: true }); draw(); }
  function hide() { open = false; body.classList.remove('is-open', 'reading'); story.inert = true; $('#home').inert = true; $('.site-header .brand').inert = false; page.inert = false; document.title = pageTitle; if (q > .02) q = Math.min(q, 1); wantQ = 0; btn[cur].focus({ preventScroll: true }); btn[cur].blur(); draw(); }
  function route() {
    const i = ITEMS.findIndex(c => '#' + c.slug === location.hash); clearTimeout(busyCut);
    if (i < 0) { body.classList.remove('shut'); return open && hide(); } if (open && i === cur) return;
    if (!open && Math.abs(d - side(i)) > .02) { body.classList.add('shut'); busyCut = setTimeout(() => { f = 1; world.S.wake.fill(0); show(i); busyCut = setTimeout(() => body.classList.remove('shut'), 120); }, calm ? 0 : 560); return; }
    if (!open) { if (f > 0) f = i === cur ? f : 0; show(i); return; }
    // at the end of a story the next company already stands there, so the cut cannot be seen
    if (i === after(cur) && q > tops.length - 1.03) { const w = world.S.wake[i]; world.S.wake.fill(0); world.S.wake[i] = w; show(i); return; }
    body.classList.add('shut'); busyCut = setTimeout(() => { f = 1; world.S.wake.fill(0); show(i); busyCut = setTimeout(() => body.classList.remove('shut'), 120); }, calm ? 0 : 560);  // the film cuts to the next scene
  }
  addEventListener('hashchange', route); $('#home').onclick = home;
  addEventListener('keydown', e => { if (e.key === 'Escape' && open && !reader.open && !root.classList.contains('menu-open')) home(); });
  if (!touch) addEventListener('pointermove', e => { tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1; if (!calm) draw(); }, { passive: true });

  function fit() { W = stage.clientWidth; H = stage.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 1.8 : 1.75)); renderer.setSize(W, H, false); cam.aspect = W / H; world.layout(W, H, FOV); if (open) measure(); measureP(); draw(); }
  let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) fit(); }); }).observe(stage);

  /* ---- drawing ---- */
  const Q = new THREE.Vector3(), scr = (x, y, z) => { Q.set(x, y, z).project(cam); return [(Q.x + 1) / 2 * W, (1 - Q.y) / 2 * H]; };
  const SIZE = [[1.75, 1.35, 1.2], [1.5, 1.3, .9], [1.45, 1.4, .3], [.95, .95, 2.4], [.8, .6, 1.85], [1.25, .95, .4], [1.45, 1.45, 1.9], [1.45, .55, 1.95], [1, 1.3, .3], [1.25, .75, 1.9]];
  let warm = 0, all = false, stop = false; const stopAt = SPLIT + .5;
  // the clock keeps real time while the desk is in view
  const beat = () => { if (!document.hidden && f < .6 && (d < .9 || d > 2)) { world.clock.tick(new Date()); dirty = Math.max(dirty, 1); } setTimeout(beat, 1000 - Date.now() % 1000); };
  document.addEventListener('visibilitychange', () => { last = performance.now(); draw(); }); beat();
  function tick(now, once) {
    if (stop) return; if (!once) requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let busy = false;
    if (intro < 1 && !(root.classList.contains('has-loader') && !root.classList.contains('loader-done'))) { intro = Math.min(1, intro + dt / 2.1); busy = true; }
    const w = open ? 1 : 0; if (f !== w) { f = calm ? w : f + Math.sign(w - f) * Math.min(Math.abs(w - f), dt / 1.35); busy = true; if (f === 0) world.reset(); }
    if (d !== wantD) { if (calm || Math.abs(d - wantD) < .0006 && Math.abs(vd) < .004) { d = wantD; vd = 0; } else if (d < 2.001 && wantD <= 2) d = wantD; else d = damp(d, wantD, 9, dt); d = Math.min(4, Math.max(0, d)); busy = true; }
    if (q !== wantQ) { q = calm || Math.abs(q - wantQ) < .0008 ? wantQ : damp(q, wantQ, touch ? 12 : 9, dt); busy = true; }
    if (say >= 0 && said !== say) { said = calm || Math.abs(said - say) < .0008 ? say : damp(said, say, 9, dt); ink(); busy = true; }
    if (!calm && (Math.abs(px - tx) > .002 || Math.abs(py - ty) > .002)) { px = damp(px, tx, 4, dt); py = damp(py, ty, 4, dt); busy = true; }
    if (tour < btn.length && tour !== stopAt && intro === 1 && !open) { if (!tourAt) { tourAt = now + 500; } if (now > tourAt) { hover = tour++; if (tour === SPLIT) tour = stopAt; tourAt = now + 2300; busy = true; } } else if ((tour === btn.length || tour === stopAt) && now > tourAt) { tour = 99; hover = -1; busy = true; }
    if (busy) dirty = 3; if (dirty <= 0) return; veil(); if (open) words(); dirty--;
    if (world.update(cam, { i: cur, f, q, l, d, hover, dt, calm, px, py, intro })) { dirty = 3; busy = true; }
    if (f < 1 && d < 1.3) {
      const box = world.objs.map((o, i) => { const p = o.group.position, s = SIZE[i], z = p.z + s[1], a = scr(p.x - s[0], 0, z), b = scr(p.x + s[0], 0, z), t = scr(p.x, s[2], p.z - s[1]); return [a[0], t[1], b[0], Math.max(a[1], b[1])]; });
      (world.port ? [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]] : [[0, 1, 2, 3], [4, 5], [6, 7, 8, 9]]).forEach(r => { const y = Math.max(...r.map(i => box[i][3])); r.forEach(i => { const c = box[i], b = btn[i]; b.style.transform = `translate(${c[0]}px,${c[1]}px)`; b.style.width = c[2] - c[0] + 'px'; b.style.height = y - c[1] + 'px'; b.classList.toggle('on', hover === i); b.style.opacity = Math.min(1, Math.max(0, 1 - (Math.abs(d - side(i)) - .4) * 3.4)) * Math.min(1, Math.max(0, (y / H - .1) / .09)); boxes[i] = [c[0] - 6, c[1] - 6, c[2] + 6, y + 50]; }); });
      { const p = world.lamp.group.position, k = world.port ? .62 : 1, a = scr(p.x - 2.2 * k, 2.9 * k, p.z), b = scr(p.x + .9 * k, 0, p.z + .7 * k), L = $('#lamp'); L.style.transform = `translate(${a[0]}px,${a[1]}px)`; L.style.width = b[0] - a[0] + 'px'; L.style.height = b[1] - a[1] + 'px'; lampBox = [a[0], a[1], b[0], b[1]]; }
    }
    hot.style.opacity = Math.max(0, 1 - f * 4) * away * Math.min(1, Math.max(0, intro * 4 - 3));
    if (parts.length && cur === 1) { const m = Math.max(0, 1 - Math.abs(q - 2) * 2.4); world.objs[1].parts().forEach((p, i) => { Q.set(p[1], p[2], p[3]); p[0].localToWorld(Q); const s = Q.project(cam), x = (s.x + 1) / 2 * W, y = (1 - s.y) / 2 * H; parts[i].style.setProperty('--x', x + 'px'); parts[i].style.setProperty('--y', y + 'px'); parts[i].style.opacity = m; }); }
    if (world.S.shade || warm < 3) { renderer.shadowMap.needsUpdate = true; }
    // once the desk stands still, everything else is drawn once behind the scenes, so nothing stalls when it is opened
    if (!all && intro === 1 && !busy) { all = true; renderer.shadowMap.needsUpdate = true; world.warm(() => renderer.render(scene, cam)); renderer.shadowMap.needsUpdate = true; } warm = Math.min(3, warm + 1);
    renderer.render(scene, cam);
    if (busy) { slow = slow * .92 + dt * .08; if (slow > .0215 && f % 1 === 0 && Math.abs(q - wantQ) < .3 && renderer.getPixelRatio() > 1.1) { slow = .012; renderer.setPixelRatio(Math.max(1.1, renderer.getPixelRatio() * .85)); renderer.setSize(W, H, false); draw(); } }
  }
  theme(root.dataset.theme !== 'light');
  fit();
  // the graphics card prepares all materials side by side, and the page stays free meanwhile
  await Promise.race([renderer.compileAsync(scene, cam), new Promise(r => setTimeout(r, 4000))]);
  body.classList.add('ready'); setTimeout(() => dispatchEvent(new Event('sk:rest')), 300); route(); if (open) { f = 1; intro = 1; } requestAnimationFrame(tick);
  if (/[?&]desk-test/.test(location.search)) window.SK = { snap: h => { stop = true; intro = 1; tour = 99; hover = h; scrolled(); wander(); f = open ? 1 : 0; q = wantQ; d = wantD; warm = Math.max(warm, 1); for (let k = 0; k < 2; k++) world.update(cam, { i: cur, f, q, l, d, hover, dt: 1, calm: true, px: 0, py: 0, intro }); if (say >= 0) { said = say; ink(); } dirty = 1; stop = false; tick(performance.now(), true); stop = true; }, hover: i => { hover = i; tour = 99; draw(); }, page: n => { const a = [0, spots[1].a, spots[2].a]; page.scrollTo({ top: n >= 2 ? 1e6 : a[Math.floor(n)] + (n % 1) * (a[Math.floor(n) + 1] - a[Math.floor(n)]), behavior: 'instant' }); }, info: () => { renderer.info.autoReset = false; renderer.info.reset(); renderer.shadowMap.needsUpdate = false; renderer.render(scene, cam); const a = { ...renderer.info.render }; renderer.info.reset(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); return [a.calls, a.triangles, renderer.info.render.calls, renderer.info.render.triangles]; }, to: n => { story.scrollTo({ top: tops[Math.floor(n)].a + (n % 1) * rest[Math.floor(n)], behavior: 'instant' }); }, get state() { return { d: +d.toFixed(3), open, cur, f, q: +q.toFixed(3), hover, intro, busy: dirty > 0 }; } };
}
