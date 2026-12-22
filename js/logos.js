/* Organisation logos: tidy, theme-aware and evenly sized.
   Every logo is prepared in the browser, so any file chosen in the admin works
   as it is and the original is never changed:
     1. a plain background is removed and the empty space is trimmed
     2. light theme = the real colours, dark theme = a white version
        (or the admin's own dark-theme logo, when there is one)
     3. all logos get the same visual weight, not just the same height
   The admin preview (js/admin/logo-preview.js) uses the same code. */
(function () {
  'use strict';
  var INK = 25, cache = {};               /* #191919: stands in for white parts on a light card */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function load(url, retry) {
    return new Promise(function (ok, no) {
      var img = new Image();
      if (!/^data:/.test(url)) img.crossOrigin = 'anonymous';
      img.onload = function () { ok(img); };
      /* a copy cached without permission to read its pixels: ask once more */
      img.onerror = function () { if (retry || !/^https?:/.test(url)) no(new Error('logo')); else load(url + (url.indexOf('?') < 0 ? '?' : '&') + 'px=1', true).then(ok, no); };
      img.src = url;
    });
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* Plain background? Look at the outer edge: one colour nearly all the way round. */
  function background(d, w, h) {
    var n = 0, solid = 0, bins = {}, best = null, edge = [];
    function look(x, y) {
      var i = (y * w + x) * 4; n++;
      if (d[i + 3] < 240) return;
      solid++; edge.push(i);
      var k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4), b = bins[k] = bins[k] || [0, 0, 0, 0];
      b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2];
      if (!best || b[0] > best[0]) best = b;
    }
    for (var x = 0; x < w; x++) { look(x, 0); look(x, h - 1); }
    for (var y = 0; y < h; y++) { look(0, y); look(w - 1, y); }
    if (solid < n * 0.5) return null;     /* already transparent */
    var c = [best[1] / best[0], best[2] / best[0], best[3] / best[0]];
    var near = edge.filter(function (i) { return Math.max(Math.abs(d[i] - c[0]), Math.abs(d[i + 1] - c[1]), Math.abs(d[i + 2] - c[2])) < 28; }).length;
    return near > solid * 0.85 ? c : 'photo';
  }

  function prepare(img, vector) {
    var nw = img.naturalWidth || 300, nh = img.naturalHeight || 150;
    var k = vector ? 1000 / Math.max(nw, nh) : Math.min(1, 1200 / Math.max(nw, nh));
    var w = Math.max(1, Math.round(nw * k)), h = Math.max(1, Math.round(nh * k)), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    var px = x.getImageData(0, 0, w, h), d = px.data, bg = background(d, w, h), i, j, a, p, q;
    if (bg === 'photo') return finish(d, null, null, { photo: true });
    if (bg) {
      /* How far the logo's own colours are from the background decides where its soft edge ends */
      var far = function (i) { return Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2])) | 0; };
      var seen = new Uint32Array(256), all = 0, end = 40, run = 0;
      for (i = 0; i < d.length; i += 4) if ((q = far(i)) >= 40) { seen[q]++; all++; }
      while (end < 255 && (run += seen[end]) < all * 0.1) end++;
      end = Math.max(72, end * 0.9);
      for (i = 0; i < d.length; i += 4) {
        a = clamp((far(i) - 16) / (end - 16), 0, 1);
        if (a && a < 1) for (j = 0; j < 3; j++) d[i + j] = clamp(bg[j] + (d[i + j] - bg[j]) / a, 0, 255);
        d[i + 3] *= a;
      }
    }

    /* What is in the logo: how light it is, its white parts, and
       edges between two flat tones (they would disappear in plain white) */
    var hist = new Uint32Array(256), ink = 0, sum = 0, white = 0, open = 0, inside = 0, rim = 0, lost = 0;
    function lum(i) { return (d[i] * 54 + d[i + 1] * 183 + d[i + 2] * 19) >> 8; }
    function isWhite(i) { return Math.min(d[i], d[i + 1], d[i + 2]) > 225; }
    for (p = 0; p < w * h; p++) {
      i = p * 4;
      if (d[i + 3] < 128) continue;
      var L = lum(i), W = isWhite(i), col = p % w; ink++; sum += L; hist[L]++; if (W) white++;
      for (j = 0; j < 2 && !W; j++) {
        q = j ? 12 * w : 12;
        if (i >= 2 * q && i + 2 * q < d.length && d[i - q + 3] > 250 && d[i + q + 3] > 250 && d[i - 2 * q + 3] > 250 && d[i + 2 * q + 3] > 250 &&
            !isWhite(i - q) && !isWhite(i + q) && Math.abs(lum(i - q) - lum(i + q)) > 30 &&
            Math.abs(lum(i - q) - lum(i - 2 * q)) < 8 && Math.abs(lum(i + q) - lum(i + 2 * q)) < 8) lost++;
      }
      for (j = 0; j < 4; j++) {           /* the pixels two steps right, down, left and up */
        q = i + (j === 0 ? 8 : j === 1 ? 8 * w : j === 2 ? -8 : -8 * w);
        var clear = q < 0 || q >= d.length || (j === 0 && col + 2 >= w) || (j === 2 && col < 2) || d[q + 3] < 128;
        if (clear) { rim++; if (W) open++; }
        else if (W) { if (!isWhite(q)) inside++; }
      }
    }
    if (ink < w * h * 0.0008) return finish(d, null, null, { photo: true, empty: true });
    var hasWhite = white > ink * 0.01, cut = hasWhite && inside > open, dim = hasWhite && !cut;
    var tones = lost > rim * 0.12, lo = 0, hi = 255, t;
    for (t = 0; t < ink * 0.03; lo++) t += hist[lo];
    for (t = 0; t < ink * 0.03; hi--) t += hist[hi];

    var light = new Uint8ClampedArray(d), dark = new Uint8ClampedArray(d), filled = 0;
    for (i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      var m = Math.min(d[i], d[i + 1], d[i + 2]);
      if (dim && m > 200) light[i] = light[i + 1] = light[i + 2] = INK;           /* white lettering stays readable on a light card */
      a = d[i + 3];
      if (cut) a *= 1 - clamp((m - 190) / 50, 0, 1);                              /* white details inside a shape become openings */
      else if (tones) a *= 0.4 + 0.6 * clamp((lum(i) - lo) / Math.max(1, hi - lo), 0, 1);   /* shading becomes shades of white */
      dark[i] = dark[i + 1] = dark[i + 2] = 255; dark[i + 3] = a;
      if (a > 200) filled++;
    }
    return finish(d, light, dark, { cleaned: !!bg, darkened: dim, lum: sum / ink, filled: filled });

    /* Trim to the logo itself and measure it */
    function finish(own, light, dark, r) {
      var x0 = w, y0 = h, x1 = -1, y1 = -1, mass = 0;
      for (var p = 0; p < w * h; p++) {
        var al = own[p * 4 + 3];
        if (al < 64) continue;
        var px0 = p % w, py = (p / w) | 0; mass += al / 255;
        if (px0 < x0) x0 = px0; if (px0 > x1) x1 = px0; if (py < y0) y0 = py; if (py > y1) y1 = py;
      }
      if (x1 < 0) throw new Error('empty');
      var tw = x1 - x0 + 1, th = y1 - y0 + 1, s = Math.min(1, 1000 / tw, 480 / th);
      function out(data) {
        if (!data) return null;
        var full = canvas(w, h), o = canvas(Math.max(1, Math.round(tw * s)), Math.max(1, Math.round(th * s))), g = o.getContext('2d');
        full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0);
        g.imageSmoothingQuality = 'high'; g.drawImage(full, x0, y0, tw, th, 0, 0, o.width, o.height);
        return o.toDataURL('image/png');
      }
      r.own = out(own); r.light = out(light) || r.own; r.dark = out(dark) || r.own;
      r.block = !r.photo && r.filled > tw * th * 0.8;
      /* Same area for every shape, a little less for heavy marks, a little more for fine ones */
      var ratio = tw / th, width = Math.sqrt(5000 * ratio) * clamp(Math.pow(0.4 / (mass / (tw * th)), 0.2), 0.86, 1.14);
      r.width = Math.round(Math.min(width, 148, 72 * ratio));
      return r;
    }
  }

  function make(url) {
    return cache[url] || (cache[url] = load(url).then(function (img) { return prepare(img, /\.svg(\?|$)|^data:image\/svg/i.test(url)); }));
  }
  /* The pair for one organisation: { light, dark } = { src, width }, plus notes for the admin */
  function pair(logo, own) {
    return Promise.all([make(logo), own && own !== logo ? make(own) : null]).then(function (r) {
      var a = r[0], b = r[1], use = b && b.lum > 90;      /* an "own" version that is itself dark would vanish: whiten it */
      return { light: { src: a.light, width: a.width }, dark: b ? { src: use || b.photo ? b.own : b.dark, width: b.width } : { src: a.dark, width: a.width }, logo: a, own: b, usesOwn: !!use };
    });
  }

  function fit(box, base) {
    var imgs = box.querySelectorAll('img');
    if (!imgs.length) return;
    var plateLight = box.classList.contains('venture__logo--light'), plateDark = box.classList.contains('venture__logo--dark');
    box.classList.add('is-preparing');
    return pair(imgs[0].src, imgs[1] && imgs[1].src).then(function (r) {
      var second = imgs[1] || box.appendChild(imgs[0].cloneNode());
      [[imgs[0], plateDark ? r.dark : r.light, '--light'], [second, plateLight ? r.light : r.dark, '--dark']].forEach(function (v) {
        var el = v[0];
        el.className = base + ' ' + base + v[2] + (base === 'venture__img' ? ' is-fitted' : '');   /* About keeps its own sizes */
        el.removeAttribute('width'); el.removeAttribute('height'); el.removeAttribute('loading');
        el.style.setProperty('--lw', v[1].width);
        el.src = v[1].src;
      });
      second.alt = '';
      if (base === 'venture__img') box.classList.add('venture__logo--swap');
      else { var org = box.closest('.org'); if (org) org.classList.add('org--duo'); }
    }).catch(function () {
      /* The file can't be read: show it untouched, on a light plate when it has no dark version */
      if (!imgs[1] && base === 'venture__img' && !plateDark) box.classList.add('venture__logo--light');
    }).then(function () { box.classList.remove('is-preparing'); });
  }

  window.BBLogos = { pair: pair };
  (window.BB_PAGES = window.BB_PAGES || []).push(function () {
    var jobs = [['.venture__logo', 'venture__img'], ['div.org__logo', 'org__logo-img']], line = [];
    /* Preparing a logo is heavy work: do it early, one at a time while the browser
       is idle, so it never gets in the way of the scroll animations above it. */
    var idle = window.requestIdleCallback ? function (f) { window.requestIdleCallback(f, { timeout: 2000 }); } : function (f) { setTimeout(f, 200); };
    function next() { var job = line.shift(); if (job) idle(function () { Promise.resolve(job()).then(next); }); }
    jobs.forEach(function (j) {
      Array.prototype.forEach.call(document.querySelectorAll(j[0]), function (box) {
        var io = null, done = false;
        function go() { if (done) return null; done = true; if (io) io.disconnect(); return fit(box, j[1]); }
        line.push(go);
        if (!('IntersectionObserver' in window)) return;
        io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) go(); }, { rootMargin: '300px 0px' });
        io.observe(box);                  /* already close by: don't wait in the line */
      });
    });
    if (document.readyState === 'complete') next(); else window.addEventListener('load', next);
  });
})();
