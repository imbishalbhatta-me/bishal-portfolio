// The personal things on the desk: photo prints, handwriting, sunglasses, his phone, the flag, a notebook, and the evening light.
import { THREE, mat, mesh, box, drawn, onTheme } from './kit.js';
import { V3, mix, clamp, smooth } from './desk.js';
export const HAND = '"La Belle Aurore"', INK = '#1a2340';
const flat = o => { o.rotation.x = -Math.PI / 2; return o; }, G = THREE.Group;
const load = url => new THREE.TextureLoader().loadAsync(url);
export async function image(url) { const t = await load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// an empty print in the size of its photograph, until that has arrived
export function blank(width, height) { const c = document.createElement('canvas'); c.width = Math.round(width / 100); c.height = Math.round(height / 100); const x = c.getContext('2d'); x.fillStyle = '#b9b3a6'; x.fillRect(0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.size = [width, height]; return t; }

/* A printed photograph lying on the desk. With `move` (a map of what the wind can touch) its clouds and grass come alive.
   raw 0: paper under the room's light. raw 1: the photograph itself, as it was taken. */
export function print(map, w, { move = null, border = .05, foot = 0, note = '', size = .2, curl = .05, h = map.userData.size ? w * map.userData.size[1] / map.userData.size[0] : w * map.image.height / map.image.width } = {}) {
  const u = { raw: { value: 0 }, ex: { value: 1 }, wind: { value: 0 }, time: { value: 0 }, move: { value: move }, res: { value: new THREE.Vector2(1, 1) } }, W = w + border * 2, H = h + border * 2 + foot; u.foc = { value: new THREE.Vector3(.5, .5, 0) }; u.own = { value: 0 };
  const geo = new THREE.PlaneGeometry(W, H, 20, 20), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / W * 2, y = p.getY(i) / H * 2, c = Math.max(0, x * y * (x > 0 ? 1 : -1) * (y > 0 ? 1 : .4)); p.setZ(i, .012 + (y < 0 && foot ? .25 : 1) * curl * (c ** 3 * 1.6 + Math.max(0, x) ** 4 * .35)); } geo.translate(0, -foot / 2, 0); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map, roughness: .6, envMapIntensity: .8, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); const pre = `uniform float raw,ex,wind,time,own;uniform vec2 res;uniform vec3 foc;${move ? 'uniform sampler2D move;' : ''}
    vec3 pic(vec2 q){ ${move ? `vec3 k=texture2D(move,q).rgb*wind;float g=k.g*.0016;
      vec2 sway=vec2(sin(time*1.7+q.x*34.+q.y*9.)+.6*sin(time*2.9+q.x*71.-q.y*13.),.35*sin(time*2.1+q.x*47.))*g;
      float a=fract(time*.045),b=fract(time*.045+.5);vec2 f=vec2(.03,.004)*k.r;
      vec3 one=texture2D(map,q+sway-f*(a-.5)).rgb,two=texture2D(map,q+sway-f*(b-.5)).rgb;return mix(one,two,abs(a*2.-1.));` : 'return texture2D(map,q).rgb;'} }`;
    s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + pre).replace('#include <map_fragment>', `vec2 q=vec2((vMapUv.x-.5)*${(W / w).toFixed(5)}+.5,(vMapUv.y*${H.toFixed(5)}-${(foot + border).toFixed(5)})/${h.toFixed(5)});vec2 e=max(fwidth(q),vec2(1e-5));float inn=smoothstep(0.,e.x,q.x)*smoothstep(0.,e.x,1.-q.x)*smoothstep(0.,e.y,q.y)*smoothstep(0.,e.y,1.-q.y);vec3 ph=pic(clamp(q,.001,.999));diffuseColor.rgb=gl_FrontFacing?mix(vec3(.86,.845,.81),ph,inn):vec3(.8,.79,.76);`)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
{vec2 v=gl_FragCoord.xy/res;float sh=(1.-.68*smoothstep(.42,1.,v.y))*(1.-.25*smoothstep(.3,0.,v.y));vec3 r=pow(ph,vec3(1.+(1.-ex)*.5))*mix(.14,1.,ex)*mix(vec3(1.12,.94,.78),vec3(1.),ex)*sh;r*=mix(1.,mix(1.18,.2,smoothstep(.07,.4,length((q-foc.xy)*vec2(${(w / h * .62).toFixed(4)},1.)))),foc.z);gl_FragColor.rgb=mix(gl_FragColor.rgb,r,raw);
  // own: how much light falls on the print. the photograph then keeps its true colours, whatever colour the lamp is
  if(own>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,ph*own,inn*(1.-raw)*.9);}`); };
  m.customProgramCacheKey = () => 'print' + !!move + W + H; const o = flat(mesh(geo, m)); o.position.y = .004;
  const g = new G(); g.add(o); if (note) { const l = ink([[note, 0, 0, size]], 220), r = l.userData.rows[0]; l.position.set(-r.w / 2 + .16, .03, h / 2 + border * .4 + foot * .64); l.userData.write(1); g.add(l); } g.userData = { u, w, h, W, H, m }; return g;
}

/* Handwriting that writes itself. lines: [text, x, y, size, font?]. Each line is its own strip, so nothing overlaps while it appears. */
export function ink(lines, perUnit = 190) {
  const pad = .16, c = document.createElement('canvas'), x = c.getContext('2d'), rows = []; let Y = 0, wide = 1;
  for (const [text, X, y, size, img] of lines) { if (img) { const h = size, w = h * img.width / img.height; rows.push({ X, y, w, h, up: h * .8, img, n: 9 }); } else { x.font = `${size * perUnit}px ${HAND}`; rows.push({ text, X, y, size, w: x.measureText(text).width / perUnit + pad * 2, h: size * 1.9, up: size * 1.2, n: text.length + 3 }); } const r = rows.at(-1); r.v = Y; Y += Math.ceil(r.h * perUnit) + 4; wide = Math.max(wide, r.w * perUnit); }
  c.width = Math.ceil(wide) + 2; c.height = Y; x.lineJoin = 'round';
  for (const r of rows) { x.fillStyle = x.strokeStyle = '#fff'; if (r.img) { x.drawImage(r.img, 0, r.v, r.w * perUnit, r.h * perUnit); x.globalCompositeOperation = 'source-atop'; x.fillRect(0, r.v, r.w * perUnit, r.h * perUnit); x.globalCompositeOperation = 'source-over'; continue; } x.font = `${r.size * perUnit}px ${HAND}`; x.lineWidth = r.size * perUnit * .022; x.fillText(r.text, pad * perUnit, r.v + r.up * perUnit); x.strokeText(r.text, pad * perUnit, r.v + r.up * perUnit); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const pos = [], uv = [], at = [], idx = [], total = rows.reduce((a, r) => a + r.n, 0); let n = 0;
  rows.forEach((r, i) => { const a = n / total; n += r.n; const b = n / total, X = r.img ? r.X : r.X - pad, top = r.y - r.up; r.from = a; r.to = b;
    for (const [q, s] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(X + q * r.w, 0, top + s * r.h); uv.push(q * r.w * perUnit / c.width, 1 - (r.v + s * r.h * perUnit) / c.height); at.push(mix(a, b, q)); } idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('at', new THREE.Float32BufferAttribute(at, 1)); geo.setIndex(idx);
  const u = { map: { value: t }, now: { value: 0 }, ink: { value: new THREE.Color(INK) }, soft: { value: 1.2 / total } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float at;varying vec2 q;varying float a;void main(){q=uv;a=at;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D map;uniform float now,soft;uniform vec3 ink;varying vec2 q;varying float a;void main(){float o=texture2D(map,q).a*smoothstep(now+.0001,now-soft,a);if(o<.01)discard;gl_FragColor=vec4(pow(ink,vec3(.4545)),o*.94);}' });
  const o = new THREE.Mesh(geo, m); o.renderOrder = 4; o.userData = { rows, write(k) { u.now.value = k * (1 + 2 * u.soft.value); } }; return o;
}
// words broken into lines that fit a width, measured in the handwriting itself
export function lay(text, size, max) { const x = document.createElement('canvas').getContext('2d'); x.font = `${size * 200}px ${HAND}`; const out = []; let l = ''; for (const w of text.split(' ')) { const n = l ? l + ' ' + w : w; if (l && x.measureText(n).width / 200 > max) { out.push(l); l = w; } else l = n; } out.push(l); return out; }

const fibre = () => { const t = drawn(512, 512, x => { x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); let r = 11; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { const v = 96 + rnd() * 64 | 0; x.strokeStyle = `rgba(${v},${v},${v},.5)`; const a = rnd() * 512, b = rnd() * 512, q = rnd() * 6.3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * 9, b + Math.sin(q) * 9); x.stroke(); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export function sheet(w, h, { color = '#f3ecdd', dark = '#d9d1c1', wave = .05 } = {}) {
  const f = fibre(); f.repeat.set(w / 1.6, h / 1.6); const geo = new THREE.PlaneGeometry(w, h, 24, Math.round(h * 4)), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), ex = Math.abs(x) / w * 2, ey = Math.abs(y) / h * 2; p.setZ(i, .008 + wave * (Math.max(0, ex - .8) ** 2 * 6 * (.6 + .4 * Math.sin(y * .9 + (x > 0 ? 1 : 3))) + (ex * ey) ** 14 * 1.4)); } geo.computeVertexNormals();
  return flat(mesh(geo, mat(color, dark, { roughness: .93, bumpMap: f, bumpScale: .5, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })));
}

// Sunglasses, open, resting the way you put them down. One unit is about 10 cm.
export function shades() {
  const g = new G(), black = new THREE.MeshPhysicalMaterial({ color: '#0b0b0c', roughness: .22, clearcoat: 1, clearcoatRoughness: .12 }), lens = new THREE.MeshPhysicalMaterial({ color: '#0d1210', roughness: .04, metalness: .15, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .9, envMapIntensity: 1.7 }), steel = new THREE.MeshStandardMaterial({ color: '#d8d6d0', metalness: .9, roughness: .25 });
  const hole = (k, e, P = THREE.Path) => { const p = new P(), pts = [[.105, .165], [.4, .222], [.67, .19], [.685, .03], [.595, -.185], [.38, -.25], [.17, -.198], [.092, .01]].map(([x, y]) => { const cx = .37, cy = 0; return new THREE.Vector2(k * (cx + (x - cx) * e), cy + (y - cy) * e); }); if (k < 0) pts.reverse(); const c = new THREE.SplineCurve([...pts, pts[0]]).getPoints(80); p.setFromPoints(c); return p; };
  const s = new THREE.Shape(), rim = [[0, .125], [.1, .175], [.42, .25], [.71, .238], [.765, .175], [.73, .03], [.63, -.2], [.38, -.275], [.155, -.222], [.066, -.01], [0, .062]], half = new THREE.SplineCurve(rim.map(p => new THREE.Vector2(...p))).getPoints(100); s.setFromPoints([...half, ...half.slice(0, -1).reverse().map(p => new THREE.Vector2(-p.x, p.y))]); s.holes.push(hole(1, 1), hole(-1, 1));
  const bend = geo => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * .2); } geo.computeVertexNormals(); return geo; };
  const front = new G(); g.add(front); front.add(mesh(bend(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .016, bevelSize: .014, bevelSegments: 4, curveSegments: 1 })), black));
  for (const k of [1, -1]) { const l = new THREE.PlaneGeometry(1, 1), r = hole(k, 1.075, THREE.Shape); front.add(mesh(bend(new THREE.ExtrudeGeometry(r, { depth: .012, bevelEnabled: false })), lens, 0, 0, .012));
    const path = new THREE.CatmullRomCurve3([V3(k * .745, .2, -.1), V3(k * .75, .205, -.5), V3(k * .73, .19, -1), V3(k * .71, .1, -1.32), V3(k * .69, -.06, -1.5)]), arm = new THREE.TubeGeometry(path, 50, .042, 14, false), p = arm.attributes.position; const q = V3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const u = Math.floor(i / 15) / 50, c = path.getPointAt(u); p.setX(i, c.x + (q.x - c.x) * .55); p.setY(i, c.y + (q.y - c.y) * mix(1.5, 1, Math.min(1, u * 1.6))); } arm.computeVertexNormals(); front.add(mesh(arm, black)); const end = mesh(new THREE.SphereGeometry(.042, 14, 10), black, k * .69, -.06, -1.5); end.scale.set(.55, 1, 1); front.add(end, mesh(box(.012, .05, .09, .004), steel, k * .775, .205, -.24, false)); }
  front.position.y = .31; front.rotation.x = -.085; return { group: g };
}

// His phone, face up, showing the photo he took with it
export function phone(map) {
  const g = new G(), W = .78, H = 1.64, edge = new THREE.MeshStandardMaterial({ color: '#23272c', metalness: .7, roughness: .3 }), glass = new THREE.MeshPhysicalMaterial({ color: '#050506', roughness: .06, clearcoat: 1 }); g.add(mesh(box(W, .085, H, .042, 6), edge, 0, .045, 0));
  const s = new THREE.Shape(), r = .085, x = W / 2 - .018, y = H / 2 - .018; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  g.add(flat(mesh(new THREE.ShapeGeometry(s, 12), glass, 0, .0885, 0, false)));
  const img = map.image, t = drawn(720, 1540, (c, d, w, h) => { c.fillStyle = '#000'; c.beginPath(); c.roundRect(0, 0, w, h, 66); c.fill(); c.save(); c.clip(); const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k; c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.drawImage(img, (w - iw) * .35, (h - ih) / 2, iw, ih); c.restore();
    c.beginPath(); c.arc(62, 60, 17, 0, 7); c.fillStyle = '#000'; c.fill(); });
  const on = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), scr = flat(mesh(new THREE.PlaneGeometry(W - .06, H - .06), on, 0, .0895, 0, false)); scr.receiveShadow = false; g.add(scr);
  for (const [z, l] of [[-.32, .26], [.02, .14]]) g.add(mesh(box(.012, .03, l, .005), edge, W / 2 + .003, .05, z, false)); return { group: g, on };
}

// The flag of Nepal. These paths follow the construction in Schedule 1 of the constitution, step by step: 60 wide, 80 high,
// eight rays on the moon, twelve on the sun, crimson with a deep blue border. They are used as they are, never stretched.
const NEPAL = { box: [-17.582, -4.664, 71.571, 87.246], edge: 5.1646754223, out: 'M-15,37.5735931288h60L-15,0v80h60L-15,20z', moon: 'M-11.9502769431,23.4834957055A12.8400974233,12.8400974233 0 0,0 11.9502769431,23.4834957055A11.9502769431,11.9502769431 0 0,1 -11.9502769431,23.4834957055' };
export function paintNepal(x, W) {   // draws the flag W pixels wide
  const k = W / NEPAL.box[2]; x.save(); x.scale(k, k); x.translate(-NEPAL.box[0], -NEPAL.box[1]); const out = new Path2D(NEPAL.out); x.lineJoin = 'miter'; x.miterLimit = 10; x.lineWidth = NEPAL.edge; x.strokeStyle = '#003893'; x.stroke(out); x.fillStyle = '#dc143c'; x.fill(out); x.fillStyle = '#fff'; x.fill(new Path2D(NEPAL.moon));
  const star = (y, s, n, tip, from, to) => { x.beginPath(); x.arc(0, y, s, 0, Math.PI * 2); x.fill(); const h = Math.PI / n; for (let i = from; i < to; i++) { const a = i * h * 2; x.beginPath(); x.moveTo(Math.sin(a - h) * s, y - Math.cos(a - h) * s); x.lineTo(Math.sin(a) * s * tip, y - Math.cos(a) * s * tip); x.lineTo(Math.sin(a + h) * s, y - Math.cos(a + h) * s); x.fill(); } };
  star(29.0445562765, 5.561060571, 16, 1.38878410975, -3.5, 4.5); star(58.7867965644, 8.1433982822, 12, 1.576749285537, 0, 12); x.restore();
}
export function flag() {
  const g = new G(), TW = 1024, TH = Math.round(TW * NEPAL.box[3] / NEPAL.box[2]), t = drawn(TW, TH, x => paintNepal(x, TW));
  const h = 1.75, w = h * TW / TH, geo = new THREE.PlaneGeometry(w, h, 40, 30), base = geo.attributes.position.array.slice(), weave = drawn(64, 64, x => { x.fillStyle = '#777'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(i, 0, 2, 64); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, i, 64, 2); } }); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(16, 18);
  const cloth = mesh(geo, new THREE.MeshPhysicalMaterial({ map: t, alphaTest: .02, transparent: true, fog: false, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: .3, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, roughness: .62, sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color('#ff8a8a'), bumpMap: weave, bumpScale: .12 }));
  const brass = new THREE.MeshStandardMaterial({ color: '#c7a45f', metalness: .92, roughness: .26 }), wood = mat('#2a211b', '#33271f', { roughness: .4 }), cyl = (a, b, H, s = 40) => new THREE.CylinderGeometry(a, b, H, s);
  g.add(mesh(cyl(.4, .43, .12), wood, 0, .06, 0), mesh(cyl(.09, .13, .1), brass, 0, .17, 0), mesh(cyl(.022, .026, 2.75, 16), brass, 0, 1.5, 0), mesh(new THREE.SphereGeometry(.05, 20, 14), brass, 0, 2.92, 0)); cloth.position.set(.02, 1.95, 0); g.add(cloth);
  return { group: g, blow(k) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] + w / 2, y = base[i * 3 + 1], u = x / w; p.setXYZ(i, x, y, (Math.sin(x * 4.4 - k * 1.3 + y * .7) * .05 + Math.sin(x * 8 - k * 1.9 - y * 1.6) * .012) * Math.min(1, u * 2.2)); } p.needsUpdate = true; geo.computeVertexNormals(); } };
}

// The same flag as a piece of cloth lying flat on the desk, so its shape is seen exactly as it is
export function flagCloth(h) {
  const TW = 1024, TH = Math.round(TW * NEPAL.box[3] / NEPAL.box[2]), w = h * TW / TH, t = drawn(TW, TH, x => paintNepal(x, TW)), geo = new THREE.PlaneGeometry(w, h, 50, 60), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, .03 + .012 * Math.sin(p.getX(i) * 5 / h + p.getY(i) * 2.2 / h) + .006 * Math.sin(p.getX(i) * 11 / h - p.getY(i) * 6 / h)); geo.computeVertexNormals();
  const weave = drawn(64, 64, x => { x.fillStyle = '#777'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(i, 0, 2, 64); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, i, 64, 2); } }); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(16, 18);
  const g = new G(); g.add(flat(mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .02, roughness: .85, bumpMap: weave, bumpScale: .15 })))); g.userData = { w, h }; return g;
}

// An open notebook; the right page is written on
export function notebook(w = 3.3, h = 4.5) {
  const g = new G(), cover = mat('#26221e', '#2a2623', { roughness: .85 }), f = fibre(); f.repeat.set(2, 3); g.add(mesh(box(w * 2 + .16, .05, h + .14, .025), cover, 0, .025, 0));
  for (const k of [-1, 1]) { const rise = x => .05 + .17 * (1 - Math.exp(-x * 5)) * (1 - .12 * (x / w) ** 2) - .015 * (x / w), N = 40, s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= N; i++) s.lineTo(i / N * w, rise(i / N * w)); s.lineTo(w, .02); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); e.translate(0, .03, -h / 2); if (k < 0) e.scale(-1, 1, 1); const m = mat('#ece5d6', '#cfc7b7', { roughness: .95, side: THREE.DoubleSide }); g.add(mesh(e, m));
    const top = new THREE.PlaneGeometry(w, h, N, 1), p = top.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + w / 2; p.setXYZ(i, k * x, .034 + rise(x), -p.getY(i)); } if (k < 0) { const a = top.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } top.computeVertexNormals(); g.add(mesh(top, mat('#f4eee1', '#dbd3c3', { roughness: .95, bumpMap: f, bumpScale: .4 }), 0, 0, 0, false)); }
  return { group: g, y: .245, w, h };
}
export function pen() {
  const g = new G(), ink = new THREE.MeshPhysicalMaterial({ color: '#0f0f10', roughness: .15, clearcoat: 1 }), gold = new THREE.MeshStandardMaterial({ color: '#cdb06f', metalness: .92, roughness: .24 }), L = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 40), m), nib = new THREE.Shape([[0, 0], [.035, .1], [.05, .24], [.04, .34], [-.04, .34], [-.05, .24], [-.035, .1]].map(p => new THREE.Vector2(...p)));
  g.add(L([[.03, .32], [.052, .36], [.06, .5], [.062, .7]], ink), L([[.064, .68], [.082, .7], [.082, .74], [.066, .76]], gold), L([[.075, .74], [.09, 1.2], [.088, 1.7], [.07, 2.05], [.04, 2.12], [0, 2.13]], ink)); const n = mesh(new THREE.ExtrudeGeometry(nib, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), gold, 0, 0, .02); g.add(n); const o = new G(); g.rotation.set(-Math.PI / 2 + .02, 0, 0); g.position.y = .09; o.add(g); return o;
}

// Evening sun through a window with leaves outside. k 1: the window's pattern, k 0: plain light
export function sun() {
  const c = document.createElement('canvas'), s = document.createElement('canvas'); c.width = c.height = 256; s.width = s.height = 64; const x = c.getContext('2d'), y = s.getContext('2d');
  y.fillStyle = '#1c1c1c'; y.fillRect(0, 0, 64, 64); y.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) y.fillRect(8 + i * 17, 5 + j * 19, 14, 16.5);
  let r = 5; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = rnd(), b = rnd(), d = Math.max(0, 1 - Math.hypot(a, b * .9)); if (rnd() > d * 1.5) continue; y.fillStyle = 'rgba(20,20,20,.7)'; y.beginPath(); y.ellipse(64 - a * 54, b * 60, 1.2 + rnd() * 2, 3 + rnd() * 3, rnd() * 3, 0, 7); y.fill(); }
  const t = new THREE.CanvasTexture(c); let was = -1; const set = k => { k = Math.round(k * 40) / 40; if (k === was) return; was = k; x.imageSmoothingQuality = 'high'; x.globalAlpha = 1; for (let i = 0; i < 9; i++) { x.globalAlpha = 1 / (i + 1); x.drawImage(s, (i % 3 - 1) * 2.4, ((i / 3 | 0) - 1) * 2.4, 256, 256); } x.globalAlpha = 1 - k; x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.globalAlpha = 1; t.needsUpdate = true; }; set(1); return { map: t, set };
}
