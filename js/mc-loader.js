/* Sandpoint Private Wealth — Monte Carlo Intro Load Screen
   Success-only gold fan; logo fades in while the lines are still drawing.
   The animation is held paused until the page has finished loading (max ~1.2s),
   then plays as one smooth arc and comes to rest at about 4s.
   It then WAITS: the site opens only when the visitor taps, clicks or presses a key
   (at any time, including during the animation).
   First visit per session (sessionStorage key spw_mc_loader_v1),
   ?replay-loader=1 forces a replay, skipped under prefers-reduced-motion: reduce.
   Illustration only. */
(function () {
  "use strict";
  var el = document.getElementById("spw-loader");
  if (!el) return;

  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var forceReplay = params.get("replay-loader") === "1";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var seen = false;
  try { seen = sessionStorage.getItem("spw_mc_loader_v1") === "1"; } catch (e) {}

  function unlock() {
    root.classList.remove("spw-lock");
    root.classList.remove("spw-boot");
  }

  if (reduced || (!forceReplay && seen)) {
    el.classList.add("is-gone");
    el.setAttribute("aria-hidden", "true");
    unlock();
    return;
  }

  // Lock page scroll behind the loader while it is showing
  root.classList.add("spw-lock");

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
    var glow = "";
    for (var i = 0; i < 18; i++) {
      var spread = (i / 17) * 180 - 14;
      var y0 = 212;
      var y1 = y0 - spread * 0.24 + (rand() - 0.5) * 24;
      var y2 = y0 - spread * 0.62 + (rand() - 0.5) * 32;
      var y3 = Math.max(24, Math.min(220, y0 - spread + (rand() - 0.5) * 20));
      var d = "M 42 " + y0 + " C 225 " + y1.toFixed(1) + ", 485 " + y2.toFixed(1) + ", 758 " + y3.toFixed(1);
      var op = i === 9 ? "0.98" : (0.30 + rand() * 0.46).toFixed(2);
      var sw = i === 9 ? "2.8" : (1.2 + rand() * 0.95).toFixed(2);
      var delay = Math.round(200 + i * 22); // gentle stagger, all lines drawn by ~3.5s
      var col = i % 3 === 0 ? "#EED28B" : "#CFA957";
      if (i === 9) {
        // Cheap glow: a faint, wider copy of the highlighted line underneath it (no SVG filter)
        glow = '<path class="mc-gpath mc-glowpath" d="' + d + '" stroke="#EED28B" stroke-width="9" stroke-opacity="0.16" style="animation-delay:' + delay + 'ms"/>';
      }
      goldPaths.push(
        '<path class="mc-gpath" d="' + d + '" stroke="' + col + '" stroke-width="' + sw +
        '" stroke-opacity="' + op + '" style="animation-delay:' + delay + 'ms"/>'
      );
    }

    stage.innerHTML =
      '<svg class="mc-svg" viewBox="0 0 800 370" aria-hidden="true">' +
      '<line x1="42" y1="354" x2="758" y2="354" stroke="rgba(218,228,238,0.28)" stroke-width="1"/>' +
      '<circle cx="42" cy="212" r="5" fill="#EED28B"/>' +
      glow + goldPaths.join("") +
      '</svg>';
  }


  // ---------------- Sand (SAND-point): fine gold grains on one canvas ----------------
  // Grains drift softly on one gentle diagonal breeze while the plan lines draw, then ease
  // down and settle into a low, soft dune along the bottom as the logo arrives.
  // Fully deterministic (seeded), driven by the loader animation clock so it can be
  // stepped frame by frame for video capture via window.__spwLoaderSetTime(ms).
  var sand = null;
  (function initSand() {
    var canvas = document.createElement("canvas");
    canvas.className = "spw-sand";
    canvas.setAttribute("aria-hidden", "true");
    el.insertBefore(canvas, el.firstChild);
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var W = 0, H = 0, dpr = 1;
    var small = Math.min(window.innerWidth, window.innerHeight) < 600 || window.innerWidth < 700;
    var COUNT = small ? 170 : 340;
    var rnd = mulberry32(7331);
    var grains = [];
    for (var i = 0; i < COUNT; i++) {
      grains.push({
        x0: rnd(),               // start position (fraction of viewport)
        y0: rnd(),
        depth: 0.35 + rnd() * 0.65, // nearer grains are bigger, brighter, faster
        size: 0,                 // set on resize
        tone: rnd(),
        alpha: 0.22 + rnd() * 0.5,
        phase: rnd() * Math.PI * 2,
        tw: 0.6 + rnd() * 1.2,   // shimmer speed
        u: rnd(),                // position along the dune
        v: Math.pow(rnd(), 1.7), // depth into the dune (0 = crest)
        jx: (rnd() - 0.5),
        settleLag: rnd() * 0.25
      });
    }

    // Pre-rendered static grain texture (drawn once, tiled)
    var noise = document.createElement("canvas");
    noise.width = 160; noise.height = 160;
    var nctx = noise.getContext("2d");
    var nr = mulberry32(99);
    for (var n = 0; n < 900; n++) {
      var g = nr();
      nctx.fillStyle = g > 0.5 ? "rgba(238,210,139," + (0.025 + nr() * 0.035).toFixed(3) + ")" : "rgba(255,255,255," + (0.012 + nr() * 0.02).toFixed(3) + ")";
      nctx.fillRect(Math.floor(nr() * 160), Math.floor(nr() * 160), 1, 1);
    }
    var noisePattern = ctx.createPattern(noise, "repeat");

    function resize() {
      var r = el.getBoundingClientRect();
      // Use layout size (unaffected by the sitewide zoom) for the bitmap
      var nextW = el.offsetWidth || Math.round(r.width);
      var nextH = el.offsetHeight || Math.round(r.height);
      dpr = 1; // 1x bitmap keeps compositing cheap on phones; the tiny grains stay soft
      var nextBW = Math.round(nextW * dpr);
      var nextBH = Math.round(nextH * dpr);
      // WebKit can run this deferred script before the stylesheet (and the sitewide
      // zoom) is applied, so the first measurement can be the unstyled size.
      // Skip a no-op rewrite: assigning canvas.width clears the bitmap.
      if (nextW === W && nextH === H && canvas.width === nextBW && canvas.height === nextBH) return false;
      W = nextW;
      H = nextH;
      canvas.width = nextBW;
      canvas.height = nextBH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var k = 0; k < grains.length; k++) {
        var s = (small ? 0.8 : 0.9) + grains[k].depth * (small ? 1.0 : 1.3);
        grains[k].size = Math.min(2.2, s);
      }
      return true;
    }
    function syncSize() {
      if (!resize()) return;
      if (sand) sand.redraw();
      else draw(0);
    }
    resize();
    window.addEventListener("resize", syncSize);
    // Catch the layout change when CSS arrives after this script, which does not
    // always fire a window resize (seen in WebKit / iPhone Safari).
    if (window.ResizeObserver) {
      try { new ResizeObserver(syncSize).observe(el); } catch (e) {}
    }
    window.addEventListener("load", syncSize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncSize).catch(function () {});
    requestAnimationFrame(function () { syncSize(); requestAnimationFrame(syncSize); });

    function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
    function duneY(x) {
      // low, soft dune silhouette: two gentle humps, highest near the left-of-centre
      var u = x / W;
      var base = H - Math.max(8, H * 0.012);
      var h = Math.max(16, H * 0.04);
      return base - h * (0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.05)) + 0.35 * Math.sin(Math.PI * 2 * u + 0.9) * 0.5 + 0.25);
    }

    function draw(t) {
      var ts = t / 1000;
      ctx.clearRect(0, 0, W, H);
      // static grain texture on the navy
      if (noisePattern) { ctx.globalAlpha = 1; ctx.fillStyle = noisePattern; ctx.fillRect(0, 0, W, H); }

      var settleStart = 2.6, settleEnd = 4.0;
      var duneIn = ease((ts - 2.9) / 1.1);

      // soft dune glow + silhouette
      if (duneIn > 0) {
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (var x = 0; x <= W; x += 8) ctx.lineTo(x, duneY(x));
        ctx.lineTo(W, H);
        ctx.closePath();
        var grd = ctx.createLinearGradient(0, H - Math.max(70, H * 0.14), 0, H);
        grd.addColorStop(0, "rgba(207,169,87,0)");
        grd.addColorStop(0.55, "rgba(207,169,87," + (0.07 * duneIn).toFixed(3) + ")");
        grd.addColorStop(1, "rgba(238,210,139," + (0.15 * duneIn).toFixed(3) + ")");
        ctx.fillStyle = grd;
        ctx.fill();
      }

      var fadeIn = ease(ts / 0.6);
      var breezeX = (small ? 16 : 26);  // px per second, gentle diagonal breeze
      var breezeY = (small ? 5 : 8);
      for (var i = 0; i < grains.length; i++) {
        var p = grains[i];
        // drifting position (wrapped around the viewport)
        var dx = (p.x0 * W + breezeX * p.depth * ts) % (W + 20);
        var dy = (p.y0 * H + breezeY * p.depth * ts + Math.sin(ts * 0.8 + p.phase) * 3) % (H + 20);
        dx -= 10; dy -= 10;

        var s = ease((ts - settleStart - p.settleLag) / (settleEnd - settleStart - p.settleLag));
        var tx = p.u * W + p.jx * 6;
        var crest = duneY(tx);
        var ty = crest + p.v * (H - crest) * 0.9 + 1;
        // settle along a soft downward curve
        var x = dx + (tx - dx) * s;
        var y = dy + (ty - dy) * s + Math.sin(s * Math.PI) * 10 * p.depth;

        var shimmer = 0.78 + 0.22 * Math.sin(ts * p.tw * 2.2 + p.phase);
        var a = p.alpha * shimmer * fadeIn;
        // settled grains are a touch brighter on the crest, catching the light
        if (s > 0) a = a * (1 - 0.25 * s) + (0.18 + 0.32 * (1 - p.v)) * s * shimmer;
        // keep the prompt and "Illustration only" area clean: fade grains in the bottom text band
        // keep the "Tap to enter" prompt and "Illustration only" fully legible: settled grains
        // fade out smoothly across the text band at the bottom
        var bandTop = H - (small ? 124 : 112);
        var bandBottom = H - (small ? 12 : 10);
        if (y > bandTop && y < bandBottom) {
          var inTextZone = Math.abs(x - W / 2) < (small ? W * 0.46 : 250) || x < 190;
          if (inTextZone) {
            var edge = Math.min(1, (y - bandTop) / 18) * Math.min(1, (bandBottom - y) / 10);
            a *= 1 - 0.94 * Math.max(0, edge);
          }
        }
        if (a <= 0.01) continue;
        ctx.globalAlpha = Math.min(0.9, a);
        ctx.fillStyle = p.tone > 0.45 ? "#EED28B" : "#CFA957";
        var sz = p.size;
        ctx.fillRect(x, y, sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    var raf = 0, t0 = null, stopped = false, manual = false, lastT = 0;
    var SETTLE_MS = 4100;
    function clock() {
      // follow the CSS animation clock so sand and lines stay in step.
      // Finished animations drop out of getAnimations(), so remember the start
      // time and fall back to elapsed time once they are gone.
      if (t0 == null) {
        // look up the animation start once, then just use elapsed time
        var anims = el.getAnimations ? el.getAnimations({ subtree: true }) : [];
        for (var i = 0; i < anims.length; i++) {
          if (anims[i].animationName === "mcStageIn" && anims[i].startTime != null) { t0 = anims[i].startTime; break; }
        }
      }
      if (t0 != null) return performance.now() - t0;
      return 0;
    }
    function loop() {
      raf = 0;
      if (stopped || manual) return;
      var t = clock();
      if (t == null) t = 0;
      lastT = t;
      draw(t);
      if (t >= SETTLE_MS) { draw(SETTLE_MS + 100); stopped = true; return; } // final static frame, loop ends
      raf = requestAnimationFrame(loop);
    }
    sand = {
      start: function () { if (!raf && !stopped && !manual) raf = requestAnimationFrame(loop); },
      redraw: function () { draw(manual ? lastT : (stopped ? SETTLE_MS + 100 : lastT)); },
      stop: function () { stopped = true; if (raf) cancelAnimationFrame(raf); raf = 0; },
      setTime: function (ms) {
        manual = true;
        if (raf) cancelAnimationFrame(raf); raf = 0;
        lastT = ms;
        draw(ms);
      }
    };
    draw(0);
  })();
  window.__spwLoaderSetTime = function (ms) { if (sand) sand.setTime(ms); };

  // Prompt wording: touch devices vs. mouse/keyboard
  var prompt = el.querySelector(".spw-l-skip");
  var coarse = window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  var touch = coarse || ("ontouchstart" in window && navigator.maxTouchPoints > 0);
  if (prompt) prompt.textContent = touch ? "Tap anywhere to enter" : "Click or press any key to enter";

  // Make the loader focusable so keyboard users land on it
  el.setAttribute("tabindex", "-1");
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }

  // Hold every loader animation paused until the page has loaded, then start cleanly
  var running = false;
  function run() {
    if (running || dismissed) return;
    running = true;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!dismissed) { el.classList.add("is-run"); if (sand) sand.start(); }
      });
    });
  }
  if (document.readyState === "complete") {
    run();
  } else {
    window.addEventListener("load", run, { once: true });
    var left = Math.max(0, 1200 - performance.now());
    setTimeout(run, left);
  }

  var dismissed = false;
  var swallowUntil = 0;

  function swallow(e) {
    if (performance.now() < swallowUntil) {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }
  }
  // Catch the click/tap that follows the dismissing press so it never reaches a link underneath
  ["click", "touchend", "pointerup", "mouseup", "auxclick"].forEach(function (t) {
    window.addEventListener(t, swallow, { capture: true, passive: false });
  });

  function focusPage() {
    var target = document.getElementById("main") || document.body;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) {} }
  }

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    if (sand) sand.stop();
    swallowUntil = performance.now() + 900;
    try { sessionStorage.setItem("spw_mc_loader_v1", "1"); } catch (e) {}
    el.classList.add("is-leaving");
    el.setAttribute("aria-hidden", "true");
    el.removeAttribute("aria-modal");
    setTimeout(function () {
      el.classList.add("is-gone");
      unlock();
      focusPage();
    }, 680);
  }

  function onPress(e) {
    if (e.type === "keydown") {
      // Ignore lone modifier keys; every other key (including Enter and Space) enters
      if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta" || e.key === "Tab") return;
      if (e.key === " " || e.key === "Spacebar" || e.key === "Enter") e.preventDefault();
    } else if (e.cancelable && e.type !== "touchstart") {
      e.preventDefault();
    }
    dismiss();
  }
  el.addEventListener("pointerdown", onPress, { passive: false });
  el.addEventListener("touchstart", onPress, { passive: true });
  el.addEventListener("mousedown", onPress, { passive: false });
  el.addEventListener("click", function (e) { e.preventDefault(); dismiss(); });
  window.addEventListener("keydown", onPress, { passive: false });
})();
