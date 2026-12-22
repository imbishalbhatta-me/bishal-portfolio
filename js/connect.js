/* Homepage, Let's Connect: adds a copy button to the email row and an arrow to
   the LinkedIn row. The rows themselves come from js/main.js (ContactList). */
(function () {
  'use strict';
  var COPY = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V7A2.5 2.5 0 0 0 13 4.5H7A2.5 2.5 0 0 0 4.5 7v6A2.5 2.5 0 0 0 7 15.5h1.5"/></g></svg>';
  var DONE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5.5 12.5 4.2 4.2 8.8-9.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function legacyCopy(text) {
    var t = document.createElement('textarea'), ok = false;
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(t); t.select();
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
    return ok ? Promise.resolve() : Promise.reject();
  }
  function copy(text) {
    return navigator.clipboard && window.isSecureContext
      ? navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); }) : legacyCopy(text);
  }

  function Connect() {
    var list = document.querySelector('.connect #contact-list');
    if (!list || list.querySelector('.connect__copy, .connect__go')) return;
    Array.prototype.forEach.call(list.querySelectorAll('a.contact-item'), function (a) {
      var href = a.getAttribute('href') || '';
      if (!/^mailto:/i.test(href)) {
        a.insertAdjacentHTML('afterend', '<span class="connect__go" aria-hidden="true"><svg><use href="#i-arrow-ur"/></svg></span>');
        return;
      }
      var b = document.createElement('button'), timer;
      function face(done, label) {
        b.innerHTML = (done ? DONE : COPY) + '<span aria-hidden="true">' + label + '</span>';
        b.classList.toggle('is-done', done);
        b.setAttribute('aria-label', done ? 'Email address copied' : 'Copy email address');
      }
      b.type = 'button'; b.className = 'connect__copy'; b.setAttribute('aria-live', 'polite');
      face(false, 'Copy');
      b.addEventListener('click', function () {
        copy(href.slice(7)).then(function () { face(true, 'Copied'); }, function () {
          /* Copying is blocked: select the address so it can be copied by hand */
          var r = document.createRange(); r.selectNodeContents(a.querySelector('.contact-item__value'));
          var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        });
        clearTimeout(timer);
        timer = setTimeout(function () { face(false, 'Copy'); }, 2200);
      });
      a.parentNode.appendChild(b);
    });
  }
  (window.BB_PAGES = window.BB_PAGES || []).push(Connect);
})();
