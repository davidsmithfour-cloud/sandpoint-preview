/* Contact / Schedule 3-way booking hub:
   - Outlook-ready preview slot picker (15-min phone intro & 30-min introductory meeting)
   - Guide & homepage URL param carry-over (?from=guide&type=30&format=video&age=...&assets=...&priority=...)
   - Post-booking confirmation view (no-show reducer)
   - Collapsible callback form (#callback) with smooth jump to #calendar
   Preview build: nothing typed here is sent or stored. */
(function () {
  "use strict";

  var hub = document.getElementById("booking-hub");
  if (!hub) return;

  var state = {
    type: "30",
    format: "video",
    dayIndex: 0,
    time: null
  };

  var TYPE_INFO = {
    "15": {
      label: "15-minute phone intro",
      desc: "A brief introductory call to hear what prompted you to reach out and answer any initial questions about how we work.",
      slots: ["9:00 AM", "10:00 AM", "1:30 PM", "3:00 PM"]
    },
    "30": {
      label: "30-minute introductory meeting",
      desc: "By video or in person in the Scottsdale area — we get to know your situation, hear what matters most to you, explain how our team works, and decide together whether building a full plan makes sense.",
      slots: ["9:00 AM", "10:30 AM", "1:30 PM", "3:00 PM"]
    }
  };

  var ASSET_LABELS = {
    "under-500k": "Under $500k",
    "500k-1m": "$500k–$1M",
    "1m-3m": "$1M–$3M",
    "3m-5m": "$3M–$5M",
    "1m-2m": "$1M–$2M", /* older Plan Check links */
    "2m-5m": "$2M–$5M", /* older Plan Check links */
    "5m+": "$5M+",
    "1m-3m": "$1M–$3M",
    "3m-plus": "$3M+"
  };

  var PRIORITY_LABELS = {
    "taxes": "Taxes & Roth planning",
    "lasting": "Making savings last in retirement",
    "goals": "Gifting, vacations & second homes",
    "ss-medicare": "Social Security & healthcare",
    "legacy": "Leaving a legacy",
    "investments": "Investments & concentration"
  };

  function getUpcomingWeekdays(count) {
    var days = [];
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    // Start from tomorrow so slots are always upcoming
    d.setDate(d.getDate() + 1);
    var dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    while (days.length < count) {
      var dow = d.getDay();
      if (dow !== 0 && dow !== 6) {
        days.push({
          shortDay: dayNames[dow],
          shortDate: monthNames[d.getMonth()] + " " + d.getDate(),
          fullLabel: dayNames[dow] + ", " + monthNames[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear()
        });
      }
      d.setDate(d.getDate() + 1);
    }
    return days;
  }

  var days = getUpcomingWeekdays(4);

  var tabBtns = hub.querySelectorAll("[data-cal-type]");
  var descEl = document.getElementById("cal-type-desc");
  var formatWrap = document.getElementById("cal-format-wrap");
  var formatBtns = hub.querySelectorAll("[data-cal-format]");
  var daysEl = document.getElementById("cal-days");
  var slotsEl = document.getElementById("cal-slots");
  var confirmWrap = document.getElementById("cal-confirm-wrap");
  var confirmForm = document.getElementById("cal-confirm-form");
  var summaryEl = document.getElementById("cal-selected-summary");
  var calErr = document.getElementById("cal-error");
  var pickerView = document.getElementById("cal-picker-view");
  var confirmedView = document.getElementById("cal-confirmed");
  var resetBtn = document.getElementById("cal-reset");

  function formatLabel() {
    if (state.type === "15") return "Phone call";
    return state.format === "scottsdale" ? "In person (Scottsdale area)" : "Video call";
  }

  function renderDays() {
    daysEl.innerHTML = days.map(function (d, idx) {
      var active = idx === state.dayIndex;
      return '<button type="button" class="cal-day-btn' + (active ? " is-active" : "") + '" data-day-idx="' + idx + '" aria-pressed="' + (active ? "true" : "false") + '">' +
        '<span class="cal-day-name">' + d.shortDay + '</span>' +
        '<span class="cal-day-date">' + d.shortDate + '</span>' +
      '</button>';
    }).join("");
  }

  function renderSlots() {
    var slots = TYPE_INFO[state.type].slots;
    slotsEl.innerHTML = slots.map(function (t) {
      var active = state.time === t;
      return '<button type="button" class="cal-slot-btn' + (active ? " is-active" : "") + '" data-slot-time="' + t + '" aria-pressed="' + (active ? "true" : "false") + '">' +
        t + ' <span class="cal-tz">MST</span>' +
      '</button>';
    }).join("");
  }

  function updateSummary() {
    if (!state.time) {
      confirmWrap.hidden = true;
      return;
    }
    var d = days[state.dayIndex];
    summaryEl.innerHTML =
      "<strong>Selected:</strong> " + TYPE_INFO[state.type].label +
      " &middot; " + formatLabel() +
      " &middot; <strong>" + d.fullLabel + " at " + state.time + " Arizona Time (MST)</strong>";
    confirmWrap.hidden = false;
  }

  function setType(type) {
    state.type = type === "15" ? "15" : "30";
    tabBtns.forEach(function (b) {
      var active = b.getAttribute("data-cal-type") === state.type;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (descEl) descEl.textContent = TYPE_INFO[state.type].desc;
    if (formatWrap) formatWrap.hidden = state.type === "15";
    // Keep time if still in list, otherwise reset
    if (state.time && TYPE_INFO[state.type].slots.indexOf(state.time) === -1) {
      state.time = null;
    }
    renderSlots();
    updateSummary();
  }

  function setFormat(fmt) {
    state.format = (fmt === "scottsdale" || fmt === "in-person") ? "scottsdale" : "video";
    formatBtns.forEach(function (b) {
      var active = b.getAttribute("data-cal-format") === state.format;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    updateSummary();
  }

  tabBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      setType(b.getAttribute("data-cal-type"));
    });
  });

  formatBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      setFormat(b.getAttribute("data-cal-format"));
    });
  });

  daysEl.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-day-idx]");
    if (!btn) return;
    state.dayIndex = parseInt(btn.getAttribute("data-day-idx"), 10) || 0;
    renderDays();
    updateSummary();
  });

  slotsEl.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-slot-time]");
    if (!btn) return;
    state.time = btn.getAttribute("data-slot-time");
    renderSlots();
    updateSummary();
    var nameInput = document.getElementById("cal-name");
    if (nameInput) nameInput.focus();
  });

  if (confirmForm) {
    confirmForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var nameEl = document.getElementById("cal-name");
      var contactEl = document.getElementById("cal-contact");
      var missing = [];
      [nameEl, contactEl].forEach(function (f) {
        var bad = !f || !f.value.trim();
        if (f) f.setAttribute("aria-invalid", bad ? "true" : "false");
        if (bad && f) missing.push(f);
      });
      if (!state.time) {
        calErr.hidden = false;
        calErr.textContent = "Please choose a day and time above first.";
        return;
      }
      if (missing.length) {
        calErr.hidden = false;
        calErr.textContent = "Please enter your name and an email or phone number so we can send your confirmation.";
        missing[0].focus();
        return;
      }
      calErr.hidden = true;

      var fullName = nameEl.value.trim();
      var firstName = fullName.split(/\s+/)[0];
      var d = days[state.dayIndex];

      document.getElementById("conf-name").textContent = firstName ? ", " + firstName : "";
      document.getElementById("conf-type").textContent = TYPE_INFO[state.type].label;
      document.getElementById("conf-when").textContent = d.fullLabel + " at " + state.time + " Arizona Time (MST — no Daylight Saving)";
      document.getElementById("conf-format").textContent = formatLabel();
      document.getElementById("conf-contact").textContent = contactEl.value.trim();

      pickerView.hidden = true;
      confirmedView.hidden = false;
      confirmedView.focus();
      confirmedView.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      confirmedView.hidden = true;
      pickerView.hidden = false;
      hub.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ---------- Callback Form (#callback) ---------- */
  var cbDetails = document.getElementById("callback");
  var cbForm = document.getElementById("callback-form");
  var cbErr = document.getElementById("cb-error");
  var cbDone = document.getElementById("callback-done");
  var cbPickNow = document.getElementById("cb-pick-now");

  function openCallbackFromHash() {
    if (window.location.hash !== "#callback" || !cbDetails) return;
    cbDetails.open = true;
    // Re-scroll after expanding so the form is in view below the header.
    window.requestAnimationFrame(function () {
      cbDetails.scrollIntoView({ behavior: "auto", block: "start" });
    });
  }
  openCallbackFromHash();
  window.addEventListener("hashchange", openCallbackFromHash);
  window.addEventListener("load", openCallbackFromHash);

  if (cbForm) {
    cbForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var nameEl = document.getElementById("cb-name");
      var contactEl = document.getElementById("cb-contact");
      var missing = [];
      [nameEl, contactEl].forEach(function (f) {
        var bad = !f || !f.value.trim();
        if (f) f.setAttribute("aria-invalid", bad ? "true" : "false");
        if (bad && f) missing.push(f);
      });
      if (missing.length) {
        cbErr.hidden = false;
        cbErr.textContent = "Please add your name and a phone number or email so the team can reach you.";
        missing[0].focus();
        return;
      }
      cbErr.hidden = true;
      var first = nameEl.value.trim().split(/\s+/)[0];
      var pref = document.getElementById("cb-time");
      var prefTxt = pref && pref.value ? pref.value : "your preferred window";
      document.getElementById("cb-done-name").textContent = first ? ", " + first : "";
      document.getElementById("cb-done-window").textContent = prefTxt;
      cbForm.hidden = true;
      cbDone.hidden = false;
      cbDone.focus();
    });
  }

  if (cbPickNow) {
    cbPickNow.addEventListener("click", function () {
      var cal = document.getElementById("calendar");
      if (cal) cal.scrollIntoView({ behavior: "smooth", block: "start" });
      var firstSlot = slotsEl.querySelector("button");
      if (firstSlot) firstSlot.focus();
    });
  }

  /* ---------- URL Parameter Hydration (Guide & Homepage) ---------- */
  function hydrateFromParams() {
    var params = new URLSearchParams(window.location.search);
    var pType = params.get("type");
    var pFmt = params.get("format");
    if (pType === "15" || pType === "30") state.type = pType;
    if (pFmt === "scottsdale" || pFmt === "in-person") state.format = "scottsdale";
    if (pFmt === "video") state.format = "video";

    setType(state.type);
    setFormat(state.format);
    renderDays();
    renderSlots();

    if (params.get("from") === "guide") {
      var banner = document.getElementById("guide-handoff");
      if (banner) {
        var bits = [];
        bits.push(state.type === "15" ? "15-minute phone intro" : (state.format === "scottsdale" ? "30-minute introductory meeting (in person, Scottsdale area)" : "30-minute introductory meeting (Video call)"));
        if (params.get("age")) bits.push("Age " + params.get("age"));
        if (params.get("assets") && ASSET_LABELS[params.get("assets")]) bits.push(ASSET_LABELS[params.get("assets")]);
        if (params.get("priority") && PRIORITY_LABELS[params.get("priority")]) bits.push("Focus: " + PRIORITY_LABELS[params.get("priority")]);
        banner.innerHTML =
          "<strong>Carried over from your 2-minute plan check:</strong> " +
          bits.join(" &middot; ") +
          ". Pick a day and time below — no paperwork needed.";
        banner.hidden = false;

        var noteEl = document.getElementById("cal-note");
        if (noteEl && !noteEl.value) {
          noteEl.value = "From 2-minute plan check: " + bits.join(", ") + ".";
        }
      }
    }
  }

  hydrateFromParams();
})();
