// The Work page's desk, with the same objects, places, light and camera, so the last shot of About is the first shot of Work.
import { THREE, mat, mesh, drawn, onTheme, SANS, largest } from './kit.js';
import { makeObjects, makeLamp, makeClock } from './objects.js';
export const V3 = (...a) => new THREE.Vector3(...a), mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const LAND = [[-5.1, 1.05, .09], [-1.4, 1.3, -.06], [2, 1.05, .04], [5.3, 1.65, -.1]], PORT = [[-1.85, -1.2, .06], [1.8, -1.05, -.05], [-1.95, 3.9, .06], [1.9, 4.3, -.08]], SIZE = [.97, .94, 1, 1.04];
export const FOV = 30;
// the canvas stays solid while layers are painted into it
export const solid = { blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

export function makeDesk(scene, wood, big, back) {   // back: how far the wood reaches behind the desk
  const objs = makeObjects(), lamp = makeLamp(), clock = makeClock(wood); objs.forEach(o => scene.add(o.group)); scene.add(lamp.group, clock.group); objs[2].story(0); objs.forEach(o => o.wake(0));
  const w2 = wood.clone(); w2.repeat.set(6, 9.9);
  const geo = new THREE.PlaneGeometry(60, 57 - back), uv = geo.attributes.uv, k = (57 - back) / 90; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * k);
  const top = mesh(geo, mat('#d2cabd', '#57504a', { map: w2, roughness: .6, bumpMap: w2, bumpScale: .7 }), 0, 0, back + (57 - back) / 2, false); top.rotation.x = -Math.PI / 2; top.renderOrder = -5; scene.add(top);
  const title = [[['Ideas are easy.', 'Building them is the work.'], 7.3, 1.76], [['Ideas are easy.', 'Building them', 'is the work.'], 4.5, 1.95]].map(([ls, w, h]) => {
    const t = drawn(big, big * h / w | 0, (x, d, W, H) => { x.fillStyle = d ? '#ece8e0' : '#191919'; const wide = s => { x.font = `800 ${s}px ${SANS}`; x.letterSpacing = -s * .045 + 'px'; return Math.max(...ls.map(l => x.measureText(l).width)); }, s = largest(900, 6, W - 20, wide, s => s * (.8 + (ls.length - 1) * .98) <= H - 10 && wide(s) <= W - 20); ls.forEach((l, i) => x.fillText(l, 4, s * .8 + i * s * .98)); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ ...solid, map: t, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = -3; scene.add(m); return m; });
  const key = new THREE.SpotLight('#fff8ee', 0, 0, .62, .9, 0), focus = new THREE.SpotLight('#fff1da', 0, 0, .3, .95, 0);
  key.castShadow = true; key.shadow.mapSize.setScalar(big > 1100 ? 2048 : 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 9; key.shadow.intensity = .5; key.shadow.camera.near = 3; key.shadow.camera.far = 30;
  key.position.set(4.2, 15, 3.2); scene.add(key, key.target, focus, focus.target);
  const S = { objs, lamp, clock, title, key, focus, top, dark: false, port: false, home: { pos: V3(), look: V3(), oy: 0 } };
  onTheme(d => { S.dark = d; });
  S.layout = (W, H) => { const a = W / H, tan = Math.tan(FOV / 2 * Math.PI / 180), port = S.port = a < .95; S.tan = tan; S.a = a;
    const D = S.D = Math.max((port ? 7.9 : 15.4) / (2 * tan * a), (port ? 13.6 : 8.1) / (2 * tan)), el = (port ? 55 : 45) * Math.PI / 180;
    S.home.look.set(0, 0, port ? .35 : -.35); S.home.pos.set(0, Math.sin(el) * D, Math.cos(el) * D).add(S.home.look); S.home.oy = port ? -.03 : -.04;
    S.place = (port ? PORT : LAND); objs.forEach((o, i) => { const p = S.place[i]; o.group.position.set(p[0], 0, p[1]); o.group.rotation.y = p[2]; o.group.scale.setScalar(SIZE[i]); });
    const L = lamp.group, C = clock.group; L.position.set(port ? 3.05 : 5.75, 0, port ? -5 : -2.75); L.scale.setScalar(port ? .74 : .92); L.rotation.y = port ? .1 : .12;
    C.position.set(port ? -2.15 : 2.75, 0, port ? -6.75 : -1.95); C.scale.setScalar(port ? .72 : 1.08); C.rotation.y = port ? .06 : -.1;
    title.forEach((m, i) => { const p = i === 1; m.visible = p === port; m.position.set(port ? -3.55 + 2.25 : -6.25 + 3.65, .002, port ? -4.9 : -2.72); }); };
  // room: 0 no light on the desk, 1 the Work page's light. on: the lamp itself
  S.light = (room, on, env) => { key.intensity = room * (S.dark ? 5.2 : 3); lamp.glow(on * (S.dark ? 1 : .55)); scene.environmentIntensity = env * (S.dark ? .3 : .6); };
  S.say = v => title.forEach(m => { m.material.opacity = v; });
  return S;
}
// a smooth path through camera keys: [time, x, y, z, look x, y, z, picture shift]
export function path(keys) {
  const n = keys[0].length - 1, out = new Array(n);
  return t => { t = clamp(t, keys[0][0], keys[keys.length - 1][0]); let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    const tg = (j, c) => { if (j <= 0 || j >= keys.length - 1) return 0; const p = keys[j - 1], q = keys[j], r = keys[j + 1], s = (q[c] - p[c]) / (q[0] - p[0]), e = (r[c] - q[c]) / (r[0] - q[0]); return s * e <= 0 ? 0 : 2 * s * e / (s + e); };   // never overshoots
    for (let c = 1; c <= n; c++) out[c - 1] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * tg(i, c) + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * h * tg(i + 1, c); return out; };
}
// hand-drawn lines as one mesh. strokes: [points, from, to, width, dashed]; they draw themselves as `now` passes from..to
export function ribbons(strokes, { flat = false } = {}) {
  const pos = [], st = [], idx = []; let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [raw, from, to, w = .07, dash = 0] of strokes) {
    const pts = []; let len = 0; const step = w * 7;
    raw.forEach((p, i) => { if (i) { const q = raw[i - 1], L = Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)), n = Math.max(1, Math.ceil(L / step)); for (let k = 1; k <= n; k++) pts.push([mix(q[0], p[0], k / n), mix(q[1], p[1], k / n), mix(q[2] || 0, p[2] || 0, k / n)]); } else pts.push([p[0], p[1], p[2] || 0]); });
    const f1 = rnd() * 9, f2 = rnd() * 9; let L = 0; const acc = pts.map((p, i) => { if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]); return L; }); len = L || 1;
    const b0 = pos.length / 3;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; const wob = w * .55 * (Math.sin(acc[i] * 1.3 / (w * 14) + f1) + .6 * Math.sin(acc[i] * 2.9 / (w * 14) + f2)), ww = w * (.8 + .3 * Math.sin(acc[i] / (w * 22) + f2));
      for (const s of [-1, 1]) { const x = p[0] - dy * (wob + s * ww), y = p[1] + dx * (wob + s * ww); flat ? pos.push(x, 0, y) : pos.push(x, y, p[2]); st.push(mix(from, to, acc[i] / len), s, dash ? acc[i] / dash : -1); } if (i) { const k = b0 + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('st', new THREE.Float32BufferAttribute(st, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ ...solid, side: THREE.DoubleSide, depthWrite: false, depthTest: !flat, uniforms: { now: { value: 0 }, ink: { value: new THREE.Color() }, o: { value: 1 } },
    vertexShader: 'attribute vec3 st;varying vec3 s;void main(){s=st;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 s;uniform float now,o;uniform vec3 ink;void main(){if(s.x>now)discard;if(s.z>=0.&&fract(s.z)>.55)discard;float e=1.-smoothstep(1.-max(fwidth(s.y)*1.4,.25),1.,abs(s.y));gl_FragColor=vec4(ink,e*o*smoothstep(0.,.02,now-s.x+.004));}' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
