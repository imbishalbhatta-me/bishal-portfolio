// The four objects used by the Workbench and the Film reel, built from simple solids.
// Each returns { group, wake(v, dt) }: v goes from 0 (asleep) to 1 (awake).
// They stand on y = 0. One unit is roughly 10 cm.
import { EVENTS } from './events.js';
import { THREE, mat, mesh, box, relief, photo, drawn, wrap, join, onTheme, SANS, SERIF, ease } from './kit.js';
const G = THREE.Group, cyl = (r, h, s = 48, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s);
const flat = o => { o.rotation.x = -Math.PI / 2; return o; };

// a thin plate lying flat, with round corners seen from above and a soft edge
function plate(w, d, h, r, edge = .02) {
  const s = new THREE.Shape(), x = w / 2 - edge, y = d / 2 - edge, q = Math.max(.01, r - edge);
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -Math.PI / 2, 0); s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, Math.PI / 2); s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI); s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - edge * 2), bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelSegments: w < .6 ? 1 : 4, curveSegments: w < .6 ? 3 : 14 }); g.translate(0, 0, edge); g.rotateX(-Math.PI / 2); return g;   // stands on y = 0
}
const ROWS = [
  [.62, 'esc', ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), ''],
  [1, '`', ...'1234567890-=', ['delete', 1.5]], [1, ['tab', 1.5], ...'QWERTYUIOP[]', '\\'], [1, ['caps lock', 1.8], ...'ASDFGHJKL;\'', ['return', 1.8]], [1, ['shift', 2.35], ...'ZXCVBNM,./', ['shift', 2.35]],
  [1, 'fn', 'control', 'option', ['command', 1.25], ['', 5], ['command', 1.25], 'option', ['', 1], ['', 1], ['', 1]]];
function laptop() {
  const g = new G(), W = 3.34, D = 2.32, T = .105, deck = T + .002;
  const alu = mat('#d3d4d6', '#8f9195', { metalness: .55, roughness: .42 }), alu2 = mat('#c6c7ca', '#85878b', { metalness: .5, roughness: .3 });
  const black = new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: .55 }), cap = new THREE.MeshStandardMaterial({ color: '#1d1d20', roughness: .62 }), rubber = new THREE.MeshStandardMaterial({ color: '#232325', roughness: .9 });
  g.add(mesh(plate(W, D, T, .15, .028), alu, 0, .022, 0)); const top = .022 + deck;
  for (const x of [-1.38, 1.38]) for (const z of [-.9, .9]) g.add(mesh(cyl(.09, .03, 20), rubber, x, .014, z, false));
  // the keyboard: a dark well, one real key per letter, the letters printed on top
  const KW = 2.82, KD = 1.03, kz = -.38, well = mesh(plate(KW + .05, KD + .05, .006, .05, .002), black, 0, top - .003, kz, false); g.add(well);
  const spots = []; let y = -KD / 2; const unit = KD / 5.62;
  for (const [h, ...row] of ROWS) { const total = row.reduce((t, k) => t + (Array.isArray(k) ? k[1] : 1), 0); let x = -KW / 2; for (const k of row) { const w = (Array.isArray(k) ? k[1] : 1) / total * KW; spots.push([x + w / 2, y + h * unit / 2, w, h * unit, Array.isArray(k) ? k[0] : k]); x += w; } y += h * unit; }
  const keys = new G(); g.add(keys); for (const [x, z, w, d] of spots) keys.add(mesh(plate(w - .024, d - .024, .02, .026, .006), cap, x, top + .001, kz + z, false)); join(keys);
  const print = drawn(1692, 618, (c, d, w, h) => { const u = w / KW; c.fillStyle = 'rgba(238,240,244,.92)'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [x, z, kw, kd, t] of spots) { if (!t) continue; const long = t.length > 1; c.font = `${long ? 600 : 700} ${long ? 21 : 38}px ${SANS}`; c.fillText(t, (x + KW / 2) * u, (z + KD / 2) * u + (long && kd > .14 ? 24 : 0), kw * u - 20); } });
  const letters = flat(mesh(new THREE.PlaneGeometry(KW, KD), new THREE.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false, toneMapped: false }), 0, top + .0225, kz, false)); letters.receiveShadow = false; g.add(letters);
  // speaker holes, trackpad, the notch to lift the lid
  const holes = drawn(64, 512, c => { c.fillStyle = 'rgba(20,20,22,.75)'; for (let a = 0; a < 6; a++) for (let b = 0; b < 50; b++) { c.beginPath(); c.arc(7 + a * 10, 8 + b * 10, 2.3, 0, 7); c.fill(); } });
  for (const x of [-1.535, 1.535]) g.add(flat(mesh(new THREE.PlaneGeometry(.13, 1.02), new THREE.MeshBasicMaterial({ map: holes, transparent: true, depthWrite: false }), x, top + .002, kz, false)));
  g.add(mesh(plate(1.34, .78, .004, .06, .0015), black, 0, top - .0022, .64, false), mesh(plate(1.328, .768, .005, .055, .0015), alu2, 0, top - .0018, .64, false), mesh(box(.5, .03, .03, .012), black, 0, top - .012, D / 2 - .012, false));
  // the lid
  const lid = new G(); lid.position.set(0, .022 + T + .012, -D / 2 + .05); g.add(lid); const hinge = mesh(cyl(.032, W * .78, 20), black, 0, .02 + T, -D / 2 + .045); hinge.rotation.z = Math.PI / 2; g.add(hinge);
  lid.add(mesh(plate(W, D, .052, .15, .022), alu, 0, 0, D / 2 - .05)); const glass = new THREE.MeshStandardMaterial({ color: '#060607', roughness: .12, metalness: .1 });
  lid.add(mesh(plate(W - .035, D - .035, .006, .135, .002), glass, 0, -.004, D / 2 - .05, false));
  const map = photo('../assets/img/desk/noteswift-site.webp'), sw = W - .15, sh = sw * .625, on = new THREE.MeshBasicMaterial({ map, toneMapped: false }), scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), on); scr.rotation.x = Math.PI / 2; scr.position.set(0, -.0055, D / 2 - .05 + .012); lid.add(scr);
  // a soft reflection across the glass, and the camera
  const shine = drawn(256, 160, (c, d) => { const q = c.createLinearGradient(40, 0, 200, 160); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.42, 'rgba(255,255,255,0)'); q.addColorStop(.43, `rgba(255,255,255,${d ? .035 : .1})`); q.addColorStop(.75, 'rgba(255,255,255,.015)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 160); });
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false, toneMapped: false })); refl.rotation.x = Math.PI / 2; refl.position.copy(scr.position); refl.position.y -= .002; lid.add(refl);
  const eye = mesh(cyl(.014, .004, 16), new THREE.MeshStandardMaterial({ color: '#1b2740', roughness: .2 }), 0, -.007, D - .083, false); lid.add(eye);
  const logo = relief('ns', .8, .004, { light: '#2a2a2a', dark: '#f1eee8' }); flat(logo); logo.position.set(0, .0525, D / 2 - .05); lid.add(logo);
  return { group: g, h: 2, wake(v) {
    lid.rotation.x = -ease(v) * 1.92; const open = v > .01; keys.visible = letters.visible = scr.visible = refl.visible = open;
    const b = Math.max(0, (v - .55) / .45); on.color.setScalar(.02 + b * .98); refl.material.opacity = b;
  } };
}

