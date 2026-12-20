// Mobile homepage tabs: "Start a conversation" | "What we plan" | "How it works".
// Without JavaScript every panel stays visible, stacked.
(function () {
  var list = document.querySelector('.m-tabs');
  if (!list) return;
  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;
  document.documentElement.classList.add('m-tabs-js');
  function panelFor(tab) { return document.getElementById(tab.getAttribute('aria-controls')); }
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      var p = panelFor(t);
      if (p) p.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t, false); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') n = tabs[0];
      if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });
  select(tabs.filter(function (t) { return t.classList.contains('is-active'); })[0] || tabs[0], false);

  // Keep the active quick-nav link in view on narrow phones.
  var q = document.querySelector('.quick-nav a[aria-current="page"]');
  if (q && window.matchMedia('(max-width: 61.99rem)').matches) {
    var ul = q.closest('ul');
    var left = q.offsetLeft - 16;
    if (ul && left > ul.clientWidth - q.offsetWidth - 32) ul.scrollLeft = left - 40;
  }
})();
