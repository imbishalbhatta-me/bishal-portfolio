// Shared pieces: materials that follow the theme, logo reliefs, text drawn as textures.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'rounded';
import { LOGOS } from '../desk/logos.js';

const themed = [];           // functions to run when the theme changes
export const onTheme = f => { themed.push(f); return f; };
let now = null;
export const applyTheme = dark => { now = dark; themed.forEach(f => f(dark)); };

const loader = new THREE.TextureLoader();
let aniso = 1;
export const setAniso = n => { aniso = n; };
export function picture(url, repeat) {
  const t = loader.load(url, () => window.dispatchEvent(new Event('sk:draw')));
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
// a picture nobody sees at first: it is fetched once the page is standing ('sk:rest')
export function photo(url) {
  const t = new THREE.Texture(); t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace;
  window.addEventListener('sk:rest', () => loader.load(url, p => { t.image = p.image; t.needsUpdate = true; window.dispatchEvent(new Event('sk:draw')); }), { once: true });
  return t;
}

// mat(light colour, dark colour, options)
export function mat(light, dark, o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .6, ...o });
  const f = d => m.color.set(d ? dark : light); onTheme(f); if (now !== null) f(now);
  return m;
}
export function mesh(geo, m, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o;
}
export const box = (w, h, d, r = .04, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

// A logo cut out as a solid piece, facing +z. size = its longest side.
const INK = { ns: '#111111', mitra: '#0b4169', vumo: '#111111', off: '#111111' };
export function relief(key, size, depth, o = {}) {
  const L = LOGOS[key], g = new THREE.Group();
  for (const part of ['ink', 'dot']) {
    if (!L[part]) continue;
    const sp = new THREE.ShapePath();
    for (const p of L[part]) for (const s of p) {
      const a = s.slice(1).map(v => v * size);
      if (s[0] === 'M') sp.moveTo(...a); else if (s[0] === 'L') sp.lineTo(...a); else sp.bezierCurveTo(...a);
    }
    const bev = size * .006;
    const geo = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: 1, curveSegments: key === 'ns' ? 2 : 5 });
    const m = part === 'dot' ? mat('#0a78d6', '#2b92ea', { roughness: .35 }) : mat(o.light || INK[key], o.dark || '#ece8e0', { roughness: .32, metalness: .05, ...o.mat });
    g.add(mesh(geo, m));
  }
  g.userData = { w: L.w * size, h: L.h * size };
  return g;
}

// A canvas texture that is drawn again whenever the theme changes.
export function drawn(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  let was = null; const f = d => { was = d; const x = c.getContext('2d'); x.clearRect(0, 0, w, h); paint(x, d, w, h); t.needsUpdate = true; };
  onTheme(f); if (now !== null) f(now); t.userData = { again: () => f(was) };
  return t;
}
export function wrap(x, text, max) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const n = line ? line + ' ' + w : w; if (line && x.measureText(n).width > max) { out.push(line); line = w; } else line = n; }
  out.push(line); return out;
}
// The largest letters that fit. fits(size) sets the font and answers yes or no; width(size) is how wide the words are and max the room.
// Letters grow evenly, so one measurement says where to start looking; the answer is the same as trying every size from the top.
export function largest(from, step, max, width, fits) {
  let s = from - step; const w = width(s); if (w > max) s = Math.min(s, from - step * Math.max(1, Math.floor((from - s * max / w) / step) - 2));
  while (!fits(s)) s -= step; return s;
}
export const SANS = '"Manrope", "Helvetica Neue", Arial, sans-serif';
export const SERIF = '"Cormorant Garamond", Georgia, serif';
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// Join the parts of a group that share a material and never move on their own: far fewer things to draw.
export function join(g) {
  const sets = new Map();
  for (const o of [...g.children]) if (o.isMesh && !o.isInstancedMesh && !o.userData.keep) { const k = o.material.uuid + o.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); }
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const pos = [], nor = [], uv = [];
    for (const o of list) { o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const [n, a] of [['position', pos], ['normal', nor], ['uv', uv]]) a.push(q.attributes[n].array); g.remove(o); }
    const geo = new THREE.BufferGeometry(), put = (n, a, k) => { const all = new Float32Array(a.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of a) { all.set(x, i); i += x.length; } geo.setAttribute(n, new THREE.BufferAttribute(all, k)); };
    put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2);
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; g.add(m);
  }
  return g;
}
export { THREE };