function robot() {
  const g = new G(), car = new G(); g.add(car);
  // the kit's mat, with the MITRA mark
  const pad = mesh(box(3, .04, 2.5, .02), mat('#e4dfd5', '#2e2e2e', { roughness: .95 }), 0, .02, 0); g.add(pad);
  const mark = flat(relief('mitra', .95, .004, { mat: { roughness: .9 } })); mark.position.set(-.85, .042, .92); g.add(mark);
  const lay = n => { const l = new G(); car.add(l); return l; }, L = { deck: lay(), wheels: lay(), power: lay(), brain: lay(), eyes: lay() };
  const black = new THREE.MeshStandardMaterial({ color: '#19191a', roughness: .45 }), rubber = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .92 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#e9b51d', roughness: .45 }), pcb = new THREE.MeshStandardMaterial({ color: '#0d4f86', roughness: .4 });
  const metal = new THREE.MeshStandardMaterial({ color: '#c9c6bf', roughness: .3, metalness: .8 });
  const y0 = .42;
  car.add(mesh(box(1.75, .06, 1.02, .03), black, 0, y0, 0)); L.deck.add(mesh(box(1.45, .05, .9, .025), black, -.05, y0 + .36, 0));
  for (const x of [-.65, .55]) for (const z of [-.36, .36]) car.add(mesh(cyl(.035, .34, 12), metal, x, y0 + .18, z));
  const wheels = [];
  for (const x of [-.55, .55]) for (const z of [-.68, .68]) {
    const w = new G(); w.position.set(x, .4, z);
    const tyre = mesh(cyl(.36, .2, 40), rubber); tyre.rotation.x = Math.PI / 2; w.add(tyre);
    for (const s of [-1, 1]) {
      const hub = mesh(cyl(.25, .02, 32), yellow, 0, 0, s * .102); hub.rotation.x = Math.PI / 2; w.add(hub);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = mesh(cyl(.052, .012, 14), black, Math.cos(a) * .15, Math.sin(a) * .15, s * .112, false); h.rotation.x = Math.PI / 2; w.add(h); }
      const c = mesh(cyl(.045, .03, 14), metal, 0, 0, s * .115, false); c.rotation.x = Math.PI / 2; w.add(c);
    }
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, t = mesh(new THREE.BoxGeometry(.045, .035, .2), rubber, Math.cos(a) * .365, Math.sin(a) * .365, 0, false); t.rotation.z = a + Math.PI / 2; w.add(t); }
    w.userData.side = Math.sign(z); wheels.push(w); L.wheels.add(w);
    car.add(mesh(box(.42, .2, .2, .03), yellow, x * .75, .33, Math.sign(z) * .43));
  }
  // board, chips, pins, battery
  const top = y0 + .39;
  L.brain.add(mesh(box(.86, .035, .62, .015), pcb, -.12, top + .05, 0));
  L.brain.add(mesh(box(.42, .05, .13, .01), black, -.1, top + .09, .08), mesh(box(.14, .05, .14, .01), black, .16, top + .09, -.12), mesh(box(.17, .12, .2, .02), metal, -.5, top + .12, -.14));
  for (const z of [-.27, .27]) L.brain.add(mesh(box(.7, .09, .05, .008), black, -.08, top + .11, z));
  L.power.add(mesh(box(.5, .16, .3, .04), new THREE.MeshStandardMaterial({ color: '#d9d5cc', roughness: .6 }), -.35, y0 + .12, 0));
  // sonar "eyes"
  L.eyes.add(mesh(box(.05, .32, .74, .02), pcb, .78, y0 + .3, 0));
  const eye = new THREE.MeshStandardMaterial({ color: '#2b2b2b', emissive: '#bfe3ff', emissiveIntensity: 0, roughness: .5 });
  for (const z of [-.19, .19]) {
    const a = mesh(cyl(.145, .16, 32), metal, .87, y0 + .3, z); a.rotation.z = Math.PI / 2; L.eyes.add(a);
    const b = mesh(cyl(.115, .012, 32), eye, .952, y0 + .3, z, false); b.rotation.z = Math.PI / 2; L.eyes.add(b);
  }
  const wire = (c, ...p) => L.brain.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), 28, .016, 7), new THREE.MeshStandardMaterial({ color: c, roughness: .5 })));
  const t = top + .14;
  wire('#c8352c', [.1, t, .27], [.3, t + .3, .3], [.62, t + .1, .12], [.76, t - .08, .08]);
  wire('#222', [.02, t, .27], [.25, t + .36, .2], [.6, t + .16, .02], [.76, t - .08, .02]);
  wire('#e2a21b', [.2, t, .27], [.4, t + .22, .34], [.66, t + .06, .2], [.76, t - .08, .14]);
  wire('#2f8f4e', [-.3, t, -.27], [-.5, t + .26, -.42], [-.72, t - .05, -.46], [-.6, y0, -.5]);
  wire('#c8352c', [-.2, t, .27], [-.45, t + .24, .42], [-.72, t - .05, .46], [-.6, y0, .5]);
  car.rotation.y = -.5; car.scale.setScalar(1.12);
  for (const w of wheels) join(w); for (const k in L) join(L[k]); join(car);
  let last = 0;
  return { group: g, car, h: 1.3, wake(v) {
    const s = Math.sin(ease(v) * Math.PI / 2) * .55;    // rolls forward as it wakes
    car.position.set(-.18 + Math.cos(.5) * s * .8, .04, -.12 + Math.sin(.5) * s * .8);
    for (const w of wheels) w.rotation.z -= (s - last) / .36; last = s;
    eye.emissiveIntensity = Math.max(0, v - .3) * 2.6;
  }, story(x) {   // x: 0 together, 1 taken apart
    const e = ease(x); L.brain.position.y = 1.25 * e; L.deck.position.y = .62 * e; L.power.position.y = .3 * e; L.eyes.position.x = .75 * e;
    for (const w of wheels) w.position.z = w.userData.side * (.68 + .55 * e);
    car.position.y = .04 + .25 * e;
  }, parts() { return [[wheels[3], 0, 0, .1], [L.brain, -.12, top + .1, 0], [L.deck, .6, y0 + .36, .3], [L.power, -.55, y0 + .12, .1], [L.eyes, .95, y0 + .3, .19]]; } };
}

