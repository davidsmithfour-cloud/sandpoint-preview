/* Sandpoint Private Wealth — introductory questionnaire
 *
 * Swap or edit SANDPOINT_QUESTIONNAIRE.questions when the research
 * file (questionnaire-research.md) is revised. No build step required.
 * Answers stay in sessionStorage in this draft and are never sent.
 */
(function (global) {
  "use strict";

  var STORAGE = "sandpointStartAnswers";
  var VERSION = "2026-11-10-r1";

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function firstName(a) {
    if (!a || !a.firstName) return "";
    var w = String(a.firstName).trim().split(/\s+/)[0];
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  function nameComma(a) {
    var n = firstName(a);
    return n ? n + ", " : "";
  }
  function youSpend(a) {
    return a && a.household === "couple" ? "you and your spouse" : "you";
  }

  var WORRIES = {
    lasts: {
      label: "Will our money last?",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through how long a plan might last (no obligation).",
      offer: "a short educational workshop on making savings last in retirement"
    },
    ss: {
      label: "When to claim Social Security",
      resultsH: function () { return "Here is a conservative look if Social Security is claimed as you described."; },
      ctaSub: "If you’d like, we can walk through Social Security timing and taxes together (no obligation).",
      offer: "an educational workshop on Social Security timing"
    },
    health: {
      label: "Health coverage before Medicare, or Medicare costs",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through healthcare costs in retirement (no obligation).",
      offer: "an educational guide to Medicare and coverage before 65"
    },
    taxes: {
      label: "Taxes, Roth conversions, or required distributions",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through taxes, Roth conversions and required distributions (no obligation).",
      offer: "an educational workshop on Roth conversions and withdrawals"
    },
    market: {
      label: "A market drop early in retirement",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through planning for a market drop early in retirement (no obligation).",
      offer: "an educational explainer on spending guardrails after a down year"
    },
    spend: {
      label: "How much we can reasonably spend",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through a reasonable spending plan (no obligation).",
      offer: "an educational workshop on spending in retirement"
    },
    spouse: {
      label: "Providing for a spouse, or leaving money for family",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through planning for a spouse or for family (no obligation).",
      offer: "an educational guide to providing for a spouse and heirs"
    },
    ltc: {
      label: "Long-term care later on",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can walk through planning for later healthcare costs (no obligation).",
      offer: "an educational guide to planning for later healthcare costs"
    },
    advisor: {
      label: "Whether an advisor would help, and what a fair fee looks like",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can talk through how we work and how we are paid (no obligation).",
      offer: "a short explainer of how a fee-only adviser is paid"
    },
    unsure: {
      label: "I’m not sure yet",
      resultsH: function (a) {
        var n = firstName(a);
        return n ? n + ", here is a conservative look at a path like yours." : "Here is a conservative look at a path like yours.";
      },
      ctaSub: "If you’d like, we can start with whatever is on your mind (no obligation).",
      offer: "an educational workshop on the decisions that come up near retirement"
    }
  };

  /* Nine questions from questionnaire-research.md, taken from questionnaire-research.md and used under the firm name Sandpoint Private Wealth. */
  var QUESTIONS = [
    {
      id: "firstName",
      type: "text",
      prompt: "What should we call you?",
      help: "Just your first name is plenty.",
      autocomplete: "given-name",
      label: "First name"
    },
    {
      id: "age",
      type: "single",
      prompt: function (a) { return "Nice to meet you, " + (firstName(a) || "there") + ". Which of these is closest to your age?"; },
      options: [
        { value: "50-54", label: "50–54" },
        { value: "55-59", label: "55–59" },
        { value: "60-64", label: "60–64" },
        { value: "65-69", label: "65–69" },
        { value: "70plus", label: "70 or older" }
      ]
    },
    {
      id: "household",
      type: "single",
      prompt: "Are you planning just for yourself, or with a spouse or partner?",
      options: [
        { value: "single", label: "Just me" },
        { value: "couple", label: "Me and my spouse or partner" }
      ]
    },
    {
      id: "timing",
      type: "single",
      prompt: "Where are you on the path to retirement?",
      options: [
        { value: "retired", label: "Already retired" },
        { value: "1-2", label: "Within the next 1–2 years" },
        { value: "3-5", label: "In about 3–5 years" },
        { value: "5plus", label: "More than 5 years away" },
        { value: "unsure", label: "I’m still figuring that out" }
      ]
    },
    {
      id: "worry",
      type: "single",
      prompt: function (a) { var n=firstName(a); return n ? n + ", what’s weighing on you most right now?" : "What’s weighing on you most right now?"; },
      help: "Pick the one that feels closest. You can mention others later.",
      options: Object.keys(WORRIES).map(function (k) { return { value: k, label: WORRIES[k].label }; })
    },
    {
      id: "spending",
      type: "single",
      prompt: function (a) {
        return "In a typical year, about how much do " + youSpend(a) + " spend, not counting income taxes?";
      },
      help: "A round number is fine. Include housing, health premiums, travel, and gifts: the life you actually live.",
      options: [
        { value: "under50", label: "Under $50,000" },
        { value: "50-75", label: "$50,000–$75,000" },
        { value: "75-100", label: "$75,000–$100,000" },
        { value: "100-150", label: "$100,000–$150,000" },
        { value: "150-250", label: "$150,000–$250,000" },
        { value: "over250", label: "More than $250,000" },
        { value: "unsure", label: "I’m not sure yet" }
      ]
    },
    {
      id: "ss",
      type: "single",
      prompt: "What’s your current plan for Social Security?",
      help: function (a) {
        return a && a.household === "couple"
          ? "If two of you will claim, start with the higher earner’s plan. We can go into both later."
          : "";
      },
      options: [
        { value: "62", label: "Claim as early as 62" },
        { value: "fra", label: "Claim around full retirement age (about 66–67)" },
        { value: "70", label: "Wait until 70" },
        { value: "collecting", label: "Already collecting" },
        { value: "undecided", label: "I haven’t decided" }
      ]
    },
    {
      id: "accounts",
      type: "single",
      prompt: "Where does most of your retirement savings live today?",
      help: "Retirement accounts, brokerage, and cash, not your home.",
      options: [
        { value: "pretax", label: "Mostly pre-tax (401(k), traditional IRA, 403(b))" },
        { value: "roth", label: "Mostly Roth" },
        { value: "taxable", label: "Mostly taxable brokerage or cash" },
        { value: "mix", label: "A fairly even mix of those" },
        { value: "unsure", label: "I’m not sure" }
      ]
    },
    {
      id: "assets",
      type: "single",
      prompt: "This helps us point you to the right next step. About how much do you have in investable savings?",
      help: "Retirement accounts, brokerage, and cash. You can leave out the value of your home.",
      options: [
        { value: "under500", label: "Under $500,000" },
        { value: "mid500", label: "$500,000–$1 million" },
        { value: "1to2_5", label: "$1 million–$2.5 million" },
        { value: "2_5to5", label: "$2.5 million–$5 million" },
        { value: "5plus", label: "$5 million or more" },
        { value: "preferTalk", label: "I’d rather talk through this with someone" }
      ]
    }
  ];

  function routeFor(assets) {
    if (assets === "under500") return "start-resources.html";
    if (assets === "mid500" || assets === "preferTalk") return "start-learn.html";
    if (assets === "1to2_5" || assets === "2_5to5" || assets === "5plus") return "start-results.html";
    return "start-resources.html";
  }

  function loadAnswers() {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE) || "{}");
    } catch (e) {
      return {};
    }
  }
  function saveAnswers(a) {
    a.version = VERSION;
    try { sessionStorage.setItem(STORAGE, JSON.stringify(a)); } catch (e) {}
  }
  function clearAnswers() {
    try { sessionStorage.removeItem(STORAGE); } catch (e) {}
  }

  function textOf(val, a) {
    if (typeof val === "function") return val(a) || "";
    return val || "";
  }

  /* ---------- start.html engine ---------- */
  function bootStart() {
    var intro = document.getElementById("screen-intro");
    var panel = document.getElementById("screen-q");
    var live = document.getElementById("q-live");
    if (!intro || !panel) return;

    var answers = loadAnswers();
    var step = -1; /* -1 intro, 0..8 questions, 9 consent */

    function announce(msg) {
      if (live) live.textContent = msg;
    }
    function setProgress(i) {
      var lab = document.getElementById("q-progress-label");
      var bar = document.getElementById("q-bar-fill");
      if (!lab || !bar || i < 0) return;
      if (i < QUESTIONS.length) {
        lab.innerHTML = "<span>Question " + (i + 1) + " of " + QUESTIONS.length + "</span>";
        bar.style.width = Math.round(((i + 1) / QUESTIONS.length) * 100) + "%";
      } else {
        lab.innerHTML = "<span>Last step</span>";
        bar.style.width = "100%";
      }
    }
    function focusTitle() {
      var h = panel.querySelector("h1, .q-title");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }

    function showIntro() {
      document.body.classList.remove("has-consent-dock");
      step = -1;
      intro.hidden = false;
      panel.hidden = true;
      announce("Welcome. Let’s get a clear picture of your retirement.");
    }

    function renderQuestion() {
      document.body.classList.remove("has-consent-dock");
      intro.hidden = true;
      panel.hidden = false;
      var q = QUESTIONS[step];
      var existing = answers[q.id];
      var prompt = textOf(q.prompt, answers);
      var help = textOf(q.help, answers);
      setProgress(step);
      var html = "";
      html += '<div class="q-nav"><button type="button" class="q-back" id="q-back">Back</button></div>';
      html += '<div class="q-progress-wrap" aria-hidden="false">';
      html += '<div class="q-progress-label" id="q-progress-label"></div>';
      html += '<div class="q-bar" role="presentation"><span id="q-bar-fill"></span></div></div>';
      html += '<h1 class="q-title" id="q-heading">' + escapeHtml(prompt) + "</h1>";
      if (help) html += '<p class="q-help">' + escapeHtml(help) + "</p>";

      if (q.type === "text") {
        html += '<div class="q-field"><label for="q-input">' + escapeHtml(q.label || "Your answer") + "</label>";
        html += '<input class="q-input" id="q-input" type="text" autocomplete="' + (q.autocomplete || "off") + '" maxlength="40" value="' + escapeHtml(existing || "") + '"></div>';
        html += '<div class="q-actions"><button type="button" class="q-btn" id="q-next">Continue</button></div>';
      } else {
        html += '<ul class="q-opts" role="listbox" aria-labelledby="q-heading" id="q-opts">';
        (q.options || []).forEach(function (opt, i) {
          var on = existing === opt.value ? " is-on" : "";
          html += '<li><button type="button" class="q-opt' + on + '" role="option" aria-selected="' + (existing === opt.value ? "true" : "false") + '" data-value="' + escapeHtml(opt.value) + '" id="opt-' + i + '">' + escapeHtml(opt.label) + "</button></li>";
        });
        html += "</ul>";
      }
      panel.innerHTML = html;
      setProgress(step);
      announce("Question " + (step + 1) + " of " + QUESTIONS.length + ". " + prompt);
      focusTitle();

      document.getElementById("q-back").addEventListener("click", goBack);
      if (q.type === "text") {
        var input = document.getElementById("q-input");
        var next = document.getElementById("q-next");
        function sync() { next.disabled = !input.value.trim(); }
        sync();
        input.addEventListener("input", sync);
        input.addEventListener("keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); if (!next.disabled) chooseText(); }
        });
        next.addEventListener("click", chooseText);
        setTimeout(function () { input.focus(); }, 20);
      } else {
        panel.querySelectorAll(".q-opt").forEach(function (btn) {
          btn.addEventListener("click", function () { choose(btn.getAttribute("data-value")); });
        });
      }
    }

    function renderConsent() {
      document.body.classList.add("has-consent-dock");
      intro.hidden = true;
      panel.hidden = false;
      setProgress(QUESTIONS.length);
      panel.innerHTML =
        '<div class="q-nav"><button type="button" class="q-back" id="q-back">Back</button></div>' +
        '<div class="q-progress-wrap"><div class="q-progress-label" id="q-progress-label"></div>' +
        '<div class="q-bar" role="presentation"><span id="q-bar-fill"></span></div></div>' +
        '<h1 class="q-title" id="q-heading">Before we show your results</h1>' +
        "<p>Sandpoint Private Wealth will use the answers you just gave to prepare a plain-English summary of your answers and to see whether we may be able to help. This is not an advisory relationship, and it is not personalized investment, tax, or legal advice.</p>" +
        "<p>We will not sell your information. You can read our <a href=\"privacy.html\">Privacy Notice</a> and ask us to delete your answers at any time. If you later leave a phone number or email, we will use it only to follow up on this request or to send the educational materials you choose.</p>" +
        '<p class="ph-block">In this draft, nothing is sent anywhere. Your answers stay in this browser only. <span class="ph">[PLACEHOLDER: before launch, confirm the vendor, storage, retention, and how to request deletion.]</span></p>' +
        '<div class="q-actions q-actions--inline q-actions--dock"><div class="q-actions-inner">' +
        '<div class="q-check"><input id="q-agree" type="checkbox"><label for="q-agree">I agree to the Privacy Notice and to Sandpoint Private Wealth using my answers to prepare my results.</label></div>' +
        '<p class="q-actions-hint" id="q-see-hint">Check the box above, then press See my results.</p>' +
        '<button type="button" class="q-btn" id="q-see" disabled>See my results</button>' +
        '<button type="button" class="q-btn q-btn--ghost" id="q-reset">Start over</button></div></div>';
      setProgress(QUESTIONS.length);
      announce("Before we show your results. Please review the Privacy Notice and confirm consent.");
      focusTitle();
      document.getElementById("q-back").addEventListener("click", goBack);
      var box = document.getElementById("q-agree");
      var see = document.getElementById("q-see");
      var hint = document.getElementById("q-see-hint");
      function syncSee() {
        see.disabled = !box.checked;
        if (hint) hint.hidden = box.checked;
      }
      box.addEventListener("change", syncSee);
      see.addEventListener("click", function () {
        if (!box.checked) return;
        answers.consentAt = new Date().toISOString();
        answers.consent = true;
        answers.version = VERSION;
        saveAnswers(answers);
        window.location.href = routeFor(answers.assets);
      });
      document.getElementById("q-reset").addEventListener("click", function () {
        clearAnswers();
        answers = {};
        showIntro();
      });
    }

    function chooseText() {
      var v = (document.getElementById("q-input").value || "").trim();
      if (!v) return;
      answers.firstName = v;
      saveAnswers(answers);
      step += 1;
      renderQuestion();
    }
    function choose(value) {
      var q = QUESTIONS[step];
      answers[q.id] = value;
      saveAnswers(answers);
      if (step + 1 < QUESTIONS.length) {
        step += 1;
        renderQuestion();
      } else {
        step = QUESTIONS.length;
        renderConsent();
      }
    }
    function goBack() {
      if (step <= 0) { showIntro(); return; }
      if (step >= QUESTIONS.length) { step = QUESTIONS.length - 1; renderQuestion(); return; }
      step -= 1;
      renderQuestion();
    }

    document.getElementById("q-start").addEventListener("click", function () {
      step = 0;
      renderQuestion();
    });

    function allQuestionsAnswered() {
      return QUESTIONS.every(function (q) {
        var v = answers[q.id];
        return v != null && String(v).trim() !== "";
      });
    }
    if (allQuestionsAnswered() && !answers.consent) {
      step = QUESTIONS.length;
      renderConsent();
    } else {
      showIntro();
    }
  }

  /* ---------- outcome pages ---------- */
  function methodologyHtml() {
    return (
      '<details class="method"><summary>Methodology and assumptions</summary>' +
      '<div class="ph-block"><p><strong>[PLACEHOLDER: methodology and assumptions — CCO to review before any public use]</strong></p>' +
      "<ul>" +
      "<li>Assumed annual returns: <span class=\"ph\">[PLACEHOLDER]</span></li>" +
      "<li>Inflation: <span class=\"ph\">[PLACEHOLDER]</span></li>" +
      "<li>Time horizon: <span class=\"ph\">[PLACEHOLDER]</span></li>" +
      "<li>Spending: <span class=\"ph\">[PLACEHOLDER]</span></li>" +
      "<li>Number of simulations: <span class=\"ph\">[PLACEHOLDER]</span></li>" +
      "<li>Illustrative fee, if required to be shown net of fees: <span class=\"ph\">[PLACEHOLDER]</span></li>" +
      "</ul>" +
      "<p>Your results are a plain-English summary of the answers you gave, plus general planning topics that may be relevant. They are not a calculation, a projection, a forecast, or a view of any client’s results. The planning moves named are general ideas anyone might consider, not a recommendation, and not a result of hiring Sandpoint Private Wealth.</p>" +
      "<p>The Shiller CAPE chart uses monthly S&amp;P 500 Shiller CAPE (cyclically adjusted price-to-earnings) figures published by Robert Shiller, as reported on multpl.com, retrieved November 12, 2026. The latest observation shown is 40.24 on November 11, 2026, labeled 40.2 on the chart. The December 1999 figure is 44.19, labeled 44.2. The December 2001 figure is 30.50, labeled 30.5. The long-term average of 17.45 (labeled 17.4) is Multpl’s mean for the full history since 1871, not the average of the 1995–2026 window. The −49.1% figure is the S&amp;P 500 price decline from the closing high of 1,527.46 on March 24, 2000 to the closing low of 776.76 on October 9, 2002: (1,527.46 − 776.76) ÷ 1,527.46. It is the change in the index level only and does not include dividends. The index did not close above that March 2000 high again until May 30, 2007. CAPE is a valuation measure, not a forecast and not a market-timing signal. A high reading is not a prediction of a decline, and it is not a recommendation to buy or sell. The 2000–2002 decline is history, not a forecast of future returns.</p>" +
      "</div></details>"
    );
  }
  function chartHtml() {
      var capeAlt = "Line chart of the S&amp;P 500 Shiller CAPE ratio from 1995 through November 11, 2026. The ratio reaches a record 44.2 in December 1999, labeled CAPE peak, and stands at 40.2 as of November 11, 2026, near that peak and well above the long-term average of 17.4. A callout states that the S&amp;P 500 then fell 49.1% from its March 24, 2000 close of 1,527.46 to its October 9, 2002 close of 776.76, a historical price decline, not a forecast.";
      return (
        '<figure class="chart-frame">' +
        '<div class="chart-crop"><picture>' +
        '<source type="image/webp" srcset="images/cape-chart.webp">' +
        '<img src="images/cape-chart.jpg" width="1600" height="1000" alt="' + capeAlt + '">' +
        "</picture></div>" +
        "<figcaption class=\"chart-disclaimer\">Historical Shiller CAPE data, not a projection or guarantee. A high reading is not a forecast of a market decline. The −49.1% figure is the S&amp;P 500’s price decline from the March 24, 2000 close (1,527.46) to the October 9, 2002 close (776.76); it does not include dividends, and it is history, not a forecast. Source for CAPE: Robert Shiller, via multpl.com, as of November 11, 2026.</figcaption>" +
        "</figure>"
      );
  }

  function capeBlockHtml() {
    var p1 = "The Shiller CAPE ratio reached a record 44.2 in December 1999. A few months later, on March 24, 2000, the S&P 500 closed at a then-record 1,527.46. From that close to a low of 776.76 on October 9, 2002, the index fell 49.1%. That is the change in the index level only (it does not include dividends), and it is history, not a prediction that a similar decline will occur from today’s CAPE of 40.2. The index did not close above that March 2000 high again until May 30, 2007.";
    var p2 = "A high CAPE is not a market-timing signal, and it is not a prediction that 2000–2002 will repeat. Similar valuation levels have been followed by both weaker and stronger subsequent markets. There is also real uncertainty around how much companies will keep spending on artificial intelligence, and around ordinary market volatility.";
    var invite = "Talk with the team at Sandpoint Private Wealth about making sense of your portfolio, and about planning choices that can help you live and spend with more confidence.";
    return (
      '<section class="cape-block" aria-labelledby="cape-h">' +
      '<h2 class="q-title" id="cape-h">Valuations today are in a historically elevated range.</h2>' +
      chartHtml("cape") +
      '<p class="chart-support">' + escapeHtml(p1) + "</p>" +
      "<p>" + escapeHtml(p2) + "</p>" +
      '<div class="contrib-beat"><p>' + escapeHtml(invite) + "</p></div>" +
      "</section>"
    );
  }
  function contribCopy() {
    return "You’ve spent years contributing to your retirement. The math can look different, in ways that surprise people, once those contributions stop and withdrawals begin. Talk with the team at Sandpoint Private Wealth about planning choices that can help you retire and spend with more confidence.";
  }
  function personalBeat(answers) {
    var n = firstName(answers);
    var key = answers && answers.worry;
    var w = WORRIES[key] || WORRIES.unsure;
    if (!key || key === "unsure") {
      return n
        ? n + ", you weren’t sure yet what is weighing on you most."
        : "You weren’t sure yet what is weighing on you most.";
    }
    return n
      ? n + ", you said “" + w.label + "” is weighing on you."
      : "You said “" + w.label + "” is weighing on you.";
  }
  function thankYouBeat(answers) {
    var n = firstName(answers);
    var thanks = n ? "Thank you, " + n + "." : "Thank you.";
    var key = answers && answers.worry;
    var w = WORRIES[key] || WORRIES.unsure;
    if (!key || key === "unsure") {
      return thanks + " You weren’t sure yet what is weighing on you most.";
    }
    return thanks + " You said “" + w.label + "” is weighing on you.";
  }
  /* ---------- results: plain-English summary + relevant planning moves (Dec 16, 2026) ----------
     The hypothetical fan charts with placeholder "58%" / "91%" figures were removed pending CCO review. */
  function summaryItems(a) {
    a = a || {};
    var items = [];
    var couple = a.household === "couple";
    if (a.household === "couple") items.push(["Who you’re planning with", "You’re planning with your spouse or partner."]);
    else if (a.household === "single") items.push(["Who you’re planning with", "You’re planning just for yourself."]);
    var timing = {
      "retired": "You’re already retired.",
      "1-2": "You expect to retire within the next 1–2 years.",
      "3-5": "You expect to retire in about 3–5 years.",
      "5plus": "Retirement is more than 5 years away.",
      "unsure": "You’re still figuring out when you’ll retire."
    }[a.timing];
    var age = { "50-54": "50–54", "55-59": "55–59", "60-64": "60–64", "65-69": "65–69", "70plus": "70 or older" }[a.age];
    if (timing || age) items.push(["Where you are", (timing ? timing + " " : "") + (age ? "You’re in the " + age + " age range." : "")]);
    var worry = WORRIES[a.worry];
    if (worry) items.push(["What’s weighing on you", a.worry === "unsure" ? "You’re not sure yet what’s weighing on you most." : "“" + worry.label + "”"]);
    var spend = {
      "under50": "under $50,000", "50-75": "$50,000–$75,000", "75-100": "$75,000–$100,000",
      "100-150": "$100,000–$150,000", "150-250": "$150,000–$250,000", "over250": "more than $250,000"
    }[a.spending];
    if (spend) items.push(["Yearly spending", "In a typical year, " + (couple ? "you and your spouse spend" : "you spend") + " about " + spend + ", not counting income taxes."]);
    else if (a.spending === "unsure") items.push(["Yearly spending", "You’re not sure yet how much " + (couple ? "you and your spouse spend" : "you spend") + " in a typical year."]);
    var ss = {
      "62": "Your current plan is to claim as early as 62.",
      "fra": "Your current plan is to claim around full retirement age (about 66–67).",
      "70": "Your current plan is to wait until 70.",
      "collecting": "You’re already collecting Social Security.",
      "undecided": "You haven’t decided when to claim Social Security."
    }[a.ss];
    if (ss) items.push(["Social Security", ss]);
    var acct = {
      "pretax": "Most of your retirement savings is in pre-tax accounts, such as a 401(k) or traditional IRA.",
      "roth": "Most of your retirement savings is in Roth accounts.",
      "taxable": "Most of your retirement savings is in taxable brokerage accounts or cash.",
      "mix": "Your retirement savings is spread fairly evenly across account types.",
      "unsure": "You’re not sure where most of your retirement savings lives today."
    }[a.accounts];
    if (acct) items.push(["Your savings", acct]);
    return items;
  }

  var MOVES = {
    taxes: {
      title: "Taxes on your retirement savings",
      text: function (a) {
        if (a.accounts === "pretax") return "Most of your savings is pre-tax, so withdrawals will be taxed as income. The years between retiring and starting required withdrawals can be a window to look at Roth conversions, and planning ahead for required minimum distributions can shape when and how much you take out.";
        if (a.accounts === "roth") return "Much of your savings is already in Roth accounts. It is still worth planning which accounts you draw from first, and how required withdrawals from any pre-tax accounts fit in.";
        if (a.accounts === "taxable") return "Much of your savings is in taxable accounts. Planning which accounts you draw from, and when, can affect the taxes you pay along the way, including on any pre-tax accounts you hold.";
        return "Where your savings sits (pre-tax, Roth, or taxable) affects the taxes on your withdrawals. Planning ahead for Roth conversions and required minimum distributions can shape when and how much you take out.";
      }
    },
    ss: {
      title: "Social Security timing",
      text: function (a) {
        if (a.ss === "collecting") return "You’re already collecting, so the question becomes how those benefits fit with withdrawals from your savings" + (a.household === "couple" ? ", and how a surviving spouse would be provided for." : ".");
        var plan = { "62": "You plan to claim as early as 62. ", "fra": "You plan to claim around full retirement age. ", "70": "You plan to wait until 70. ", "undecided": "You haven’t decided yet. " }[a.ss] || "";
        return plan + "When you claim changes your monthly benefit for life" + (a.household === "couple" ? ", and for a surviving spouse" : "") + ", and it affects how much you draw from savings in the meantime.";
      }
    },
    income: {
      title: "Where your retirement income comes from",
      text: function () { return "Once paychecks stop, income comes from Social Security, pensions, and withdrawals. Planning the order you draw from your accounts, and how spending adjusts after a down market year, is part of making savings last."; }
    },
    medicare: {
      title: "Medicare and healthcare costs",
      text: function (a) {
        var early = a.timing !== "retired" && (a.age === "50-54" || a.age === "55-59" || a.age === "60-64");
        var s = early ? "If you retire before 65, you’ll need health coverage until Medicare starts. " : "";
        return s + "Medicare premiums can be higher when income is higher (called IRMAA), so the timing of withdrawals and Roth conversions can matter for healthcare costs too.";
      }
    },
    market: {
      title: "Preparing for a market drop early in retirement",
      text: function () { return "A sharp market drop in the first years of retirement matters more than one later on. Keeping some money set aside for near-term spending, and having a plan for adjusting spending, are choices worth talking through."; }
    },
    spending: {
      title: "A spending plan you can live with",
      text: function (a) { return "Knowing roughly what " + (a.household === "couple" ? "you and your spouse" : "you") + " spend in a typical year is the starting point for deciding how much to draw from savings, and how that changes over time."; }
    },
    spouse: {
      title: "Providing for your spouse or family",
      text: function (a) { return a.household === "couple" ? "Planning for the day one spouse is gone includes Social Security survivor benefits, taxes for a surviving spouse filing alone, and keeping accounts and beneficiaries up to date." : "Planning for the people you care about includes keeping beneficiaries up to date and thinking about what you’d like to leave behind."; }
    },
    ltc: {
      title: "Long-term care later on",
      text: function () { return "Care later in life can be a large and unpredictable cost. It helps to think ahead about how it would be paid for, whether from savings, insurance, or a mix."; }
    },
    advisor: {
      title: "Whether an advisor would help, and what it costs",
      text: function () { return "It helps to know how an advisor is paid, what is included, and how that compares with handling things yourself. We’re glad to explain how we work and how we’re paid."; }
    }
  };
  var WORRY_MOVE = { lasts: "income", ss: "ss", health: "medicare", taxes: "taxes", market: "market", spend: "spending", spouse: "spouse", ltc: "ltc", advisor: "advisor" };

  function relevantMoves(a) {
    a = a || {};
    var order = [];
    function add(k) { if (k && order.indexOf(k) < 0) order.push(k); }
    add(WORRY_MOVE[a.worry]);
    if (a.accounts === "pretax" || a.accounts === "mix" || a.accounts === "unsure" || !a.accounts) add("taxes");
    if (a.ss !== "collecting" || a.worry === "ss") add("ss");
    var older = a.age === "60-64" || a.age === "65-69" || a.age === "70plus" || a.timing === "retired" || a.timing === "1-2";
    if (older || a.worry === "health") add("medicare");
    if (a.accounts === "roth" || a.accounts === "taxable") add("taxes");
    add("income"); add("taxes"); add("ss");
    return order.slice(0, 4);
  }

  function summaryHtml(answers) {
    var items = summaryItems(answers);
    if (!items.length) return "";
    var html = '<section class="res-block" aria-labelledby="res-summary-h">';
    html += '<h2 class="res-h" id="res-summary-h">What you told us</h2><dl class="res-summary">';
    items.forEach(function (it) {
      html += '<div class="res-row"><dt>' + escapeHtml(it[0]) + "</dt><dd>" + escapeHtml(it[1]) + "</dd></div>";
    });
    return html + "</dl></section>";
  }
  function movesHtml(answers) {
    var keys = relevantMoves(answers);
    var html = '<section class="res-block" aria-labelledby="res-moves-h">';
    html += '<h2 class="res-h" id="res-moves-h">Planning moves worth a conversation</h2>';
    html += '<p class="res-intro">Based on your answers, these are the topics that may be most relevant to you. They are general ideas, not recommendations.</p>';
    html += '<ol class="res-moves">';
    keys.forEach(function (k, i) {
      var m = MOVES[k];
      html += '<li class="res-move"><span class="res-num" aria-hidden="true">' + (i + 1) + '</span><div><h3>' + escapeHtml(m.title) + "</h3><p>" + escapeHtml(m.text(answers || {})) + "</p></div></li>";
    });
    return html + "</ol></section>";
  }
  function nextStepHtml(answers, opts) {
    opts = opts || {};
    var html = '<section class="res-next" aria-labelledby="res-next-h">';
    html += '<h2 class="res-h" id="res-next-h">Your next step</h2>';
    html += "<p>" + escapeHtml(contribCopy()) + "</p>";
    if (opts.learn) {
      html += "<p>If you later choose to talk with us, the first conversation is an introduction to get acquainted and see whether working together makes sense. Personalized planning begins in a later meeting, if you decide to move forward. Requesting the educational offer does not commit you to anything.</p>";
    } else {
      html += "<p>The first conversation is an introduction: we get acquainted, hear what is on your mind, and see whether working together makes sense. Personalized planning begins in a later meeting, if you decide to move forward. There is no obligation, and it is not personalized advice.</p>";
    }
    if (opts.learn) {
      html += '<div class="res-cta"><a class="btn btn--neon" href="contact.html?topic=educational-guide">Request this educational offer</a></div>';
      html += '<p class="res-alt"><a class="text-link" href="contact.html">Or request a conversation</a></p>';
    } else {
      html += '<div class="res-cta"><a class="btn btn--neon" href="contact.html">Book an introductory consultation</a></div>';
      if (opts.ctaSub) html += '<p class="cta-sub">' + escapeHtml(opts.ctaSub) + "</p>";
    }
    return html + "</section>";
  }

  function resultsHtml(answers, opts) {
    opts = opts || {};
    var level = opts.beatLevel || "h1";
    var html = "";
    if (opts.includeBeat !== false) {
      html += "<" + level + " class=\"q-title\" id=\"outcome-h\">" + escapeHtml(personalBeat(answers)) + "</" + level + ">";
    }
    html += '<p class="q-lead res-lead">Here is a plain-English summary of what you told us, and the planning topics that may be worth talking through. This is a starting point for a conversation, not personalized advice.</p>';
    html += summaryHtml(answers);
    html += movesHtml(answers);
    if (opts.beforeNext) html += opts.beforeNext;
    html += nextStepHtml(answers, opts);
    html += capeBlockHtml();
    return html;
  }

  function bootOutcome() {
    var root = document.getElementById("q-outcome");
    if (!root) return;
    var answers = loadAnswers();
    var kind = root.getAttribute("data-kind"); /* results | learn | resources */
    var n = firstName(answers);
    var w = WORRIES[answers.worry] || WORRIES.unsure;
    var hello = n ? n : "there";
    var html = "";

    if (kind === "resources") {
      html += '<p class="q-kicker">A place to start</p>';
      html += "<h1>Thank you, " + escapeHtml(hello) + ".</h1>";
      html += "<p>We typically work with households who have $1 million or more in investable savings. That doesn’t make your questions any less important. Here are some reputable places to start.</p>";
      html += '<ul class="resource-list">' +
        '<li><a href="https://www.ssa.gov/">Social Security (ssa.gov)</a></li>' +
        '<li><a href="https://www.medicare.gov/">Medicare (medicare.gov)</a></li>' +
        '<li><a href="https://www.consumerfinance.gov/consumer-tools/retirement/">Consumer Financial Protection Bureau: retirement resources</a></li>' +
        "</ul>";
      html += '<p class="ph-block">[PLACEHOLDER: an educational page or guide, once counsel has approved it, may be offered here without asking for a phone number.]</p>';
      html += '<p class="q-note">These links are public resources. They are not Sandpoint Private Wealth publications, and they are not a recommendation or an offer of advisory services.</p>';
      html += '<p><a class="text-link" href="index.html">Back to home</a></p>';
    } else if (kind === "learn") {
      html += '<p class="q-kicker">An invitation to learn more</p>';
      html += "<h1 id=\"outcome-h\">" + escapeHtml(thankYouBeat(answers)) + "</h1>";
      html += "<p>You’re invited to " + escapeHtml(w.offer) + ". This is an educational offer, not a consultation and not personalized advice.</p>";
      html += '<p class="ph-block">[PLACEHOLDER offer: workshop, planning guide, or recorded explainer — counsel to approve the format, content, and any registration.]</p>';
      html += resultsHtml(answers, { includeBeat: false, learn: true });
      html += methodologyHtml();
    } else {
      html += '<p class="q-kicker">Your results</p>';
      if (answers.age === "50-54" && (answers.timing === "5plus" || answers.timing === "unsure")) {
        html += "<p>Sandpoint Private Wealth focuses on people 55 and older who are near or in retirement. An introductory conversation can still be appropriate.</p>";
      }
      html += resultsHtml(answers, { beatLevel: "h1", includeBeat: true, ctaSub: w.ctaSub });
      html += methodologyHtml();
    }
    root.innerHTML = html;
  }

  /* contact.html?topic=educational-guide (from start-learn): prefill the optional message so the request reads naturally. */
  function bootContactTopic() {
    var msg = document.getElementById("message");
    if (!msg || msg.value) return;
    var topic = "";
    try { topic = new URLSearchParams(window.location.search).get("topic") || ""; } catch (e) { return; }
    if (topic === "educational-guide") {
      msg.value = "I would like to receive the educational materials offered after the questionnaire.";
    }
  }

  function bootContact() {
    bootContactTopic();
    var box = document.getElementById("from-start");
    if (!box) return;
    var a = loadAnswers();
    if (!a || !a.consent) return;
    var n = firstName(a);
    var w = WORRIES[a.worry];
    var parts = [];
    if (n) parts.push("Hello, " + n + ".");
    if (w) parts.push("You mentioned that “" + w.label + "” is weighing on you.");
    parts.push("An introductory consultation is a conversation about that question. It is not a plan, a portfolio, or a recommendation.");
    box.hidden = false;
    box.innerHTML = "<p>" + escapeHtml(parts.join(" ")) + "</p>";
  }

  global.SANDPOINT_QUESTIONNAIRE = {
    version: VERSION,
    questions: QUESTIONS,
    worries: WORRIES,
    routeFor: routeFor,
    loadAnswers: loadAnswers,
    saveAnswers: saveAnswers
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
  function init() {
    if (document.getElementById("screen-intro")) bootStart();
    if (document.getElementById("q-outcome")) bootOutcome();
    if (document.getElementById("from-start") || document.getElementById("message")) bootContact();
  }
})(window);
