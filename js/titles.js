/* Homepage section titles: always one line, always one size (css/titles.css).
   Only when a title from the admin is too long for its place do all titles
   get smaller together. Below 60% of the size they may wrap instead.
   Load before main.js (window.BB_PAGES). */
(function () {
  'use strict';
  function Titles() {
    var root = document.documentElement, all = Array.prototype.slice.call(document.querySelectorAll('.section-title'));
    if (!all.length) return;
    function fit() {
      root.style.removeProperty('--title-fit');
      root.classList.add('titles-fit');
      var k = 1;
      all.forEach(function (t) {
        if (t.clientWidth && t.scrollWidth > t.clientWidth) k = Math.min(k, (t.clientWidth - 1) / t.scrollWidth);
      });
      root.classList.toggle('titles-fit', k >= 0.6);
      if (k < 1) root.style.setProperty('--title-fit', Math.max(0.6, k).toFixed(3));
    }
    var seen = window.innerWidth;
    fit();
    window.addEventListener('resize', function () { if (window.innerWidth !== seen) { seen = window.innerWidth; fit(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    /* the people section appears once its people have loaded; the admin preview changes the words */
    if (!window.MutationObserver) return;
    var watch = new MutationObserver(fit), people = document.getElementById('people');
    if (people) watch.observe(people, { attributes: true, attributeFilter: ['data-people-state'] });
    all.forEach(function (t) { watch.observe(t, { childList: true, characterData: true, subtree: true }); });
  }
  (window.BB_PAGES = window.BB_PAGES || []).push(Titles);
})();
