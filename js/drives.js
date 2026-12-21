/* ==========================================================================
   What drives my work: expanding photo panels (markup from js/main.js).
   One panel is open at a time. Mouse: hovering opens a panel. Keyboard:
   focusing opens it, Enter follows its link. Touch (or a click on a closed
   panel): the first tap opens it, a tap on the open panel follows the link.
   Runs after main.js renders the list (window.BB_PAGES), so load it first.
   ========================================================================== */
(function () {
  'use strict';

  function Drives() {
    var list = document.getElementById('drive-list');
    if (!list || list.getAttribute('data-drv') === 'on') return;
    var items = Array.prototype.slice.call(list.querySelectorAll('.drv__item'));
    if (!items.length) return;
    list.setAttribute('data-drv', 'on');

    function open(el) {
      if (!el || el.classList.contains('is-active')) return;
      items.forEach(function (it) { it.classList.toggle('is-active', it === el); });
    }
    if (!list.querySelector('.drv__item.is-active')) items[0].classList.add('is-active');

    items.forEach(function (it) {
      var a = it.querySelector('.drv__link');
      if (!a) return;
      var wasOpen = null;
      it.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(it); });
      a.addEventListener('pointerdown', function () { wasOpen = it.classList.contains('is-active'); });
      a.addEventListener('focus', function () {
        var kb = true;
        try { kb = a.matches(':focus-visible'); } catch (err) { kb = wasOpen === null; }
        if (kb) open(it);
      });
      a.addEventListener('click', function (e) {
        var was = wasOpen === null ? it.classList.contains('is-active') : wasOpen;
        wasOpen = null;
        if (!was) { e.preventDefault(); open(it); }
      });
    });
  }

  (window.BB_PAGES = window.BB_PAGES || []).push(Drives);
})();