function notebook() {
  const g = new G(), W = 2, D = 2.75;
  const cloth = mat('#26282b', '#3a3c40', { roughness: .82 }), paper = mat('#f3efe6', '#e6e1d6', { roughness: .95 });
  g.add(mesh(box(W, .05, D, .02), cloth, 0, .025, 0), mesh(box(W - .1, .2, D - .12, .015), paper, .02, .15, 0));
  // paper: darker towards the spine, with a fine edge, so a page never melts into the table
  const leaf = x => { x.fillStyle = '#efe8da'; x.fillRect(0, 0, 720, 1000); const s = x.createLinearGradient(0, 0, 720, 0); [[0, .34], [.05, .17], [.2, .05], [.5, 0], [1, .05]].forEach(([a, o]) => s.addColorStop(a, `rgba(74,58,36,${o})`)); x.fillStyle = s; x.fillRect(0, 0, 720, 1000); x.strokeStyle = 'rgba(74,58,36,.34)'; x.lineWidth = 5; x.strokeRect(0, 0, 720, 1000); };
  const blank = drawn(720, 1000, leaf);
  const PW = W - .14, PD = D - .16, sheets = ['Clear advice for a group of companies.', 'Corporate strategy', 'New ventures', 'Strategic partnerships'].map((text, n) => {
    const tex = drawn(720, 1000, x => {
      leaf(x);
      x.fillStyle = '#8d867a'; x.font = `700 34px ${SANS}`; x.fillText('VUMO', 66, 90); x.fillText(String(n + 1), 634, 930);
      let s = 128; x.fillStyle = '#0c0c0c'; x.letterSpacing = '-3px'; do { s -= 2; x.font = `800 ${s}px ${SANS}`; } while (Math.max(...text.split(' ').map(w => x.measureText(w).width)) > 570);
      wrap(x, text, 590).forEach((l, i) => x.fillText(l, 66, 250 + i * 128));
    });
    const N = 40, geo = new THREE.PlaneGeometry(PW, PD, N, 1), front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .95, shadowSide: THREE.DoubleSide })), rear = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: blank, vertexColors: true, roughness: .95, side: THREE.BackSide }));
    front.receiveShadow = rear.receiveShadow = true; const p = new G(); p.add(front, rear); p.position.set(-W / 2 + .09, .262, 0); g.add(p);
    const pos = geo.attributes.position, zs = Array.from(pos.array).filter((v, i) => i % 3 === 1), row = N + 1, tone = new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3); geo.setAttribute('color', tone);
    let was = -1;
    // k: 0 on the right, 1 on the left. The free edge is lifted first and the fold follows it to the spine
    const turn = k => { if (k === was) return; was = k; let x = 0, y = 0;
      for (let i = 0; i < row; i++) { const u = i / N, t = Math.min(1, Math.max(0, k * 1.5 - .5 * (1 - u))), a = Math.PI * (t * t * (3 - 2 * t)); if (i) { x += Math.cos(a) * PW / N; y += Math.sin(a) * PW / N; } const c = 1 - .42 * Math.sin(a); for (const q of [i, i + row]) { pos.setXYZ(q, x, Math.max(0, y) + .0015, -zs[q]); tone.setXYZ(q, c, c * .985, c * .955); } }
      pos.needsUpdate = tone.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); };
    turn(0); const shade = c => { front.material.color.setScalar(c); rear.material.color.setScalar(c); }; return { turn, p, shade };
  });
  const cover = new G(); cover.position.set(-W / 2, .26, 0); g.add(cover);
  cover.add(mesh(box(W, .05, D, .02), cloth, W / 2, .025, 0));
  const inner = mesh(new THREE.PlaneGeometry(W - .1, D - .12), paper, W / 2, -.002, 0, false); inner.rotation.x = Math.PI / 2; cover.add(inner);
  const l = flat(relief('vumo', .92, .012, { light: '#e9e5dc', dark: '#f1eee8', mat: { roughness: .4 } })); l.position.set(W / 2, .05, -.15); cover.add(l);
  g.add(mesh(box(.05, .27, D, .02), cloth, -W / 2 + .02, .14, 0));
  // fountain pen beside it
  const pen = new G(), ink = new THREE.MeshStandardMaterial({ color: '#131313', roughness: .18 }), gold = new THREE.MeshStandardMaterial({ color: '#c9b27a', metalness: .85, roughness: .28 });
  const a = mesh(cyl(.085, 1, 28, .075), ink), b = mesh(cyl(.075, .95, 28, .09), ink, 0, -.97, 0), r = mesh(cyl(.092, .06, 28), gold, 0, -.5, 0);
  const cap = mesh(new THREE.SphereGeometry(.085, 24, 12), ink, 0, .5, 0), clip = mesh(box(.035, .62, .03, .012), gold, 0, .12, .1), tail = mesh(new THREE.SphereGeometry(.09, 24, 12), ink, 0, -1.445, 0);
  pen.add(a, b, r, cap, clip, tail); pen.rotation.set(-Math.PI / 2, 0, .12); pen.position.set(W / 2 + .34, .092, -.45); join(pen); g.add(pen);
  return { group: g, h: .5, wake(v, film = 0) { cover.rotation.z = ease(v) * (1.95 + 1.1916 * film); },
    // only the sheets that can be seen are drawn: the turning one, the one under it and the last one turned
    story(p) { const n = Math.min(3, Math.floor(p)), over = Math.sin(Math.PI * (p - n)); sheets.forEach((s, i) => { s.turn(i < 3 ? Math.min(1, Math.max(0, p - i)) : 0); s.shade(i === n ? 1 : 1 - .2 * over); s.p.visible = i === n || i === n + 1 && p > n || i === n - 1; s.p.position.y = i < n ? .272 : i === n ? .27 : .262; }); } };
}

