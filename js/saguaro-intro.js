/* Opening painted-saguaro intro. First visit per session.
   ?replay-loader=1 forces it. prefers-reduced-motion: no overlay.
   Never blocks: autoplay failure or no playback within 1.5s removes it. */
(function () {
  "use strict";
  var KEY = "spw_saguaro_intro_v1";
  var root = document.documentElement;
  var overlay = document.getElementById("spw-intro");
  if (!overlay) {
    root.classList.remove("spw-intro-pending");
    return;
  }

  var reduce = false;
  try {
    reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}

  var replay = /(?:^|[?&])replay-loader=1(?:&|$)/.test(location.search);
  var seen = false;
  try { seen = sessionStorage.getItem(KEY) === "1"; } catch (e) {}

  if (reduce || (seen && !replay)) {
    root.classList.remove("spw-intro-pending");
    overlay.remove();
    return;
  }

  try { sessionStorage.setItem(KEY, "1"); } catch (e) {}

  var video = overlay.querySelector("video");
  var skip = overlay.querySelector(".spw-intro-skip");
  var portrait = window.matchMedia && window.matchMedia("(orientation: portrait)").matches;
  var src = portrait
    ? "images/intro-saguaro-9x16.mp4"
    : "images/intro-saguaro-16x9.mp4";
  var ver = overlay.getAttribute("data-ver") || "";
  video.src = src + (ver ? "?v=" + ver : "");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.setAttribute("muted", "");

  overlay.hidden = false;
  root.classList.add("spw-intro-pending");

  var done = false;
  var started = false;
  var holdTimer = null;

  function finish(immediate) {
    if (done) return;
    done = true;
    clearInterval(watch);
    clearTimeout(holdTimer);
    root.classList.remove("spw-intro-pending");
    if (immediate) {
      overlay.remove();
      return;
    }
    overlay.classList.add("is-leaving");
    setTimeout(function () {
      if (overlay.parentNode) overlay.remove();
    }, 520);
  }

  function skipNow(e) {
    if (e && e.type === "keydown" && (e.key === "Tab" || e.key === "Shift")) return;
    if (e && e.type === "keydown") {
      // any key skips, including Escape
    }
    finish(false);
  }

  overlay.addEventListener("click", skipNow);
  if (skip) skip.addEventListener("click", function (e) {
    e.stopPropagation();
    finish(false);
  });
  window.addEventListener("keydown", skipNow, true);

  video.addEventListener("playing", function () { started = true; });
  video.addEventListener("timeupdate", function () {
    if (video.currentTime > 0.05) started = true;
  });
  video.addEventListener("ended", function () {
    if (done) return;
    holdTimer = setTimeout(function () { finish(false); }, 600);
  });
  video.addEventListener("error", function () { finish(true); });

  var lastTime = 0;
  var nudged = false;
  var watch = setInterval(function () {
    if (done || video.ended) return;
    var t = video.currentTime || 0;
    if (t > lastTime + 0.04) {
      started = true;
      lastTime = t;
      return;
    }
    // WebKit can stall the 16:9 file on its first frame. A tiny seek resumes it.
    if (!nudged && !video.paused && t < 0.4) {
      nudged = true;
      try { video.currentTime = Math.max(t, 0.01) + 0.05; } catch (e) {}
      var again = video.play();
      if (again && again.catch) again.catch(function () { finish(true); });
      return;
    }
    if (!started || t <= lastTime + 0.01) finish(true);
  }, 1500);

  var playPromise = video.play();
  if (playPromise && playPromise.catch) {
    playPromise.catch(function () { finish(true); });
  }
})();
