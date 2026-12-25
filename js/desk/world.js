// One world: a desk. Opening a company never leaves it, the camera flies down to the object.
import { THREE, mat, mesh, drawn, onTheme, SANS, ease, largest } from './kit.js';
import { makeObjects, makeLamp, makeClock } from './objects.js';
import { ITEMS, SPLIT, TITLE, TITLE2, NEXT } from './content.js';
const mix = (a, b, k) => a + (b - a) * k, V3 = (...a) => new THREE.Vector3(...a);

// Camera for every chapter: az and el in radians, w/h = what has to fit, y = look height,
// at = where the object sits across the screen on a computer (0 left, 1 right)
const K = (az, el, w, h, y, at = .5, x = 0) => ({ az, el, w, h, y, at, x });
const SHOTS = [
  [K(-.24, .24, 5.4, 4.1, 1.3), { ...K(.5, .24, 4.3, 3.4, .95, .74), p: { w: 5 } }, K(0, .02, 3.15, 2.1, 1.28, .33), { ...K(-.62, .5, 4.4, 3.4, .8, .74), p: { w: 5.3 } }, K(.3, .26, 20, 15, 5.2)],
  [K(.4, .17, 4.3, 2.9, .72), K(-.25, .3, 3.7, 3, .75, .74), { ...K(.42, .3, 5.4, 4.7, 1.62), p: { w: 3.9, h: 4.4, y: 1.5 } }, K(1.1, .2, 3.8, 3, .7, .74), K(.6, .26, 20, 15, 5.2)],
  [K(-.3, .52, 6.4, 4, .4, .5, -.6), K(.35, .5, 5.5, 3.4, .3, .76, -.4), K(0, 1.12, 5.9, 3.6, .2, .27, -.7), K(-.5, .42, 5, 3.4, .3, .74, -.6), K(.3, .3, 20, 15, 5.2, .5, -.6)],
  [K(.22, .1, 4.4, 4, 1.45), K(-.55, .14, 3.2, 3.9, 1.5, .74), { ...K(0, .03, 8.6, 3.9, 1.7), p: { w: 4.1, h: 4.1, y: 1.55 } }, K(.5, .42, 3.4, 3.8, 1.4, .74), K(.2, .24, 20, 16, 5.6)],
  // achievements and projects: the opening, the words beside it, then the object steps aside for the photos
  [K(-.22, .13, 4.6, 4.5, 1.6), K(.35, .1, 3, 3.1, 1.2, .74), K(-.5, .2, 3, 5, 1.3, .17), K(.3, .26, 20, 15, 5.2)],
  [K(-.3, .22, 5, 3.4, 1), K(.4, .26, 4.1, 3, .6, .74), K(-.45, .3, 4, 5.4, .6, .17), K(.3, .26, 20, 15, 5.2)],
  [K(-.3, .2, 5.4, 5, 1.75), K(.4, .26, 4.2, 3.6, 1.15, .74), K(-.2, .24, 4.4, 6, 1.1, .16), K(-.5, .24, 4.4, 6, 1.1, .16), K(.5, .34, 4.4, 4.2, 1.1, .27), K(-.4, .24, 4.4, 6, 1.1, .16), K(.3, .26, 20, 15, 5.2)],
  [K(-.3, .08, 4.8, 4.2, 1.6), K(.35, .1, 3.8, 3.1, 1, .74), K(-.35, .12, 3.7, 5.2, 1, .16), K(.4, .12, 3.7, 5.2, 1, .16), K(.3, .26, 20, 15, 5.2)],
  [K(-.3, .24, 4.4, 4.5, 1.35), K(.25, .24, 3.2, 3, 1.1, .74), K(-.25, .24, 3.1, 4.6, 1.1, .19), K(.3, .3, 20, 15, 5.2)],
  [K(-.32, .1, 4.8, 4.3, 1.62), K(.4, .12, 3.6, 3.1, 1.05, .74), K(-.4, .16, 3.4, 5.4, 1.1, .15), K(.3, .26, 20, 15, 5.2)]];