function mic() {   // a podcast microphone: foam windscreen, round body, U-shaped yoke on a table stand
  const g = new G();
  const body = mat('#1b1b1c', '#38383b', { metalness: .35, roughness: .42 }), steel = mat('#29292b', '#3c3c3f', { metalness: .45, roughness: .4 });
  g.add(mesh(cyl(.8, .07, 96, .82), body, 0, .045, 0), mesh(cyl(.78, .02, 96), body, 0, .088, 0));
  const l = flat(relief('off', .46, .006, { light: '#efece5', dark: '#efece5' })); l.position.set(0, .098, .47); g.add(l);
  g.add(mesh(cyl(.105, .95, 32), body, 0, .55, 0), mesh(cyl(.135, .15, 32), steel, 0, .98, 0), mesh(cyl(.075, .1, 24), body, 0, 1.06, 0));
  // the yoke is one flat strap bent into a U
  const R = .435, Y = 1.93, s = new THREE.Shape(), T = .045, h = .36; s.moveTo(-R - T, 0); s.lineTo(-R - T, -h); s.absarc(0, -h, R + T, Math.PI, Math.PI * 2, false); s.lineTo(R + T, 0); s.lineTo(R, 0); s.lineTo(R, -h); s.absarc(0, -h, R, Math.PI * 2, Math.PI, true); s.lineTo(-R, 0); s.closePath();
  const strap = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 2, curveSegments: 40 }); strap.translate(0, 0, -.1); g.add(mesh(strap, steel, 0, Y, 0));
  const head = new G(); head.position.set(0, Y, 0); g.add(head);
  for (const k of [-1, 1]) { const n = mesh(cyl(.105, .11, 28), steel, k * .53, 0, 0); n.rotation.z = Math.PI / 2; head.add(n); }
  const lathe = (p, m) => mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 72), m);
  head.add(lathe([[0, -.98], [.33, -.98], [.375, -.955], [.39, -.91], [.39, .1], [.365, .13], [0, .13]], body), mesh(cyl(.4, .05, 64), steel, 0, .06, 0), mesh(cyl(.055, .06, 16), steel, .14, -1, .1));
  const grain = drawn(256, 256, x => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { const v = rnd() * 255 | 0; x.fillStyle = `rgb(${v},${v},${v})`; const a = rnd() * 256, b = rnd() * 256, z = 1 + rnd() * 2.4; for (const dx of [0, -256]) for (const dy of [0, -256]) x.fillRect(a + dx, b + dy, z, z); } });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(9, 5);
  const foam = mat('#1f1f20', '#3b3b3e', { roughness: 1, bumpMap: grain, bumpScale: 1.8 });
  head.add(lathe([[.36, .12], [.405, .15], [.42, .22], [.42, .92], [.405, 1.02], [.36, 1.09], [.28, 1.125], [.12, 1.115], [0, 1.11]], foam));
  join(head); join(g);
  // quiet rings that travel out over the desk when it wakes
  const rings = [0, 1, 2].map(() => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }); m.userData.t = 1; const r = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 96), m); r.rotation.x = -Math.PI / 2; r.position.y = .012; g.add(r); return r; });
  const tint = mat('#191919', '#ece8e0');
  const N = 91, bars = new THREE.InstancedMesh(box(.045, 1, .045, .02, 1), mat('#191919', '#ece8e0', { roughness: .5 }), N), M4 = new THREE.Matrix4(); bars.frustumCulled = false; bars.position.set(0, 1.85, -1.25); g.add(bars); bars.visible = false;
  return { group: g, h: 2.6, wake(v) {
    head.rotation.set(.34 + ease(v) * .3, 0, .3 - ease(v) * .06);
    rings.forEach((r, i) => { r.visible = v > .01; const p = Math.min(1, Math.max(0, v * 1.5 - i * .25)); r.scale.setScalar(.9 + p * (.45 + i * .3)); r.material.opacity = Math.sin(p * Math.PI) * .5 + (p >= 1 ? .16 - i * .04 : 0); r.material.color.copy(tint.color); });
  }, story(amp, t = 0, px = 0) {   // a ribbon of sound; it rises around the visitor's cursor
    bars.visible = amp > .004; if (!bars.visible) return;
    for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * .092, u = x / 4.2, near = Math.exp(-((u - px) ** 2) * 26);
      const w = Math.abs(Math.sin(i * .31 + t * 2.1) * .5 + Math.sin(i * .83 - t * 3.3) * .3 + Math.sin(i * 1.9 + t * 1.3) * .2);
      const h = .05 + amp * (1 - u * u * .85) * (w * .95 + near * 1.15); M4.makeScale(1, h, 1); M4.setPosition(x, 0, 0); bars.setMatrixAt(i, M4); }
    bars.instanceMatrix.needsUpdate = true;
  } };
}
// A trophy for the win at Yantra 9.0, and a lanyard card for the Hult Prize. Drawings, not photos of the real ones.
function trophy() {
  const g = new G(), cup = new G(), metal = new THREE.MeshStandardMaterial({ color: '#c9a86a', metalness: .9, roughness: .27 }), wood = mat('#1c1b1a', '#302e2c', { roughness: .4 });
  g.add(mesh(box(1.12, .16, 1.12, .03), wood, 0, .08, 0), mesh(box(.94, .5, .94, .03), wood, 0, .4, 0)); g.add(cup); cup.position.y = .65;
  const face = drawn(512, 256, x => { x.fillStyle = '#d8bd85'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#17140e'; x.textAlign = 'center'; x.font = `800 84px ${SANS}`; x.fillText('Yantra 9.0', 256, 118, 470); x.font = `700 46px ${SANS}`; x.fillText('Winner, Teens', 256, 190, 460); });
  g.add(mesh(new THREE.PlaneGeometry(.74, .37), new THREE.MeshStandardMaterial({ map: face, metalness: .25, roughness: .45 }), 0, .4, .474, false));
  const l = [[0, 0], [.32, 0], [.33, .05], [.2, .1], [.085, .2], [.07, .38], [.12, .43], [.07, .49], [.12, .56], [.3, .68], [.43, .9], [.48, 1.2], [.5, 1.42], [.52, 1.44], [.49, 1.45], [.45, 1.2], [.38, .92], [.2, .74], [0, .7]].map(p => new THREE.Vector2(...p));
  cup.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(l).getPoints(90), 72), metal)); metal.side = THREE.DoubleSide;
  for (const k of [-1, 1]) cup.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.44, 1.3], [.68, 1.36], [.8, 1.16], [.68, .9], [.36, .8]].map(p => new THREE.Vector3(p[0] * k, p[1], 0))), 40, .036, 12), metal));
  join(cup); join(g);
  return { group: g, h: 2, wake(v) { const e = ease(v); cup.rotation.y = .85 - e * .5 + e * Math.PI * 2; cup.position.y = .65 + Math.sin(e * Math.PI) * .16; } };
}
// The desk lamp: a slim LED lamp, and the switch between light and dark. White at night, black by day.
export function makeLamp() {
  const g = new G(), m = mat('#1c1c1d', '#f1efea', { roughness: .38, metalness: .04 }), seam = mat('#3a3a3b', '#cfccc5', { roughness: .5 });
  g.add(mesh(box(1.45, .13, 1.15, .065, 5), m, 0, .065, 0), mesh(box(.5, .012, .32, .006), seam, -.32, .134, .18, false));
  const post = new G(); post.position.set(.5, .1, -.32); post.rotation.z = -.05; g.add(post);
  post.add(mesh(box(.3, 2.05, .11, .05, 4), m, 0, 1.025, 0), mesh(box(.31, .02, .12, .008), seam, 0, .3, 0, false)); 
  const arm = new G(); arm.position.set(0, 2.05, .02); arm.rotation.set(.12, .42, -.07); post.add(arm);
  const j = mesh(cyl(.1, .34, 28), seam, 0, 0, 0); j.rotation.x = Math.PI / 2; arm.add(j); arm.add(mesh(box(3.1, .075, .36, .036, 4), m, -1.32, .06, 0));
  const led = new THREE.MeshBasicMaterial({ toneMapped: false }), strip = mesh(box(2.65, .02, .22, .01), led, -1.42, .016, 0, false); strip.receiveShadow = false; arm.add(strip);
  const edge = mesh(box(2.65, .05, .014, .006), led, -1.42, .04, .184, false); arm.add(edge);
  const halo = drawn(256, 256, c => { const q = c.createRadialGradient(128, 128, 4, 128, 128, 126); q.addColorStop(0, 'rgba(255,236,204,1)'); q.addColorStop(.35, 'rgba(255,226,184,.5)'); q.addColorStop(1, 'rgba(255,220,170,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); });
  const air = o => new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, ...o }), pool = flat(mesh(new THREE.PlaneGeometry(6.4, 4.4), air(), -1.1, .012, .55, false)), bloom = mesh(new THREE.PlaneGeometry(3.7, .95), air(), -1.42, .04, .2, false); pool.receiveShadow = bloom.receiveShadow = false; g.add(pool); arm.add(bloom); let night = 0; onTheme(d => { night = d ? 1 : 0; });
  join(post); join(g);
  return { group: g, arm, post, glow(v) { led.color.setRGB(.3 + .7 * v, .29 + .67 * v, .26 + .6 * v); pool.material.opacity = v * (night ? .34 : .16); bloom.material.opacity = v * (night ? .5 : .16); } };
}

// The clock: a black wooden block that shows the visitor's real time, date and day.
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
// letters for the days, as strokes on a 2 x 2 grid
const LET = { M: ['04', '01x', '21x', '26'], O: ['02', '26', '46', '04'], N: ['04', '06', '26'], T: ['02', '15'], U: ['04', '46', '26'], E: ['02', '04', '46', '37'], W: ['04', '26', '4m', '6m'], D: ['02', '26', '46', '04'], H: ['04', '26', '38'], F: ['02', '04', '37'], R: ['02', '04', '2r', '38', 'm6'], I: ['02', '15', '46'], S: ['02', '0l', '38', 'r6', '46'], A: ['02', '04', '26', '38'] };
export function makeClock(wood) {
  const g = new G(), w = 2.75, h = 1.22, d = .72, tilt = -.3;
  const grain = wood.clone(); grain.repeat.set(.9, .5); const m = mat('#2b2a29', '#262524', { roughness: .62, map: grain, bumpMap: grain, bumpScale: .5 });
  const body = new G(); g.add(body); body.rotation.x = tilt; body.position.set(0, .2, 0); body.add(mesh(box(w, h, d, .13, 6), m, 0, h / 2 - .06, 0));
  let t = new Date(), colon = true;
  const tex = drawn(1024, 420, x => {
    x.fillStyle = x.strokeStyle = '#fff'; x.shadowColor = 'rgba(255,255,255,.55)'; x.shadowBlur = 9; x.lineCap = 'butt';
    const bar = (a, b, c, e, k) => { const L = Math.hypot(c - a, e - b), u = (c - a) / L, v = (e - b) / L, p = k * .62, q = k / 2; x.beginPath(); const P = (s, o) => [a + u * s - v * o, b + v * s + u * o]; [[p * .35, 0], [p * .35 + q, q], [L - p * .35 - q, q], [L - p * .35, 0], [L - p * .35 - q, -q], [p * .35 + q, -q]].forEach((z, i) => x[i ? 'lineTo' : 'moveTo'](...P(...z))); x.fill(); };
    const digit = (n, X, Y, W, H, k) => { const q = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] }; for (const s of SEG[n]) { const z = q[s]; bar(X + z[0] * W, Y + z[1] * H, X + z[2] * W, Y + z[3] * H, k); } };
    const letter = (n, X, Y, W, H, k) => { const P = { 0: [0, 0], 1: [.5, 0], 2: [1, 0], 3: [0, .5], 4: [0, 1], 5: [.5, 1], 6: [1, 1], 7: [.8, .5], 8: [1, .5], l: [0, .5], r: [1, .5], m: [.5, .5] }; for (const s of LET[n]) { let a = P[s[0]], b = P[s[1]]; if (s[2]) b = P.m; bar(X + a[0] * W, Y + a[1] * H, X + b[0] * W, Y + b[1] * H, k); } };
    x.setTransform(1, 0, -.07, 1, 22, 0);
    const p2 = n => String(n).padStart(2, '0'), hm = p2(t.getHours()) + p2(t.getMinutes()), X = [40, 178, 368, 506];
    [...hm].forEach((c, i) => digit(c, X[i], 88, 98, 240, 24)); if (colon) for (const y of [158, 258]) { x.beginPath(); x.arc(322, y, 14, 0, 7); x.fill(); }
    const dt = p2(t.getDate()) + p2(t.getMonth() + 1) + p2(t.getFullYear() % 100); [...dt].forEach((c, i) => { const Q = 672 + i * 49 + (i >> 1) * 14; digit(c, Q, 92, 31, 84, 10); if (i === 1 || i === 3) { x.beginPath(); x.arc(Q + 47, 176, 6, 0, 7); x.fill(); } });
    [...['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][t.getDay()]].forEach((c, i) => letter(c, 716 + i * 92, 226, 58, 100, 12));
    x.setTransform(1, 0, 0, 1, 0, 0); x.shadowBlur = 0;
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 2.55 * 420 / 1024), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); face.position.set(0, h / 2 - .06, d / 2 + .004); body.add(face);
  g.add(mesh(box(w - .5, .22, .3, .05), m, 0, .1, -.12));
  return { group: g, tick(date) { t = date; colon = !(date.getSeconds() % 2); tex.userData.again(); } };
}
/* ---- the second half of the desk: one object for each achievement and project ---- */
const NE = '"Mukta", "Manrope", sans-serif';
// solid shapes from flat outlines, all in one mesh
function solid(list, size, depth, m) {
  const path = (P, e) => { for (let i = 0; i < e.length; i += 2) i ? P.lineTo(e[i] * size, e[i + 1] * size) : P.moveTo(e[0] * size, e[1] * size); P.closePath(); return P; };
  const bev = size * .004; return mesh(new THREE.ExtrudeGeometry(list.map(p => { const s = path(new THREE.Shape(), p[0]); s.holes = p.slice(1).map(h => path(new THREE.Path(), h)); return s; }), { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .5, bevelSegments: 1 }), m);
}
function plateSign() {   // the folded MITRA name plate from the Hult Prize table, standing
  const g = new G(), body = new G(), pink = mat('#d81f7e', '#d81f7e', { roughness: .5 }), t = drawn(1024, 384, x => { x.fillStyle = '#d81f7e'; x.fillRect(0, 0, 1024, 384); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 176px ${SANS}`; x.letterSpacing = '10px'; x.fillText('MITRA', 517, 254); });
  for (const s of [1, -1]) { const a = new G(); a.add(mesh(box(2.6, .98, .03, .01), pink, 0, .49, 0)); if (s > 0) a.add(mesh(new THREE.PlaneGeometry(2.56, .96), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), 0, .49, .0165, false)); a.rotation.x = -.42 * s; a.position.set(0, .01, Math.sin(.42) * .98 * s); body.add(a); }
  g.add(body); return { group: g, h: .9, wake(v) { const e = ease(v); body.position.y = Math.sin(e * Math.PI) * .22; body.rotation.y = e * .16; } };
}
function roundtable() {   // a round table; its sign stands in the middle and the seven chairs move up to it one after another
  const g = new G(), oak = mat('#b98a5c', '#8d6a49', { roughness: .5 }), ink = mat('#1d1d1e', '#3b3b3d', { roughness: .5 }), seat = mat('#14283e', '#2c4a6b', { roughness: .7 }), steel = new THREE.MeshStandardMaterial({ color: '#b9b7b2', metalness: .8, roughness: .35 });
  const still = new G(); still.add(mesh(cyl(1.08, .08, 72), oak, 0, .8, 0), mesh(cyl(.1, .74, 28), ink, 0, .4, 0), mesh(cyl(.52, .05, 48, .56), ink, 0, .025, 0), mesh(cyl(.2, .04, 40, .22), ink, 0, .86, 0));
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .22, x = Math.sin(a), z = Math.cos(a); still.add(mesh(cyl(.075, .025, 20), ink, x * .86, .852, z * .86), mesh(cyl(.011, .16, 8), steel, x * .86, .93, z * .86), mesh(new THREE.SphereGeometry(.042, 16, 12), ink, x * .86, 1.02, z * .86)); }
  join(still); g.add(still);
  const chairs = Array.from({ length: 7 }, (_, i) => { const c = new G(); c.add(mesh(box(.46, .07, .44, .03), seat, 0, .5, 0), mesh(box(.46, .5, .06, .03), seat, 0, .84, .22)); for (const x of [-.18, .18]) for (const z of [-.17, .19]) c.add(mesh(cyl(.017, .5, 8), ink, x, .25, z)); join(c); c.rotation.y = i / 7 * Math.PI * 2 + .22; g.add(c); return c; });
  // the sign from the stage: a white disc with the logo raised on it
  const sign = new G(), lean = new G(), Z = 1.36, navy = mat('#25357f', '#25357f', { roughness: .45 }), rose = mat('#df2b78', '#df2b78', { roughness: .45 }), white = mat('#fdfcfa', '#f1eee8', { roughness: .55 }), disc = mesh(cyl(.8, .07, 96), white); disc.rotation.x = Math.PI / 2; lean.add(disc);
  const put = o => { o.position.z = .034; lean.add(o); }, line = (pts, r = 0) => { const P = []; pts.forEach((p, i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b || !p[2]) return P.push(p); const cut = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * p[2] / d, p[1] + (q[1] - p[1]) * p[2] / d]; }, A = cut(a), B = cut(b); for (let k = 0; k <= 8; k++) { const t = k / 8; P.push([0, 1].map(j => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * p[j] + t * t * B[j])); } });
    const curve = new THREE.CurvePath(), v = P.map(p => new THREE.Vector3(p[0] * Z, p[1] * Z, 0)); for (let i = 1; i < v.length; i++) curve.add(new THREE.LineCurve3(v[i - 1], v[i])); put(mesh(new THREE.TubeGeometry(curve, v.length * 3, .0095 * Z, 8), navy)); };
  put(solid(EVENTS.rtInk, Z, .022, navy)); put(solid(EVENTS.rtPink, Z, .022, rose));
  line([[.02, .342], [.466, .342, .1], [.398, -.258, .1], [-.427, -.258, .1], [-.364, .342, .1], [-.149, .342]]);
  line([[-.403, .211], [-.395, .387, .14], [-.167, .387]]); line([[-.471, -.129], [-.478, -.299, .13], [-.256, -.299]]);
  line([[.03, -.299], [.129, -.299], [.156, -.434], [.236, -.299], [.425, -.299, .13], [.45, -.129]]);
  line([[.452, -.005], [.462, .035]]); line([[.49, -.045], [.522, 0]]); line([[.488, -.09], [.532, -.075]]);
  const ns = relief('ns', .15, .02); ns.position.set(-.068 * Z, .415 * Z, .034); lean.add(ns); join(lean);
  lean.position.y = .8; sign.position.y = .86; sign.add(lean); g.add(sign);
  let turn = 0, at = 0, up = 0; const set = () => { sign.rotation.y = at + turn; lean.rotation.x = -up; };
  return { group: g, h: 1.9, face(a, b) { at = a; up = b; set(); }, wake(v) { turn = ease(v) * Math.PI * 2; set(); chairs.forEach((c, i) => { const k = ease(Math.min(1, Math.max(0, v * 1.9 - i * .15))), r = 1.62 - k * .32, a = c.rotation.y; c.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); }); } };
}
function udaan() {   // the event's own logo, cut out as a thick standing sign; its sparks fly out when it wakes
  const g = new G(), lean = new G(), Z = 2.7, back = mat('#1c1b1b', '#262628', { roughness: .45 }), cyan = mat('#08b8de', '#08b8de', { roughness: .4 }), red = mat('#f7192f', '#f7192f', { roughness: .4 }), blue = mat('#0a6cff', '#2b80ff', { roughness: .4 });
  lean.add(solid(EVENTS.back, Z, .26, back)); const face = new G(); face.add(solid(EVENTS.cyan, Z, .08, cyan), solid(EVENTS.red, Z, .08, red)); lean.add(face);
  const O = [.5 * Z, .62 * Z], spark = new G(), inner = new G(); inner.add(solid(EVENTS.sparkBlue, Z, .1, blue), solid(EVENTS.sparkRed, Z, .1, red)); inner.position.set(-O[0], -O[1], 0); spark.add(inner); spark.position.set(O[0], O[1], .1); lean.add(spark);
  lean.rotation.x = -.1; lean.position.set(-.08, .015, -.12); g.add(lean);
  let v0 = 0, q0 = 0; const set = () => { const e = ease(v0); face.position.z = .255 + e * .06; spark.scale.setScalar(Math.max(.001, ease(Math.min(1, Math.max(0, v0 * 1.6 - .5))))); lean.position.y = .015 + Math.sin(e * Math.PI) * .25; lean.rotation.y = Math.sin(e * Math.PI) * -.2; };
  return { group: g, h: 2, wake(v) { v0 = v; set(); } };
}
function journal() {   // the published case study: one clean cover that reads from far away
  const g = new G(), book = new G(), W = 1.95, D = 2.7, navy = mat('#14283e', '#1d3a59', { roughness: .6 }), paper = mat('#f4f1ea', '#e4e0d6', { roughness: .95 });
  const face = drawn(1024, 1418, (x, d) => { x.fillStyle = d ? '#1d3a59' : '#14283e'; x.fillRect(0, 0, 1024, 1418); x.fillStyle = '#f7f3ea'; x.letterSpacing = '0px'; x.font = `700 50px ${SANS}`; x.fillText('Case study', 84, 142); x.letterSpacing = '-5px'; x.font = `800 156px ${SANS}`; ['Bridging', 'the Digital', 'Divide'].forEach((l, i) => x.fillText(l, 78, 420 + i * 158)); x.letterSpacing = '-1px'; x.font = `600 54px ${SANS}`; ['in Rural Schools Through', 'Hybrid Learning Systems'].forEach((l, i) => x.fillText(l, 84, 862 + i * 70)); x.fillRect(84, 1120, 856, 4); x.font = `800 58px ${SANS}`; x.fillText('Bishal Bhatta', 84, 1218); x.font = `500 44px ${SANS}`; x.fillText('Embark Research Review, Volume 2', 84, 1290); });
  book.add(mesh(box(W, .04, D, .014), navy, 0, .02, 0), mesh(box(W - .06, .15, D - .08, .01), paper, .02, .11, 0), mesh(box(W, .04, D, .014), navy, 0, .2, 0), mesh(box(.05, .2, D, .02), navy, -W / 2 + .025, .11, 0)); join(book);
  const f = flat(new THREE.Mesh(new THREE.PlaneGeometry(W - .03, D - .03), new THREE.MeshStandardMaterial({ map: face, roughness: .6 }))); f.position.y = .2212; f.receiveShadow = true; book.add(f); book.position.z = -D / 2;
  const tilt = new G(); tilt.position.z = D / 2; tilt.add(book); g.add(tilt); const foot = mesh(box(.9, .9, .05, .02), navy, 0, .4, 0); g.add(foot);
  return { group: g, h: .5, wake(v, film = 0) { const a = ease(v) * (.3 + .78 * film); tilt.rotation.x = a; tilt.position.z = D / 2 - film * ease(v) * .55; foot.visible = a > .6; foot.position.set(0, .45, tilt.position.z - Math.cos(a) * 1.35 - .32); foot.rotation.x = .35; } };
}
function clapper() {   // it claps once
  const g = new G(), lean = new G(), ink = mat('#1b1b1c', '#2c2c2e', { roughness: .6 }), arm = new G();
  const stripes = f => drawn(640, 84, x => { x.fillStyle = '#1b1b1c'; x.fillRect(0, 0, 640, 84); x.fillStyle = '#f5f2ec'; for (let i = -1; i < 8; i++) { x.beginPath(); x.moveTo(i * 96, f ? 0 : 84); x.lineTo(i * 96 + 48, f ? 0 : 84); x.lineTo(i * 96 + 96, f ? 84 : 0); x.lineTo(i * 96 + 48, f ? 84 : 0); x.fill(); } });
  const face = drawn(1024, 640, x => { x.fillStyle = '#1b1b1c'; x.fillRect(0, 0, 1024, 640); x.fillStyle = '#f5f2ec'; x.font = `800 230px ${NE}`; x.fillText('सङ्गत', 64, 268); x.fillStyle = '#c9c4ba'; x.fillRect(64, 352, 896, 4); x.font = `700 58px ${SANS}`; x.fillText('Director', 64, 456); x.fillText('Year', 64, 558); x.fillStyle = '#f5f2ec'; x.fillText('Bishal Bhatta', 400, 456); x.fillText('2022', 400, 558); });
  const pic = (t, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6 }));
  lean.add(mesh(box(2.6, 1.62, .09, .03), ink, 0, .81, 0), mesh(box(2.6, .27, .09, .02), ink, 0, 1.76, 0)); const f = pic(face, 2.5, 1.5625); f.position.set(0, .81, .047); const s0 = pic(stripes(1), 2.56, .24); s0.position.set(0, 1.76, .047); lean.add(f, s0);
  arm.position.set(-1.28, 1.91, 0); arm.add(mesh(box(2.6, .27, .09, .02), ink, 1.28, .135, 0)); const s = pic(stripes(0), 2.56, .24); s.position.set(1.28, .135, .047); arm.add(s); lean.add(arm);
  lean.rotation.x = -.2; g.add(lean); const leg = mesh(box(.5, 1.5, .05, .02), ink, 0, .7, -.52); leg.rotation.x = .28; g.add(leg);
  let v0 = 0, q0 = 0; const set = () => { const a = v0 < .55 ? ease(v0 / .55) : 1 - ((v0 - .55) / .45) ** 3, k = Math.min(1, Math.max(0, q0 - 1)), b = k < .7 ? ease(k / .7) : 1 - ((k - .7) / .3) ** 3; arm.rotation.z = .5 * Math.max(a, b); };
  return { group: g, h: 2.1, wake(v) { v0 = v; set(); }, story(q) { q0 = q; set(); } };
}
export const makeObjects = () => [laptop(), robot(), notebook(), mic(), trophy(), plateSign(), roundtable(), udaan(), journal(), clapper()];
