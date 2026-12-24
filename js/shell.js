/* One header and one footer for every page: the bar, the signature, and the quiet ending of the two 3D pages. */
(function () {
  var root = document.documentElement, foot = document.querySelector('.foot'), run = document.querySelector('.foot-run');
  var head = document.getElementById('site-header'), page = run && run.parentNode.id === 'page' ? run.parentNode : null;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, scroller = page || window;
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
  if (run) {
    /* The last scene rests, then its objects sink into the bare wood while the words come up. It follows the scroll,
       but never faster than a calm hand: a quick swipe still gives one slow, even move. */
    var now = 0, last = 0, busy = false;
    var soft = function (x, a, b) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
    var step = function (t) {
      var v = page ? page.clientHeight : window.innerHeight, y = run.getBoundingClientRect().top, goal = Math.min(1.5, Math.max(0, -y / v)), dt = last ? Math.min(.1, (t - last) / 1000) : .016; last = t;
      var go = (goal - now) * (1 - Math.exp(-dt / (goal > now ? .3 : .13))), most = dt * (goal > now ? .85 : 4);
      now = calm || Math.abs(goal - now) < .001 ? goal : now + Math.max(-most, Math.min(most, go));
      var w = soft(now, .12, 1), k = soft(now, .74, 1.4);
      root.style.setProperty('--wood-in', w.toFixed(4)); root.style.setProperty('--foot', k.toFixed(4));
      foot.style.transform = y > 0 && w > 0 ? 'translateY(' + -y + 'px)' : '';   /* going back up, it fades in place and never slides */
      root.classList.toggle('foot-on', w > .002); root.classList.toggle('foot-live', k > .6);
      if (k > .5) foot.classList.add('is-in');
      if (now !== goal) requestAnimationFrame(step); else { busy = false; last = 0; }
    };
    var wake = function () { if (!busy) { busy = true; requestAnimationFrame(step); } };
    scroller.addEventListener('scroll', wake, { passive: true }); window.addEventListener('resize', wake); wake();
  } else if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { foot.classList.add('is-in'); seen.disconnect(); } }, { threshold: .4 });
    seen.observe(foot.querySelector('.foot__say'));
  } else foot.classList.add('is-in');
})();
