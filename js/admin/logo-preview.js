/* Admin: under every organisation "Logo" field, show the logo exactly as the
   website will: on the light card and on the dark card, before anything is
   saved. Uses js/logos.js, the same code as the website. */
(function () {
  'use strict';
  var A = window.ADM, render = A.renderFields;

  function logoInputs(box) {
    var out = [];
    A.$$('.a-imgfield input[type="text"]', box).forEach(function (el) {
      var f = el.closest('[data-fi]'), def = f && box._defs[+f.getAttribute('data-fi')];
      if (def && el.hasAttribute('data-sub')) def = def.item[+el.getAttribute('data-sub')];
      var m = def && /(^|\.)logo(_?dark)?$/i.exec(def.k);
      if (m) out.push({ el: el, dark: !!m[2], scope: el.closest('.a-item__body') || box });
    });
    return out;
  }
  function notes(r) {
    var n = [], bad = false, a = r.logo, o = r.own;
    if (a.photo) { bad = true; n.push(a.empty ? 'No logo could be found in this file.' : 'The background isn\u2019t one plain colour, so it can\u2019t be removed. Use a transparent PNG or an SVG.'); }
    if (a.cleaned) n.push('Background removed.');
    if (a.darkened) n.push('White parts are shown dark on the light card so they stay visible.');
    if (o && o.photo) { bad = true; n.push('The dark-theme file has a background that can\u2019t be removed.'); }
    else if (o) n.push(r.usesOwn ? 'The dark card uses your own dark-theme logo.' : 'Your dark-theme logo is too dark for the card, so it is shown in white.');
    else if (a.block) { bad = true; n.push('In white this logo becomes a solid block. Add your own version under \u201cLogo for the dark theme\u201d.'); }
    return { text: n.join(' ') || 'Looks good in both themes.', bad: bad };
  }
  function refresh(box) {
    var all = logoInputs(box);
    all.forEach(function (f) {
      if (f.dark) return;
      var own = all.filter(function (x) { return x.dark && x.scope === f.scope; })[0];
      var logo = f.el.value.trim(), dark = own ? own.el.value.trim() : '', key = logo + '|' + dark;
      var field = f.el.closest('.a-field'), view = A.$('.a-logos', field);
      if (view && view._key === key) return;
      if (view) view.remove();
      if (!logo) return;
      view = document.createElement('div');
      view.className = 'a-logos'; view._key = key;
      view.innerHTML = '<p class="a-field__hint">Preparing the preview\u2026</p>';
      field.appendChild(view);
      window.BBLogos.pair(A.assetUrl(logo), dark ? A.assetUrl(dark) : '').then(function (r) {
        var n = notes(r);
        view.innerHTML = [['light', 'Light theme'], ['dark', 'Dark theme']].map(function (t) {
          return '<figure class="a-logos__card a-logos__card--' + t[0] + '"><' + 'img src="' + A.esc(r[t[0]].src) + '" width="' + r[t[0]].width + '" alt=""><figcaption>' + t[1] + '</figcaption></figure>';
        }).join('') + '<p class="' + (n.bad ? 'a-note a-note--warn' : 'a-field__hint') + '">' + A.esc(n.text) + '</p>';
      }).catch(function () { view.innerHTML = '<p class="a-note a-note--warn">This image couldn\u2019t be read, so there is no preview. Upload it to the Media Library and choose it there.</p>'; });
    });
  }

  A.renderFields = function (box, defs, api) {
    render(box, defs, api);
    var again = box._logos;
    if (!again) {
      again = box._logos = A.debounce(function () { refresh(box); }, 120);
      box.addEventListener('input', again);
      new MutationObserver(again).observe(box, { childList: true, subtree: true });
    }
    again();
  };
})();
