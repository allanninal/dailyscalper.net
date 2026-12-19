/* /tools/ catalogue filters. The cards are in the HTML (they work with JavaScript off); this only shows, hides and
   sorts them. OR inside a group, AND across groups; a price band implies paid. State lives in the URL. */
(function () {
  var form = document.getElementById('cat-form');
  if (!form) return;
  var cards = Array.prototype.slice.call(document.querySelectorAll('#catalog article.product'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('#catalog .cat-group'));
  var count = document.getElementById('cat-count');
  var empty = document.getElementById('cat-empty');
  var toggle = form.querySelector('.cat-toggle');
  var panel = document.getElementById('cat-panel');
  var MULTI = ['platform', 'kind', 'band', 'type'];
  cards.forEach(function (c, i) {
    c.dataset.order = i;
    c.dataset.text = (c.dataset.name + ' ' + c.dataset.types + ' ' + c.textContent).toLowerCase();
  });

  function checked(name) {
    return Array.prototype.slice
      .call(form.querySelectorAll('input[name="' + name + '"]:checked'))
      .map(function (i) { return i.value; });
  }
  function state() {
    var s = { q: form.q.value.trim().toLowerCase(), price: (checked('price')[0] || ''), sort: form.sort.value };
    MULTI.forEach(function (n) { s[n] = checked(n); });
    return s;
  }
  function inBand(p, b) {
    return (b === 'lt40' && p > 0 && p < 40) || (b === '40-59' && p >= 40 && p < 60) || (b === '60plus' && p >= 60);
  }
  function match(c, s) {
    var price = Number(c.dataset.price);
    var types = c.dataset.types ? c.dataset.types.split('|') : [];
    if (s.platform.length && s.platform.indexOf(c.dataset.platform) < 0) return false;
    if (s.kind.length && s.kind.indexOf(c.dataset.kind) < 0) return false;
    if (s.price === 'free' && price !== 0) return false;
    if ((s.price === 'paid' || s.band.length) && price === 0) return false;
    if (s.band.length && !s.band.some(function (b) { return inBand(price, b); })) return false;
    if (s.type.length && !s.type.some(function (t) { return types.indexOf(t) >= 0; })) return false;
    if (s.q && s.q.split(/\s+/).some(function (w) { return c.dataset.text.indexOf(w) < 0; })) return false;
    return true;
  }
  function key(c, sort) {
    if (sort === 'new') return -Number(c.dataset.seq);
    if (sort === 'price-asc') return Number(c.dataset.price);
    if (sort === 'price-desc') return -Number(c.dataset.price);
    return Number(c.dataset.order);
  }
  function active(s) {
    return !!(s.q || s.price || s.sort || MULTI.some(function (n) { return s[n].length; }));
  }
  function writeUrl(s) {
    var p = new URLSearchParams();
    if (s.q) p.set('q', form.q.value.trim());
    MULTI.forEach(function (n) { if (s[n].length) p.set(n, s[n].join(',')); });
    if (s.price) p.set('price', s.price);
    if (s.sort) p.set('sort', s.sort);
    var qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + (qs ? '#catalog' : location.hash));
  }
  function apply(skipUrl) {
    var s = state();
    var shown = 0;
    cards.forEach(function (c) {
      var ok = match(c, s);
      c.hidden = !ok;
      if (ok) shown++;
    });
    groups.forEach(function (g) {
      var grid = g.querySelector('.product-grid');
      var list = Array.prototype.slice.call(grid.children);
      list.sort(function (a, b) {
        if (s.sort === 'az') return a.dataset.name.localeCompare(b.dataset.name);
        return key(a, s.sort) - key(b, s.sort) || Number(a.dataset.order) - Number(b.dataset.order);
      });
      list.forEach(function (c) { grid.appendChild(c); });
      g.hidden = !list.some(function (c) { return !c.hidden; });
    });
    count.textContent = active(s) ? 'Showing ' + shown + ' of ' + cards.length + ' products' : cards.length + ' products';
    empty.hidden = shown > 0;
    if (!skipUrl) writeUrl(s);
  }
  function readUrl() {
    var p = new URLSearchParams(location.search);
    form.q.value = p.get('q') || '';
    MULTI.forEach(function (n) {
      var v = (p.get(n) || '').toLowerCase().split(',');
      form.querySelectorAll('input[name="' + n + '"]').forEach(function (i) { i.checked = v.indexOf(i.value) >= 0; });
    });
    var price = p.get('price') || '';
    form.querySelectorAll('input[name="price"]').forEach(function (i) { i.checked = i.value === price; });
    form.sort.value = p.get('sort') || '';
    if (!form.sort.value) form.sort.value = '';
  }

  form.hidden = false;
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('change', function () { apply(); });
  form.q.addEventListener('input', function () { apply(); });
  document.getElementById('cat-reset').addEventListener('click', function () {
    form.reset();
    apply();
  });
  empty.querySelector('a').addEventListener('click', function (e) {
    e.preventDefault();
    form.reset();
    apply();
  });
  toggle.addEventListener('click', function () {
    var open = panel.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  readUrl();
  apply(true);
})();
