/* Homepage hero: the slogan always ends with its full stop, also when the
   headline comes from the admin panel without one. */
(function () {
  'use strict';
  var head = document.querySelector('.hero__headline');
  if (!head) return;
  function finish() {
    var t = head.textContent.trim();
    if (t && !/[.!?\u2026]$/.test(t)) head.textContent = t + '.';
  }
  finish();
  if ('MutationObserver' in window) new MutationObserver(finish).observe(head, { childList: true, characterData: true, subtree: true });
})();
