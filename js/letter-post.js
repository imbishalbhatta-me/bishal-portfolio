/* Folds the letter, posts it and sends it off, as real 3D paper (WebGL 2, no library).
   Units are screen pixels: x right, y down, z towards the viewer; z = 0 sits exactly on the page. */
window.postLetter = function (o) {
  return new Promise((done, fail) => {
    const cv = document.createElement('canvas');
    cv.className = 'lt-post';
    cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return fail();
    const vw = document.documentElement.clientWidth,
      vh = innerHeight,
      dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = vw * dpr;
    cv.height = vh * dpr;
    const D = 1900,
      NZ = 300,
      FZ = 3400,
      LX = 0.3,
      LY = 0.46,
      SM = vw < 700 ? 1024 : 2048;
    const VS = `#version 300 es
in vec3 p;in vec3 n;in vec2 t;uniform mat4 M;uniform vec4 V;uniform bool S;out vec3 W;out vec3 N;out vec2 T;
void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M)*n;T=t;
if(S){vec2 g=(w.xy+w.z*vec2(${LX},${LY})-V.xy)/(V.zw*1.35);gl_Position=vec4(g.x,-g.y,-w.z/1400.,1.);}
else{float d=${D}.-w.z;vec2 g=(w.xy-V.xy)*${D}./V.zw;gl_Position=vec4(g.x,-g.y,(d*(${FZ + NZ}.)-2.*${FZ}.*${NZ}.)/(${FZ - NZ}.),d);}}`;
    const FS = `#version 300 es
precision highp float;precision highp sampler2D;in vec3 W;in vec3 N;in vec2 T;out vec4 C;
uniform sampler2D A,B,Z,A2;uniform vec4 V;uniform bool S;uniform int K;uniform float mixA,press,ground;uniform vec3 wax;uniform int NB,NS;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hz(vec2 uv){return(.5-texture(Z,uv).r)*2800.;}
float shade(float bias){vec2 px=.5/(V.zw*1.35);vec2 g=(W.xy+W.z*vec2(${LX},${LY})-V.xy)/(V.zw*1.35);vec2 uv=vec2(g.x,-g.y)*.5+.5;
 float r0=ign(gl_FragCoord.xy)*6.2832,s=0.,c=0.;
 for(int i=0;i<NB;i++){float f=sqrt((float(i)+.5)/float(NB)),a=float(i)*2.39996+r0;float z=hz(uv+vec2(cos(a),sin(a))*f*26.*px);if(z>W.z+bias){s+=z-W.z;c+=1.;}}
 if(c<.5)return 0.;float rad=clamp(s/c*.30,1.6,46.);float q=0.;
 for(int i=0;i<NS;i++){float f=sqrt((float(i)+.5)/float(NS)),a=float(i)*2.39996+r0*1.7;float z=hz(uv+vec2(cos(a),sin(a))*f*rad*px);q+=step(W.z+bias,z);}
 return q/float(NS)*(1.-.45*smoothstep(20.,260.,s/c));}
void main(){
 if(K==3){float a=texture(B,T).a;if(a<.5&&S)discard;if(S){C=vec4(1);return;}
  vec2 e=vec2(1.5/256.,0.);float m=press;
  #define H(q) mix(texture(A,q).r,texture(A,q).g,m)
  vec2 d=vec2(H(T+e.xy)-H(T-e.xy),H(T+e.yx)-H(T-e.yx));vec3 n=normalize(vec3(-d*5.2,1.));n=normalize(vec3(n.x*N.z,n.y,n.z));
  vec3 l=normalize(vec3(-.5,-.72,.85));float df=max(dot(n,l),0.);vec3 hv=normalize(l+vec3(0,0,1));float sp=pow(max(dot(n,hv),0.),34.);float rim=pow(1.-n.z,2.);
  float pale=step(.3,wax.r);vec3 c=wax*(.55+1.1*df)+vec3(.95,.92,.86)*sp*mix(.42,.3,pale)+vec3(.2,.19,.18)*rim*mix(.5,-.5,pale);c*=1.-.35*shade(3.);C=vec4(c,1.)*a;return;}
 if(S){C=vec4(1);return;}
 if(K==2){float s=shade(1.);C=vec4(0,0,0,s*ground);return;}
 vec3 n=normalize(N),v=normalize(vec3(V.xy,${D}.)-W);bool f=dot(n,v)>0.;if(!f)n=-n;
 vec4 c=f?texture(A,T):mix(texture(B,T),texture(A2,T),mixA);if(c.a<.02)discard;
 vec3 l=normalize(vec3(-.34,-.52,1.));float k=dot(n,l)/l.z;
 float li=.60+.40*clamp(k,0.,1.32);if(!f)li*=.985;li-=.05*(1.-abs(n.z));
 c.rgb*=li*(1.-.40*shade(1.6+3.*(1.-n.z)));C=vec4(c.rgb,1.);}`;
    const sh = (t, s) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x));
      return x;
    };
    const P = gl.createProgram();
    try {
      gl.attachShader(P, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
      ['p', 'n', 't'].forEach((a, i) => gl.bindAttribLocation(P, i, a));
      gl.linkProgram(P);
      if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(P));
    } catch (e) {
      return fail(e);
    }
    gl.useProgram(P);
    const U = (n) => gl.getUniformLocation(P, n),
      u = {};
    for (const n of ['M', 'V', 'S', 'K', 'A', 'B', 'A2', 'Z', 'mixA', 'press', 'ground', 'NB', 'NS']) u[n] = U(n);
    gl.uniform4f(u.V, vw / 2, vh / 2, vw / 2, vh / 2);
    gl.uniform1i(u.A, 0);
    gl.uniform1i(u.B, 1);
    gl.uniform1i(u.A2, 2);
    gl.uniform1i(u.Z, 3);
    gl.uniform1f(u.ground, o.dark ? 0.62 : 0.3);
    gl.uniform3fv(U('wax'), o.dark ? [0.6, 0.565, 0.5] : [0.085, 0.08, 0.075]);
    const taps = (a, b) => {
      gl.uniform1i(u.NB, a);
      gl.uniform1i(u.NS, b);
    };
    taps(10, 18);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    const tex = (src) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    };
    gl.activeTexture(gl.TEXTURE3);
    const zt = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, zt);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, zt, 0);
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    /* a strip mesh: rows of [xl,yl,zl, xr,yr,zr, ny,nz(shared), ...] kept as plain vertices */
    const mesh = (rows, cols) => {
      const va = gl.createVertexArray(),
        b = gl.createBuffer(),
        e = gl.createBuffer(),
        n = rows * cols,
        d = new Float32Array(n * 8),
        ix = [];
      for (let r = 0; r < rows - 1; r++)
        for (let c = 0; c < cols - 1; c++) {
          const i = r * cols + c;
          ix.push(i, i + 1, i + cols, i + 1, i + cols + 1, i + cols);
        }
      gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW);
      [
        [0, 3, 0],
        [1, 3, 12],
        [2, 2, 24],
      ].forEach(([i, s, of]) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, of);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return {
        va,
        d,
        n: ix.length,
        set(r, c, x, y, z, nx, ny, nz, s, t) {
          d.set([x, y, z, nx, ny, nz, s, t], (r * cols + c) * 8);
        },
        up() {
          gl.bindBuffer(gl.ARRAY_BUFFER, b);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
        },
      };
    };
    /* matrices, column major */
    const mul = (a, b) => {
      const r = new Float32Array(16);
      for (let c = 0; c < 4; c++)
        for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3];
      return r;
    };
    const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
      SC = (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1],
      RX = (a) => {
        const c = Math.cos(a),
          s = Math.sin(a);
        return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
      },
      RY = (a) => {
        const c = Math.cos(a),
          s = Math.sin(a);
        return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
      },
      RZ = (a) => {
        const c = Math.cos(a),
          s = Math.sin(a);
        return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      },
      X = (...m) => m.reduce(mul);
    const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
      E = (t, a, b) => {
        const x = cl((t - a) / (b - a));
        return x * x * x * (x * (6 * x - 15) + 10);
      },
      IO = (t, a, b) => {
        const x = cl((t - a) / (b - a));
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      },
      OUT = (t, a, b) => 1 - Math.pow(1 - cl((t - a) / (b - a)), 4),
      bell = (t, a, b) => Math.sin(Math.PI * cl((t - a) / (b - a))),
      ss = (x) => {
        x = cl(x);
        return x * x * (3 - 2 * x);
      },
      mx = (a, b, k) => a + (b - a) * k;

    /* sizes */
    const { x: sx, y: sy, w, h: H } = o.rect,
      h = H / 3,
      EW = Math.min(w * 0.92, 540, vw * 0.86),
      EH = EW * 0.62,
      FL = EH * 0.71,
      s = Math.min((EW * 0.88) / w, (EH * 0.8) / h),
      ex = sx + w / 2,
      /* the open flap stays under the menu, the lower edge on the screen */
      ey = Math.max(cl(sy + H / 2, vh * 0.42, vh * 0.56) + EH * 0.16, Math.min(84 + FL + EH / 2, vh - 18 - EH / 2));
    /* paper that bends: angle along the flap eases round the crease, and the free end trails behind while it moves */
    const curl = (len, p, A, w0, w1, lag, n) => {
      const W = mx(w0, w1, Math.pow(ss(p), 0.55)),
        mv = Math.sin(Math.PI * p),
        out = [];
      let y = 0,
        z = 0,
        ps = 0;
      for (let i = 0; i <= n; i++) {
        const q = i / n,
          k = len * (q < 0.5 ? q * q * 1.2 : 0.3 + (q - 0.5) * 1.4),
          a = A * ss(p) * ss(k / W) - lag * mv * (k / len) * (k / len);
        const d = k - ps;
        y += Math.cos(a) * d;
        z += Math.sin(a) * d;
        ps = k;
        out.push([y, Math.max(z, 0.2), a, k]);
      }
      return out;
    };
    const NR = 46,
      sheet = mesh(NR * 2 + 4, 2);
    const shape = (pb, pt) => {
      let r = 0;
      const row = (y, z, ny, nz, v) => {
        sheet.set(r, 0, -w / 2, y, z, 0, ny, nz, 0, v);
        sheet.set(r, 1, w / 2, y, z, 0, ny, nz, 1, v);
        r++;
      };
      const top = curl(h, pt, Math.PI - 0.012, h * 0.95, 17, 0.62, NR),
        bot = curl(h, pb, Math.PI - 0.012, h * 0.95, 9, 0.62, NR);
      for (let i = NR; i >= 0; i--) {
        const [y, z, a, k] = top[i];
        row(-h / 2 - y, z, Math.sin(a), Math.cos(a), (h - k) / H);
      }
      row(-h / 2, 0, 0, 1, 1 / 3);
      row(h / 2, 0, 0, 1, 2 / 3);
      for (let i = 0; i <= NR; i++) {
        const [y, z, a, k] = bot[i];
        row(h / 2 + y, z, -Math.sin(a), Math.cos(a), (2 * h + k) / H);
      }
      sheet.up();
    };
    const back = mesh(2, 2);
    [
      [0, 0, -1, -1],
      [0, 1, 1, -1],
      [1, 0, -1, 1],
      [1, 1, 1, 1],
    ].forEach(([r, c, x, y]) => back.set(r, c, (x * EW) / 2, (y * EH) / 2, 0, 0, 0, 1, x * 0.5 + 0.5, y * 0.5 + 0.5));
    back.up();
    const gnd = mesh(2, 2);
    [
      [0, 0, -1, -1],
      [0, 1, 1, -1],
      [1, 0, -1, 1],
      [1, 1, 1, 1],
    ].forEach(([r, c, x, y]) => gnd.set(r, c, x, y, 0, 0, 0, 1, 0, 0));
    gnd.up();
    /* pocket: the front of the envelope back, with its V opening; swells slightly, thin at the edges */
    const PC = 121,
      PR = 14,
      pocket = mesh(PR, PC),
      yV = (x) => {
        const q = Math.abs(x) / (EW / 2);
        const v = -EH / 2 + 3 + (1 - q) * EH * 0.54;
        const tip = 0.035,
          qq = Math.sqrt(q * q + tip * tip) - tip * 0.2,
          b = -EH / 2 + EH * (0.455 + qq * 0.545);
        return Math.min(v, b);
      };
    const pz = (x, y) => 11 * ss((EW / 2 - Math.abs(x)) / 16) * ss((EH / 2 - y) / 16);
    for (let c = 0; c < PC; c++) {
      const x = (c / (PC - 1) - 0.5) * EW,
        y0 = yV(x);
      for (let r = 0; r < PR; r++) {
        const q = 1 - Math.pow(1 - r / (PR - 1), 2),
          y = mx(y0, EH / 2, q),
          e = 0.6,
          dx = (pz(x + e, y) - pz(x - e, y)) / (2 * e),
          dy = (pz(x, y + e) - pz(x, y - e)) / (2 * e),
          l = Math.hypot(dx, dy, 1);
        pocket.set(r, c, x, y, pz(x, y) + 0.3, (-dx * 0.45) / l, (-dy * 0.45) / l, 1 / l, x / EW + 0.5, y / EH + 0.5);
      }
    }
    pocket.up();
    const FR = 110,
      flap = mesh(FR + 1, 2),
      SHO = 36,
      fw = (k) => {
        const q = Math.max(0, k - SHO) / (FL - SHO),
          li = 1 - q * 0.95,
          r = 0.075,
          a = q > 1 - r ? Math.sqrt(Math.max(0, 1 - Math.pow((q - (1 - r)) / r, 2))) * (1 - (1 - r) * 0.95) : 1;
        return (EW / 2) * Math.max(0.0005, Math.min(li, a));
      };
    const flapTo = (p) => {
      curl(FL, p, Math.PI - 0.004, FL * 0.8, 25, 0.5, FR).forEach(([y, z, a, k], r) => {
        const x = fw(k),
          v = k / FL;
        flap.set(r, 0, -x, -EH / 2 - y, z, 0, Math.sin(a), Math.cos(a), 0.5 - x / EW, v);
        flap.set(r, 1, x, -EH / 2 - y, z, 0, Math.sin(a), Math.cos(a), 0.5 + x / EW, v);
      });
      flap.up();
    };
    const sw = EW * 0.185,
      seal = mesh(2, 2);
    [
      [0, 0, -1, -1],
      [0, 1, 1, -1],
      [1, 0, -1, 1],
      [1, 1, 1, 1],
    ].forEach(([r, c, x, y]) => seal.set(r, c, (x * sw) / 2, (y * sw) / 2, 0, 0, 0, 1, x * 0.5 + 0.5, y * 0.5 + 0.5));
    seal.up();

    /* textures, painted once */
    const C = (W, H, k = dpr) => {
      const c = document.createElement('canvas');
      c.width = Math.round(W * k);
      c.height = Math.round(H * k);
      const g = c.getContext('2d');
      g.scale(c.width / W, c.height / H);
      return [c, g];
    };
    const cot = (g, W, H, tint) => {
      const p = g.createPattern(o.paper, 'repeat');
      p.setTransform(new DOMMatrix().scale(420 / o.paper.width));
      g.fillStyle = p;
      g.fillRect(0, 0, W, H);
      if (tint) {
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = tint;
        g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'source-over';
      }
    };
    const edge = (g, W, H) => {
      for (const [x0, y0, x1, y1] of [
        [0, 0, 26, 0],
        [W, 0, W - 26, 0],
        [0, 0, 0, 26],
        [0, H, 0, H - 26],
      ]) {
        const q = g.createLinearGradient(x0, y0, x1, y1);
        q.addColorStop(0, 'rgba(80,62,34,.10)');
        q.addColorStop(1, 'rgba(80,62,34,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, W, H);
      }
    };
    const E1 = o.dark ? '#302f2f' : '#faf6ee',
      E2 = o.dark ? '#3a3939' : '#fffdf8',
      INK = o.dark ? '#efebe1' : '#1c1b19',
      LINE = o.dark ? 'rgba(255,250,235,.16)' : 'rgba(120,100,66,.22)';
    const [lin, lg] = C(EW, EH);
    const liner = (g, W, H) => {
      g.fillStyle = o.dark ? '#ded8ca' : '#22211f';
      g.fillRect(0, 0, W, H);
      const z = EW * 0.052;
      g.globalAlpha = 0.13;
      g.filter = 'none';
      for (let y = -1, j = 0; y < H + z; y += z * 1.25, j++)
        for (let x = (j % 2) * z * 0.8 - z; x < W + z; x += z * 1.6) g.drawImage(o.dark ? o.logo : o.logoW, x, y, z * 0.5, z * 0.6);
      g.globalAlpha = 1;
    };
    liner(lg, EW, EH);
    {
      const q = lg.createLinearGradient(0, 0, 0, EH * 0.5);
      q.addColorStop(0, 'rgba(0,0,0,.15)');
      q.addColorStop(1, 'rgba(0,0,0,.6)');
      lg.fillStyle = q;
      lg.fillRect(0, 0, EW, EH);
    }
    const [fin, fg] = C(EW, FL);
    liner(fg, EW, FL);
    const [fot, fo] = C(EW, FL);
    cot(fo, EW, FL, E2);
    {
      fo.strokeStyle = o.dark ? 'rgba(255,250,235,.2)' : 'rgba(90,72,42,.20)';
      fo.lineWidth = 2.5;
      fo.beginPath();
      for (let k = 0; k <= FL; k += FL / 80) fo.lineTo(EW / 2 - fw(k) + 0.6, k);
      for (let k = FL; k >= 0; k -= FL / 80) fo.lineTo(EW / 2 + fw(k) - 0.6, k);
      fo.stroke();
    }
    const [pk, pg] = C(EW, EH);
    cot(pg, EW, EH, E1);
    {
      const b = new Path2D(),
        bt = (x) => {
          const q = Math.abs(x) / (EW / 2);
          return EH * (0.455 + (Math.sqrt(q * q + 0.035 * 0.035) - 0.007) * 0.545);
        };
      b.moveTo(0, EH);
      for (let i = 0; i <= 90; i++) {
        const x = (i / 90 - 0.5) * EW;
        b.lineTo(x + EW / 2, bt(x));
      }
      b.lineTo(EW, EH);
      b.closePath();
      pg.save();
      pg.shadowColor = o.dark ? 'rgba(0,0,0,.75)' : 'rgba(70,54,28,.42)';
      pg.shadowBlur = 9 * dpr;
      pg.shadowOffsetY = -1 * dpr;
      pg.fillStyle = E2;
      pg.fill(b);
      pg.restore();
      pg.save();
      pg.clip(b);
      cot(pg, EW, EH, E2);
      pg.restore();
      pg.strokeStyle = LINE;
      pg.lineWidth = 0.8;
      pg.stroke(b);
      edge(pg, EW, EH);
    }
    /* the address side; drawn mirrored because it is seen from behind */
    const address = (mark) => {
      const [c, g] = C(EW, EH);
      g.translate(EW, 0);
      g.scale(-1, 1);
      cot(g, EW, EH, E2);
      edge(g, EW, EH);
      const f = EW * 0.066;
      g.fillStyle = INK;
      g.font = `${f * 0.72}px 'La Belle Aurore'`;
      g.fillText(o.from, EW * 0.07, EH * 0.17, EW * 0.5);
      g.font = `${f * 1.3}px 'La Belle Aurore'`;
      g.fillText('Bishal Bhatta', EW * 0.36, EH * 0.6);
      g.font = `${f}px 'La Belle Aurore'`;
      g.fillText('Nepal', EW * 0.36, EH * 0.77);
      const W = EW * 0.155,
        Hh = W * 1.22,
        x = EW * 0.93 - W,
        y = EH * 0.09,
        n = 7,
        m = 8,
        r = (W / n) * 0.29;
      g.save();
      g.shadowColor = 'rgba(40,30,10,.35)';
      g.shadowBlur = 3 * dpr;
      g.shadowOffsetY = 1 * dpr;
      const p = new Path2D();
      p.rect(x, y, W, Hh);
      for (let i = 0; i <= n; i++)
        for (const yy of [y, y + Hh]) {
          p.moveTo(x + (W * i) / n + r, yy);
          p.arc(x + (W * i) / n, yy, r, 0, 7);
        }
      for (let i = 0; i <= m; i++)
        for (const xx of [x, x + W]) {
          p.moveTo(xx + r, y + (Hh * i) / m);
          p.arc(xx, y + (Hh * i) / m, r, 0, 7);
        }
      const [tc, tg] = C(EW, EH);
      tg.fillStyle = '#fffefb';
      tg.fillRect(x, y, W, Hh);
      tg.globalCompositeOperation = 'destination-out';
      for (let i = 0; i <= n; i++)
        for (const yy of [y, y + Hh]) {
          tg.beginPath();
          tg.arc(x + (W * i) / n, yy, r, 0, 7);
          tg.fill();
        }
      for (let i = 0; i <= m; i++)
        for (const xx of [x, x + W]) {
          tg.beginPath();
          tg.arc(xx, y + (Hh * i) / m, r, 0, 7);
          tg.fill();
        }
      g.drawImage(tc, 0, 0, EW, EH);
      g.restore();
      const i = W * 0.12;
      g.fillStyle = '#1c1b19';
      g.fillRect(x + i, y + i, W - 2 * i, Hh - 2 * i);
      const lw = W * 0.36;
      g.drawImage(o.logoW, x + W / 2 - lw / 2, y + Hh * 0.24, lw, lw * 1.21);
      g.fillStyle = '#ece8df';
      g.font = `700 ${W * 0.1}px Manrope,sans-serif`;
      g.textAlign = 'center';
      g.fillText('Nepal', x + W / 2, y + Hh * 0.79);
      if (mark) {
        const cx = EW * 0.7,
          cy = EH * 0.25,
          R = EW * 0.082;
        g.save();
        g.translate(cx, cy);
        g.rotate(-0.16);
        g.globalAlpha = 0.78;
        g.strokeStyle = g.fillStyle = o.dark ? '#d9d4c8' : '#2c2a27';
        g.lineWidth = EW * 0.0036;
        for (const q of [R, R * 0.68]) {
          g.beginPath();
          g.arc(0, 0, q, 0, 7);
          g.stroke();
        }
        g.font = `800 ${R * 0.27}px Manrope,sans-serif`;
        g.fillText('SENT', 0, -R * 0.12);
        g.font = `700 ${R * 0.2}px Manrope,sans-serif`;
        g.fillText(o.date, 0, R * 0.2);
        g.lineWidth = EW * 0.004;
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          for (let t = 0; t <= 40; t++) {
            const X = R * 1.12 + (t / 40) * EW * 0.2;
            g.lineTo(X, k * R * 0.36 + Math.sin((t / 40) * Math.PI * 5) * R * 0.09);
          }
          g.stroke();
        }
        g.restore();
      }
      return c;
    };
    /* wax: height maps before (r) and after (g) the stamp */
    const waxTex = () => {
      const n = 256,
        layer = (f) => {
          const [c, g] = C(n, n, 1);
          g.fillStyle = '#fff';
          f(g);
          const d = g.getImageData(0, 0, n, n).data,
            a = new Float32Array(n * n);
          for (let i = 0; i < n * n; i++) a[i] = d[i * 4 + 3] / 255;
          return a;
        },
        blur = (a, r) => {
          for (let k = 0; k < 3; k++)
            for (const [st, ln] of [
              [1, n],
              [n, 1],
            ]) {
              const b = new Float32Array(n * n);
              for (let j = 0; j < n; j++) {
                let q = 0;
                for (let i = -r; i < n; i++) {
                  if (i + r < n) q += a[j * ln + (i + r) * st];
                  if (i - r - 1 >= 0) q -= a[j * ln + (i - r - 1) * st];
                  if (i >= 0) b[j * ln + i * st] = q / (2 * r + 1);
                }
              }
              a = b;
            }
          return a;
        };
      const blob = (g) => {
        g.beginPath();
        for (let i = 0; i <= 120; i++) {
          const a = (i / 120) * Math.PI * 2,
            r = 107 + 2.6 * Math.sin(a * 3 + 0.6) + 2 * Math.sin(a * 5 + 2) + 1.8 * Math.sin(a * 9 + 1);
          g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
        }
        g.fill();
      };
      const b = layer(blob),
        d = blur(b.slice(), 11),
        pr = blur(
          layer((g) => {
            g.beginPath();
            g.arc(128, 128, 74, 0, 7);
            g.fill();
          }),
          3,
        ),
        lo = blur(
          layer((g) => g.drawImage(o.logoW, 95, 86, 68, 82)),
          1,
        ),
        ri = blur(
          layer((g) => {
            g.lineWidth = 3.5;
            g.strokeStyle = '#fff';
            g.beginPath();
            g.arc(128, 128, 65, 0, 7);
            g.stroke();
          }),
          1,
        );
      const H = new Uint8Array(n * n * 4),
        M = new Uint8Array(n * n * 4),
        so = blur(b.slice(), 1);
      for (let i = 0; i < n * n; i++) {
        H[i * 4] = cl(d[i] * 0.8) * 255;
        H[i * 4 + 1] = cl(d[i] * 0.8 - pr[i] * 0.24 + lo[i] * 0.2 + ri[i] * 0.1) * 255;
        H[i * 4 + 3] = 255;
        M[i * 4 + 3] = so[i] * 255;
      }
      return [H, M].map((a) => tex(new ImageData(new Uint8ClampedArray(a.buffer), n, n)));
    };
    const tx = {
      front: tex(o.letter),
      blank: tex(o.blank),
      lin: tex(lin),
      pk: tex(pk),
      fin: tex(fin),
      fot: tex(fot),
      ad: tex(address(false)),
      ad2: tex(address(true)),
      wax: waxTex(),
    };

    const bind = (a, b, c) => {
      [a, b || a, c || b || a].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
    };
    let st = {},
      gm;
    const put = (m, M, K, a, b, c) => {
      gl.uniformMatrix4fv(u.M, false, M);
      gl.uniform1i(u.K, K);
      bind(a, b, c);
      gl.bindVertexArray(m.va);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };
    const scene = (S) => {
      gl.uniform1i(u.S, S ? 1 : 0);
      const { L, G, Q, env, sc } = st;
      if (env) {
        put(back, G, 0, tx.lin, tx.ad, tx.ad2);
        if (!st.over) put(flap, G, 0, tx.fin, tx.fot);
      }
      if (!st.shut) put(sheet, L, 0, tx.front, tx.blank); // nothing of it shows once the flap is down
      if (env) {
        put(pocket, G, 0, tx.pk);
      }
      if (sc > 0.02) {
        if (!S) gl.enable(gl.BLEND);
        put(seal, Q, 3, tx.wax[0], tx.wax[1]);
        gl.disable(gl.BLEND);
      }
    };
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    function draw(t) {
      shape(E(t, 40, 1000), E(t, 640, 1640));
      const k = IO(t, 1420, 2240),
        ins = IO(t, 2260, 3120),
        hs = h * s,
        y0 = sy + H / 2,
        yUp = ey - EH / 2 - hs * 0.5 - 8,
        yIn = ey + EH / 2 - hs * 0.5 - EH * 0.075;
      const lz = 26 * bell(t, 0, 1650) + 150 * bell(t, 1420, 2300),
        sca = mx(1, s, k);
      let L = X(
        T(mx(sx + w / 2, ex, k), mx(y0, yUp, k) + (yIn - yUp) * ins, lz + 1.4 * k),
        RX(-0.1 * bell(t, 100, 1650) - 0.16 * bell(t, 1420, 2240)),
        RZ(-0.035 * bell(t, 1420, 2300)),
        SC(sca),
      );
      const ar = OUT(t, 1380, 2320),
        fp = E(t, 3100, 3920),
        fl = IO(t, 4720, 5620),
        pm = cl((t - 5800) / 70),
        hit = t > 5790 ? Math.exp(-(t - 5790) / 110) * Math.sin((t - 5790) / 38) : 0;
      /* a hand draws it back a little, then pushes it along the wood: it never leaves the desk */
      const f = cl((t - 6420) / 1000),
        go = f * f * (1.7 - 0.7 * f),
        pre = E(t, 6080, 6420) * (1 - cl(f * 5));
      const press = t > 4300 ? Math.exp(-(t - 4300) / 120) * Math.sin((t - 4300) / 46) : 0;
      const gx = ex + go * (vw - ex + EW * 0.75) - pre * 20,
        gy = ey + (1 - ar) * (vh - ey + EH * 1.3) - go * EH * 0.34,
        gz = 14 * fl + 190 * bell(t, 4700, 5640) - hit * 10 - press * 7;
      const G = X(
        T(gx, gy, gz),
        RZ(0.1 * (1 - ar) - 0.045 * fl + 0.15 * go - 0.012 * pre + hit * 0.012),
        RY(Math.PI * fl),
        RX(0.16 * bell(t, 4700, 5640)),
      );
      flapTo(fp);
      if (ins >= 1) {
        const Li = mul(T(0, yIn - ey, 1.4), SC(s));
        L = mul(G, Li);
      }
      const pool = OUT(t, 3900, 4300),
        sc = pool * (1 - 0.05 * press);
      st = { shut: fp >= 1, over: fl >= 1, L, G, env: t > 1370, sc, Q: X(G, T(0, -EH / 2 + FL - 16 - EH * 0.07, 17.5), RZ(0.12), SC(Math.max(0.001, sc))) };
      gl.uniform1f(u.mixA, pm);
      gl.uniform1f(u.press, ss((t - 4290) / 90));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.viewport(0, 0, SM, SM);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, null);
      scene(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, zt);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(u.S, 0);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      {
        const c = k < 1 && ins < 1 ? [mx(sx + w / 2, ex, k), mx(y0, (y0 + ey) / 2, k)] : [gx, gy],
          a = w * 0.62 + 150,
          b = Math.max(H * 0.6, EH) + (t > 2200 ? 0 : EH * 0.5) + 130;
        gm = new Float32Array([a, 0, 0, 0, 0, b, 0, 0, 0, 0, 1, 0, c[0] + 50, c[1] + 40, -5, 1]);
      }
      put(gnd, gm, 2, tx.blank);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      scene(false);
    }
    const END = 7420,
      ph = [
        [3850, 'seal'],
        [4292, 'press'],
        [6150, 'away'],
      ];
    let t = 0,
      l = 0,
      rate = 1,
      lvl = 0,
      cnt = 0,
      sum = 0;
    const pace = (d) => {
      sum += d;
      if (++cnt < 10) return;
      const a = sum / cnt;
      cnt = sum = 0;
      if (a > 25 && lvl < 2) {
        lvl++;
        taps(lvl > 1 ? 4 : 7, lvl > 1 ? 6 : 10);
        const k = dpr * (lvl > 1 ? 0.5 : 0.72);
        cv.width = vw * k;
        cv.height = vh * k;
      }
    };
    const skip = () => (rate = 3.2);
    /* The wax waits for the visitor's own press. The letter is already delivered by now,
       so after a while the seal is pressed anyway. */
    let hold = false,
      bt = null,
      auto = 0;
    const pressed = () => {
      hold = false;
      clearTimeout(auto);
      bt?.remove();
      bt = null;
    };
    const waitForPress = () => {
      hold = true;
      removeEventListener('pointerdown', skip);
      rate = 1;
      bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'lt-seal';
      bt.style.cssText = `left:${ex}px;top:${ey - EH / 2 + FL - 16 - EH * 0.07}px;width:${sw * 1.16}px;font-size:${EW * 0.056}px`;
      bt.innerHTML = '<span>press the seal</span>';
      bt.setAttribute('aria-label', 'Press the seal');
      bt.onclick = pressed;
      document.body.append(bt);
      bt.focus({ preventScroll: true });
      auto = setTimeout(pressed, 9000);
    };
    const free = () => {
      removeEventListener('pointerdown', skip);
      cv.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
    draw(0);
    cv.style.opacity = 0;
    document.body.append(cv);
    if (o.manual) {
      cv.style.opacity = 1;
      o.shown();
      window.__draw = draw;
      window.__end = () => {
        free();
        done();
      };
      return;
    }
    cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' }).finished.then(() => {
      o.shown();
      addEventListener('pointerdown', skip);
      requestAnimationFrame(function tick(n) {
        if (l) {
          const d = n - l;
          pace(d);
          if (!hold) t += Math.min(lvl > 1 ? 180 : 50, d) * rate;
        }
        l = n;
        while (ph.length && t >= ph[0][0]) {
          const n = ph.shift()[1];
          if (n === 'press') {
            t = 4292;
            waitForPress();
          }
          o.phase(n);
        }
        draw(Math.min(t, END));
        if (t < END) requestAnimationFrame(tick);
        else {
          free();
          done();
        }
      });
    });
  });
};
