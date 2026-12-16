/* Free course pages (16 Dec 2026). No account and nothing sent anywhere: progress is a list of lesson numbers in
   localStorage ('course_done') plus the last lesson opened ('course_last').
   - .player: a facade. The youtube-nocookie iframe loads only when the visitor presses play (or a chapter).
   - Lessons not out yet (data-release in the future) show their time in the visitor's own zone and a countdown,
     and switch to a playable state by themselves when the time comes.
   - GA4 events (if analytics is allowed): course_play, course_chapter, course_complete. */
(function () {
  'use strict';
  var KEY = 'course_done', LAST = 'course_last', TOTAL = 28;
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function ev(name, p) { try { if (window.gtag) window.gtag('event', name, p || {}); } catch (e) {} }
  var done = load();
  var isDone = function (n) { return done.indexOf(n) !== -1; };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- release times in the visitor's zone, countdowns, soon → out */
  var fmt = function (t, timeOnly) {
    var d = new Date(t);
    return timeOnly ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
      : d.toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  };
  $$('[data-local-time]').forEach(function (el) { el.textContent = fmt(el.getAttribute('data-local-time'), el.hasAttribute('data-time-only')); });

  function tick() {
    var now = Date.now();
    $$('[data-release]').forEach(function (el) {
      var t = Date.parse(el.getAttribute('data-release')), out = t <= now;
      if (el.classList.contains('player')) {
        el.classList.toggle('is-soon', !out);
        var b = el.querySelector('.player__btn'); if (b) b.disabled = !out;
      }
      if (el.classList.contains('pill--soon')) {
        if (out) el.remove(); else el.textContent = 'Out ' + fmt(t);
      }
      var li = el.matches('[data-lesson]') ? el : null;
      if (li) li.classList.toggle('is-soon', !out);
    });
    $$('[data-release-label]').forEach(function (el) {
      var t = Date.parse(el.getAttribute('data-release-label'));
      el.textContent = t <= now ? 'Out now' : 'Out ' + fmt(t);
    });
    $$('[data-countdown]').forEach(function (el) {
      var s = Math.max(0, Math.round((Date.parse(el.getAttribute('data-countdown')) - now) / 1000));
      var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
      el.textContent = s ? 'in ' + (d ? d + ' d ' : '') + h + ' h ' + m + ' min' : '';
    });
  }
  tick(); setInterval(tick, 30000);

  /* ---- player facade */
  function play(box, start) {
    if (box.classList.contains('is-soon')) return null;
    var id = box.getAttribute('data-yt');
    var f = box.querySelector('iframe');
    var src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
      '?autoplay=1&playsinline=1&rel=0&modestbranding=1&cc_load_policy=0' + (start ? '&start=' + start : '');
    if (!f) {
      f = document.createElement('iframe');
      f.title = (box.querySelector('.player__btn') || {}).getAttribute ? box.querySelector('.player__btn').getAttribute('aria-label') : 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      var btn = box.querySelector('.player__btn');
      if (btn) btn.hidden = true;
      box.insertBefore(f, box.firstChild);
    }
    f.src = src;
    return f;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.player__btn');
    if (b) { var box = b.closest('.player'); if (play(box)) ev('course_play', { video_id: box.getAttribute('data-yt') }); return; }
    var c = e.target.closest && e.target.closest('.chap');
    if (c) {
      var p = document.querySelector('.course-main .player');
      if (p && play(p, c.getAttribute('data-t'))) {
        ev('course_chapter', { video_id: p.getAttribute('data-yt'), t: c.getAttribute('data-t') });
        p.scrollIntoView({ block: 'center' });
      }
    }
  });

  /* ---- progress */
  function paint() {
    $$('[data-lesson]').forEach(function (el) { el.classList.toggle('is-done', isDone(+el.getAttribute('data-lesson'))); });
    $$('[data-progress]').forEach(function (el) {
      el.hidden = !done.length && el.classList.contains('progress--hero');
      el.querySelector('.progress__bar span').style.width = (done.length / TOTAL * 100) + '%';
      el.querySelector('.progress__text').textContent = done.length + ' of ' + TOTAL + ' done';
    });
    $$('[data-week-done]').forEach(function (el) {
      var w = +el.getAttribute('data-week-done'), k = 0;
      for (var n = (w - 1) * 7 + 1; n <= w * 7; n++) if (isDone(n)) k++;
      el.textContent = k ? '· ' + k + '/7 done' : '';
    });
    $$('[data-done]').forEach(function (b) {
      var on = isDone(+b.getAttribute('data-done'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.querySelector('.lesson-done__label').textContent = on ? 'Completed' : 'Mark lesson complete';
      var m = document.querySelector('.course-meta__done'); if (m) m.hidden = !on;
    });
    // Resume button on the landing page: the first lesson not done, else the last one opened.
    var r = document.querySelector('[data-resume]');
    if (r && done.length) {
      var last = +(localStorage.getItem(LAST) || 0), nextN = 0;
      for (var i = 1; i <= TOTAL; i++) if (!isDone(i)) { nextN = i; break; }
      var target = nextN || last || 1;
      var link = document.querySelector('[data-lesson="' + target + '"] a');
      if (link) { r.href = link.getAttribute('href'); r.textContent = nextN ? 'Continue: lesson ' + target : 'Review the course'; }
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-done]');
    if (!b) return;
    var n = +b.getAttribute('data-done');
    if (isDone(n)) done = done.filter(function (x) { return x !== n; });
    else { done.push(n); ev('course_complete', { lesson: n }); }
    save(done); paint();
  });
  var here = document.querySelector('[data-course-lesson]');
  if (here) try { localStorage.setItem(LAST, here.getAttribute('data-course-lesson')); } catch (e) {}
  paint();

  // Keep the current lesson visible in the sidebar outline.
  var cur = document.querySelector('.course-side .is-current');
  if (cur && window.matchMedia('(min-width: 1000px)').matches) {
    var side = document.querySelector('.course-side');
    side.scrollTop = cur.offsetTop - side.clientHeight / 3;
  }
})();