const GAP = 11, RISE = { 0: .27, 4: .27, 5: .2, 6: .3, 7: .31, 8: .26, 9: .27 };   // how high each name stands behind its object
const SIZE = [.97, .94, 1, 1.04, .95, .85, .74, .88, .8, .74];
const LAMP = [[5, 8, 5], [6, 7, 4], [6, 8, 1], [5, 7, 4], [4, 8, 6], [5, 8, 5], [5, 8, 4], [5, 8, 4], [6, 8, 1], [5, 7, 5]], TURN = [0, -.5, 0, 0, 0, 0, 0, 0, 0, 0], side = i => i < SPLIT ? 0 : 1;

export function makeWorld(scene, wood, big) {   // big: the widest a word texture needs to be on this screen
  const objs = makeObjects(), lamp = makeLamp(), clock = makeClock(wood), props = [lamp.group, clock.group];
  objs.forEach(o => scene.add(o.group)); scene.add(...props);
  // an empty note for whatever comes after these: it lands under the lamp at the very end
  const note = (() => { const g = new THREE.PlaneGeometry(1.24, 1.24, 14, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .012 + .13 * Math.max(0, -(p.getY(i) / .62) * .7 + .3) ** 2.4); g.computeVertexNormals();
    const t = drawn(512, 512, (x, d) => { x.fillStyle = d ? '#f6f0e2' : '#e8d9ba'; x.fillRect(0, 0, 512, 512); const s = x.createLinearGradient(0, 0, 0, 120); s.addColorStop(0, 'rgba(70,55,30,.13)'); s.addColorStop(1, 'rgba(70,55,30,0)'); x.fillStyle = s; x.fillRect(0, 0, 512, 120); x.fillStyle = x.strokeStyle = '#1a2340'; x.lineWidth = 3; x.lineJoin = 'round'; x.textAlign = 'center'; x.font = '178px "La Belle Aurore", cursive'; x.lineWidth = 5; x.fillText(NEXT, 256, 316); x.strokeText(NEXT, 256, 316); });
    const o = mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .85, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })), w = new THREE.Group(); o.rotation.x = -Math.PI / 2; w.add(o); w.visible = false; scene.add(w); return w; })();
  const flat = (o, r) => { o.rotation.x = -Math.PI / 2; o.renderOrder = r; return o; };
  const w2 = wood.clone(); w2.repeat.set(6, 9.9);
  const desk = flat(mesh(new THREE.PlaneGeometry(60, 90), mat('#d2cabd', '#57504a', { map: w2, roughness: .6, bumpMap: w2, bumpScale: .7, depthWrite: false }), 0, 0, 12, false), -5); scene.add(desk);
  // the canvas itself always stays solid; without this a half-clear layer lets the page shine through and bleaches the picture
  const solid = { blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const paint = o => ({ ...solid, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...o });
  const studio = flat(mesh(new THREE.PlaneGeometry(160, 160), mat('#e4dfd5', '#242322', { roughness: .92, ...solid, depthWrite: false }), 0, .001, 0, false), -4); scene.add(studio);

  const later = make => { let m = null; return { get: () => m || (m = make()), get made() { return m; } }; };   // drawn only when this screen shape needs them
  // words that lie on the desk: the title, and each company's name when you touch its object
  const NE = '"Mukta", "Manrope", sans-serif';
  const words = [{ l: TITLE, p: ['Ideas are easy.', 'Building them', 'is the work.'], g: 0 }, ...ITEMS.map((c, i) => ({ l: c.lines || [c.big], p: c.stack, g: side(i), ne: c.ne, name: 1 })), { l: TITLE2, p: TITLE2, g: 1 }].map(({ l: lines, p: tall, g, ne, name }) => {
    const mk = (ls, w, h) => { const t = drawn(big, big * h / w | 0, (x, d, W, H) => {
      x.fillStyle = d ? '#ece8e0' : '#191919'; x.textBaseline = 'alphabetic'; const wide = s => { x.font = `800 ${s}px ${ne ? NE : SANS}`; x.letterSpacing = ne ? '0px' : -s * .045 + 'px'; return Math.max(...ls.map(l => x.measureText(l).width)); }, s = largest(900, 6, W - 20, wide, s => s * ((ne ? 1.25 : .8) + (ls.length - 1) * .98) <= H - 10 && wide(s) <= W - 20);
      ls.forEach((l, k) => x.fillText(l, 4, s * (ne ? .98 : .8) + k * s * .98)); });
      const m = flat(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(paint({ map: t }))), -3); m.position.y = .002; m.userData.o = name ? 0 : 1; scene.add(m); return m; };
    const two = name && g, W1 = two ? 5.6 : name ? 3.8 : g ? 4.9 : 7.3, H1 = name ? 1.28 : 1.76;
    return Object.assign([later(() => mk(lines, W1, H1)), later(() => mk(tall, g ? 6.4 : 4.5, 1.95))], { g, name, x: name && !g ? -.75 - W1 / 2 : -6.25 });
  });
  // the names that stand up behind each object in its film scene
  const names = ITEMS.map(c => [[c.line1 || c.big], c.stack].map(lines => later(() => {
    const LH = c.ne ? 860 : 560, up = c.ne ? 260 : 40;
    const u = big / 2048, t = drawn(big, lines.length * LH * u | 0, (x, d, W, H) => { const w = 2048, h = lines.length * LH; x.setTransform(u, 0, 0, u, 0, 0); x.fillStyle = d ? '#ece8e0' : '#191919'; x.textAlign = 'center'; const wide = s => { x.font = `800 ${s}px ${c.ne ? NE : SANS}`; x.letterSpacing = c.ne ? '0px' : -s * .045 + 'px'; return Math.max(...lines.map(l => x.measureText(l).width)); }, s = largest(c.ne && lines[0].length < 6 ? 470 : 640, 6, w - 30, wide, s => wide(s) <= w - 30); lines.forEach((l, i) => x.fillText(l, w / 2 - s * .02, h - up - (lines.length - 1 - i) * s * .86)); x.setTransform(1, 0, 0, 1, 0, 0); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, lines.length * LH / 2048), new THREE.MeshBasicMaterial(paint({ map: t }))); m.renderOrder = -2; m.visible = false; scene.add(m); return m;
  })));

  const key = new THREE.SpotLight('#fff8ee', 0, 0, .62, .9, 0), focus = new THREE.SpotLight('#fff4e2', 0, 0, .2, .9, 0), rim = new THREE.DirectionalLight('#fff6ea', 0);
  key.castShadow = true; key.shadow.mapSize.setScalar(big > 1100 ? 2048 : 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 9; key.shadow.intensity = .5; key.shadow.camera.near = 3; key.shadow.camera.far = 30;
  scene.add(key, key.target, focus, focus.target, rim, rim.target);
  let dark = false; onTheme(d => { dark = d; });

  const LAND = [[-5.1, 1.05, .09], [-1.4, 1.3, -.06], [2, 1.05, .04], [5.3, 1.65, -.1], [1.95, -2.05, -.1], [5.3, -1.95, -.1], [-5.3, 2.05, .1], [-1.65, 2.3, .06], [1.95, 2, .05], [5.35, 2.4, -.1]], PORT = [[-1.85, -1.2, .06], [1.8, -1.05, -.05], [-1.95, 3.9, .06], [1.9, 4.3, -.08], [-1.95, -2.15, .1], [1.9, -2.1, -.1], [-1.95, 2.3, .1], [1.9, 2.75, -.05], [-1.95, 6.75, .05], [1.9, 7.1, -.1]];
  let port = false, D = 10, D2 = 10, el = 1, cz = 0, W = 1, H = 1, tan = 1; const HOME = V3();
  const base = { lx: 6, cx: 3, cz: -2 };
  const S = { wake: ITEMS.map(() => 0), st: 0, hov: 0, on: 0, fx: 0, fz: 0, t: 0, page: 0 };
  const cur = { pos: V3(), look: V3() }, A = { pos: V3(), look: V3() }, B = { pos: V3(), look: V3() }, dir = V3(), up = V3(), M4 = new THREE.Matrix4();
  const Z1 = () => port ? 20 : 12.8, place = i => { const p = (port ? PORT : LAND)[i]; return side(i) ? [p[0], p[1] + Z1(), p[2]] : p; };   // the second half lies further down the same desk

  // on an upright screen: how much of the height the object may fill, and how far above the middle it sits.
  // 'low' chapters have their words on top, so the object is large and stands under them
  const UP = [ITEMS.map(c => [.62, ...c.chapters.map(h => h.side === 'low' ? .5 : .44), .62]), ITEMS.map(c => [.02, ...c.chapters.map(h => h.side === 'low' ? -.1 : .2), -.12])];
  // where the words need more of a small screen, the object moves up and becomes a little smaller, so the two never touch
  const FIT = UP[0].map(a => a.map(() => 1));
  function fitWords(i, free) { ITEMS[i].chapters.forEach((h, n) => { if (h.side === 'low') return; const v = free[n + 1], top = 60 / H; UP[1][i][n + 1] = Math.max(.2, .5 - (top + v) / 2); FIT[i][n + 1] = Math.min(1, Math.max(.6, (v - top) / (i === 0 && n === 1 ? .5 : i === 8 && !n ? .47 : .37))); }); }
  function shot(i, q, out) {
    const last = SHOTS[i].length - 1, n = Math.min(last - 1, Math.floor(q)), k = q - n, a = SHOTS[i][n], b = SHOTS[i][n + 1], g = j => mix(port && a.p ? a.p[j] ?? a[j] : a[j], port && b.p ? b.p[j] ?? b[j] : b[j], k), P = objs[i].group.position;
    const at = port ? .5 : g('at'), room = port ? .94 : mix(.66, .5, Math.min(1, Math.abs(at - .5) * 4)), tall = port ? mix(UP[0][i][n], UP[0][i][n + 1], k) : .74;
    const d = Math.max(g('w') / (2 * tan * (W / H) * room), g('h') / (2 * tan * tall)) / (port ? mix(FIT[i][n], FIT[i][n + 1], k) : 1), az = g('az'), e = g('el');
    out.look.set(P.x + g('x'), g('y'), P.z); out.pos.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)).multiplyScalar(d).add(out.look);
    out.ox = -(at - .5) * W; out.oy = (port ? mix(UP[1][i][n], UP[1][i][n + 1], k) : mix(0, -.1, Math.max(0, q - last + 1))) * H;
  }
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, C1 = { pos: V3(), look: V3() }, C2 = { pos: V3(), look: V3() }, u1 = V3(), u2 = V3();
  // travel between two views: the point looked at moves straight, the camera swings on an arc
  function between(a, b, k, out) {
    u1.copy(a.pos).sub(a.look); u2.copy(b.pos).sub(b.look); const r = mix(u1.length(), u2.length(), k); u1.normalize().lerp(u2.normalize(), k).normalize().multiplyScalar(r); out.look.lerpVectors(a.look, b.look, k); out.pos.copy(out.look).add(u1); out.ox = mix(a.ox, b.ox, k); out.oy = mix(a.oy, b.oy, k); return out;
  }
  // the last scene: low over the desk, with all four awake
  function finale(k, px, out) { const e2 = mix(.5, port ? .56 : .3, k), az = mix(-.3, 0, k) + px * .05, d = D * mix(1.06, port ? 1.16 : 1.04, k); out.look.set(0, .5, port ? .8 : 0); out.pos.set(Math.sin(az) * Math.cos(e2), Math.sin(e2), Math.cos(az) * Math.cos(e2)).multiplyScalar(d).add(out.look); out.ox = 0; out.oy = -H * (port ? .17 : .2); return out; }
  // after that the camera walks to the lamp: the clock keeps running, and there is a note for the next idea
  function onward(k, px, out) { finale(1, px, C1); const e2 = port ? .72 : .52, az = px * .05, d = port ? 6 / (2 * tan * W / H) : Math.max(8 / (2 * tan * W / H), 6.6 / (2 * tan)); C2.look.set(port ? .45 : 2.55, .5, port ? -4.7 : -2.2); C2.pos.set(Math.sin(az) * Math.cos(e2), Math.sin(e2), Math.cos(az) * Math.cos(e2)).multiplyScalar(d).add(C2.look); C2.ox = 0; C2.oy = -H * (port ? .08 : .17); between(C1, C2, k, out); }
  // where everything stands for that picture: one calm row, the book lying open, lamp and clock behind
  const END = [[-6.15, .1, .16], [-2.35, .6, -.05], [2.75, .6, -.04], [6.35, .35, -.1]], ENDP = [[-1.7, .5, .1], [2.1, -.5, -.05], [-1.15, 5, .04], [2.35, 5.4, -.08]];
  // and the way each of them leaves when the camera walks on to the lamp
  const GO = [[-7, 1], [-6, 4], [-1, 7.5], [6, 3]], GOP = [[-4.5, 5], [4, 5.5], [-3, 6], [3, 6]];
  objs[2].story(0);
  return { objs, lamp, clock, S, LAMP,
    layout(w, h, fov) {
      W = w; H = h; tan = Math.tan(fov / 2 * Math.PI / 180); const a = w / h; port = a < .95;
      D = Math.max((port ? 7.9 : 15.4) / (2 * tan * a), (port ? 13.6 : 8.1) / (2 * tan)); el = (port ? 55 : 45) * Math.PI / 180; cz = port ? .35 : -.35; HOME.set(0, 0, cz);
      D2 = port ? Math.max(D, 17.2 / (2 * tan)) : D;   // three rows need a little more height
      words.forEach((p, i) => { const m = p[port ? 1 : 0].get(), o = p[port ? 0 : 1].made; m.visible = true; if (o) o.visible = false; const g = m.geometry.parameters; m.position.set(port ? -3.55 + g.width / 2 : p.name && !p.g ? -.75 : (p.g ? -6.6 : -6.25) + g.width / 2, .002, (port ? p.g ? -5.6 : -4.9 : -2.72) + (p.g ? Z1() : 0)); });
      names.forEach(p => { p[port ? 1 : 0].get(); const o = p[port ? 0 : 1].made; if (o) o.visible = false; });
      const L = lamp.group, C = clock.group; base.lx = port ? 3.05 : 5.75; base.cx = port ? -2.15 : 2.75; base.cz = port ? -6.75 : -1.95; base.lz = port ? -5 : -2.75; base.cr = port ? .06 : -.1; L.scale.setScalar(port ? .74 : .92); L.rotation.y = port ? .1 : .12; C.position.z = base.cz; C.scale.setScalar(port ? .72 : 1.08); C.rotation.y = port ? .06 : -.1;
      // how many pixels of the screen one unit of the desk covers: the page is exactly as long as the desk, so it moves with the finger
      this.per = h / (2 * tan * (D + D2) / 2) * Math.sin(el); this.reach = Z1();
    },
    get port() { return port; }, fitWords,
    // f: 0 the desk, 1 the company's film scene. q: how far into its story. i: which company.
    update(cam, { i, f, q, l, d = 0, hover, dt, calm, px, py, intro }) {
      let busy = false; const go = (o, k, v, sp) => { const n = calm ? v : o[k] + (v - o[k]) * (1 - Math.exp(-sp * dt)); if (Math.abs(v - o[k]) > .0015) busy = true; o[k] = Math.abs(v - n) < .0015 ? v : n; };
      const wakeTo = (a, k, t, s) => { if (a[k] !== t) { a[k] = calm ? t : a[k] + Math.sign(t - a[k]) * Math.min(Math.abs(t - a[k]), dt / s); busy = true; } };
      const last = f === 0 && d > 2, pan = f > 0 ? side(i) : last ? 0 : Math.min(1, d), gone = f > 0 || last ? 0 : Math.max(0, d - 1), zz = Z1() * pan, e = ease(f), e0 = e, more = last ? ease(Math.min(1, Math.max(0, d - 3))) : 0, act = f > 0 ? i : last ? -1 : hover;
      // the end of a story: the next company waits further along the same floor, and the camera walks over to it
      const nx = i === SPLIT - 1 ? 0 : i === objs.length - 1 ? SPLIT : i + 1, end = SHOTS[i].length - 2, kn = f > 0 ? Math.min(1, Math.max(0, q - end)) : 0, here = place(i);
      objs.forEach((o, k) => {
        const guest = kn > 0 && k === nx; wakeTo(S.wake, k, act === k || last && k < 4 && d > 2.1 + k * .06 || guest && kn > .55 ? 1 : 0, .85);
        o.wake(S.wake[k], last ? 1 : k === i || guest ? e0 : 0);
        if (last && k > 3) { o.group.visible = false; return; }
        if (last) { const p = (port ? ENDP : END)[k]; o.group.position.set(p[0], 0, p[1]); o.group.rotation.y = p[2]; o.group.scale.setScalar(k === 2 && port ? .8 : .95); o.group.visible = more < .97; const g = (port ? GOP : GO)[k]; o.group.position.x += g[0] * more; o.group.position.z += g[1] * more; return; }
        if (guest) { o.group.position.set(here[0] + GAP, 0, here[1]); o.group.rotation.y = TURN[k]; o.group.scale.setScalar(1); o.group.visible = kn > .12; return; }
        const p = place(k), away = k === i ? 0 : e0 * e0, lift = side(k) ? 0 : 1 - ease(Math.min(1, Math.max(0, (intro - .15 - k * .1) / .5)));
        o.group.position.set(p[0] + (p[0] - here[0] || .1) * away * 1.6, lift * 1.6, p[1] - away * 3); o.group.rotation.y = mix(p[2], TURN[k], k === i ? e0 : 0);
        o.group.scale.setScalar(mix(SIZE[k], 1, k === i ? e0 : 0)); o.group.visible = (k === i && kn < .88 || f < .72) && lift < .98 && (f > 0 ? side(k) === side(i) : side(k) ? d > .06 : d < .9);
      });
      { const k = last ? Math.min(1, Math.max(0, (d - 3.4) / .5)) : 0, u = 1 - (1 - k) ** 3; note.visible = k > 0; note.position.set((port ? .75 : 2.5) + (1 - u) * .7, .004 + (1 - u) * 2.4, (port ? -3.45 : -.75) + (1 - u) * .5); note.rotation.set((1 - u) * .5, .07 + (1 - u) * .8, (1 - u) * -.4); note.scale.setScalar(port ? 1.25 : 1.2); S.note = +k.toFixed(3); }
      props.forEach(p => { p.visible = last || (f > 0 ? f < .6 && !side(i) : d < .9); });
      if (last) { lamp.group.position.set(port ? 2.5 : 4.3, 0, port ? -5.4 : -2.5); clock.group.position.set(port ? -1.45 : .75, 0, port ? -6 : -3.5); clock.group.rotation.y = 0; } else { lamp.group.position.set(base.lx + e0 * 5, 0, base.lz); clock.group.position.set(base.cx + e0 * 5, 0, base.cz); clock.group.rotation.y = base.cr; }
      // words on the desk: the old ones leave before the new ones come
      const at = f > 0 ? i : hover, title = [0, words.length - 1], says = title.map((t, g) => last ? -1 : at >= 0 && side(at) === g ? at + 1 : t), stills = says.map((say, g) => words.some((p, k) => p.g === g && k !== say && p.some(({ made: m }) => m && m.visible && m.userData.o > .06)));
      words.forEach((p, k) => { const say = says[p.g], still = stills[p.g]; p.forEach(({ made: m }) => { if (!m || !m.visible && !m.userData.o) return; go(m.userData, 'o', k === say && !still ? 1 : 0, k === say ? 9 : 16); if (k === say && still) busy = true; m.material.opacity = m.userData.o * (1 - Math.min(1, e * 2.4)) * Math.min(1, Math.max(0, intro * 2 - .7)); }); });
      studio.material.opacity = last ? 1 : Math.min(1, Math.max(0, e * 1.7 - .5)); studio.visible = last || e > .25;
      // light. Between two scenes the lamp goes down, moves in the dark and comes up again, so its shadow never slides
      go(S, 'hov', f === 0 && !last && hover >= 0 ? 1 : 0, 6); if (hover >= 0 && f === 0) { const p = place(hover); go(S, 'fx', p[0], S.hov < .1 ? 60 : 9); go(S, 'fz', p[1], S.hov < .1 ? 60 : 9); }
      const gap = kn > 0 && kn < 1 ? .5 - Math.abs(kn - .5) : 0, dip = 1 - .8 * smooth(.2, .47, gap), le = e0;
      const on2 = kn > .5; const P = objs[on2 ? nx : i].group.position, L = LAMP[on2 ? nx : i], on = Math.min(1, Math.max(0, intro * 3 - .2)), flick = intro < 1 && intro > .1 && intro < .24 ? .35 + .65 * Math.round(Math.abs(Math.sin(intro * 90))) : 1;
      key.position.set(mix(4.2, P.x + L[0], le), mix(15, L[1], le), mix(3.2 + zz, P.z + L[2], le)); key.target.position.set(mix(0, P.x, le), 0, mix(zz, P.z, le)); key.angle = mix(.62, .5, le);
      key.intensity = on * flick * dip * mix((dark ? 5.2 : 3) * (1 - .42 * S.hov), (dark ? 6.2 : 3), le) * (1 - more * (dark ? .72 : .3)); focus.intensity = last ? more * (dark ? 4.6 : 1.3) : S.hov * (dark ? 5 : 2) * (1 - e); focus.position.set(S.fx + 1, 12, S.fz + 3); focus.target.position.set(S.fx, 0, S.fz); if (last) { focus.position.set(port ? 1.4 : 3.2, 11, port ? -4 : -1.4); focus.target.position.set(port ? 1 : 2.75, 0, port ? -3.9 : -1.15); }
      rim.intensity = le * dip * (dark ? 1.6 : .5); rim.position.set(P.x - L[0], 4, P.z - 6); rim.target.position.copy(P); lamp.glow(on * flick * (dark ? 1 : .55));
      // camera
      const u = ease(Math.min(1, intro)), el2 = mix(el - .34, el, u) - py * .025, az = px * .045; A.look.copy(HOME); A.look.z += zz + gone * 7; A.pos.set(Math.sin(az) * Math.cos(el2), Math.sin(el2), Math.cos(az) * Math.cos(el2)).multiplyScalar(mix(D, D2, pan) * mix(.86, 1, u)).add(A.look); A.ox = 0; A.oy = H * mix(port ? -.03 : -.04, port ? .025 : .03, pan);   // the first half sits a little lower, clear of the menu
      const sway = (o, s) => { u1.copy(o.pos).sub(o.look).applyAxisAngle(V3(0, 1, 0), px * .06 * s); u1.y += -py * .02 * u1.length() * s; o.pos.copy(o.look).add(u1); };
      if (last) d > 3 ? onward(more, px, cur) : finale(Math.min(1, d - 2), px, cur);
      else if (f > 0) { shot(i, Math.min(q, end), C1); if (kn > 0) { shot(nx, 0, C2); C2.pos.x += here[0] + GAP - objs[nx].group.position.x; between(C1, C2, kn, B); } else { B.pos.copy(C1.pos); B.look.copy(C1.look); B.ox = C1.ox; B.oy = C1.oy; } sway(B, q > 1.6 && q < 2.4 && i === 0 ? .3 : 1); between(A, B, e, cur); }
      else { cur.pos.copy(A.pos); cur.look.copy(A.look); cur.ox = A.ox; cur.oy = A.oy; }
      cam.position.copy(cur.pos); cam.lookAt(cur.look); cam.setViewOffset(W, H, cur.ox, cur.oy, W, H); cam.updateMatrixWorld();
      { const p = objs[6].group.position; objs[6].face(Math.atan2(cur.pos.x - p.x, cur.pos.z - p.z) - objs[6].group.rotation.y, Math.atan2(cur.pos.y - 1.5, Math.hypot(cur.pos.x - p.x, cur.pos.z - p.z)) * .6); }   // the sign on the round table always looks at the visitor
      const far = cur.pos.distanceTo(cur.look), haze = last ? .5 : e; scene.fog.near = far + mix(5, 3, haze); scene.fog.far = far + mix(30, last ? 10 : 15, haze);   // the haze starts behind the object, however far a narrow screen needs to stand back
      // the standing name; at the end of a story it is the next company's
      names.forEach((n, k) => n.forEach(({ made: m }, z) => { if (!m) return; const g = k === nx && kn > .5; m.visible = z === (port ? 1 : 0) && (g || k === i && e > .35 && q < .9); if (!m.visible) return;
        const rise = g ? (kn - .5) * 2 : Math.min(1, Math.max(0, (e - .45) / .55)), qq = g ? 0 : q, back = port ? 2.2 : 2.6; dir.copy(cur.look).sub(cur.pos); const d0 = dir.length(), dd = d0 + back; dir.normalize();
        const vw = 2 * tan * dd * (W / H) * (port ? .9 : .88), vh = 2 * tan * dd, asp = m.geometry.parameters.height; m.scale.setScalar(Math.min(vw, vh * (port ? .36 : .44) / asp));
        m.position.copy(cur.pos).addScaledVector(dir, dd); up.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize(); m.position.addScaledVector(up, vh * ((port ? .24 : RISE[k] ?? .155) ));
        m.quaternion.setFromRotationMatrix(M4.lookAt(cur.pos, cur.look, V3(0, 1, 0))); m.material.opacity = ease(rise) * Math.max(0, 1 - qq * 1.8); }));
      // each company's own moment, in its second chapter
      if (f > 0 && i > 3) objs[i].story?.(Math.min(q, end));
      if (f > 0) { const m = Math.max(0, 1 - Math.abs(q - 2) * 1.25); S.t += dt;
        if (i === 1) objs[1].story(m);
        // a page that starts to turn always finishes, at its own calm pace
        if (i === 2) { const to = q < 1.55 ? 0 : q > 2.02 ? 3 : l < .34 ? 1 : l < .67 ? 2 : 3; wakeTo(S, 'page', to, 1.15 / Math.max(1, Math.abs(to - S.page))); objs[2].story(S.page); }
        if (i === 3) { objs[3].story(m, calm ? 0 : S.t, px); if (m > .01 && !calm) busy = true; } }
      // shadows are drawn again only when something they fall from has moved, not for every step of the camera
      const seen = objs.map(o => +o.group.visible).join(''), sig = [i, f, last, S.note, +more.toFixed(3), +zz.toFixed(3), seen, on2, S.wake, intro, port, dark, S.fx, S.hov].join() + (f > 0 && i && i < 4 && i !== 2 ? '|' + Math.max(0, 1 - Math.abs(q - 2) * 1.25).toFixed(3) : '') + (f > 0 && i === 9 ? '|' + q.toFixed(3) : ''), moved = sig !== S.sig; S.sig = sig; S.shade = moved;
      return busy;
    },
    // draw everything once behind the scenes, so nothing stalls the first time an object is opened
    warm(render) { const all = []; scene.traverse(o => { if (!o.visible) { all.push(o); o.visible = true; } }); names.flat().concat(words.flat()).forEach(({ made: m }) => { if (m) m.frustumCulled = false; }); render(); all.forEach(o => { o.visible = false; }); },
    reset() { objs[1].story(0); objs[2].story(0); objs[3].story(0); objs.slice(4).forEach(o => o.story?.(0)); S.page = 0; } };
}
