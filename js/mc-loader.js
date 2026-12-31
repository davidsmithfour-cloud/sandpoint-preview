/* Sandpoint Private Wealth — Monte Carlo Intro Load Screen (5.4s total, Palette 2)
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
      var delay = Math.round(i * 42); // gentle staggered start across 0..714ms, all drawing smoothly over 3.8s
      var col = i % 3 === 0 ? "#EED28B" : "#CFA957";
      goldPaths.push(
        '<path class="mc-gpath" d="' + d + '" stroke="' + col + '" stroke-width="' + sw +
        '" stroke-opacity="' + op + '" style="animation-delay:' + delay + 'ms"/>'
      );
    }

    // 4 clearly visible downside paths + larger GREEN X marks (34px diameter, thick 3.2px strokes, #74B060)
    var downsides = [
      { d: "M 42 212 C 125 234, 180 278, 250 344", x: 206, y: 288, label: "Sequence risk", lx: 206, ly: 326, delay: 3420 },
      { d: "M 42 212 C 190 230, 300 274, 424 346", x: 372, y: 298, label: "Tax surprises", lx: 372, ly: 336, delay: 3640 },
      { d: "M 42 212 C 240 224, 415 268, 584 346", x: 538, y: 300, label: "Healthcare shock", lx: 538, ly: 338, delay: 3860 },
      { d: "M 42 212 C 292 218, 520 258, 740 346", x: 700, y: 304, label: "Running short", lx: 700, ly: 342, delay: 4080 }
    ];

    var downSvg = downsides.map(function (ds) {
      return (
        '<path class="mc-dpath" d="' + ds.d + '" stroke="rgba(218,228,238,0.68)" stroke-width="2.1" ' +
        'style="animation-delay:180ms, ' + (ds.delay + 180) + 'ms"/>' +
        '<g class="mc-xgroup">' +
        '<circle cx="' + ds.x + '" cy="' + ds.y + '" r="17" fill="#16222E" stroke="#74B060" stroke-width="2.2" class="mc-xbg" style="animation-delay:' + ds.delay + 'ms"/>' +
        '<path class="mc-xstroke" d="M ' + (ds.x - 8) + ' ' + (ds.y - 8) + ' L ' + (ds.x + 8) + ' ' + (ds.y + 8) + '" stroke="#7CC067" stroke-width="3.2" stroke-linecap="round" style="animation-delay:' + (ds.delay + 50) + 'ms"/>' +
        '<path class="mc-xstroke" d="M ' + (ds.x + 8) + ' ' + (ds.y - 8) + ' L ' + (ds.x - 8) + ' ' + (ds.y + 8) + '" stroke="#7CC067" stroke-width="3.2" stroke-linecap="round" style="animation-delay:' + (ds.delay + 130) + 'ms"/>' +
        '<text class="mc-xlabel" x="' + ds.lx + '" y="' + ds.ly + '" text-anchor="middle" fill="#EDF2F7" style="animation-delay:' + (ds.delay + 90) + 'ms">' + ds.label + '</text>' +
        '</g>'
      );
    }).join("");

    stage.innerHTML =
      '<svg class="mc-svg" viewBox="0 0 800 370" aria-hidden="true">' +
      '<defs><filter id="mc-glow-live" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feGaussianBlur stdDeviation="2.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      '</filter></defs>' +
      '<line x1="42" y1="354" x2="758" y2="354" stroke="rgba(218,228,238,0.28)" stroke-width="1"/>' +
      '<circle cx="42" cy="212" r="5" fill="#EED28B"/>' +
      '<g filter="url(#mc-glow-live)">' + goldPaths.join("") + '</g>' +
      downSvg +
      '</svg>' +
      '<div class="mc-mob-labels" aria-hidden="true">' +
      downsides.map(function (ds) {
        return '<span class="mc-mob-chip" style="animation-delay:' + (ds.delay + 80) + 'ms"><span class="mc-mob-x">&times;</span>' + ds.label + '</span>';
      }).join("") +
      '</div>';
  }

  var dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    try { sessionStorage.setItem("spw_mc_loader_v1", "1"); } catch (e) {}
    el.classList.add("is-leaving");
    el.setAttribute("aria-hidden", "true");
    setTimeout(function () { el.classList.add("is-gone"); }, 380);
  }

  // Total 5.4s: 0-3.8s gold fan draws, 3.4-4.5s green X's & labels, 4.55-5.05s wordmark, 5.05-5.4s curtain lift
  var timer = setTimeout(dismiss, 5040);
  function skipNow() { clearTimeout(timer); dismiss(); }
  el.addEventListener("click", skipNow, { once: true });
  el.addEventListener("touchstart", skipNow, { once: true, passive: true });
  window.addEventListener("keydown", skipNow, { once: true });
})();
