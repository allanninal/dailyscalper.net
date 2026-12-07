/* Click-to-play YouTube Shorts (7 Dec 2026 light redesign). Each .short__btn is a poster linking to the Short; a tap
   swaps in the youtube-nocookie player, so no YouTube code loads until the visitor asks for it. One player at a time:
   starting another puts the previous poster back. */
(function () {
  'use strict';
  var live = null;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.short__btn[data-yt]');
    if (!a) return;
    e.preventDefault();
    if (live && live.box !== a.parentNode) { live.box.replaceChild(live.btn, live.frame); live = null; }
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(a.getAttribute('data-yt')) + '?autoplay=1&playsinline=1&rel=0&modestbranding=1';
    f.title = a.getAttribute('aria-label') || 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    var box = a.parentNode;
    box.replaceChild(f, a);
    live = { box: box, btn: a, frame: f };
  });
})();
