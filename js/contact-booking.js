/* Sandpoint Private Wealth — Simple Introductory Call Form (preview mode, no backend) */
(function () {
  "use strict";

  var TIME_LABELS = {
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening"
  };

  function isValidEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  function initForm(card) {
    var form = card.querySelector("form[data-intro-form]");
    var confirmBox = card.querySelector("[data-intro-confirm]");
    if (!form || !confirmBox) return;

    var errEl = form.querySelector("[data-form-error]");
    var nameIn = form.querySelector('[name="name"]');
    var phoneIn = form.querySelector('[name="phone"]');
    var emailIn = form.querySelector('[name="email"]');
    var timeIn = form.querySelector('[name="preferred_time"]');
    var noteIn = form.querySelector('[name="note"]');

    function showError(msg, field) {
      if (errEl) {
        errEl.textContent = msg;
        errEl.hidden = false;
      }
      if (field) {
        field.setAttribute("aria-invalid", "true");
        field.focus();
      }
    }

    function clearErrors() {
      if (errEl) {
        errEl.textContent = "";
        errEl.hidden = true;
      }
      [nameIn, phoneIn, emailIn, timeIn].forEach(function (el) {
        if (el) el.removeAttribute("aria-invalid");
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearErrors();

      var name = nameIn ? nameIn.value.trim() : "";
      var phone = phoneIn ? phoneIn.value.trim() : "";
      var email = emailIn ? emailIn.value.trim() : "";
      var timeVal = timeIn ? timeIn.value : "morning";
      var note = noteIn ? noteIn.value.trim() : "";

      if (!name) {
        showError("Please enter your name.", nameIn);
        return;
      }
      if (!phone) {
        showError("Please enter a phone number where the team can reach you.", phoneIn);
        return;
      }
      if (!email || !isValidEmail(email)) {
        showError("Please enter a valid email address.", emailIn);
        return;
      }

      var cName = confirmBox.querySelector("[data-c-name]");
      var cPhone = confirmBox.querySelector("[data-c-phone]");
      var cEmail = confirmBox.querySelector("[data-c-email]");
      var cTime = confirmBox.querySelector("[data-c-time]");
      var cNoteWrap = confirmBox.querySelector("[data-c-note-wrap]");
      var cNote = confirmBox.querySelector("[data-c-note]");

      if (cName) cName.textContent = name;
      if (cPhone) cPhone.textContent = phone;
      if (cEmail) cEmail.textContent = email;
      if (cTime) cTime.textContent = TIME_LABELS[timeVal] || timeVal;
      if (cNoteWrap && cNote) {
        if (note) {
          cNote.textContent = note;
          cNoteWrap.hidden = false;
        } else {
          cNoteWrap.hidden = true;
        }
      }

      form.hidden = true;
      confirmBox.hidden = false;
      confirmBox.setAttribute("tabindex", "-1");
      confirmBox.focus({ preventScroll: true });
    });

    var editBtn = confirmBox.querySelector("[data-intro-edit]");
    if (editBtn) {
      editBtn.addEventListener("click", function () {
        confirmBox.hidden = true;
        form.hidden = false;
        if (nameIn) nameIn.focus();
      });
    }
  }

  function initFromStart() {
    var banner = document.getElementById("from-start");
    if (!banner) return;
    try {
      var params = new URLSearchParams(location.search);
      if (params.get("from") === "start") {
        banner.textContent = "Your 2-Minute Plan Check is complete. Enter your details below to schedule an introductory call with the team.";
        banner.hidden = false;
      }
    } catch (e) {}
  }

  function boot() {
    var cards = document.querySelectorAll("[data-intro-card]");
    for (var i = 0; i < cards.length; i++) {
      initForm(cards[i]);
    }
    initFromStart();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
