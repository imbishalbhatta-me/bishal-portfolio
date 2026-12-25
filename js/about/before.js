// The About page: The Desk Before the Work. His village, his first school, the boy, himself today and his dream; then the lamp comes on over his work.
import { THREE } from './kit.js';
import { makeDesk, V3, mix, clamp, smooth } from './desk.js';
import { run } from './stage.js';
import { print, image, blank, flagCloth, sun } from './things.js';
const WORK = '../work/', LEN = 17.4;
const caps = [
  [0, 1.6, '<h1>It starts in <em>Belauri.</em></h1><p>A small village in Kanchanpur, in the far west of Nepal.</p>', 'under'],
  [2.7, 4.2, '<h2>The view was wide. The opportunities <em>were few.</em></h2>'],
  [4.9, 6.5, '<h2>That yellow building was <em>my first school.</em></h2>'],
  [7.9, 9.4, '<h2>I had no idea <em>what was coming.</em></h2>', 'right under'],
  [10.4, 11.8, '<h2>I carry home <em>with me.</em></h2><p>I study in Kathmandu now. Belauri comes everywhere I go.</p>', 'right under'],
  // his whole sentence in one picture, between the boy and the man
  [12.95, 14.9, '<div class="say"><p>I dream of building things that create opportunities for people who, like me, come from places where opportunities are limited — and proving that</p><h2>where you start doesn’t decide <em>how far you can go.</em></h2></div>', 'mid dream'],
  [16.7, LEN, `<a class="btn" href="${WORK}">See my work</a>`, 'end']];
