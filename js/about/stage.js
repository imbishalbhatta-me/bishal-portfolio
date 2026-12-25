// What the About page runs on: the page itself scrolls, so a swipe works from anywhere, and the film follows it.
import { THREE, applyTheme, setAniso, picture } from './kit.js';
import { RoomEnvironment } from 'room';
import { FOV, V3, clamp, smooth } from './desk.js';
const $ = s => document.querySelector(s), root = document.documentElement;
export async function run(film) {
  const touch = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ren; try { ren = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { root.classList.add('failed'); return; }
  // the light of the room is made while the fonts and photographs are still on their way
  ren.debug.checkShaderErrors = false; ren.toneMapping = THREE.NeutralToneMapping; const room = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture;
  try { await Promise.race([Promise.all(['800 90px Manrope', 'italic 500 90px "Cormorant Garamond"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.toneMapping = THREE.NeutralToneMapping; setAniso(Math.min(8, ren.capabilities.getMaxAnisotropy()));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, .5, 900); scene.fog = new THREE.Fog('#000', 60, 200); scene.background = new THREE.Color('#000');
  scene.environment = room;
  const big = Math.max(innerWidth, innerHeight * .6) * Math.min(devicePixelRatio || 1, 2) > 1100 ? 2048 : 1024;
  const ctx = { scene, cam, ren, big, touch, mx: 0, my: 0, pos: V3(), look: V3(), ox: 0, oy: 0, shade() { ren.shadowMap.needsUpdate = true; }, wood: picture('../assets/img/desk/wood.webp', [10, 2]) };
  $('#caps').innerHTML = film.caps.map(([, , html, cls = '']) => `<section class="cap ${cls}"${/<a /.test(html) ? '' : ' aria-hidden="true"'}>${html}</section>`).join(''); const caps = [...document.querySelectorAll('.cap')];
  document.querySelectorAll('.ink').forEach(e => { e.innerHTML = e.textContent.split(' ').map(w => `<span>${w}</span>`).join(' '); }); const words = caps.map(c => [...c.querySelectorAll('.ink span')]), items = caps.map(c => [...c.querySelectorAll('li')]);
  await film.init(ctx); let W = 1, H = 1, base = 0, dpr = 1, cur = 0, goal = 0, tx = 0, ty = 0, last = 0, clock = 0, slow = 16, seen = 0, asleep = 0, hold = false, full = 2, was = 0, tried = false, drawnAt = -1, wake = 9;
  const size = () => { const w = root.clientWidth, h = innerHeight; if (!(touch && base && w === W && Math.abs(h - base) < 130)) base = h; W = ctx.W = w; H = ctx.H = base; dpr = Math.min(devicePixelRatio || 1, full); ren.setPixelRatio(dpr); ren.setSize(W, H, false); cam.aspect = W / H; ctx.port = W / H < .95; root.classList.toggle('tall', ctx.port); film.layout(ctx); $('#track').style.height = `${film.len * (film.pace ? film.pace[ctx.port ? 0 : 1] : ctx.port ? 66 : 70) + 100}svh`; ctx.shade(); wake = 9; };
  const theme = d => { ctx.dark = d; applyTheme(d); ctx.bg = d ? '#1a1a1a' : '#f0ece4'; scene.fog.color.set(ctx.bg); film.theme?.(ctx, d); ctx.shade(); wake = 9; };
  // the site's own switch (js/main.js) changes the theme; the desk follows it through a short dimming
  new MutationObserver(() => { const now = () => root.dataset.theme !== 'light'; if (now() === ctx.dark) return; if (still) return theme(now()); $('#dim').animate([{ opacity: 0 }, { opacity: .85, offset: .3 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }); setTimeout(() => { if (now() !== ctx.dark) theme(now()); }, 190); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const draw = () => {
    film.draw(ctx, cur, still ? 3 : clock); if (film.marks) { const on = film.marks.findLastIndex(([t, , from = t - .9]) => cur >= from); marks.forEach((b, i) => { if ((b.ariaCurrent === 'true') !== (i === on)) b.ariaCurrent = i === on ? 'true' : null; }); } cam.position.copy(ctx.pos); cam.lookAt(ctx.look); cam.setViewOffset(W, H, ctx.ox * W, ctx.oy * H, W, H); cam.updateMatrixWorld(); ren.render(scene, cam);
    root.classList.toggle('night', film.night(cur, ctx.dark)); $('#cue').style.opacity = 1 - smooth(.05, .5, cur);
    film.caps.forEach(([a, b], i) => { const end = b >= film.len, v = Math.min(a <= 0 ? 1 : smooth(a, a + .36, cur), end ? 1 : 1 - smooth(b - .36, b, cur)), s = caps[i].style; s.opacity = v; s.visibility = v > .01 ? 'visible' : 'hidden'; if (v < .01) return;
      const k = clamp((cur - a - .25) / (b - a - 1)) * (words[i].length + 3); words[i].forEach((w, j) => { w.style.opacity = .22 + .78 * clamp((k - j) / 3); });
      const n = items[i].length; items[i].forEach((l, j) => { const u = smooth(0, .3, cur - a - .35 - j * (b - a - 1) / n); l.style.opacity = u; l.style.transform = `translateY(${(1 - u) * 18}px)`; }); });
  };
  const tick = t => { requestAnimationFrame(tick); if (hold) return; const dt = Math.min(60, t - last || 16); last = t; if (document.hidden) return; clock += dt / 1000;
    goal = clamp(scrollY / Math.max(1, $('#track').offsetHeight - innerHeight)) * film.len; cur = Math.abs(goal - cur) < .0004 || still ? goal : cur + (goal - cur) * (1 - Math.exp(-dt / (touch ? 110 : 150))); ctx.mx += (tx - ctx.mx) * .05; ctx.my += (ty - ctx.my) * .05;
    // nothing moved and nothing on screen is alive: leave the picture as it is and let the phone rest
    const moved = Math.abs(cur - drawnAt) > .0002 || Math.abs(tx - ctx.mx) + Math.abs(ty - ctx.my) > .002; if (moved) wake = 3; const pulse = film.alive ? film.alive(cur) : 1; if (!moved && wake <= 0 && (!pulse || clock - (ctx.beat || 0) < (pulse < 1 ? .5 : .03))) return;
    if (wake > 0) wake--; ctx.beat = clock; drawnAt = cur; draw(); if (!moved) return; slow = seen ? slow * .95 + dt * .05 : 16;
    // when frames are late, draw fewer pixels. If that doesn't help, the phone is only holding its frame rate down to save power: go back to sharp
    if (++seen > 60 && dpr >= 1.3 && !tried) { const set = v => { full = dpr = v; ren.setPixelRatio(v); ren.setSize(W, H, false); film.layout(ctx); ctx.shade(); seen = 0; }; if (was) { if (slow > was * .88) { tried = true; set(Math.min(devicePixelRatio || 1, 2)); } was = 0; } else if (slow > 23) { was = slow; set(Math.max(1.25, dpr * .78)); } } };
  // a mouse wheel moves in steps; this turns the steps into one even glide, like on the Work page
  let wh = null; const roll = now => { if (!wh) return; const w = wh, dt = Math.min(.05, (now - w.t) / 1000 || .016); w.t = now; for (let k = 0; k < 4; k++) { w.v += ((w.to - w.at) * 120 - w.v * 22) * dt / 4; w.at += w.v * dt / 4; } if (Math.abs(w.to - w.at) < .5 && Math.abs(w.v) < 20) { scrollTo(0, w.to); wh = null; return; } scrollTo(0, w.at); requestAnimationFrame(roll); };
  if (!still) addEventListener('wheel', e => { if (e.ctrlKey || !e.deltaY || root.classList.contains('menu-open')) return; e.preventDefault(); const max = root.scrollHeight - innerHeight; if (!wh) { wh = { at: scrollY, to: scrollY, v: 0, t: performance.now() }; requestAnimationFrame(roll); } wh.to = clamp(wh.to + e.deltaY * (e.deltaMode ? 32 : 1), 0, max); }, { passive: false });
  ['keydown', 'pointerdown', 'touchstart'].forEach(n => addEventListener(n, () => { wh = null; }, { passive: true, capture: true }));
  if (!touch && !still) addEventListener('pointermove', e => { tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1; }, { passive: true });
  // a quiet way to jump between the parts
  if (film.marks) { const nav = $('#marks'), max = () => Math.max(1, $('#track').offsetHeight - innerHeight); film.marks.forEach(([t, name]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span>${name}</span>`; b.onclick = () => scrollTo({ top: t / film.len * max(), behavior: still ? 'auto' : 'smooth' }); nav.append(b); }); }
  const marks = [...document.querySelectorAll('#marks button')]; addEventListener('resize', size);
  theme(root.dataset.theme !== 'light'); size(); cur = goal = clamp(scrollY / Math.max(1, $('#track').offsetHeight - innerHeight)) * film.len;
  // the graphics card prepares all materials side by side, and the page stays free meanwhile
  await Promise.race([ren.compileAsync(scene, cam), new Promise(r => setTimeout(r, 4000))]);
  ctx.shade(); draw(); root.classList.add('ready');
  // what comes later is fetched and drawn once behind the scenes, in small steps, while nobody is scrolling
  const rest = f => new Promise(done => { const from = performance.now(), go = () => { if (hold || document.hidden || (wh || Math.abs(goal - cur) > .0004) && performance.now() - from < 4000) return setTimeout(go, 200); f(); done(); }; setTimeout(go, 60); });
  film.sharp?.(ctx, rest, () => { wake = 9; });
  setTimeout(async () => { dispatchEvent(new Event('sk:rest')); for (const t of film.later || []) await rest(() => { film.peek(ctx, t); ctx.shade(); draw(); }); }, 700);;
  // a phone may drop the 3D while the page is in the background
  $('#gl').addEventListener('webglcontextrestored', () => location.reload()); requestAnimationFrame(tick);
  if (/[?&]about-test/.test(location.search)) window.about = { film, ctx, theme, at(t, c = 5) { hold = true; cur = t; clock = c; ctx.shade(); draw(); draw(); } };
}
