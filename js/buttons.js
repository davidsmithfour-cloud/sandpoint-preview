/* Pressed-state feedback and "Opening…" state for buttons (added Dec 16, 2026).
   Progressive enhancement only: every link and button still works with JavaScript off. */
(function () {
  "use strict";
  var SEL = '.btn, .q-btn, .nav-toggle';

  /* iOS Safari only applies :active while touching if a touch listener exists on the page. */
  document.addEventListener("touchstart", function () {}, { passive: true });

  /* Mirror the pressed look with a class, so touch presses show feedback even where :active is unreliable. */
  function pressable(t) {
    var el = t && t.closest ? t.closest(SEL) : null;
    return el && !el.disabled ? el : null;
  }
  function clearAll() {
    document.querySelectorAll(".is-pressed").forEach(function (el) { el.classList.remove("is-pressed"); });
  }
  document.addEventListener("pointerdown", function (e) {
    var el = pressable(e.target);
    if (el) el.classList.add("is-pressed");
  }, { passive: true });
  ["pointerup", "pointercancel", "pointerleave", "touchend", "touchcancel"].forEach(function (ev) {
    document.addEventListener(ev, clearAll, { passive: true });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var el = pressable(document.activeElement);
    if (el && (el.tagName === "BUTTON" || e.key === "Enter")) el.classList.add("is-pressed");
  });
  document.addEventListener("keyup", clearAll);

  /* Plan-check links: show "Opening your plan check…" with a small spinner until the next page loads.
     The label text is kept in the layout (visibility hidden) so the button does not change size. */
  function setOpening(a) {
    if (a.getAttribute("aria-busy") === "true") return;
    var label = a.querySelector(".btn--neon-label") || a;
    a.setAttribute("data-original-html", a.innerHTML);
    var r = a.getBoundingClientRect();
    a.style.minWidth = r.width + "px";
    a.style.minHeight = r.height + "px";
    var spin = document.createElement("span");
    spin.className = "btn-spinner";
    spin.setAttribute("aria-hidden", "true");
    var text = document.createElement("span");
    text.className = "btn--neon-label";
    text.textContent = "Opening your plan check\u2026";
    var group = document.createElement("span");
    group.className = "btn-opening";
    group.appendChild(spin);
    group.appendChild(text);
    a.innerHTML = "";
    a.appendChild(group);
    a.setAttribute("aria-busy", "true");
  }
  function restore(a) {
    if (a.getAttribute("aria-busy") !== "true") return;
    a.innerHTML = a.getAttribute("data-original-html");
    a.removeAttribute("data-original-html");
    a.style.minWidth = "";
    a.style.minHeight = "";
    a.removeAttribute("aria-busy");
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[data-cta^="plan-check-"]') : null;
    if (!a) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    /* do not preventDefault: navigation proceeds normally */
    setOpening(a);
  });

  /* Consent step: "See my results" goes to the results page; show the same kind of feedback. */
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("#q-see") : null;
    if (!b || b.disabled) return;
    b.setAttribute("aria-busy", "true");
  });

  /* Returning with the Back button (bfcache) must not leave a button stuck on "Opening…". */
  window.addEventListener("pageshow", function () {
    document.querySelectorAll('a[data-cta^="plan-check-"][aria-busy="true"]').forEach(restore);
    document.querySelectorAll('#q-see[aria-busy="true"]').forEach(function (b) { b.removeAttribute("aria-busy"); });
    clearAll();
  });
})();