const ease = u => u * u * u * (u * (u * 6 - 15) + 10);   // starts and lands without a jolt
let D, S, field, boy, now, then, here, nep, deskC = new THREE.Color(), bg = new THREE.Color(), tint = new THREE.Color();
run({ len: LEN, caps, pace: [58, 66], marks: [[0, 'Belauri'], [5.7, 'My first school', 4.6], [8.6, 'The boy', 7.4], [11.1, 'Today', 9.8], [13.9, 'My dream', 12.5], [LEN, 'Work', 15.4]], night: (t, dark) => dark || t > 2.1 && t < 6.75,
  async init(c) {
    const p = innerWidth / innerHeight < .95, n = p ? 'fields-m' : 'fields'; D = makeDesk(c.scene, c.wood, c.big, -33); this.tall = p;
    const b = blank(570, 930), y = blank(1432, 1600), [f, m] = await Promise.all([image(`../assets/img/about/${n}-first.webp`), new THREE.TextureLoader().loadAsync(`../assets/img/about/${n}-move.webp`), document.fonts.load('60px "La Belle Aurore"')]);
    field = print(f, p ? 2.5 : 4.6, { move: m, border: .12, foot: .34, note: 'Belauri, June 2021', size: .3, curl: .07 }); boy = print(b, 2, { border: .1, foot: .34, note: 'Around 2014', size: .28, curl: .07 }); now = print(y, 2.5, { border: .11, foot: .38, note: 'Today', size: .32, curl: .06 });
    // the same two photographs once more, smaller, for the dream
    then = print(b, 2, { border: .1, foot: .34, note: 'Around 2014', size: .28, curl: .07 }); here = print(y, 2.5, { border: .11, foot: .38, note: 'Today', size: .32, curl: .06 });
    nep = flagCloth(1); S = sun(); D.key.map = S.map; D.key.shadow.camera.far = 34; c.scene.add(field, boy, now, then, here, nep);
    // away from the lamp the wood is the site's own charcoal, not black
    const wood = D.top.material, u = this.floor = { value: new THREE.Vector4(.102, .102, .102, 0) }; wood.onBeforeCompile = s => { s.uniforms.floor_ = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 floor_;').replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n{vec3 a=gl_FragColor.rgb;gl_FragColor.rgb=mix(a,floor_.rgb+max(vec3(0.),a-.03)*.92,floor_.a);}'); }; wood.needsUpdate = true;
  },
  layout(c) {
    D.layout(c.W, c.H); const p = c.port, A = c.W / c.H, h = D.home, fu = field.userData; fu.u.res.value.set(c.W * c.ren.getPixelRatio(), c.H * c.ren.getPixelRatio());
    const at = (o, x, z, r) => { o.position.set(x, 0, z); o.rotation.y = r; }, F = [0, 34, p ? .035 : -.05], B = [p ? 0 : -1, 24], N = [p ? 0 : 1, 16.5]; at(field, ...F); at(boy, ...B, .06); at(now, ...N, -.045);
    at(nep, N[0] + (p ? 1.02 : 2.35), N[1] + (p ? 2.3 : .95), p ? -.06 : -.05); nep.scale.setScalar(p ? .58 : 1.15);
    // boy on the left, man on the right, both printed at the same height; on a phone they stand above the words
    const M = this.mid = [0, p ? 10.4 : 9], tall = p ? 2.75 : 2.75, s1 = tall / then.userData.H, s2 = tall / here.userData.H, gx = p ? 1.13 : 4, gz = p ? -1.5 : 0; then.scale.setScalar(s1); here.scale.setScalar(s2); at(then, -gx - (p ? .1 : .1), M[1] + gz, .05); at(here, gx - (p ? .2 : .1), M[1] + gz, -.045);
    const tan = D.tan, near = Math.min(fu.h / (2 * tan), fu.w / (2 * tan * A)), tilt = (d, el, x, z, yaw = 0) => [x + Math.sin(yaw) * Math.cos(el) * d, Math.sin(el) * d, z + Math.cos(yaw) * Math.cos(el) * d, x, 0, z], R = Math.PI / 180;
    const over = (d, x = F[0], z = F[1]) => tilt(d, 88.8 * R, x, z, F[2]), wide = w => w / (2 * tan * A);
    // the school stands in the distance: where it is in each version of the photo
    const [ax, ay] = this.at = p ? [.475, .43] : [.325, .425], ix = (ax - .5) * fu.w, iz = (.5 - ay) * fu.h, sx = F[0] + ix * Math.cos(F[2]) + iz * Math.sin(F[2]) + (p ? 0 : -.22), sz = F[1] - ix * Math.sin(F[2]) + iz * Math.cos(F[2]) - (p ? .3 : .1);
    const tab = Math.max(1, A / .5), fd = p ? wide(3.75) * tab : Math.max(wide(10), 8), bd = p ? wide(3.3) * tab : Math.max(wide(8.2), 8), nd = p ? wide(3.2) * tab : Math.max(wide(8.1), 7.9), v = (o, ox, oy) => [...o, ox, oy], hx = [h.pos.x, h.pos.y, h.pos.z, h.look.x, h.look.y, h.look.z, 0, h.oy], up = p ? .13 : 0, md = p ? wide(4.5) * tab : Math.max(wide(10.6), 5.2 / (2 * tan));
    // one place for the camera per scene: from, to, where it arrives, where it has drifted to when it leaves
    this.shots = [
      [0, 1.1, v(tilt(fd * 1.05, (p ? 62 : 44) * R, F[0], F[1], p ? 0 : -.22), p ? 0 : -.21, up), v(tilt(fd, (p ? 64 : 47) * R, F[0], F[1], p ? 0 : -.16), p ? 0 : -.2, up)],
      [2.6, 4.1, v(over(near * .96), 0, 0), v(over(near * .92), 0, 0)],
      [5.1, 6.5, v(over(near * (p ? .52 : .39), sx, sz), 0, 0), v(over(near * (p ? .49 : .365), sx, sz), 0, 0)],
      [8, 9.3, v(tilt(bd * 1.04, (p ? 66 : 54) * R, ...B, .1), p ? 0 : .2, up), v(tilt(bd, (p ? 68 : 57) * R, ...B, .04), p ? 0 : .2, up)],
      [10.5, 11.9, v(tilt(nd * 1.05, (p ? 64 : 50) * R, N[0], N[1] + (p ? .15 : 0), -.08), p ? 0 : .2, up * 1.2), v(tilt(nd * (p ? 1.01 : .97), (p ? 67 : 54) * R, N[0], N[1] + (p ? .15 : 0), .04), p ? 0 : .2, up * 1.2)],
      [12.9, 14.9, v(tilt(md * 1.03, 80 * R, ...M), 0, 0), v(tilt(md, 82 * R, ...M), 0, 0)],
      [16.5, LEN, hx, hx]];
    this.spots = [F, F, F, B, N, M, [0, 0]].map(q => [q[0], q[1]]);
  },
  // every scene is drawn once behind the first one, so none of them stutters the first time it is seen
  later: [3.4, 8.6, 11, 14, LEN],
  peek(c, t) { this.draw(c, t, 1); c.cam.position.copy(c.pos); c.cam.lookAt(c.look); c.cam.updateMatrixWorld(); c.ren.render(c.scene, c.cam); },
  // the page opens with a small copy of the village photograph; the full one takes its place as soon as it is here
  async sharp(c, rest, again) {
    let wait = f => f(); const put = async (url, ...prints) => { try { const t = await image(url); await t.image.decode?.(); await wait(() => c.ren.initTexture(t)); for (const o of prints) o.userData.m.map = t; again(); } catch (e) {} };
    await Promise.all([put('../assets/img/about/boy.webp', boy, then), put('../assets/img/about/me.webp', now, here)]); wait = rest; await put(this.tall ? '../assets/img/about/fields-m2.webp' : '../assets/img/about/fields-l.webp', field);
  },
  alive: t => t > 1 && t < 7 ? 1 : t > 15 ? .5 : 0,
  draw(c, t, k) {
    const s = this.shots; let i = s.length - 1; while (i > 0 && t < s[i][0]) i--; const [t0, t1, a, b] = s[i], n = s[Math.min(i + 1, s.length - 1)]; let q, go = 0; if (t <= t1 || n === s[i]) { const e = smooth(t0, t1, t); q = a.map((v, j) => mix(v, b[j], e)); } else { go = ease(clamp((t - t1) / (n[0] - t1))); q = b.map((v, j) => mix(v, n[2][j], go)); q[1] += Math.sin(Math.PI * go) * (i === 2 ? 3 : i > 2 && i < 5 ? 1.2 : 0); }
    c.pos.set(q[0], q[1], q[2]); c.look.set(q[3], q[4], q[5]); c.ox = q[6]; c.oy = q[7]; const e = smooth(14.9, 16.4, t), wide = smooth(11.9, 12.9, t) * (1 - e), inside = smooth(1.75, 2.5, t) * (1 - smooth(6.55, 7.05, t)); c.pos.x += c.mx * (.22 * (1 - inside) * (1 - e) + .02 * inside); c.pos.y -= c.my * .1 * (1 - inside) * (1 - e); if (e > 0) c.pos.sub(c.look).applyAxisAngle(V3(0, 1, 0), c.mx * .03 * e).add(c.look);
    const school = smooth(4.1, 5.1, t) * (1 - smooth(6.5, 7, t)), u = field.userData.u; u.raw.value = inside; u.wind.value = smooth(1.2, 2.6, t); u.time.value = k; u.foc.value.set(...this.at, school); u.ex.value = D.dark ? mix(.56, .72, school) : 1 - smooth(4.1, 5.1, t) * .18;
    // things are only there while the camera can see them
    field.visible = t < 8; boy.visible = t > 5 && t < 11; now.visible = nep.visible = t > 8.2 && t < 13.2; then.visible = here.visible = t > 11.6 && t < 16.4; const work = t > 14.9; for (const o of D.objs) o.group.visible = work; D.lamp.group.visible = D.clock.group.visible = work; D.say(smooth(15.6, 16.5, t));
    // night: one soft lamp in a charcoal room. day: sun through a window
    const K = D.key, d = D.dark, m = this.spots, x = mix(m[i][0], m[Math.min(i + 1, 6)][0], go), z = mix(m[i][1], m[Math.min(i + 1, 6)][1], go), on = t < 15.2 ? 0 : t < 15.26 ? .7 : t < 15.32 ? .12 : smooth(15.32, 15.8, t);
    D.light(1, on, mix(d ? .5 : .74, 1, e)); D.focus.intensity = 0; S.set(d ? 0 : .5 * (1 - e) * (1 - Math.sin(Math.PI * go)));
    K.intensity = mix((d ? 4.6 : 3.5), d ? 5.2 : 3, e); K.target.position.set(mix(x, 0, e), 0, mix(z, 0, e)); K.position.set(mix(x - (d ? 3.4 : 8), 4.2, e), mix(d ? 9.5 : 9.5, 15, e), mix(z - (d ? 3 : 5.5), 3.2, e)); K.angle = mix(mix(d ? .36 : .52, d ? .5 : .6, wide), .62, e); K.penumbra = mix(1, .9, e); K.color.set(d ? '#fff0de' : '#fff4e4').lerp(tint.set('#fff8ee'), e); K.shadow.radius = mix(5, 9, e); K.shadow.intensity = mix(.8, .5, e); K.shadow.normalBias = mix(.04, .02, e); K.shadow.bias = mix(-.0007, -.0004, e);
    for (const o of [boy, now, then, here]) { const far = Math.hypot(K.target.position.x - o.position.x, K.target.position.z - o.position.z); o.userData.u.own.value = (d ? .94 : 1) * (1 - .8 * smooth(1.5, 6, far - 4 * wide)); }
    D.top.material.color.set(d ? '#2d2d2d' : '#d2cabd').lerp(deskC.set(d ? '#57504a' : '#d2cabd'), e);
    bg.set(c.bg); c.scene.background = bg; c.scene.fog.color.copy(bg); const far = c.pos.distanceTo(c.look); c.scene.fog.near = mix(far * 1.02, D.D + 5, e); c.scene.fog.far = mix(far * 1.02 + (d ? 7 : 11), D.D + 30, e);
    const lit = `${i}|${go.toFixed(3)}|${e.toFixed(3)}|${work}`; if (lit !== this.lit) { this.lit = lit; c.shade(); }
    this.floor.value.w = d ? 1 - e : 0; if (work) { const n = new Date(); if (n.getSeconds() !== this.sec) { this.sec = n.getSeconds(); D.clock.tick(n); } }
  }
});
