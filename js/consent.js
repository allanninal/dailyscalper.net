/* Cookie banner (7 Dec 2026). The head sets Google Consent Mode defaults: denied in the EEA, UK and Switzerland,
   granted elsewhere. This banner records the visitor's own choice in localStorage ('cookie_consent' = granted|denied)
   and updates Consent Mode at once. Shown until a choice is made; "Cookie choices" in the footer reopens it. */
(function () {
  'use strict';
  var KEY = 'cookie_consent';
  var ALLOW = { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' };
  var DENY = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' };
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', v === 'granted' ? ALLOW : DENY);
  }
  function show() {
    if (document.getElementById('cookie-banner')) return;
    var box = document.createElement('div');
    box.id = 'cookie-banner';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookie choices');
    box.innerHTML =
      '<p>This site uses cookies for Google Analytics (visit counts) and Google AdSense (ads). ' +
      '<a href="/privacy/">Privacy</a></p>' +
      '<div class="cookie-banner__btns"><button type="button" class="btn btn--primary" data-v="granted">Accept</button>' +
      '<button type="button" class="btn btn--ghost" data-v="denied">Decline</button></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]');
      if (!b) return;
      save(b.getAttribute('data-v'));
      box.remove();
    });
    document.body.appendChild(box);
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookie-choices]')) show();
  });
  if (!stored()) show();
})();
