/* A little about me: "Read more" shows the remaining introduction paragraphs. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.abt__toggle');
    if (!btn) return;
    var open = btn.parentElement.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(open));
    btn.firstElementChild.textContent = open ? 'Read less' : 'Read more';
  });
})();
