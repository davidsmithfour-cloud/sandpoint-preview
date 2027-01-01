/* Sandpoint Private Wealth — Monte Carlo Intro Load Screen
   Success-only gold fan; logo fades in while the lines are still drawing.
   Gold sand trickles down and settles into the land shoreline of Elliot Bay,
   Lake Pend Oreille, Idaho (a quiet homage). The bay itself is left as the olive backdrop.
   The animation is held paused until the page has finished loading (max ~1.2s),
   then plays as one smooth arc and comes to rest at about 4s.
   It then WAITS: the site opens only when the visitor taps, clicks or presses a key
   (at any time, including during the animation).
   First visit per session (sessionStorage key spw_mc_loader_v1),
   ?replay-loader=1 forces a replay.
   prefers-reduced-motion: reduce shows the calm settled final state, with no motion.
   Fail-safe: any error, or a missing canvas, still leaves the gold lines, the logo
   and a working tap/click/key gate. A watchdog shows the settled state if the
   animation has not started within ~2.5s.
   Illustration only. */
(function () {
  "use strict";
  var el = document.getElementById("spw-loader");
  if (!el) return;

  var root = document.documentElement;
  var dismissed = false;
  var swallowUntil = 0;
  var sand = null;
  var running = false;
  var startedAt = null;
  var staticMode = false;

  function unlock() {
    root.classList.remove("spw-lock");
    root.classList.remove("spw-boot");
  }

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
    if (sand) { try { sand.stop(); } catch (e) {} }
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
      if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta" || e.key === "Tab") return;
      if (e.key === " " || e.key === "Spacebar" || e.key === "Enter") e.preventDefault();
    } else if (e.cancelable && e.type !== "touchstart") {
      e.preventDefault();
    }
    dismiss();
  }

  // Gate is bound before any drawing work, on the loader itself, so a tap,
  // click or key always enters even if the animation fails.
  function bindGate() {
    el.addEventListener("pointerup", onPress, { passive: false });
    el.addEventListener("touchend", onPress, { passive: false });
    el.addEventListener("pointerdown", onPress, { passive: false });
    el.addEventListener("touchstart", onPress, { passive: true });
    el.addEventListener("mousedown", onPress, { passive: false });
    el.addEventListener("click", function (e) { e.preventDefault(); dismiss(); });
    window.addEventListener("keydown", onPress, { passive: false });
  }
  bindGate();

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

  function buildStage() {
    var stage = el.querySelector(".mc-stage");
    if (stage && !stage.querySelector("svg")) {
      var rand = mulberry32(20261230);
      var COUNT = 92;
      var STEPS = 48;
      var x0 = 42, x1 = 758;
      var y0 = 188;
      var floorY = 346;
      var topY = 18;
      var paths = [];
      var ends = [];

      function gauss() {
        return (rand() + rand() + rand() + rand() - 2) * 1.2;
      }

      // Spread the ending heights so the fan opens wide, including above and below the logo.
      var targets = [];
      for (var i = 0; i < COUNT; i++) {
        var u = (i + 0.5) / COUNT;
        // Slightly denser toward the middle, still a broad fan.
        var shaped = 0.5 + (u - 0.5) * (0.72 + 0.56 * Math.abs(u - 0.5));
        targets.push(topY + 8 + shaped * (floorY - 22 - topY));
      }
      for (var sh = targets.length - 1; sh > 0; sh--) {
        var j = Math.floor(rand() * (sh + 1));
        var tmp = targets[sh]; targets[sh] = targets[j]; targets[j] = tmp;
      }

      for (var n = 0; n < COUNT; n++) {
        var pts = [[x0, y0]];
        var y = y0;
        var target = targets[n];
        for (var s = 1; s <= STEPS; s++) {
          var t = s / STEPS;
          var x = x0 + (x1 - x0) * t;
          var aim = y0 + (target - y0) * Math.pow(t, 0.78);
          var pull = 0.10 + 0.10 * t;
          var jitter = gauss() * (1.6 + 6.8 * Math.sqrt(t));
          y += (aim - y) * pull + jitter;
          var floor = floorY - 8;
          if (y > floor) y = floor - Math.min(6, (y - floor) * 0.4 + 1.2);
          if (y < topY) y = topY + Math.min(6, (topY - y) * 0.4 + 1.2);
          pts.push([x, y]);
        }
        // Ease the last point toward the intended ending so the fan stays open and above the floor.
        var last = pts[pts.length - 1];
        last[1] = last[1] * 0.35 + target * 0.65;
        if (last[1] > floorY - 8) last[1] = floorY - 8;
        if (last[1] < topY) last[1] = topY;
        paths.push(pts);
        ends.push({ i: n, y: last[1] });
      }

      ends.sort(function (a, b) { return a.y - b.y; });
      var medianIndex = ends[Math.floor(ends.length / 2)].i;

      function toD(pts) {
        var d = "M " + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
        for (var k = 1; k < pts.length; k++) {
          d += " L " + pts[k][0].toFixed(1) + " " + pts[k][1].toFixed(1);
        }
        return d;
      }

      var goldPaths = [];
      var medianPath = "";
      for (var p = 0; p < paths.length; p++) {
        var d = toD(paths[p]);
        var median = p === medianIndex;
        var op = median ? "0.98" : (0.38 + rand() * 0.40).toFixed(2);
        var sw = median ? "1.85" : (0.75 + rand() * 0.55).toFixed(2);
        var col = median ? "#EED28B" : (rand() > 0.42 ? "#EED28B" : "#CFA957");
        var delay = Math.round(160 + rand() * 70);
        var markup =
          '<path class="mc-gpath' + (median ? " mc-median" : "") + '" pathLength="1" d="' + d +
          '" stroke="' + col + '" stroke-width="' + sw +
          '" stroke-opacity="' + op + '" style="animation-delay:' + delay + 'ms"/>';
        if (median) medianPath = markup;
        else goldPaths.push(markup);
      }

      stage.innerHTML =
        '<svg class="mc-svg" viewBox="0 0 800 370" preserveAspectRatio="none" aria-hidden="true">' +
        '<line class="mc-floor" x1="42" y1="' + floorY + '" x2="758" y2="' + floorY +
        '" stroke="rgba(220,224,215,0.34)" stroke-width="1"/>' +
        '<circle cx="' + x0 + '" cy="' + y0 + '" r="4.4" fill="#EED28B"/>' +
        goldPaths.join("") + medianPath +
        '</svg>';
    }
  }
  try { buildStage(); } catch (e) {}


  function showSettled() {
    staticMode = true;
    el.classList.add("is-static");
    el.classList.add("is-run");
    if (sand) { try { sand.setTime(5600); } catch (e) {} }
  }

  try {
    boot();
  } catch (err) {
    try { buildStage(); } catch (e3) {}
    try { showSettled(); } catch (e2) {
      el.classList.add("is-static");
    }
    root.classList.add("spw-lock");
  }

  function boot() {
    var params = new URLSearchParams(location.search);
    var forceReplay = params.get("replay-loader") === "1";
    var reduced = false;
    try { reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}
    var seen = false;
    try { seen = sessionStorage.getItem("spw_mc_loader_v1") === "1"; } catch (e) {}

    if (!forceReplay && seen) {
      el.classList.add("is-gone");
      el.setAttribute("aria-hidden", "true");
      unlock();
      return;
    }

    root.classList.add("spw-lock");


    // Prompt wording: touch devices vs. mouse/keyboard
    var prompt = el.querySelector(".spw-l-skip");
    var coarse = false;
    try { coarse = !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches); } catch (e) {}
    var touch = coarse || ("ontouchstart" in window && navigator.maxTouchPoints > 0);
    if (prompt) prompt.textContent = touch ? "Tap anywhere to enter" : "Click or press any key to enter";

    el.setAttribute("tabindex", "-1");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }

    // ---------------- Sand forming Elliot Bay ----------------
    // Shoreline source (primary): USGS National Hydrography Dataset, high resolution
    // (generally 1:24,000), The National Map, https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer
    // layer 12 "Waterbody - Large Scale", feature GNIS_NAME = "Lake Pend Oreille" (FTYPE 390, FCODE 39009).
    // Cross-checked against OpenStreetMap relation 2048532 (Lake Pend Oreille).
    // Elliot Bay, Lake Pend Oreille, Bonner County, Idaho: N48.206314, W116.360461.
    // Inset bbox: lon -116.363907 to -116.358655, lat 48.202860 to 48.210502.
    // Equirectangular with cos(latitude) scaling, rotated 90 degrees counterclockwise:
    // east (the bay mouth) faces up and the land lies along the bottom. Normalized to the inset.
    // Douglas-Peucker tolerance 1 m. No depth contours.
    var ORIGINAL_COVE_ASPECT = 2.16815;
    var COVE_ASPECT = 1 / ORIGINAL_COVE_ASPECT;
    var LAND = [[0,0.0812],[0.0137,0.074],[0.0273,0.0521],[0.0492,0],[0.1153,0],[0.1385,0.0347],[0.1601,0.0566],[0.196,0.1284],[0.2132,0.1424],[0.2383,0.1487],[0.3,0.1533],[0.3101,0.1517],[0.3144,0.1439],[0.3316,0.1439],[0.3632,0.1969],[0.3639,0.2157],[0.3503,0.3657],[0.3432,0.3907],[0.341,0.411],[0.3425,0.4376],[0.3468,0.4594],[0.3568,0.486],[0.3891,0.5438],[0.4523,0.6374],[0.5212,0.7139],[0.5378,0.7216],[0.5902,0.7684],[0.6203,0.7762],[0.6591,0.7715],[0.6792,0.7839],[0.7122,0.8152],[0.7545,0.8307],[0.7725,0.8322],[0.784,0.826],[0.8012,0.801],[0.8148,0.765],[0.8184,0.7385],[0.8155,0.6854],[0.8054,0.5979],[0.8004,0.5823],[0.7911,0.5979],[0.7538,0.7026],[0.7237,0.762],[0.7186,0.7651],[0.6907,0.7543],[0.6871,0.7465],[0.6655,0.7371],[0.6526,0.7231],[0.6253,0.7231],[0.6196,0.7168],[0.6189,0.7091],[0.626,0.6903],[0.6418,0.6825],[0.6554,0.659],[0.6619,0.6231],[0.6669,0.5543],[0.6719,0.5387],[0.735,0.4558],[0.758,0.4105],[0.7709,0.3589],[0.8269,0.3589],[0.8448,0.3776],[0.8549,0.3776],[0.8743,0.4182],[0.8779,0.44],[0.8793,0.5041],[0.8987,0.5821],[0.916,0.668],[0.985,0.8929],[0.9921,0.9241],[0.9957,0.9585],[1,0.9745],[1,1],[0,1]];
    var SHORELINES = [[[0,0.0812],[0.0137,0.074],[0.0273,0.0521],[0.0492,0]],[[0.1153,0],[0.1385,0.0347],[0.1601,0.0566],[0.196,0.1284],[0.2132,0.1424],[0.2383,0.1487],[0.3,0.1533],[0.3101,0.1517],[0.3144,0.1439],[0.3316,0.1439],[0.3632,0.1969],[0.3639,0.2157],[0.3503,0.3657],[0.3432,0.3907],[0.341,0.411],[0.3425,0.4376],[0.3468,0.4594],[0.3568,0.486],[0.3891,0.5438],[0.4523,0.6374],[0.5212,0.7139],[0.5378,0.7216],[0.5902,0.7684],[0.6203,0.7762],[0.6591,0.7715],[0.6792,0.7839],[0.7122,0.8152],[0.7545,0.8307],[0.7725,0.8322],[0.784,0.826],[0.8012,0.801],[0.8148,0.765],[0.8184,0.7385],[0.8155,0.6854],[0.8054,0.5979],[0.8004,0.5823],[0.7911,0.5979],[0.7538,0.7026],[0.7237,0.762],[0.7186,0.7651],[0.6907,0.7543],[0.6871,0.7465],[0.6655,0.7371],[0.6526,0.7231],[0.6253,0.7231],[0.6196,0.7168],[0.6189,0.7091],[0.626,0.6903],[0.6418,0.6825],[0.6554,0.659],[0.6619,0.6231],[0.6669,0.5543],[0.6719,0.5387],[0.735,0.4558],[0.758,0.4105],[0.7709,0.3589],[0.8269,0.3589],[0.8448,0.3776],[0.8549,0.3776],[0.8743,0.4182],[0.8779,0.44],[0.8793,0.5041],[0.8987,0.5821],[0.916,0.668],[0.985,0.8929],[0.9921,0.9241],[0.9957,0.9585],[1,0.9745]]];
    // Fixed geographic position on the land of the spit, near the USGS shoreline.
    var STAR_GEO = { lat: 48.2054051, lon: -116.3620558 };
    var STAR = [
      (48.21050218499832 - STAR_GEO.lat) / (48.21050218499832 - 48.20286008061476),
      1 - (STAR_GEO.lon - (-116.36390713953213)) / (-116.3586551828775 - (-116.36390713953213))
    ];

    sand = null;
    (function initSand() {
      var canvas = document.createElement("canvas");
      canvas.className = "spw-sand";
      canvas.setAttribute("aria-hidden", "true");
      el.insertBefore(canvas, el.firstChild);
      var ctx = null;
      try { ctx = canvas.getContext("2d"); } catch (e) { ctx = null; }
      if (!ctx) return;

      var W = 0, H = 0, dpr = 1;
      var settled = null, sctx = null;
      var landPoly = [];
      var topShoreY = 0;
      var grains = [];
      var small = true;

      function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
      function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

      var inset = { x: 0, y: 0, w: 0, h: 0 };
      var safeProbe = document.createElement("div");
      safeProbe.setAttribute("aria-hidden", "true");
      safeProbe.className = "spw-safe-probe";
      el.appendChild(safeProbe);

      var lastSafe = "";
      function safeInsets() {
        var r = el.getBoundingClientRect();
        var zoom = el.offsetWidth ? r.width / el.offsetWidth : 0.7;
        var cs = window.getComputedStyle(safeProbe);
        return {
          right: (parseFloat(cs.paddingRight) || 0) * zoom,
          bottom: (parseFloat(cs.paddingBottom) || 0) * zoom
        };
      }

      function buildLayout() {
        var portrait = H >= W * 1.15;
        var safe = safeInsets();
        var w;
        if (portrait) {
          w = W * 0.30;
        } else if (W < 1000 && H < 520) {
          w = 90;
        } else {
          w = clamp(W * 0.14, 170, 220);
        }
        var maxH = portrait ? H * 0.28 : (H < 520 ? H * 0.58 : H * 0.46);
        // Use the previous portrait dimensions, rotate them, and reduce both by 15%.
        w = Math.min(w, maxH / ORIGINAL_COVE_ASPECT);
        var shortSide = w * 0.85;
        w = shortSide * ORIGINAL_COVE_ASPECT;
        var h = w * COVE_ASPECT;
        var mr = (portrait ? 20 : 36) + safe.right;
        var mb = (portrait ? 28 : (H < 520 ? 20 : 40)) + safe.bottom;
        inset = { x: W - mr - w, y: H - mb - h, w: w, h: h };
        landPoly = mapPoints(LAND);
        placePrompts();
      }

      // If the entrance prompt would meet the cove, lift it just above the inset.
      function placePrompts() {
        var promptEl = el.querySelector(".spw-l-skip");
        if (!promptEl) return;
        promptEl.style.removeProperty("bottom");
        promptEl.style.removeProperty("width");
        var r = el.getBoundingClientRect();
        var zoom = el.offsetWidth ? r.width / el.offsetWidth : 0.7;

        function textRect(node) {
          var range = document.createRange();
          range.selectNodeContents(node);
          return range.getBoundingClientRect();
        }
        function nearInset(t) {
          return t.left - r.left < inset.x + inset.w + 12 &&
            t.right - r.left > inset.x - 12 &&
            t.top - r.top < inset.y + inset.h + 12 &&
            t.bottom - r.top > inset.y - 12;
        }
        if (nearInset(textRect(promptEl))) {
          var safe = safeInsets();
          promptEl.style.width = "calc(100% - " + (64 + (safe.right + 32) / zoom) + "px)";
          promptEl.style.bottom = ((H - inset.y + 16) / zoom).toFixed(2) + "px";
        }
      }

      function mapPoints(points) {
        var out = [];
        for (var i = 0; i < points.length; i++) {
          out.push([inset.x + points[i][0] * inset.w, inset.y + points[i][1] * inset.h]);
        }
        return out;
      }

      function pointInLand(x, y) {
        var pts = landPoly;
        var inside = false;
        for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          var xi = pts[i][0], yi = pts[i][1];
          var xj = pts[j][0], yj = pts[j][1];
          if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside;
        }
        return inside;
      }

      function traceLand(c) {
        c.beginPath();
        for (var i = 0; i < landPoly.length; i++) {
          if (i === 0) c.moveTo(landPoly[i][0], landPoly[i][1]);
          else c.lineTo(landPoly[i][0], landPoly[i][1]);
        }
        c.closePath();
      }

      // Find only the artificial cuts where the cropped land meets the inset boundary.
      var cropEdges = [];
      for (var ci = 0; ci < LAND.length; ci++) {
        var ca = LAND[ci], cb = LAND[(ci + 1) % LAND.length];
        for (var axis = 0; axis < 2; axis++) {
          for (var side = 0; side < 2; side++) {
            if (Math.abs(ca[axis] - side) < 0.001 && Math.abs(cb[axis] - side) < 0.001) {
              cropEdges.push({ a: ca, b: cb, axis: axis, side: side });
            }
          }
        }
      }

      function latticeNoise(seed, cols, rows) {
        var rnd = mulberry32(seed);
        var grid = [];
        for (var i = 0; i < (cols + 1) * (rows + 1); i++) grid.push(rnd());
        return function (u, v) {
          var x = clamp(u, 0, 1) * cols;
          var y = clamp(v, 0, 1) * rows;
          var ix = Math.min(cols - 1, Math.floor(x));
          var iy = Math.min(rows - 1, Math.floor(y));
          var fx = ease(x - ix), fy = ease(y - iy);
          var k = iy * (cols + 1) + ix;
          var top = grid[k] + (grid[k + 1] - grid[k]) * fx;
          var bottom = grid[k + cols + 1] + (grid[k + cols + 2] - grid[k + cols + 1]) * fx;
          return top + (bottom - top) * fy;
        };
      }

      // Cache an organic dissolve. The real land-water boundary itself is not blurred.
      function featherCropEdges() {
        var cw = settled.width, ch = settled.height;
        var img = sctx.getImageData(0, 0, cw, ch);
        var data = img.data;
        var broad = latticeNoise(9137, 9, 4);
        var medium = latticeNoise(2718, 19, 9);
        var grainCols = Math.max(2, Math.round(inset.w / 1.6));
        var grainRows = Math.max(2, Math.round(inset.h / 1.6));
        var fine = latticeNoise(6181, grainCols, grainRows);

        for (var py = 0; py < ch; py++) {
          var v = (local.y + (py + 0.5) * local.h / ch - inset.y) / inset.h;
          for (var px = 0; px < cw; px++) {
            var idx = (py * cw + px) * 4 + 3;
            if (!data[idx]) continue;
            var u = (local.x + (px + 0.5) * local.w / cw - inset.x) / inset.w;
            var n = broad(u, v) * 0.72 + medium(u, v) * 0.28;
            var reach = 0.25 + n * 0.15;
            var f = 1;

            for (var e = 0; e < cropEdges.length; e++) {
              var edge = cropEdges[e];
              var along = edge.axis === 0 ? v : u;
              var across = edge.axis === 0 ? u : v;
              var a0 = edge.a[1 - edge.axis], b0 = edge.b[1 - edge.axis];
              var nearest = clamp(along, Math.min(a0, b0), Math.max(a0, b0));
              var d0 = Math.max(0, Math.abs(across - edge.side));
              var d1 = along - nearest;
              var d = Math.sqrt(d0 * d0 + d1 * d1);
              f *= ease(d / reach);
            }

            if (f < 1) {
              // Thin the sand into scattered grains as it approaches each cut.
              var speck = fine(u, v);
              var grainFade = ease((f - (1 - speck) * 0.55 * (1 - f)) / 1);
              var alpha = f * 0.48 + grainFade * grainFade * 0.52;
              // A little continuous gold remains between grains near the inner area.
              alpha = clamp(alpha, 0, 1);
              data[idx] = Math.round(data[idx] * alpha);
            }
          }
        }
        sctx.putImageData(img, 0, 0);
      }

      // The settled inset is cached in a small canvas containing only the corner map.
      var local = { x: 0, y: 0, w: 1, h: 1 };
      function buildSettled() {
        local.x = Math.floor(inset.x - 3);
        local.y = Math.floor(inset.y - 3);
        local.w = Math.ceil(inset.w + 6);
        local.h = Math.ceil(inset.h + 6);
        settled = document.createElement("canvas");
        settled.width = Math.max(1, Math.round(local.w * dpr));
        settled.height = Math.max(1, Math.round(local.h * dpr));
        sctx = settled.getContext("2d");
        if (!sctx) { settled = null; return; }
        sctx.setTransform(settled.width / local.w, 0, 0, settled.height / local.h,
          -local.x * settled.width / local.w, -local.y * settled.height / local.h);
        sctx.save();
        traceLand(sctx);
        sctx.clip();

        var g = sctx.createLinearGradient(inset.x, inset.y, inset.x + inset.w * 0.4, inset.y + inset.h);
        g.addColorStop(0, "rgba(222,190,116,0.64)");
        g.addColorStop(0.55, "rgba(207,169,87,0.58)");
        g.addColorStop(1, "rgba(190,153,77,0.54)");
        sctx.fillStyle = g;
        sctx.fillRect(local.x, local.y, local.w, local.h);

        var nr = mulberry32(4242);
        var speckles = Math.round(inset.w * inset.h * 0.11);
        for (var i = 0; i < speckles; i++) {
          var x = inset.x + nr() * inset.w;
          var y = inset.y + nr() * inset.h;
          var tone = nr();
          sctx.fillStyle = tone > 0.42
            ? "rgba(238,210,139," + (0.25 + nr() * 0.45).toFixed(3) + ")"
            : "rgba(105,82,39," + (0.18 + nr() * 0.25).toFixed(3) + ")";
          var sz = 0.65 + nr() * 1.05;
          sctx.fillRect(x, y, sz, sz);
        }
        sctx.restore();

        // faint gold shoreline hairline, not a depth contour
        sctx.save();
        sctx.beginPath();
        sctx.rect(inset.x, inset.y, inset.w, inset.h);
        sctx.clip();
        sctx.strokeStyle = "rgba(238,210,139,0.48)";
        sctx.lineWidth = 0.75;
        sctx.lineJoin = "round";
        for (var k = 0; k < SHORELINES.length; k++) {
          var line = mapPoints(SHORELINES[k]);
          sctx.beginPath();
          for (var p = 0; p < line.length; p++) {
            if (p === 0) sctx.moveTo(line[p][0], line[p][1]);
            else sctx.lineTo(line[p][0], line[p][1]);
          }
          sctx.stroke();
        }
        sctx.restore();
        featherCropEdges();
      }

      function buildGrowthStages() { /* settled cache is clipped directly while drawing */ }

      function buildGrains() {
        var rnd = mulberry32(7331);
        // Begin the portrait stream below the logo and its gold rule.
        var streamTop = 0;
        var rule = el.querySelector(".spw-br-rule");
        if (rule) {
          var ruleRect = rule.getBoundingClientRect();
          var loaderRect = el.getBoundingClientRect();
          if (ruleRect.bottom > loaderRect.top) streamTop = ruleRect.bottom - loaderRect.top + 12;
        }
        small = W < 700;
        var COUNT = small ? 620 : 720;
        grains = [];
        var tries = 0;
        var portrait = H >= W * 1.15; var fallHeight = portrait ? Math.min(150, H * 0.17) : Math.min(150, H * 0.25);
        while (grains.length < COUNT && tries < COUNT * 30) {
          tries++;
          var tx = inset.x + rnd() * inset.w;
          var ty = inset.y + rnd() * inset.h;
          if (!pointInLand(tx, ty)) continue;
          var landT = (ty - inset.y) / Math.max(1, inset.h); // 0 at top, 1 at bottom
          // The pile builds upward from the bottom of the inset.
          var arrive = 1450 + (1 - landT) * 2350 + (rnd() - 0.5) * 160;
          var fall = 850 + rnd() * 250;
          var sx = inset.x + inset.w * (0.34 + (rnd() + rnd() + rnd() - 1.5) * 0.16);
          var sy = inset.y - fallHeight + (rnd() - 0.5) * 16;
          sy = Math.max(H * (portrait ? 0.43 : 0.08), sy);
          if (portrait && streamTop > 0) sy = Math.max(sy, Math.min(streamTop, inset.y - 12));
          grains.push({
            tx: tx, ty: ty, sx: sx, sy: sy,
            arrive: arrive, fall: fall,
            size: 1.5 + rnd(),
            tone: rnd(),
            alpha: 0.68 + rnd() * 0.30,
            phase: rnd() * Math.PI * 2
          });
        }
      }

      function pileLevel(ts) {
        var rise = (ts - 1370) / 2510;
        if (rise <= 0) return 1;
        if (rise >= 1) return 0;
        // Mostly steady accumulation with gentle easing at each end.
        return 1 - (rise * 0.65 + ease(rise) * 0.35);
      }

      function resize() {
        var r = el.getBoundingClientRect();
        var nextW = Math.round(r.width) || el.offsetWidth;
        var nextH = Math.round(r.height) || el.offsetHeight;
        var ratio = window.devicePixelRatio || 1;
        var nextDpr = Math.min(2, ratio);
        // keep backing store modest
        if (nextW * nextDpr * nextH * nextDpr > 6000000) nextDpr = 1;
        var nextBW = Math.round(nextW * nextDpr);
        var nextBH = Math.round(nextH * nextDpr);
        var safeNow = safeInsets();
        var safeKey = safeNow.right + "," + safeNow.bottom;
        if (nextW === W && nextH === H && canvas.width === nextBW && canvas.height === nextBH && safeKey === lastSafe) return false;
        lastSafe = safeKey;
        W = nextW; H = nextH; dpr = nextDpr;
        canvas.width = nextBW;
        canvas.height = nextBH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        buildLayout();
        buildSettled();
        buildGrowthStages();
        buildGrains();
        return true;
      }

      function syncSize() {
        if (!resize()) return;
        if (sand) sand.redraw();
        else draw(0);
      }
      resize();
      window.addEventListener("resize", syncSize);
      window.addEventListener("orientationchange", syncSize);
      if (window.ResizeObserver) {
        try { new ResizeObserver(syncSize).observe(el); } catch (e) {}
      } else {
        // Older iOS: poll briefly until the zoomed layout settles
        var polls = 0;
        var iv = setInterval(function () {
          polls++;
          syncSize();
          if (polls > 12) clearInterval(iv);
        }, 250);
      }
      window.addEventListener("load", syncSize);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncSize).catch(function () {});
      requestAnimationFrame(function () { syncSize(); requestAnimationFrame(syncSize); });

      function draw(t) {
        var ts = t;
        ctx.clearRect(0, 0, W, H);
        if (!landPoly.length) return;

        var levelT = pileLevel(ts);
        var level = inset.y + levelT * inset.h;
        if (settled && settled.width > 0 && settled.height > 0 && levelT < 1) {
          if (levelT <= 0) {
            ctx.drawImage(settled, local.x, local.y, local.w, local.h);
          } else {
            var sxScale = settled.width / local.w;
            var syScale = settled.height / local.h;
            // A softly feathered top edge as the sand accumulates upward.
            var bands = 5;
            var feather = Math.min(8, Math.max(1, inset.y + inset.h - level));
            for (var bi = 0; bi < bands; bi++) {
              var y0 = level + feather * bi / bands;
              var y1 = level + feather * (bi + 1) / bands;
              ctx.globalAlpha = (bi + 1) / (bands + 1);
              ctx.drawImage(settled, 0, (y0 - local.y) * syScale, settled.width, (y1 - y0) * syScale,
                local.x, y0, local.w, y1 - y0);
            }
            ctx.globalAlpha = 1;
            var bottomStart = level + feather;
            var bottomEnd = local.y + local.h;
            if (bottomEnd > bottomStart) {
              ctx.drawImage(settled, 0, (bottomStart - local.y) * syScale, settled.width, (bottomEnd - bottomStart) * syScale,
                local.x, bottomStart, local.w, bottomEnd - bottomStart);
            }
          }
        }

        for (var i = 0; i < grains.length; i++) {
          var p = grains[i];
          var start = p.arrive - p.fall;
          if (ts < start || ts >= p.arrive) continue;
          var u = (ts - start) / p.fall;
          var f = Math.pow(u, 1.35);
          // Grains begin together as one gentle stream and spread over the land.
          var spread = f * f * (3 - 2 * f);
          var x = p.sx + (p.tx - p.sx) * spread + Math.sin(p.phase + u * 3) * 0.7 * (1 - u);
          var targetY = Math.min(p.ty, Math.max(inset.y, level));
          if (!pointInLand(p.tx, targetY)) targetY = p.ty;
          var y = p.sy + (targetY - p.sy) * f;
          var a = p.alpha;
          if (u < 0.14) a *= u / 0.14;
          if (u > 0.92) a *= Math.max(0, (1 - u) / 0.08);
          if (a <= 0.02) continue;
          ctx.globalAlpha = Math.min(1, a);
          ctx.fillStyle = p.tone > 0.42 ? "#EED28B" : "#CFA957";
          ctx.beginPath();
          ctx.arc(x, y, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // A single quiet marker, fading in after the sand has settled.
        if (ts > 4000) {
          var fade = ease((ts - 4000) / 700);
          var glint = ts > 4650 && ts < 5350 ? Math.sin(Math.PI * (ts - 4650) / 700) : 0;
          var cx = inset.x + STAR[0] * inset.w;
          var cy = inset.y + STAR[1] * inset.h;
          var radius = small ? 3 : (W < 1000 && H < 520 ? 3 : 3.5);
          ctx.save();
          ctx.beginPath();
          for (var k = 0; k < 10; k++) {
            var ang = -Math.PI / 2 + k * Math.PI / 5;
            var rr = k % 2 === 0 ? radius : radius * 0.43;
            var px = cx + Math.cos(ang) * rr;
            var py = cy + Math.sin(ang) * rr;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.globalAlpha = fade * (0.88 + 0.12 * glint);
          ctx.fillStyle = glint > 0 || fade >= 1 ? "#EED28B" : "#E5CA88";
          ctx.strokeStyle = "rgba(27,37,21," + (0.78 - 0.12 * glint).toFixed(3) + ")";
          ctx.lineWidth = 0.8;
          ctx.lineJoin = "round";
          ctx.stroke();
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      var raf = 0, stopped = false, manual = false, lastT = 0;
      var SETTLE_MS = 5400;
      function nowMs() {
        if (startedAt == null) return 0;
        return performance.now() - startedAt;
      }
      function loop() {
        raf = 0;
        if (stopped || manual || dismissed) return;
        var t = nowMs();
        lastT = t;
        draw(t);
        if (t >= SETTLE_MS) { draw(SETTLE_MS + 200); stopped = true; return; }
        raf = requestAnimationFrame(loop);
      }
      sand = {
        start: function () { if (!raf && !stopped && !manual) raf = requestAnimationFrame(loop); },
        redraw: function () { draw(manual ? lastT : (stopped ? SETTLE_MS + 200 : lastT)); },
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

    function markStart() {
      if (startedAt == null) startedAt = performance.now();
    }

    function run() {
      if (running || dismissed) return;
      running = true;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (dismissed) return;
          if (reduced) {
            showSettled();
            return;
          }
          el.classList.add("is-run");
          markStart();
          if (sand) sand.start();
        });
      });
    }

    if (reduced) {
      // Calm static version: settled bay, logo and prompt, no motion.
      showSettled();
      running = true;
    } else if (document.readyState === "complete") {
      run();
    } else {
      window.addEventListener("load", run);
      var left = Math.max(0, 1200 - performance.now());
      setTimeout(run, left);
    }

    // Watchdog: never leave the visitor on an unfinished intro.
    setTimeout(function () {
      if (dismissed) return;
      if (!running) {
        running = true;
        showSettled();
      }
    }, 2500);
  }
})();
