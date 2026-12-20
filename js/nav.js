// Mobile navigation toggle (only JavaScript on the site).
(function () {
  document.documentElement.classList.add('js');
  var btn = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!btn || !nav) return;
  var label = btn.querySelector('.nav-toggle-text');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    btn.classList.toggle('is-open', open);
    if (label) label.textContent = open ? 'Close' : 'Menu';
  });
})();
