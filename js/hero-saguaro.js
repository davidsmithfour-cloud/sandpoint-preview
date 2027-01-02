/* Home hero: painted saguaro plays once, then holds on its last frame. */
(function () {
  var video = document.getElementById("hero-saguaro");
  var button = document.getElementById("hero-motion");
  if (!video || !button) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce && reduce.matches) {
    video.removeAttribute("autoplay");
    video.pause();
    return;
  }

  var pauseIcon = button.querySelector(".ed-hero-icon-pause");
  var playIcon = button.querySelector(".ed-hero-icon-play");

  video.loop = false;
  button.hidden = false;

  function label() {
    var replay = video.ended;
    var paused = video.paused;
    if (replay) button.setAttribute("aria-label", "Replay the saguaro animation");
    else if (paused) button.setAttribute("aria-label", "Play the saguaro animation");
    else button.setAttribute("aria-label", "Pause the saguaro animation");
    if (pauseIcon && playIcon) {
      var showPlay = replay || paused;
      pauseIcon.hidden = showPlay;
      playIcon.hidden = !showPlay;
    }
  }

  button.addEventListener("click", function () {
    if (video.ended) {
      video.currentTime = 0;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    } else if (video.paused) {
      var q = video.play();
      if (q && q.catch) q.catch(function () {});
    } else {
      video.pause();
    }
    label();
  });

  video.addEventListener("play", label);
  video.addEventListener("pause", label);
  video.addEventListener("ended", label);

  var start = video.play();
  if (start && start.catch) start.catch(function () { label(); });
  label();
})();
