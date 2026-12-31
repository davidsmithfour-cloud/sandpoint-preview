/* Sandpoint Private Wealth — Monte Carlo Intro Load Screen (5.4s total, Palette 2, success-only with logo fading in during the simulation)
   First visit per session (sessionStorage), skippable at any time (click/tap/key),
   skipped automatically under prefers-reduced-motion: reduce. Illustration only. */
(function () {
  "use strict";
  var el = document.getElementById("spw-loader");
  if (!el) return;

  var params = new URLSearchParams(location.search);
  var forceReplay = params.get("replay-loader") === "1";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduced || (!forceReplay && sessionStorage.getItem("spw_mc_loader_v1") === "1")) {
    el.classList.add("is-gone");
    el.setAttribute("aria-hidden", "true");
    return;
  }

  // Deterministic seeded PRNG so the golden fan looks identical on every visit
  function mulberry32(seed) {
    var a = seed;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var stage = el.querySelector(".mc-stage");
  if (stage && !stage.querySelector("svg")) {
    var rand = mulberry32(20261230);
    var goldPaths = [];
    for (var i = 0; i < 18; i++) {
      var spread = (i / 17) * 180 - 14;
      var y0 = 212;
      var y1 = y0 - spread * 0.24 + (rand() - 0.5) * 24;
      var y2 = y0 - spread * 0.62 + (rand() - 0.5) * 32;
      var y3 = Math.max(24, Math.min(220, y0 - spread + (rand() - 0.5) * 20));
      var d = "M 42 " + y0 + " C 225 " + y1.toFixed(1) + ", 485 " + y2.toFixed(1) + ", 758 " + y3.toFixed(1);
      var op = i === 9 ? "0.98" : (0.30 + rand() * 0.46).toFixed(2);
      var sw = i === 9 ? "2.8" : (1.2 + rand() * 0.95).toFixed(2);
      var delay = Math.round(200 + i * 22); // gentle staggered start across 0..714ms, all drawing smoothly over 3.8s
      var col = i % 3 === 0 ? "#EED28B" : "#CFA957";
      goldPaths.push(
        '<path class="mc-gpath" d="' + d + '" stroke="' + col + '" stroke-width="' + sw +
        '" stroke-opacity="' + op + '" style="animation-delay:' + delay + 'ms"/>'
      );
    }

    stage.innerHTML =
      '<svg class="mc-svg" viewBox="0 0 800 370" aria-hidden="true">' +
      '<defs><filter id="mc-glow-live" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feGaussianBlur stdDeviation="2.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      '</filter></defs>' +
      '<line x1="42" y1="354" x2="758" y2="354" stroke="rgba(218,228,238,0.28)" stroke-width="1"/>' +
      '<circle cx="42" cy="212" r="5" fill="#EED28B"/>' +
      '<g filter="url(#mc-glow-live)">' + goldPaths.join("") + '</g>' +
      '</svg>';
  }

  var dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    try { sessionStorage.setItem("spw_mc_loader_v1", "1"); } catch (e) {}
    el.classList.add("is-leaving");
    el.setAttribute("aria-hidden", "true");
    setTimeout(function () { el.classList.add("is-gone"); }, 720);
  }

  // Total 5.4s: 0-4.5s gold fan (successful plan) draws; logo fades in from 1.5s while it draws; 4.55s fan clears; 5.05-5.4s curtain lift
  var timer = setTimeout(dismiss, 4600);
  function skipNow() { clearTimeout(timer); dismiss(); }
  el.addEventListener("click", skipNow, { once: true });
  el.addEventListener("touchstart", skipNow, { once: true, passive: true });
  window.addEventListener("keydown", skipNow, { once: true });
})();
