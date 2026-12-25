/* One header and one footer for every page: the bar that hides and returns, and the last scene of the two 3D pages. */
(function () {
  var root = document.documentElement, foot = document.querySelector('.foot');
  var head = document.getElementById('site-header'), page = foot && foot.parentNode.id === 'page' ? foot.parentNode : null;
  var scroller = page || window;
  /* the bar appears after the first movement; going down hides the header, going up brings it back */
  var from = 0, before = 0;
  var bar = function () {
    var max = page ? page.scrollHeight - page.clientHeight : root.scrollHeight - window.innerHeight, y = Math.max(0, Math.min(max, page ? page.scrollTop : window.scrollY));
    if (page) head.classList.toggle('is-scrolled', y > 24);
    if ((y > before) !== (before > from)) from = before;   /* the direction changed: measure from here */
    before = y;
    if (y < 80) head.classList.remove('is-away'); else if (y - from > 12) head.classList.add('is-away'); else if (from - y > 12) head.classList.remove('is-away');
  };
  scroller.addEventListener('scroll', bar, { passive: true }); bar();
  /* the next page is asked for as soon as a finger or the mouse is on its link, so it opens sooner */
  if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && window.self === window.top) {
    var rules = document.createElement('script'); rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/admin/*' } }, { not: { href_matches: '/assets/*' } }] }, eagerness: 'moderate' }] });
    document.head.appendChild(rules);
  }
  /* the 3D library is fetched quietly on the other pages, so About and Work open sooner; not when the visitor saves data */
  var net = navigator.connection || {}, base = root.getAttribute('data-base') || '';
  if (!document.querySelector('.page-about, .page-desk') && window.self === window.top && !net.saveData && !/2g/.test(net.effectiveType || '')) window.addEventListener('load', function () {
    setTimeout(function () { ['module', 'core'].forEach(function (n) { var l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.crossOrigin = 'anonymous'; l.href = base + 'js/desk/vendor/three.' + n + '.min.js'; document.head.appendChild(l); }); }, 2500);
  });
  /* About and Work: the fixed scene moves up as far as the footer has come in */
  if (!foot || !document.querySelector('.page-about, .page-desk')) return;
  var up = -1, lift = function () {
    var n = Math.max(0, Math.round(window.innerHeight - foot.getBoundingClientRect().top)); if (n === up) return; up = n;
    root.style.setProperty('--foot-up', n + 'px'); root.classList.toggle('foot-on', n > 0);
  };
  scroller.addEventListener('scroll', lift, { passive: true }); window.addEventListener('resize', lift); lift();
})();
