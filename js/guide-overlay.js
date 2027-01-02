/* ==========================================================================
   Sandpoint Private Wealth — Adaptive 2-Minute Planning Guide Overlay
   Runs directly over the live scrollable site on every page and start.html.
   Strictly <=5 adaptive steps, <=4 options per step (3 choices + Other).
   Plain vanilla JS, zero external libraries.
   ========================================================================== */
(function () {
  "use strict";

  var REDUCE_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Adaptive State ---------- */
  var state = {
    open: false,
    minimized: false,
    inChart: false,
    answeredOrder: [],  // question ids answered via card or typed input
    age: null,          // numeric age, e.g. 45, 48, 60, 68
    ageLabel: null,
    retireYrs: null,    // numeric years until retirement (0 if already retired)
    timelineLabel: null,
    assets: null,       // numeric dollars
    assetTier: null,    // "under-500k" | "500k-1m" | "1m-3m" | "3m-5m" | "5m+"
    assetLabel: null,
    spending: null,     // numeric annual dollars
    spendingLabel: null,
    income: null,       // LS-35: annual earned income while working (null = skipped / not asked)
    incomeDone: false,  // income step answered or skipped
    incomeLabel: null,
    mix: "pretax",      // optional extracted mix ("pretax" | "balanced" | "roth-taxable")
    mixMentioned: false,
    priority: null,     // "taxes" | "lasting" | "goals" | "ss-medicare" | "legacy" | "custom"
    priorityLabel: null,
    role: null,
    chartMode: "before",
    afterUnlocked: false,
    meetingType: "30",
    meetingFormat: "video"
  };

  var INITIAL_STATE = JSON.parse(JSON.stringify(state));
  var ALL_STEPS = ["age", "timeline", "assets", "spending", "income", "priority"];
  /* LS-35: optional income step, only for people who are not yet retired. */
  var INCOME_CHOICES = [
    { label: "Under $150k",   mid: 120000 },
    { label: "$150k–$300k",   mid: 225000 },
    { label: "$300k–$500k",   mid: 400000 },
    { label: "$500k+",        mid: 550000 }
  ];
  function incomeStepApplies() { return state.retireYrs !== null && state.retireYrs > 0; }

  function isAnswered(id) {
    if (id === "age") return state.age !== null;
    if (id === "timeline") return state.retireYrs !== null;
    if (id === "assets") return state.assets !== null;
    if (id === "spending") return state.spending !== null;
    if (id === "income") return !incomeStepApplies() || state.incomeDone;
    if (id === "priority") return state.priority !== null;
    return false;
  }

  function remainingSteps() {
    return ALL_STEPS.filter(function (id) { return !isAnswered(id); });
  }

  /* ---------- Spending Choices (same 4 for everyone, Dec 20, 2026) ----------
     Modeled annual spending sits near the top of each range (conservative planning). */
  var SPENDING_CHOICES = [
    { label: "$75k–$125k",  mid: 115000 },
    { label: "$125k–$200k", mid: 185000 },
    { label: "$200k–$400k", mid: 350000 },
    { label: "$400k+",      mid: 450000 }
  ];

  /* LS-35 (Dec 23, 2026): the "After" (coordinated plan) view assumes spending toward the
     LOWER end of the chosen range. "Before" keeps the near-top-of-range values above.
     A custom typed spending amount is modeled about 10% lower in the After view. */
  var SPENDING_AFTER_LOW = { 115000: 85000, 185000: 135000, 350000: 225000, 450000: 400000 };
  function afterSpendingAmount() {
    var s = state.spending;
    if (!s) return null;
    if (SPENDING_AFTER_LOW[s]) return SPENDING_AFTER_LOW[s];
    return Math.round(s * 0.9 / 1000) * 1000;
  }

  /* ---------- Top-Nav Summary Cards ---------- */
  var NAV_SUMMARIES = {
    "who-we-help.html": {
      title: "Who We Help",
      tag: "Retirees & pre-retirees",
      points: [
        "Households building toward or living in retirement with $500,000+ in investable savings.",
        "People who want income, taxes, Social Security, and Medicare coordinated together.",
        "Direct relationship with one dedicated advisor."
      ]
    },
    "why-advisor.html": {
      title: "Why an Advisor",
      tag: "Coordination over guesswork",
      points: [
        "Withdrawals, tax brackets, Medicare IRMAA, and Social Security all interact.",
        "Ongoing discipline helps prevent costly timing mistakes during volatile markets.",
        "Fee-only structure with a transparent tiered schedule."
      ]
    },
    "services.html": {
      title: "Services & Fees",
      tag: "Fee-only planning",
      points: [
        "Retirement income planning, multi-year Roth conversion strategy, and Social Security timing.",
        "Tiered advisory fee: 0.75% up to $2M, 0.60% from $2M–$5M, 0.40% over $5M.",
        "Minimum $500,000 in assets under management."
      ]
    },
    "process.html": {
      title: "Our Process",
      tag: "Three clear steps",
      points: [
        "Meeting 1: Introductory conversation to get acquainted and decide on fit — no paperwork needed.",
        "Meeting 2: Where personalized planning begins — the team presents your plan and walks through the numbers.",
        "Ongoing: Formal reviews plus quick check-ins as life and tax laws shift."
      ]
    },
    "about.html": {
      title: "About the Founder",
      tag: "Scottsdale, AZ",
      points: [
        "Founded by David B. Smith IV, Founder & Wealth Advisor.",
        "Built lean so more of your savings stay working for you.",
        "Plain-English conversations without product sales."
      ]
    },
    "contact.html": {
      title: "Contact / Schedule",
      tag: "Start with a conversation",
      points: [
        "Meet by video call or in person in Scottsdale.",
        "No paperwork or account statements needed for our first meeting.",
        "An introductory meeting to get acquainted and see if we are a good fit."
      ]
    }
  };

  /* ---------- Tiered Fee Schedule ---------- */
  function calcFeeInfo(assets) {
    var a = assets || 1500000;
    var annualFee = 0;
    if (a <= 2000000) {
      annualFee = a * 0.0075;
    } else if (a <= 5000000) {
      annualFee = 2000000 * 0.0075 + (a - 2000000) * 0.0060;
    } else {
      annualFee = 2000000 * 0.0075 + 3000000 * 0.0060 + (a - 5000000) * 0.0040;
    }
    var blended = annualFee / a;
    var pct = (blended * 100).toFixed(2) + "%";
    var detail = a <= 2000000
      ? "Modeled net of 0.75% advisory fee"
      : a <= 5000000
        ? "Modeled net of " + pct + " blended fee (0.75% up to $2M, 0.60% above)"
        : "Modeled net of " + pct + " blended fee (0.75% / 0.60% / 0.40% tiers)";
    return { rate: blended, label: detail, pct: pct };
  }

  function formatMoneyShort(v) {
    if (v <= 0) return "$0";
    if (v >= 1000000) {
      var m = v / 1000000;
      return "$" + (Math.abs(m - Math.round(m)) < 0.05 ? Math.round(m) : m.toFixed(1)) + "M";
    }
    return "$" + Math.round(v / 1000) + "k";
  }

  function tierForAssets(val) {
    if (val < 500000) return "under-500k";
    if (val < 1000000) return "500k-1m";
    if (val < 3000000) return "1m-3m";
    if (val < 5000000) return "3m-5m";
    return "5m+";
  }

  /* ---------- Smart Plain-English Parser (runs on chat bar & Other inputs) ---------- */
  function parseUserText(raw, contextStep) {
    var txt = (raw || "").trim();
    var low = txt.toLowerCase();
    var found = [];

    // Role / occupation
    var roleMatch = low.match(/\b(doctor|physician|surgeon|dentist|engineer|attorney|lawyer|business owner|executive|teacher|nurse|pilot|professor|architect|cpa|consultant|entrepreneur)\b/);
    if (roleMatch && !state.role) state.role = roleMatch[1];

    // 1. Age
    var ageMatch =
      low.match(/(?:i(?:'|’)?m|am|age|turning|currently)\s+(?:a\s+)?(\d{2})(?:\s*(?:-|\s)?year(?:s)?(?:-|\s)?old)?\b/) ||
      low.match(/\b(\d{2})\s*(?:-|\s)?year(?:s)?(?:-|\s)?old\b/) ||
      low.match(/\b(\d{2})\s*y\.?o\.?\b/);
    if (!ageMatch && contextStep === "age") {
      var bareAge = low.match(/\b(\d{2})\b/);
      if (bareAge) ageMatch = bareAge;
    }
    if (ageMatch) {
      var ageNum = parseInt(ageMatch[1], 10);
      if (ageNum >= 22 && ageNum <= 92) {
        state.age = ageNum;
        state.ageLabel = "Age " + ageNum;
        found.push(state.ageLabel);
      }
    }

    // 2. Retirement timeline / target age
    if (/\balready\s+retired\b|\bretired\s+now\b|\bcurrently\s+retired\b|\bi\s+retired\b|^retired$/.test(low)) {
      state.retireYrs = 0;
      state.timelineLabel = "Already retired";
      found.push("Already retired");
    } else {
      var inYrs =
        low.match(/retir\w*\s+(?:in\s+)?(?:about\s+|around\s+)?(\d{1,2})\s*(?:yr|year)/) ||
        low.match(/(\d{1,2})\s*(?:yr|year)s?\s+(?:from|away|until|to)\s+retir/) ||
        (contextStep === "timeline" ? low.match(/\b(\d{1,2})\s*(?:yr|year)?s?\b/) : null);
      var atAge = low.match(/retir\w*\s+at\s+(?:age\s+)?(\d{2})\b/);
      if (atAge) {
        var targetAge = parseInt(atAge[1], 10);
        var diff = state.age ? Math.max(0, targetAge - state.age) : Math.max(1, targetAge - 58);
        state.retireYrs = diff;
        state.timelineLabel = diff === 0 ? "Already retired" : "Retiring at " + targetAge;
        found.push(state.timelineLabel);
      } else if (inYrs) {
        var yrs = parseInt(inYrs[1], 10);
        if (yrs >= 0 && yrs <= 45) {
          state.retireYrs = yrs;
          state.timelineLabel = yrs === 0 ? "Already retired" : "Retiring in " + yrs + (yrs === 1 ? " yr" : " yrs");
          found.push(state.timelineLabel);
        }
      } else if (/\bnext\s+year\b|\bsoon\b|\bthis\s+year\b/.test(low)) {
        state.retireYrs = 1;
        state.timelineLabel = "Retiring in 1 yr";
        found.push(state.timelineLabel);
      }
    }

    // 3. Dollar amounts (investable assets vs annual/monthly spending)
    var moneyRe = /\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(m|mil|million|k|thousand)?\b|\b(\d+(?:\.\d+)?)\s*(million|mil|m|k)\b/gi;
    var m;
    while ((m = moneyRe.exec(low)) !== null) {
      var rawNum = (m[1] || m[3]).replace(/,/g, "");
      var num = parseFloat(rawNum);
      var unit = (m[2] || m[4] || "").toLowerCase();
      var val = num;
      if (unit.startsWith("m")) val = num * 1000000;
      else if (unit.startsWith("k") || unit.startsWith("t")) val = num * 1000;
      else if (val < 20 && contextStep === "assets") val = val * 1000000;
      else if (val < 900 && contextStep === "spending") val = val * 1000;

      var around = low.slice(Math.max(0, m.index - 24), Math.min(low.length, m.index + m[0].length + 24));
      var isMonthly = /\/\s*mo|per\s*mo|a\s*month|monthly/.test(around);
      var isSpend = /spend|living|need|income|\/yr|a\s*year|per\s*year|annual|month|budget|expense/.test(around) ||
                    (contextStep === "spending" && val < 800000);
      if (isMonthly && val < 70000) {
        val = val * 12;
        isSpend = true;
      }
      if (isSpend && val >= 18000 && val <= 900000) {
        state.spending = val;
        state.spendingLabel = formatMoneyShort(val) + "/yr spending";
        found.push(state.spendingLabel);
      } else if (val >= 50000) {
        state.assets = val;
        state.assetTier = tierForAssets(val);
        state.assetLabel = formatMoneyShort(val) + " saved";
        found.push(formatMoneyShort(val));
      }
    }
    if (!state.assets && /under\s*\$?\s*500\s*k|less\s*than\s*\$?\s*500/i.test(low)) {
      state.assets = 350000;
      state.assetTier = "under-500k";
      state.assetLabel = "Under $500k";
      found.push("Under $500k");
    }

    // 4. Account mix (stored for simulation nuance, never adds an extra question)
    if (/\b401\s*\(?k\)?\b|\bira\b|\bpre[\s-]?tax\b|\b403\s*\(?b\)?\b|\btraditional\b/.test(low) && !/\broth\b/.test(low)) {
      state.mix = "pretax";
      state.mixMentioned = true;
      found.push("Pre-tax 401(k)/IRA");
    } else if (/\bbalanced\b|\bmix\b/.test(low)) {
      state.mix = "balanced";
      state.mixMentioned = true;
      found.push("Balanced mix");
    } else if (/\broth\b|\btaxable\b|\bbrokerage\b/.test(low) && !/conversion/.test(low)) {
      state.mix = "roth-taxable";
      state.mixMentioned = true;
      found.push("Roth / taxable");
    }

    // 5. Priority
    if (/\btax|roth\s*conversion|rmd/.test(low)) {
      state.priority = "taxes";
      state.priorityLabel = "Taxes & Roth";
      found.push("Taxes & Roth");
    } else if (/\bgift|\bgiving|vacation|\btravel|second\s*home|\bgoals?\b/.test(low)) {
      state.priority = "goals";
      state.priorityLabel = "Gifting, vacations & second homes";
      found.push("Gifting, vacations & second homes");
    } else if (/\bmedicare|irmaa|health|social\s*security|\bclaiming\b/.test(low)) {
      state.priority = "ss-medicare";
      state.priorityLabel = "Social Security & healthcare";
      found.push("Social Security & healthcare");
    } else if (/\blegacy|\bestate|\bkids|\bchildren|\bheir/.test(low)) {
      state.priority = "legacy";
      state.priorityLabel = "Leaving a legacy";
      found.push("Leaving a legacy");
    } else if (/\blast|\brun\s*out|\bincome|\bwithdraw/.test(low)) {
      state.priority = "lasting";
      state.priorityLabel = "Making savings last in retirement";
      found.push("Making savings last in retirement");
    } else if (contextStep === "priority" && txt.length >= 2) {
      state.priority = "custom";
      state.priorityLabel = txt.length > 36 ? txt.slice(0, 35) + "…" : txt;
      found.push(state.priorityLabel);
    }

    return found;
  }

  /* ---------- Deterministic Seeded RNG & 30-Year Monte Carlo ---------- */
  function mulberry32(seed) {
    return function () {
      var t = (seed += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }
  function hashState() {
    var s = [state.age || 60, state.retireYrs || 5, state.assetTier || "1m-3m", Math.round((state.spending || 100000) / 1000), state.mix, state.priority || "taxes"].join("|");
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function currentAge() { return state.age || 60; }

  /* Always plan through age 95 (at least a 10-year window for ages 85+). */
  function horizonYears(age) {
    return Math.max(10, 95 - (age || currentAge()));
  }

  /* Years until withdrawals begin. Uses their stated timeline; otherwise a neutral default. */
  function yearsToRetire(age) {
    if (state.retireYrs !== null && state.retireYrs !== undefined) return Math.max(0, state.retireYrs);
    return age < 65 ? 65 - age : 0;
  }

  function runSimulation(mode) {
    var age0 = currentAge();
    var years = horizonYears(age0);
    var retireAt = yearsToRetire(age0);
    var numPaths = 72;
    var rng = mulberry32(hashState() ^ (mode === "after" ? 0xA5A5A5A5 : 0x13579BDF));
    var startVal = state.assets || 1500000;
    var modeSpend = state.spending;
    if (mode === "after" && state.spending) modeSpend = afterSpendingAmount();
    var rawSpend = modeSpend || Math.round(startVal * 0.05);
    var drawRate = Math.max(0.035, Math.min(0.075, rawSpend / startVal));
    var preTaxPenalty = state.mix === "roth-taxable" ? 0.004 : 0.011;
    var feeInfo = calcFeeInfo(startVal);
    var paths = [];
    // LS-35: if the user gave earned income, working years add income minus spending to savings
    // (or withdraw the shortfall). Income grows with 2.5% inflation and stops at retirement.
    // If skipped or not asked, keep the previous contribution assumption (fallback).
    var useIncome = incomeStepApplies() && state.incomeDone && state.income > 0;
    function workingFlow(y, fallback) {
      if (!useIncome) return fallback;
      var spendNow = (modeSpend || startVal * 0.05);
      var g = Math.pow(1.025, y - 1);
      return (state.income - spendNow) * g;
    }
    var spendAtRet = [];   // each path's annual spending need in today's dollars, set at retirement

    for (var p = 0; p < numPaths; p++) {
      var pts = [startVal];
      var val = startVal;
      var q = (p / (numPaths - 1)) - 0.5;
      var biasBefore = q * 0.050;
      var biasAfter = q * 0.020;
      for (var y = 1; y <= years; y++) {
        if (val <= 0) { pts.push(0); continue; }
        var z = gaussian(rng);
        var accum = y <= retireAt;
        var retYear = y - retireAt;
        var mu, sigma, flow;
        if (retYear === 1 || (retireAt === 0 && y === 1)) {
          // Spending need in retirement-year dollars: their stated spending grown with inflation to retirement.
          // If that is well below what the portfolio could support, the illustration assumes spending rises
          // with wealth to at least 4.5% of the balance at retirement (capped at 7.5%), so drawdown is visible.
          var stated = modeSpend || startVal * 0.05;
          if (mode === "after" && state.spending) {
            // After view: keep the lower-end spending as stated (today's dollars, grown with
            // inflation to retirement); no upward "spending rises with wealth" adjustment.
            spendAtRet[p] = Math.max(stated, 0) * Math.pow(1.025, retireAt);
          } else {
          var base = Math.max(stated, 0) * Math.pow(1.025, retireAt);
          var floorRate = base < val * 0.045 ? 0.045 : 0.03;
          spendAtRet[p] = Math.min(Math.max(base, val * floorRate), Math.max(val * 0.075, base));
          }
        }
        var need = spendAtRet[p] || startVal * drawRate;

        if (mode === "before") {
          sigma = accum ? 0.150 : 0.140;
          mu = 0.068 - (accum ? 0.006 : preTaxPenalty) + biasBefore;
          if (accum) {
            flow = workingFlow(y, startVal * 0.08 * Math.pow(1.02, y - 1));
          } else {
            var infl = Math.pow(1.025, retYear);
            var taxGross = state.mix === "pretax" ? 1.10 : 1.04;
            flow = -need * infl * taxGross;
          }
        } else {
          // Coordinated plan, modeled NET of the tiered advisory fee.
          sigma = accum ? 0.112 : 0.078;
          // In retirement the coordinated plan is modeled with a more conservative, income-oriented mix,
          // so withdrawals visibly slow the climb instead of compounding unchecked to age 95.
          mu = 0.073 - feeInfo.rate - (accum ? 0.001 : 0.011) + biasAfter;
          if (accum) {
            flow = workingFlow(y, startVal * 0.085 * Math.pow(1.02, y - 1));
          } else {
            var infl2 = Math.pow(1.022, retYear);
            var ageNow = age0 + y;
            var ssShare = ageNow >= 67 ? 0.26 : (ageNow >= 62 ? 0.14 : 0.06);
            if (retYear <= 2) ssShare = Math.min(ssShare, 0.10);
            var guard = val < startVal * 0.80 ? 0.86 : 1.0;
            var taxEff = state.mix === "pretax" ? 0.91 : 0.95;
            flow = -need * infl2 * (1 - ssShare) * guard * taxEff;
          }
        }
        val = val * (1 + mu + sigma * z * 0.50) + flow;
        if (val < 0) val = 0;
        pts.push(val);
      }
      paths.push(pts);
    }

    var all = [];
    paths.forEach(function (pt) { pt.forEach(function (v) { all.push(v); }); });
    all.sort(function (a, b) { return a - b; });
    var p90 = all[Math.floor(all.length * 0.90)];
    var step = p90 > 6000000 ? 1000000 : p90 > 2500000 ? 500000 : 250000;
    var maxVal = Math.max(startVal * 1.5, Math.ceil((p90 * 1.08) / step) * step);

    var median = [], p25 = [], p75 = [], p10 = [], p90b = [];
    for (var yr = 0; yr <= years; yr++) {
      var col = paths.map(function (pt) { return pt[yr]; }).sort(function (a, b) { return a - b; });
      median.push(col[Math.floor(col.length * 0.5)]);
      p10.push(col[Math.floor(col.length * 0.10)]);
      p90b.push(col[Math.floor(col.length * 0.90)]);
      p25.push(col[Math.floor(col.length * 0.25)]);
      p75.push(col[Math.floor(col.length * 0.75)]);
    }

    return {
      mode: mode, years: years, age0: age0, endAge: age0 + years, retireAt: retireAt,
      startVal: startVal, maxVal: maxVal, paths: paths, median: median, p25: p25, p75: p75, p10: p10, p90: p90b, feeInfo: feeInfo,
      spendUsed: rawSpend, spendAtRet: spendAtRet
    };
  }

  /* ---------- Color Shift: Vibrant Green -> Warm Amber -> Vivid Red (#DC2626) ---------- */
  function lerp(a, b, t) { return a + (b - a) * t; }
  /* LS-35 fan-chart palette: soft mint while healthy, sliding to soft coral as a path sinks. */
  function fanPathColor(val, startVal, alpha, fails) {
    var ratio = val / startVal;
    var mint = [104, 200, 150], coral = [240, 128, 112], amber = [226, 176, 110];
    var col;
    if (!fails && ratio >= 0.5) col = mint;
    else if (ratio >= 0.45) col = mint;
    else if (ratio >= 0.22) {
      var t = (0.45 - ratio) / 0.23;
      col = [lerp(mint[0], amber[0], t), lerp(mint[1], amber[1], t), lerp(mint[2], amber[2], t)];
    } else {
      var t2 = Math.min(1, (0.22 - ratio) / 0.22);
      col = [lerp(amber[0], coral[0], t2), lerp(amber[1], coral[1], t2), lerp(amber[2], coral[2], t2)];
    }
    return "rgba(" + Math.round(col[0]) + "," + Math.round(col[1]) + "," + Math.round(col[2]) + "," + alpha + ")";
  }

  function pathSegmentColor(val, startVal, alpha) {
    var ratio = val / startVal;
    var r, g, b;
    if (ratio >= 0.68) {
      r = 22; g = 163; b = 74;
    } else if (ratio >= 0.32) {
      var t1 = (0.68 - ratio) / 0.36;
      r = Math.round(lerp(22, 217, t1));
      g = Math.round(lerp(163, 119, t1));
      b = Math.round(lerp(74, 6, t1));
    } else {
      var t2 = Math.min(1, (0.32 - ratio) / 0.32);
      r = Math.round(lerp(217, 220, t2));
      g = Math.round(lerp(119, 38, t2));
      b = Math.round(lerp(6, 38, t2));
    }
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  /* ---------- High-DPI Retina Canvas Renderer (~4.5s Paced Draw) ---------- */
  var activeAnim = null;

  function renderMonteCarloChart(canvas, counterEl, sim, ghostBeforeSim, instant, sandFrom) {
    if (activeAnim) {
      cancelAnimationFrame(activeAnim);
      activeAnim = null;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var rect = canvas.getBoundingClientRect();
    var W = Math.max(300, Math.round(rect.width || 600));
    var H = Math.max(230, Math.round(rect.height || 340));
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var narrow = W < 400;
    var padL = narrow ? 62 : 72;
    var padR = narrow ? 10 : 16;
    var padT = 14;
    var padB = 36;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var years = sim.years;
    var startAge = state.age || 60;

    function xAt(yr) { return padL + (yr / years) * plotW; }
    function yAt(v) { return padT + plotH - (Math.max(0, Math.min(sim.maxVal, v)) / sim.maxVal) * plotH; }

    var viewSim = sim;
    var sandSkipFail = false;
    function drawFrame(progress) {
      ctx.clearRect(0, 0, W, H);
      var maxYrFloat = progress * years;
      var maxYrInt = Math.floor(maxYrFloat);
      var frac = maxYrFloat - maxYrInt;
      var zeroY = yAt(0);

      // Subtle horizontal hairlines + clean dollar Y-axis labels ($0, mid, top)
      ctx.font = '500 13px "Atkinson Hyperlegible Next", sans-serif';
      ctx.textBaseline = "middle";
      var ySteps = 4;
      for (var g = 0; g <= ySteps; g++) {
        var valTick = (viewSim.maxVal * g) / ySteps;
        var gy = yAt(valTick);
        if (g > 0) {
          ctx.strokeStyle = "#EEF1EE";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padL, gy);
          ctx.lineTo(W - padR, gy);
          ctx.stroke();
        }
        ctx.fillStyle = "#A3ABA6";
        ctx.textAlign = "right";
        var lbl = g === 0 ? "$0" : (g === ySteps ? formatMoneyShort(valTick) + "+" : formatMoneyShort(valTick));
        ctx.fillText(lbl, padL - 8, gy);
      }

      // "Portfolio Value" y-axis label
      ctx.save();
      ctx.translate(narrow ? 15 : 18, padT + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#9AA3A0";
      ctx.font = '500 13px "Atkinson Hyperlegible Next", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Portfolio Value", 0, 0);
      ctx.restore();

      // Subtle retirement marker when accumulation comes first
      if (viewSim.retireAt > 0 && viewSim.retireAt < years) {
        var rx = xAt(viewSim.retireAt);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(2, 92, 104, 0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, padT + 2);
        ctx.lineTo(rx, zeroY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#8A9794";
        ctx.font = '500 12px "Atkinson Hyperlegible Next", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText("Retire " + (startAge + viewSim.retireAt), Math.min(Math.max(rx, padL + 30), W - padR - 30), padT + 2);
        ctx.restore();
      }

      // Axes: minimal light gray
      ctx.strokeStyle = "#D5DAD6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, zeroY);
      ctx.lineTo(W - padR, zeroY);
      ctx.stroke();

      // X-axis Age ticks (spaced cleanly for both desktop and 390px/320px phones)
      ctx.fillStyle = "#A3ABA6";
      ctx.font = '500 13px "Atkinson Hyperlegible Next", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      var nTicks = W < 420 ? 4 : 6;
      var tickYears = [];
      for (var ti = 0; ti < nTicks; ti++) tickYears.push(Math.round((years * ti) / (nTicks - 1)));
      tickYears = tickYears.filter(function (v, i, a) { return a.indexOf(v) === i; });
      for (var tkI = 0; tkI < tickYears.length; tkI++) {
        var tk = tickYears[tkI];
        var tx = xAt(tk);
        ctx.beginPath();
        ctx.strokeStyle = "#D5DAD6";
        ctx.moveTo(tx, zeroY);
        ctx.lineTo(tx, zeroY + 5);
        ctx.stroke();
        ctx.textAlign = tkI === 0 ? "left" : (tkI === tickYears.length - 1 ? "right" : "center");
        var txLbl = tkI === 0 ? "Age " + startAge : (tkI === tickYears.length - 1 ? "Age " + (startAge + tk) : String(startAge + tk));
        ctx.fillText(txLbl, tkI === 0 ? tx - 2 : (tkI === tickYears.length - 1 ? tx + 2 : tx), zeroY + 9);
      }

      if (maxYrFloat <= 0.02) return;

      // In After mode, softly render the Before 10th-90th range as a dashed comparison ghost
      if (viewSim.mode === "after" && ghostBeforeSim) {
        ctx.save();
        ctx.beginPath();
        for (var gi = 0; gi <= maxYrInt; gi++) {
          if (gi === 0) ctx.moveTo(xAt(gi), yAt(ghostBeforeSim.p90[gi]));
          else ctx.lineTo(xAt(gi), yAt(ghostBeforeSim.p90[gi]));
        }
        for (var gj = maxYrInt; gj >= 0; gj--) {
          ctx.lineTo(xAt(gj), yAt(ghostBeforeSim.p10[gj]));
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(125, 139, 134, 0.10)";
        ctx.fill();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "rgba(100, 116, 112, 0.45)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (var ga = 0; ga <= maxYrInt; ga++) {
          if (ga === 0) ctx.moveTo(xAt(ga), yAt(ghostBeforeSim.p90[ga]));
          else ctx.lineTo(xAt(ga), yAt(ghostBeforeSim.p90[ga]));
        }
        ctx.stroke();
        ctx.beginPath();
        for (var gb = 0; gb <= maxYrInt; gb++) {
          if (gb === 0) ctx.moveTo(xAt(gb), yAt(ghostBeforeSim.p10[gb]));
          else ctx.lineTo(xAt(gb), yAt(ghostBeforeSim.p10[gb]));
        }
        ctx.stroke();
        ctx.restore();
      }

      // Soft shaded interquartile band (25th - 75th)
      ctx.beginPath();
      for (var i = 0; i <= maxYrInt; i++) {
        var px = xAt(i), py = yAt(viewSim.p75[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      if (maxYrInt < years && frac > 0) {
        ctx.lineTo(xAt(maxYrFloat), yAt(lerp(viewSim.p75[maxYrInt], viewSim.p75[maxYrInt + 1], frac)));
        ctx.lineTo(xAt(maxYrFloat), yAt(lerp(viewSim.p25[maxYrInt], viewSim.p25[maxYrInt + 1], frac)));
      }
      for (var j = maxYrInt; j >= 0; j--) {
        ctx.lineTo(xAt(j), yAt(viewSim.p25[j]));
      }
      ctx.closePath();
      var bandGrad = ctx.createLinearGradient(0, padT, 0, zeroY);
      bandGrad.addColorStop(0, "rgba(96, 206, 150, 0.42)");
      bandGrad.addColorStop(1, "rgba(130, 218, 172, 0.26)");
      ctx.fillStyle = bandGrad;
      ctx.fill();

      // LS-35: many thin, semi-transparent, jagged paths (reference: fan-chart-before.jpg).
      // Each simulated path is drawn with 2 extra lightly jittered copies for density
      // (visual only; bands, median and outcome figures use the simulated paths).
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      var copies = 3;
      for (var p = 0; p < viewSim.paths.length; p++) {
        var pts = viewSim.paths[p];
        var fails = pts[years] < viewSim.startVal * 0.25;
        if (sandSkipFail && fails) continue;
        ctx.lineWidth = 1;
        var baseAlpha = fails ? 0.30 : 0.24;
        for (var c = 0; c < copies; c++) {
          var alpha = c === 0 ? baseAlpha : baseAlpha * 0.7;
          var jit = c === 0 ? 0 : viewSim.maxVal * 0.012 * (c === 1 ? 1 : -1);
          var seed = (p * 7 + c * 13) % 17;
          for (var k = 0; k < maxYrInt; k++) {
            var v0 = pts[k], v1 = pts[k + 1];
            var j0 = (v0 > 0 && k > 0) ? jit * Math.sin(seed + k * 1.7) : 0;
            var j1 = v1 > 0 ? jit * Math.sin(seed + (k + 1) * 1.7) : 0;
            ctx.beginPath();
            ctx.moveTo(xAt(k), yAt(Math.max(0, v0 + j0)));
            ctx.lineTo(xAt(k + 1), yAt(Math.max(0, v1 + j1)));
            ctx.strokeStyle = fanPathColor((v0 + v1) * 0.5, viewSim.startVal, alpha, fails);
            ctx.stroke();
          }
          if (maxYrInt < years && frac > 0) {
            var va = pts[maxYrInt], vb = pts[maxYrInt + 1];
            var vc = lerp(va, vb, frac);
            ctx.beginPath();
            ctx.moveTo(xAt(maxYrInt), yAt(va));
            ctx.lineTo(xAt(maxYrFloat), yAt(vc));
            ctx.strokeStyle = fanPathColor((va + vc) * 0.5, viewSim.startVal, alpha, fails);
            ctx.stroke();
          }
        }
      }

      // Bold dark teal median line
      ctx.beginPath();
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = "#0B6B6F";
      for (var mIdx = 0; mIdx <= maxYrInt; mIdx++) {
        var mx = xAt(mIdx), my = yAt(viewSim.median[mIdx]);
        if (mIdx === 0) ctx.moveTo(mx, my);
        else {
          var pmx = xAt(mIdx - 1), pmy = yAt(viewSim.median[mIdx - 1]);
          var midx = (pmx + mx) * 0.5;
          ctx.bezierCurveTo(midx, pmy, midx, my, mx, my);
        }
      }
      if (maxYrInt < years && frac > 0) {
        ctx.lineTo(xAt(maxYrFloat), yAt(lerp(viewSim.median[maxYrInt], viewSim.median[maxYrInt + 1], frac)));
      }
      ctx.stroke();

      // Bold coral line along the bottom where paths have run out
      var anyZero = false;
      for (var zp = 0; zp < viewSim.paths.length && !anyZero; zp++) {
        for (var zy = 1; zy <= maxYrInt; zy++) { if (viewSim.paths[zp][zy] <= 0) { anyZero = true; break; } }
      }
      if (anyZero && !sandSkipFail) {
        var zStart = years;
        for (var zq = 0; zq < viewSim.paths.length; zq++) {
          for (var zz = 1; zz <= maxYrInt; zz++) { if (viewSim.paths[zq][zz] <= 0) { if (zz < zStart) zStart = zz; break; } }
        }
        ctx.save();
        ctx.strokeStyle = "rgba(240, 128, 112, 0.95)";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(xAt(Math.max(0, zStart - 1)), zeroY);
        ctx.lineTo(xAt(maxYrFloat), zeroY);
        ctx.stroke();
        ctx.restore();
      }

      if (counterEl) {
        var yrNow = Math.round(maxYrFloat);
        counterEl.textContent = "Age " + (startAge + yrNow) + " · Year " + yrNow + " of " + years;
      }
    }


    /* LS-41: Before -> After transition. The failing Before paths loosen into fine
       sand and sift downward; then the After view draws with its normal animation.
       Visual only: no simulation values, text or results are touched. */
    function startSandFall(sf) {
      var bSim = sf.before;
      var bYears = bSim.years;
      function bx(yr) { return padL + (yr / bYears) * plotW; }
      function by(v) { return padT + plotH - (Math.max(0, Math.min(bSim.maxVal, v)) / bSim.maxVal) * plotH; }
      var zeroY = yAt(0);
      var phone = (window.innerWidth || W) < 600;
      var CAP = phone ? 1200 : 2500;
      var copies = 3;

      function pathRGB(val, startVal) {
        var ratio = val / startVal;
        var mint = [104, 200, 150], coral = [240, 128, 112], amber = [226, 176, 110];
        if (ratio >= 0.45) return mint;
        if (ratio >= 0.22) {
          var t = (0.45 - ratio) / 0.23;
          return [lerp(mint[0], amber[0], t), lerp(mint[1], amber[1], t), lerp(mint[2], amber[2], t)];
        }
        var t2 = Math.min(1, (0.22 - ratio) / 0.22);
        return [lerp(amber[0], coral[0], t2), lerp(amber[1], coral[1], t2), lerp(amber[2], coral[2], t2)];
      }

      var rs = 0x9E3779B9;
      function rnd() { rs |= 0; rs = (rs + 0x6D2B79F5) | 0; var t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

      var failIdx = [];
      for (var fp = 0; fp < bSim.paths.length; fp++) {
        if (bSim.paths[fp][bYears] < bSim.startVal * 0.25) failIdx.push(fp);
      }

      // Grain sites along every drawn copy of each failing path: [x, y, u (0..1 along time), r, g, b, weight]
      var sites = [];
      for (var fi = 0; fi < failIdx.length; fi++) {
        var p = failIdx[fi];
        var pts = bSim.paths[p];
        for (var c = 0; c < copies; c++) {
          var jit = c === 0 ? 0 : bSim.maxVal * 0.012 * (c === 1 ? 1 : -1);
          var seed = (p * 7 + c * 13) % 17;
          for (var k = 0; k < bYears; k++) {
            var v0 = pts[k], v1 = pts[k + 1];
            var j0 = (v0 > 0 && k > 0) ? jit * Math.sin(seed + k * 1.7) : 0;
            var j1 = v1 > 0 ? jit * Math.sin(seed + (k + 1) * 1.7) : 0;
            var x0 = bx(k), y0 = by(Math.max(0, v0 + j0));
            var x1 = bx(k + 1), y1 = by(Math.max(0, v1 + j1));
            var len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
            var n = Math.max(1, Math.round(len / 1.7));
            var col = pathRGB((v0 + v1) * 0.5, bSim.startVal);
            for (var q = 0; q < n; q++) {
              var u = (q + 0.5) / n;
              sites.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, (k + u) / bYears, col[0], col[1], col[2], c === 0 ? 1 : 0.75]);
            }
          }
        }
      }
      // Coral baseline where paths ran out sifts away with them.
      var zStart = -1;
      for (var zq = 0; zq < bSim.paths.length; zq++) {
        for (var zz = 1; zz <= bYears; zz++) { if (bSim.paths[zq][zz] <= 0) { if (zStart < 0 || zz < zStart) zStart = zz; break; } }
      }
      if (zStart >= 0) {
        var z0y = Math.max(0, zStart - 1);
        var zx0 = bx(z0y), zx1 = bx(bYears);
        var zn = Math.max(1, Math.round((zx1 - zx0) / 1.1));
        for (var zqi = 0; zqi < zn; zqi++) {
          var zu = (zqi + 0.5) / zn;
          sites.push([zx0 + (zx1 - zx0) * zu, zeroY + (rnd() - 0.5) * 2.4, (z0y + (bYears - z0y) * zu) / bYears, 240, 128, 112, 1]);
        }
      }

      var keep = sites.length > CAP ? CAP / sites.length : 1;
      var N = keep < 1 ? CAP : sites.length;
      var P_X0 = new Float32Array(N), P_Y0 = new Float32Array(N), P_VX = new Float32Array(N),
          P_VY = new Float32Array(N), P_D = new Float32Array(N), P_L = new Float32Array(N),
          P_S = new Float32Array(N), P_R = new Float32Array(N), P_G = new Float32Array(N),
          P_B = new Float32Array(N), P_A = new Float32Array(N), P_PH = new Float32Array(N),
          P_SW = new Float32Array(N);

      var STAGGER = 720;    // ms over which the release front travels from the right end back to the start
      var LIFE_MIN = 860, LIFE_VAR = 200;
      function releaseAt(u, r) { return Math.pow(1 - u, 1.15) * STAGGER * 0.86 + r * STAGGER * 0.14; }
      var acc = 0, m = 0;
      for (var si = 0; si < sites.length && m < N; si++) {
        if (keep < 1) { acc += keep; if (acc < 1) continue; acc -= 1; }
        var st = sites[si];
        P_X0[m] = st[0] + (rnd() - 0.5) * 1.0;
        P_Y0[m] = st[1] + (rnd() - 0.5) * 1.0;
        P_VX[m] = (rnd() - 0.5) * 16;
        P_VY[m] = 3 + rnd() * 7;
        // The depleted right-hand end loosens first; small irregularity keeps it natural.
        P_D[m] = releaseAt(st[2], rnd());
        P_L[m] = LIFE_MIN + rnd() * LIFE_VAR;
        P_S[m] = 0.95 + rnd() * 0.75;
        P_R[m] = st[3]; P_G[m] = st[4]; P_B[m] = st[5];
        P_A[m] = st[6];
        P_PH[m] = rnd() * 6.2832;
        P_SW[m] = (rnd() - 0.5) * 9;   // slight sideways drift, px/s
        P_VX[m] = 0;
        m++;
      }
      N = m;

      var SAND_END = STAGGER + LIFE_MIN + LIFE_VAR;  // 1780 ms, last grain gone
      var AFTER_AT = 1300;                          // After begins as the last grains settle
      var CROSS = 300;                              // ms the cleared Before dissolves into After
      var afterOn = false, a0 = 0, aLast = 0;
      var s0 = null;
      var GRAV = 62; // px / s^2, gentle sift

      // Failing segments, precomputed once: geometry, base alpha and base colour.
      var segN = 0;
      for (var fi0 = 0; fi0 < failIdx.length; fi0++) segN += copies * bYears;
      var S_X0 = new Float32Array(segN), S_Y0 = new Float32Array(segN), S_X1 = new Float32Array(segN), S_Y1 = new Float32Array(segN);
      var S_REL = new Float32Array(segN), S_A = new Float32Array(segN), S_R = new Uint8Array(segN), S_G = new Uint8Array(segN), S_B = new Uint8Array(segN);
      (function () {
        var q = 0;
        for (var fi = 0; fi < failIdx.length; fi++) {
          var p = failIdx[fi];
          var pts = bSim.paths[p];
          for (var c = 0; c < copies; c++) {
            var alpha = c === 0 ? 0.30 : 0.30 * 0.7;
            var jit = c === 0 ? 0 : bSim.maxVal * 0.012 * (c === 1 ? 1 : -1);
            var seed = (p * 7 + c * 13) % 17;
            for (var k = 0; k < bYears; k++) {
              var v0 = pts[k], v1 = pts[k + 1];
              var j0 = (v0 > 0 && k > 0) ? jit * Math.sin(seed + k * 1.7) : 0;
              var j1 = v1 > 0 ? jit * Math.sin(seed + (k + 1) * 1.7) : 0;
              var col = pathRGB((v0 + v1) * 0.5, bSim.startVal);
              S_X0[q] = bx(k); S_Y0[q] = by(Math.max(0, v0 + j0));
              S_X1[q] = bx(k + 1); S_Y1[q] = by(Math.max(0, v1 + j1));
              S_REL[q] = releaseAt((k + 0.5) / bYears, 0.5);
              S_A[q] = alpha;
              S_R[q] = Math.round(col[0]); S_G[q] = Math.round(col[1]); S_B[q] = Math.round(col[2]);
              q++;
            }
          }
        }
      })();
      // Healthy-only Before picture, rendered once and reused every sand frame.
      var baseSnap = document.createElement("canvas");
      baseSnap.width = canvas.width;
      baseSnap.height = canvas.height;
      (function () {
        var bctx = baseSnap.getContext("2d");
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var realCtx = ctx;
        ctx = bctx;
        viewSim = bSim;
        sandSkipFail = true;
        drawFrame(1);
        sandSkipFail = false;
        viewSim = sim;
        ctx = realCtx;
      })();
      var S_KEY = new Int32Array(segN);
      for (var sk = 0; sk < segN; sk++) S_KEY[sk] = (S_R[sk] << 17) | (S_G[sk] << 9) | (S_B[sk] << 1) | (S_A[sk] > 0.25 ? 1 : 0);
      var AB = 10;
      var bucketMap = new Map();

      function drawErodingBefore(el) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(baseSnap, 0, 0);
        ctx.restore();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = 1;
        bucketMap.forEach(function (arr) { arr.length = 0; });
        for (var q2 = 0; q2 < segN; q2++) {
          // The stroke loosens over the 320 ms before it lets go, while grains gather on it.
          var f = (el - (S_REL[q2] - 320)) / 320;
          if (f >= 1) continue;
          var fade = f <= 0 ? 1 : 1 - f * f * (3 - 2 * f);
          var lvl = Math.max(1, Math.round(fade * AB));
          var key = S_KEY[q2] * (AB + 1) + lvl;
          var arr = bucketMap.get(key);
          if (!arr) { arr = []; bucketMap.set(key, arr); }
          arr.push(q2);
        }
        bucketMap.forEach(function (list, key) {
          if (!list.length) return;
          var lvl = key % (AB + 1);
          var k2 = (key - lvl) / (AB + 1);
          var main = k2 & 1;
          var bb = (k2 >> 1) & 255, gg = (k2 >> 9) & 255, rr = (k2 >> 17) & 255;
          ctx.beginPath();
          for (var li = 0; li < list.length; li++) {
            var qi = list[li];
            ctx.moveTo(S_X0[qi], S_Y0[qi]);
            ctx.lineTo(S_X1[qi], S_Y1[qi]);
          }
          ctx.strokeStyle = "rgba(" + rr + "," + gg + "," + bb + "," + ((main ? 0.30 : 0.21) * lvl / AB).toFixed(3) + ")";
          ctx.stroke();
        });
        if (zStart >= 0) {
          var zf = el / (STAGGER + 200);
          if (zf < 1) {
            ctx.save();
            ctx.strokeStyle = "rgba(240, 128, 112, " + (0.95 * (1 - Math.max(0, zf))).toFixed(3) + ")";
            ctx.lineWidth = 3.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(bx(Math.max(0, zStart - 1)), zeroY);
            ctx.lineTo(bx(bYears), zeroY);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Closed-form motion (time based, independent of frame rate).
      // Grains are batched by colour and opacity so each frame needs only a few fills.
      var GB = 16;
      var grainBuckets = new Map();
      var GX = new Float32Array(N), GY = new Float32Array(N);
      function drawGrains(el, target) {
        target.save();
        target.beginPath();
        target.rect(padL + 1, padT, plotW + padR - 2, plotH + 1);
        target.clip();
        grainBuckets.forEach(function (arr) { arr.n = 0; });
        for (var i = 0; i < N; i++) {
          var age = el - P_D[i];
          var a, rr, gg, bb, x, y;
          if (age <= 0) {
            // Not yet loose: a grain gathers on the line as the stroke dissolves under it.
            var pre = (age + 320) / 320;
            if (pre <= 0) continue;
            pre = Math.min(1, pre);
            a = 0.68 * P_A[i] * pre * pre * (3 - 2 * pre);
            rr = Math.round(P_R[i]); gg = Math.round(P_G[i]); bb = Math.round(P_B[i]);
            x = P_X0[i]; y = P_Y0[i];
          } else {
            var life = age / P_L[i];
            if (life >= 1) continue;
            var ts = age / 1000;
            var driftEase = ts * ts / (ts + 0.25);
            x = P_X0[i] + P_SW[i] * driftEase + Math.sin(P_PH[i] + ts * 2.6) * 0.6 * Math.min(1, ts * 3);
            y = P_Y0[i] + P_VY[i] * ts * Math.min(1, ts * 4) + 0.5 * GRAV * ts * ts;
            var fadeIn = Math.min(1, age / 70);
            var fo = life < 0.5 ? 1 : 1 - (life - 0.5) / 0.5;
            fo = fo * fo * (3 - 2 * fo);
            a = 0.78 * P_A[i] * fadeIn * fo;
            if (a <= 0.012) continue;
            var mix = Math.min(1, life * 1.4) * 0.85;
            rr = Math.round((P_R[i] + (207 - P_R[i]) * mix) / 6) * 6;
            gg = Math.round((P_G[i] + (169 - P_G[i]) * mix) / 6) * 6;
            bb = Math.round((P_B[i] + (87 - P_B[i]) * mix) / 6) * 6;
          }
          var al = Math.max(1, Math.round(a * GB));
          var key = ((rr << 16) | (gg << 8) | bb) * (GB + 1) + al;
          var bk = grainBuckets.get(key);
          if (!bk) { bk = { n: 0, idx: [] }; grainBuckets.set(key, bk); }
          bk.idx[bk.n] = i; GX[i] = x; GY[i] = y; bk.n++;
        }
        grainBuckets.forEach(function (bk, key) {
          if (!bk.n) return;
          var al = key % (GB + 1);
          var c = (key - al) / (GB + 1);
          target.fillStyle = "rgba(" + (c >> 16) + "," + ((c >> 8) & 255) + "," + (c & 255) + "," + (al / GB).toFixed(3) + ")";
          target.beginPath();
          for (var j = 0; j < bk.n; j++) {
            var gi = bk.idx[j];
            target.rect(GX[gi], GY[gi], P_S[gi], P_S[gi]);
          }
          target.fill();
        });
        target.restore();
      }

      function afterProgress(ms) {
        var raw = Math.min(1, ms / 4500);
        var eased = raw < 0.5 ? (2 * raw * raw) * 0.35 + raw * 0.65 : (1 - Math.pow(-2 * raw + 2, 2) / 2) * 0.35 + raw * 0.65;
        return Math.min(1, eased);
      }

      function sandTick(now) {
        if (s0 === null) s0 = now;
        var el = now - s0;

        if (!afterOn && el >= AFTER_AT) {
          afterOn = true;
          drawBeforeOverlaySnapshot(el);
          a0 = now;
        }

        if (!afterOn) {
          drawErodingBefore(el);
          drawGrains(el, ctx);
          activeAnim = requestAnimationFrame(sandTick);
          return;
        }

        // After view: identical frames to the normal After animation, driven by this one loop.
        var ams = now - a0;
        var prog = afterProgress(ams);
        drawFrame(prog);
        var since = now - a0;
        if (since < CROSS) {
          // The cleared Before, on a transparent snapshot, dissolves as the After view begins.
          var cf = since / CROSS;
          cf = cf * cf * (3 - 2 * cf);
          drawBeforeOverlay(1 - cf);
        }
        if (el < SAND_END) drawGrains(el, ctx);
        if (ams < 4500 || el < SAND_END) {
          activeAnim = requestAnimationFrame(sandTick);
        } else {
          activeAnim = null;
          drawFrame(1);
        }
      }

      // Snapshot of the eroded Before, taken once at hand-off, for the crossfade.
      var snap = null;
      function drawBeforeOverlaySnapshot(el) {
        snap = document.createElement("canvas");
        snap.width = canvas.width;
        snap.height = canvas.height;
        var sctx = snap.getContext("2d");
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var realCtx = ctx;
        ctx = sctx;
        drawErodingBefore(el);
        ctx = realCtx;
        viewSim = sim;
      }
      function drawBeforeOverlay(alpha) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = alpha;
        ctx.drawImage(snap, 0, 0);
        ctx.restore();
      }

      drawErodingBefore(0);
      activeAnim = requestAnimationFrame(sandTick);
    }

    if (sandFrom && sandFrom.before && !instant && !REDUCE_MOTION) {
      startSandFall(sandFrom);
      return;
    }

    if (instant || REDUCE_MOTION) {
      drawFrame(1);
      return;
    }

    var DURATION = 4500;
    var t0 = null;
    function tick(now) {
      if (!t0) t0 = now;
      var raw = Math.min(1, (now - t0) / DURATION);
      var eased = raw < 0.5 ? (2 * raw * raw) * 0.35 + raw * 0.65 : (1 - Math.pow(-2 * raw + 2, 2) / 2) * 0.35 + raw * 0.65;
      drawFrame(Math.min(1, eased));
      if (raw < 1) {
        activeAnim = requestAnimationFrame(tick);
      } else {
        activeAnim = null;
      }
    }
    activeAnim = requestAnimationFrame(tick);
  }

  function ageBracket() {
    var a = currentAge();
    return a < 55 ? "young" : a < 65 ? "pre" : "retired";
  }

  function retireAgeTarget() {
    var a = currentAge();
    var r = yearsToRetire(a);
    return r > 0 ? a + r : null;
  }

  /* ---------- Age-personalized Visual Timing Window ---------- */
  function buildTimingWindowHTML() {
    var age = currentAge();
    var br = ageBracket();
    var retAge = retireAgeTarget();
    var endAge = age + horizonYears(age);
    var pts = [{ age: age, label: "Today", sub: "Age " + age, isNow: true }];
    var add = function (a, label, sub) {
      if (a > age && a < endAge && !pts.some(function (m) { return m.age === a; })) pts.push({ age: a, label: label, sub: sub });
    };

    if (br === "young") {
      if (age < 50 && (!retAge || retAge > 51)) add(50, "Age 50", "Catch-up savings");
      if (retAge) add(retAge, "Age " + retAge, "Retirement");
    } else if (br === "pre") {
      add(63, "Age 63", "IRMAA lookback");
      add(65, "Age 65", "Medicare");
      if (retAge && retAge < 73) {
        var same = pts.filter(function (m) { return m.age === retAge; })[0];
        if (same) same.sub = "Retire · " + same.sub;
        else add(retAge, "Age " + retAge, "Retirement");
      }
      if (pts.length < 5) add(73, "Age 73", "RMDs begin");
    } else {
      if (age < 70) add(70, "By 70", "Social Security");
      add(73, "Age 73", "RMDs begin");
      add(75, "Age 75", "RMDs (born 1960+)");
    }
    pts.push({ age: endAge, label: "Age " + endAge, sub: "Plan horizon" });
    pts.sort(function (a, b) { return a.age - b.age; });
    while (pts.length > 6) pts.splice(pts.length - 2, 1);

    var yLbl = function (n) { return n === 1 ? "1 yr" : n + " yrs"; };
    var yrsTo95 = endAge - age;
    var windowBadge;
    if (br === "young") {
      windowBadge = (retAge ? yLbl(retAge - age) + " to retirement · " : "") + yLbl(yrsTo95) + " planned to age " + endAge;
    } else if (br === "pre") {
      var yrsTo63 = Math.max(0, 63 - age);
      windowBadge = yrsTo63 > 0
        ? yLbl(yrsTo63) + " before IRMAA lookback · " + yLbl(Math.max(0, 73 - age)) + " before RMDs"
        : yLbl(Math.max(0, 73 - age)) + " before RMDs begin";
    } else {
      windowBadge = yLbl(yrsTo95) + " planned to age " + endAge;
    }

    var svgW = 620, svgH = 112;
    var xStart = 66, xEnd = 554;
    var nodes = "";
    for (var idx = 0; idx < pts.length; idx++) {
      var cx = xStart + (idx / (pts.length - 1)) * (xEnd - xStart);
      var m = pts[idx];
      nodes += '<circle cx="' + cx.toFixed(1) + '" cy="44" r="' + (m.isNow ? 11 : 8) + '" fill="' + (m.isNow ? "#C6A04B" : "#FFFFFF") + '" stroke="' + (m.isNow ? "#1F2A1F" : "#3B4A2F") + '" stroke-width="2.5"/>';
      nodes += '<text x="' + cx.toFixed(1) + '" y="20" text-anchor="middle" fill="#1F2A1F" font-size="14" font-weight="700" font-family="Atkinson Hyperlegible Next, sans-serif">' + m.label + '</text>';
      nodes += '<text x="' + cx.toFixed(1) + '" y="78" text-anchor="middle" fill="#3F4A3B" font-size="13" font-weight="600" font-family="Atkinson Hyperlegible Next, sans-serif">' + m.sub + '</text>';
    }
    var svg = '<svg class="g-timeline-svg" viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="Planning milestones from age ' + age + ' through age ' + endAge + '">' +
      '<rect x="' + xStart + '" y="38" width="' + (xEnd - xStart) + '" height="12" rx="6" fill="#E4F8F0"/>' +
      '<line x1="' + xStart + '" y1="44" x2="' + xEnd + '" y2="44" stroke="#3B4A2F" stroke-width="3" stroke-linecap="round"/>' +
      nodes + '</svg>';

    var list = '<ol class="g-timeline-list" aria-hidden="true">' + pts.map(function (m) {
      return '<li' + (m.isNow ? ' class="is-now"' : '') + '><span class="g-tl-dot"></span><span class="g-tl-age">' + m.label + '</span><span class="g-tl-sub">' + m.sub + '</span></li>';
    }).join("") + '</ol>';

    var note = br === "young"
      ? "In your peak earning years, where savings sit and what they cost can shape decades of compounding."
      : "Every year before RMDs and Medicare lookbacks is a tax-planning window you only get once.";

    return '<div class="g-timeline-card" data-bracket="' + br + '">' +
      '<h4 class="g-timeline-h">Your key planning windows ahead</h4>' +
      '<span class="g-timeline-badge">' + windowBadge + '</span>' +
      svg + list +
      '<p class="g-timeline-note">' + note + '</p>' +
      '</div>';
  }

  /* ---------- Age-personalized planning lever cards ---------- */
  var LEVER_ICONS = {
    layers: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
    balance: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12a8 8 0 0 1 14-5"/><path d="M18 3v4h-4"/><path d="M20 12a8 8 0 0 1-14 5"/><path d="M6 21v-4h4"/></svg>',
    roth: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 18h5v-4h5v-4h6"/><path d="M16 6l4 4-4 4"/></svg>',
    stock: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l5-6 4 3 7-8"/><path d="M15 6h5v5"/></svg>',
    fees: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M8 12h8"/></svg>',
    bars: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="13" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="11" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/></svg>',
    pie: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 4v8l6 3"/></svg>',
    guard: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h18M3 16h18"/><path d="M4 13c4-3 8 2 16-2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 12h6M12 9v6"/></svg>',
    gift: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-2-4-6-3-5-1s4 1 5 1zm0 0c2-4 6-3 5-1s-4 1-5 1z"/></svg>'
  };

  function leversForAge() {
    var br = ageBracket();
    var age = currentAge();
    if (br === "young") {
      return [["Asset location", "layers"], ["Rebalancing & diversification", "balance"], ["Roth vs. pre-tax mix", "roth"], ["Concentrated stock & equity comp", "stock"], ["Lower fees & cash drag", "fees"]];
    }
    if (br === "pre") {
      return [["Sequence-of-returns protection", "shield"], ["Roth conversion window", "roth"], ["Medicare IRMAA lookback", "shield"], ["Social Security timing", "bars"], ["Cash reserves & withdrawals", "guard"]];
    }
    var list = [["Tax-aware withdrawal order", "pie"]];
    list.push([age >= 70 ? "RMDs & charitable gifts (QCDs)" : "RMD planning", "roth"]);
    if (age < 70) list.push(["Social Security coordination", "bars"]);
    list.push(["Medicare IRMAA brackets", "shield"]);
    list.push(["Estate & legacy coordination", "gift"]);
    return list;
  }

  /* ---------- Priority focus block (shown when a top priority was chosen) ---------- */
  var PRIORITY_FOCUS = {
    lasting: {
      title: "Making savings last in retirement",
      text: "A plan for lasting income looks at how much you can draw each year, where withdrawals come from, and how spending might adjust after a down market, so your savings are built to support you for the long run."
    },
    goals: {
      title: "Gifting, vacations &amp; second homes",
      text: "Bigger plans like helping family, travel, or a second home tend to come in uneven amounts rather than steady monthly spending. Planning for them means setting money aside for those goals, deciding which accounts to draw from and when, and seeing how those withdrawals affect your taxes and your ongoing retirement income."
    },
    taxes: {
      title: "Taxes &amp; Roth",
      text: "Taxes in retirement depend on which accounts you draw from and when. Roth conversions, required minimum distributions, and Social Security timing can all be lined up so more of your income stays with you over the years."
    },
    "ss-medicare": {
      title: "Social Security &amp; healthcare",
      text: "When you claim Social Security changes your income for life, and healthcare costs can shift with your income. Coordinating the two helps keep your retirement income steadier."
    },
    legacy: {
      title: "Leaving a legacy",
      text: "Passing wealth on to family or causes goes more smoothly when beneficiary designations, estate documents, and account types are reviewed together, alongside the income you need during your lifetime."
    }
  };

  function buildPriorityFocusHTML() {
    var f = state.priority ? PRIORITY_FOCUS[state.priority] : null;
    if (!f && state.priority === "custom" && state.priorityLabel) {
      f = {
        title: String(state.priorityLabel).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
        text: "The team can hear what matters most to you and explain how planning for retirement income, taxes, and your bigger goals fits together."
      };
    }
    if (!f) return "";
    return '<div class="g-priority-focus" data-priority="' + state.priority + '">' +
      '<span class="g-priority-eyebrow">Your top priority</span>' +
      '<h4 class="g-priority-h">' + f.title + '</h4>' +
      '<p class="g-priority-text">' + f.text + '</p>' +
      '<p class="g-priority-note">This illustration is educational. When you meet, the team will get to know you and explain how they work; detailed planning comes in later meetings.</p>' +
      '</div>';
  }

  function buildLeversHTML() {
    var levers = leversForAge();
    return '<div class="g-levers" data-bracket="' + ageBracket() + '">' + levers.map(function (lv) {
      return '<div class="g-lever-card"><span class="g-lever-icon" aria-hidden="true">' + LEVER_ICONS[lv[1]] + '</span><p class="g-lever-title">' + lv[0] + '</p></div>';
    }).join("") + '</div>';
  }

  function buildBeforeRiskPills() {
    var br = ageBracket();
    if (br === "young") return ["Wide outcome spread", "Savings spread across accounts", "Fees & cash drag over decades"];
    if (br === "pre") {
      var pills = ["Wide outcome spread"];
      pills.push(state.mix === "pretax" ? "Unmanaged tax drag" : "Uncoordinated withdrawals");
      pills.push(state.priority === "ss-medicare" ? "Claiming & Medicare gaps" : "Sequence-of-returns risk");
      return pills;
    }
    return ["Wide outcome spread", "Uncoordinated withdrawals", state.mix === "pretax" ? "RMD tax drag" : "Rigid spending path"];
  }

  function afterTakeawayPills(feePct) {
    var br = ageBracket();
    var mid = br === "young" ? "Tax-smart account mix" : br === "pre" ? "Tax &amp; Social Security aligned" : "Withdrawal order &amp; RMDs aligned";
    return '<span class="g-good-pill">Tighter outcome spread</span>' +
      '<span class="g-good-pill">' + mid + '</span>' +
      '<span class="g-good-pill">Net of ' + feePct + ' fee</span>';
  }

  /* LS-35: After view — negative outcomes the plan helps avoid, computed from the two sims. */
  function simOutcomes(sim) {
    var ends = sim.paths.map(function (pt) { return pt[pt.length - 1]; }).sort(function (a, b) { return a - b; });
    var ranOut = 0;
    sim.paths.forEach(function (pt) {
      for (var i = 1; i < pt.length; i++) { if (pt[i] <= 0) { ranOut++; break; } }
    });
    var idx = Math.max(0, Math.ceil(ends.length * 0.10) - 1);
    return { ranOutPct: Math.round(ranOut / sim.paths.length * 100), p10: ends[idx] };
  }
  function fmtMoneyShort(v) {
    if (v <= 0) return "$0";
    if (v >= 1000000) return "$" + (v / 1000000).toFixed(v >= 10000000 ? 1 : 2).replace(/\.?0+$/, "") + " million";
    return "$" + Math.round(v / 1000).toLocaleString("en-US") + ",000";
  }
  function buildAfterOutcomesHTML(beforeSim, afterSim) {
    var b = simOutcomes(beforeSim), a = simOutcomes(afterSim);
    var endAge = beforeSim.endAge;
    var spend = afterSim.spendUsed;
    var isRange = !!SPENDING_AFTER_LOW[state.spending];
    var assume = state.spending
      ? "After assumes flexible spending of about " + fmtMoneyShort(spend) + " a year" + (isRange ? ", toward the lower end of your range" : ", about 10% below the amount you entered") + ". Before assumes " + fmtMoneyShort(beforeSim.spendUsed) + " a year."
      : "";
    return '<div class="g-after-outcomes" id="g-after-outcomes" hidden>' +
      '<p class="g-ao-h">What the coordinated plan helps avoid</p>' +
      '<ul class="g-ao-list">' +
        '<li>Paths that run out of money before age ' + endAge + ': <strong>' + b.ranOutPct + '% before &rarr; ' + a.ranOutPct + '% after</strong></li>' +
        '<li>Lowest-case balance at age ' + endAge + ' (10th percentile): <strong>' + fmtMoneyShort(b.p10) + ' before &rarr; ' + fmtMoneyShort(a.p10) + ' after</strong></li>' +
        '<li>Fewer forced sales in down markets</li>' +
        '<li>Lower risk of surprise tax and Medicare (IRMAA) bills</li>' +
        '<li>Less guesswork about how much you can spend each year</li>' +
      '</ul>' +
      (assume ? '<p class="g-ao-assume">' + assume + '</p>' : '') +
    '</div>';
  }

  function contactHref(typeOverride) {
    var params = new URLSearchParams();
    params.set("from", "guide");
    params.set("type", typeOverride || state.meetingType || "30");
    params.set("format", state.meetingFormat);
    if (state.age) params.set("age", String(state.age));
    if (state.assetTier) params.set("assets", state.assetTier);
    if (state.priority) params.set("priority", state.priority);
    return "contact.html?" + params.toString() + "#calendar";
  }

  function buildBookingHTML() {
    if (state.assetTier === "under-500k") {
      return '<div class="g-min-card">' +
        '<h4>A quick note on our account minimum</h4>' +
        '<p>Sandpoint Private Wealth works with households starting at a $500,000 minimum in assets under management. We put together trusted public retirement tools to help you build momentum right now, and you are always welcome to reach out.</p>' +
        '<a class="g-min-btn" href="start-resources.html">Explore public retirement resources &rarr;</a>' +
        '</div>';
    }
    var is15 = state.meetingType === "15";
    return '<div class="g-book-card" id="g-book-card">' +
      '<h4 class="g-book-h">Choose a time to meet the team</h4>' +
      '<div class="g-book-strip">' +
        '<div class="g-book-perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Phone, video or in person</span></div>' +
        '<div class="g-book-perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg><span>No paperwork needed</span></div>' +
        '<div class="g-book-perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 18l5-5 4 3 7-9"/></svg><span>See if we&rsquo;re a good fit</span></div>' +
      '</div>' +
      '<div class="g-format-row" id="g-format-row" role="group" aria-label="Preferred meeting format"' + (is15 ? ' hidden' : '') + '>' +
        '<button type="button" class="g-format-btn' + (state.meetingFormat !== "scottsdale" ? " is-active" : "") + '" data-format="video">Video call</button>' +
        '<button type="button" class="g-format-btn' + (state.meetingFormat === "scottsdale" ? " is-active" : "") + '" data-format="scottsdale">In person (Scottsdale area)</button>' +
      '</div>' +
      '<a class="g-book-cta" id="g-book-cta" href="' + contactHref() + '">Choose a time to meet &rarr;</a>' +
      '<p class="g-book-phone-row">Prefer to talk by phone? Call <a class="g-book-phone" href="tel:+15555555555">[PLACEHOLDER] (555) 555-5555</a></p>' +
      '<p class="g-book-reassure">An introductory conversation to get acquainted, hear what&rsquo;s on your mind, and see if we&rsquo;re a good fit. No paperwork needed &mdash; spouse welcome.</p>' +
    '</div>';
  }

  /* ---------- Overlay DOM Shell ---------- */
  var backdropEl, sheetEl, pillEl, threadEl, segsEl, stepTxtEl, factsEl, inputEl, footEl;
  var barEl, barPlanBtn, barBookLink, chartCtl = null;
  var currentStepId = null;

  function positionDesktopSheet() {
    if (!sheetEl) return;
    if (window.innerWidth >= 980) {
      var hdr = document.querySelector(".site-header");
      // getBoundingClientRect is in on-screen px; CSS px are scaled by html{zoom:0.7}.
      var z = sheetEl.offsetWidth ? (sheetEl.getBoundingClientRect().width / sheetEl.offsetWidth) : 1;
      if (!z || !isFinite(z)) z = 1;
      var topPx = hdr ? Math.max(16, Math.round(hdr.getBoundingClientRect().bottom / z + 14)) : 16;
      sheetEl.style.top = topPx + "px";
    } else {
      sheetEl.style.top = "";
    }
  }
  window.addEventListener("resize", positionDesktopSheet);

  function ensureShell() {
    if (sheetEl) return;

    backdropEl = document.createElement("div");
    backdropEl.className = "guide-backdrop";
    backdropEl.addEventListener("click", function () {
      if (window.innerWidth < 980) minimizeGuide();
    });

    sheetEl = document.createElement("aside");
    sheetEl.className = "guide-sheet";
    sheetEl.id = "plan-guide-sheet";
    sheetEl.setAttribute("role", "dialog");
    sheetEl.setAttribute("aria-label", "2-minute interactive retirement planning guide");
    sheetEl.innerHTML =
      '<div class="guide-head">' +
        '<div class="guide-head-top">' +
          '<div class="guide-brand">' +
            '<span class="guide-badge" aria-hidden="true">SP</span>' +
            '<div class="guide-title-wrap">' +
              '<h2 class="guide-title">2-Minute Plan Check</h2>' +
              '<p class="guide-sub">Interactive guide · No login or email needed</p>' +
            '</div>' +
          '</div>' +
          '<div class="guide-head-actions">' +
            '<button type="button" class="guide-icon-btn" id="guide-min-btn" aria-label="Minimize guide"><span aria-hidden="true">&minus;</span><span class="guide-btn-lbl">Minimize</span></button>' +
            '<button type="button" class="guide-icon-btn" id="guide-close-btn" aria-label="Close guide"><span aria-hidden="true">&times;</span><span class="guide-btn-lbl">Close</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="guide-progress-row">' +
          '<div class="guide-segs" id="guide-segs" aria-hidden="true"></div>' +
          '<span class="guide-step-txt" id="guide-step-txt">Step 1 of 5</span>' +
        '</div>' +
        '<div class="guide-facts" id="guide-facts" hidden></div>' +
      '</div>' +
      '<div class="guide-thread" id="guide-thread" aria-live="polite"></div>' +
      '<div class="guide-actionbar" id="guide-actionbar">' +
        '<button type="button" class="gab-btn gab-btn--plan" id="g-after-cta" hidden>See how custom planning can improve plan outcomes</button>' +
        '<a class="gab-btn gab-btn--book" id="g-bar-book" href="contact.html#calendar">Schedule an introductory call</a>' +
        '<button type="button" class="gab-btn gab-btn--restart" id="g-restart" hidden>Start over</button>' +
        '<a class="gab-btn gab-btn--phone" id="g-weak-phone" href="tel:+15555555555" hidden></a>' +
      '</div>' +
      '<div class="guide-foot">' +
        '<form class="guide-form" id="guide-form" autocomplete="off">' +
          '<label class="visually-hidden" for="guide-input">Tell us your situation in your own words</label>' +
          '<input class="guide-input" id="guide-input" type="text" placeholder="Or tell me in your own words: \'I\'m 45, retiring in 15 yrs with $2M\'…">' +
          '<button class="guide-send" type="submit">Send</button>' +
        '</form>' +
      '</div>';

    pillEl = document.createElement("button");
    pillEl.type = "button";
    pillEl.className = "guide-pill";
    pillEl.hidden = true;
    pillEl.textContent = "Resume 2-min plan check";
    pillEl.addEventListener("click", openGuide);

    document.body.appendChild(backdropEl);
    document.body.appendChild(sheetEl);
    document.body.appendChild(pillEl);

    threadEl = sheetEl.querySelector("#guide-thread");
    segsEl = sheetEl.querySelector("#guide-segs");
    stepTxtEl = sheetEl.querySelector("#guide-step-txt");
    factsEl = sheetEl.querySelector("#guide-facts");
    inputEl = sheetEl.querySelector("#guide-input");
    footEl = sheetEl.querySelector(".guide-foot");
    barEl = sheetEl.querySelector("#guide-actionbar");
    barPlanBtn = sheetEl.querySelector("#g-after-cta");
    barBookLink = sheetEl.querySelector("#g-bar-book");
    if (footEl) footEl.hidden = true;
    barPlanBtn.addEventListener("click", function () {
      if (chartCtl && chartCtl.revealAfter) chartCtl.revealAfter();
    });

    var phoneEl = sheetEl.querySelector("#g-weak-phone");
    var headerPhone = document.querySelector(".header-phone");
    var phoneText = headerPhone ? headerPhone.textContent.trim() : "[PLACEHOLDER] (555) 555-5555";
    if (headerPhone) phoneEl.setAttribute("href", headerPhone.getAttribute("href"));
    phoneEl.setAttribute("aria-label", "Call " + phoneText);
    var placeholder = "[PLACEHOLDER]";
    var phoneLine = document.createElement("span");
    phoneLine.className = "g-phone-line";
    if (phoneText.indexOf(placeholder) === 0) {
      var phLabel = document.createElement("span");
      phLabel.className = "g-phone-placeholder";
      phLabel.textContent = placeholder;
      phoneEl.appendChild(phLabel);
      phoneText = phoneText.slice(placeholder.length).trim();
    }
    var phonePrefix = document.createElement("span");
    phonePrefix.className = "g-phone-prefix";
    phonePrefix.appendChild(document.createTextNode("Call "));
    phoneLine.appendChild(phonePrefix);
    phoneLine.appendChild(document.createTextNode(phoneText));
    phoneEl.appendChild(phoneLine);
    sheetEl.querySelector("#g-restart").addEventListener("click", restartGuide);

    sheetEl.querySelector("#guide-min-btn").addEventListener("click", minimizeGuide);
    sheetEl.querySelector("#guide-close-btn").addEventListener("click", closeGuide);
    sheetEl.querySelector("#guide-form").addEventListener("submit", onBottomFormSubmit);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.open) minimizeGuide();
    });

    renderNextStep();
  }

  /* ---------- Adaptive Step Counter & Live Fact Pills ---------- */
  function updateHeaderProgress() {
    var rem = remainingSteps();
    // Fact pills in header
    var pills = [];
    if (state.ageLabel) pills.push(state.ageLabel);
    if (state.timelineLabel) pills.push(state.timelineLabel);
    if (state.assetLabel) pills.push(state.assetLabel);
    if (state.spendingLabel) pills.push(state.spendingLabel);
    if (state.incomeLabel) pills.push(state.incomeLabel);
    if (state.priorityLabel) pills.push(state.priorityLabel);
    if (pills.length) {
      factsEl.hidden = false;
      factsEl.innerHTML = pills.map(function (t) { return '<span class="guide-fact-pill">' + t + '</span>'; }).join("");
    } else {
      factsEl.hidden = true;
    }

    if (rem.length === 0) {
      segsEl.innerHTML = '<span class="guide-seg is-done"></span><span class="guide-seg is-done"></span><span class="guide-seg is-done"></span>';
      stepTxtEl.textContent = "Your illustration";
      return;
    }

    // Dynamic queue counter: "Step 1 of N" where N = remaining questions (plus any card steps already clicked)
    var cardDone = state.answeredOrder.length;
    var totalInFlow = cardDone + rem.length;
    var currentNum = cardDone + 1;

    var segHtml = "";
    for (var i = 0; i < totalInFlow; i++) {
      var cls = i < cardDone ? "is-done" : (i === cardDone ? "is-now" : "");
      segHtml += '<span class="guide-seg ' + cls + '"></span>';
    }
    segsEl.innerHTML = segHtml;
    stepTxtEl.textContent = "Step " + currentNum + " of " + totalInFlow;
  }

  function scrollThreadToBottom() {
    requestAnimationFrame(function () {
      threadEl.scrollTop = threadEl.scrollHeight;
    });
  }

  function appendUserBubble(text) {
    var wrap = document.createElement("div");
    wrap.className = "g-msg g-msg--user";
    wrap.innerHTML = '<div class="g-bubble g-bubble--user"></div>';
    wrap.firstChild.textContent = text;
    threadEl.appendChild(wrap);
    scrollThreadToBottom();
  }

  function appendBotNote(text) {
    var wrap = document.createElement("div");
    wrap.className = "g-msg";
    wrap.innerHTML = '<div class="g-bubble g-bubble--bot"></div>';
    wrap.firstChild.textContent = text;
    threadEl.appendChild(wrap);
    scrollThreadToBottom();
  }

  function clearActiveStepBlocks() {
    var old = threadEl.querySelectorAll(".g-step-active");
    for (var i = 0; i < old.length; i++) old[i].remove();
  }

  function parseIncomeText(txt) {
    var low = String(txt || "").toLowerCase();
    var m = low.match(/\$?\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(m|mil|million|k|thousand)?/);
    if (!m) return null;
    var num = parseFloat(m[1].replace(/,/g, ""));
    var unit = (m[2] || "").toLowerCase();
    var val = num;
    if (unit.startsWith("m")) val = num * 1000000;
    else if (unit.startsWith("k") || unit.startsWith("t")) val = num * 1000;
    else if (val < 2000) val = val * 1000;
    if (/monthly|a month|per month|\/\s*mo/.test(low)) val = val * 12;
    if (val < 10000 || val > 5000000) return null;
    return Math.round(val);
  }

  /* ---------- Question Definitions (STRICTLY 3 choices + 1 Other = 4 options max) ---------- */
  function getStepConfig(id) {
    if (id === "age") {
      return {
        prompt: "What’s your age?",
        otherPlaceholder: "Type your age or situation (e.g. 45, retiring in 15 yrs)…",
        choices: [
          { label: "Under 50", apply: function () { state.age = 45; state.ageLabel = "Under 50"; } },
          { label: "50–64",    apply: function () { state.age = 57; state.ageLabel = "Age 50–64"; } },
          { label: "65+",      apply: function () { state.age = 68; state.ageLabel = "Age 65+"; } }
        ]
      };
    }
    if (id === "timeline") {
      return {
        prompt: "When do you plan to retire?",
        otherPlaceholder: "Type years or target age (e.g. in 15 years, at 62)…",
        choices: [
          { label: "0–3 years",       apply: function () { state.retireYrs = 2; state.timelineLabel = "Retiring in 0–3 yrs"; } },
          { label: "4–10 years",      apply: function () { state.retireYrs = 7; state.timelineLabel = "Retiring in 4–10 yrs"; } },
          { label: "Already retired", apply: function () { state.retireYrs = 0; state.timelineLabel = "Already retired"; } }
        ]
      };
    }
    if (id === "assets") {
      return {
        prompt: "Roughly how much is saved for retirement?",
        otherPlaceholder: "Type amount (e.g. $350k, $2.5M, $6M)…",
        choices: [
          { label: "$500k–$1M", apply: function () { state.assets = 750000;  state.assetTier = "500k-1m"; state.assetLabel = "$500k–$1M"; } },
          { label: "$1M–$3M",   apply: function () { state.assets = 2000000; state.assetTier = "1m-3m";   state.assetLabel = "$1M–$3M"; } },
          { label: "$3M–$5M",   apply: function () { state.assets = 4000000; state.assetTier = "3m-5m";   state.assetLabel = "$3M–$5M"; } }
        ]
      };
    }
    if (id === "spending") {
      var opts = SPENDING_CHOICES;
      return {
        prompt: "Roughly how much do you plan to spend each year?",
        otherPlaceholder: "Type annual or monthly spending (e.g. $120k/yr)…",
        noOther: true, /* 4 spending ranges; custom amounts go in the bottom input */
        choices: opts.map(function (o) {
          return {
            label: o.label,
            apply: function () { state.spending = o.mid; state.spendingLabel = o.label + "/yr"; }
          };
        })
      };
    }
    if (id === "income") {
      return {
        prompt: "About how much do you earn each year while working? <span class=\"g-optional\">(optional)</span>",
        otherPlaceholder: "Type yearly income (e.g. $180k)…",
        skip: true,
        choices: INCOME_CHOICES.map(function (o) {
          return { label: o.label, apply: function () { state.income = o.mid; state.incomeDone = true; state.incomeLabel = "Earns " + o.label; } };
        })
      };
    }
    return {
      prompt: "What’s your top priority right now?",
      otherPlaceholder: "Type what matters most to you…",
      choices: [
        { label: "Making savings last in retirement", apply: function () { state.priority = "lasting"; state.priorityLabel = "Making savings last in retirement"; } },
        { label: "Gifting, vacations &amp; second homes", apply: function () { state.priority = "goals"; state.priorityLabel = "Gifting, vacations & second homes"; } },
        { label: "Taxes & Roth",        apply: function () { state.priority = "taxes";   state.priorityLabel = "Taxes & Roth"; } }
      ]
    };
  }

  /* ---------- Render Next Adaptive Step ---------- */
  function renderNextStep() {
    clearActiveStepBlocks();
    updateHeaderProgress();
    updateActionBar();

    var rem = remainingSteps();
    if (rem.length === 0) {
      currentStepId = null;
      state.inChart = true;
      renderChartExperience();
      return;
    }

    var stepId = rem[0];
    currentStepId = stepId;
    var cfg = getStepConfig(stepId);

    var wrap = document.createElement("div");
    wrap.className = "g-msg g-step-active";
    wrap.setAttribute("data-step-id", stepId);

    var btnsHtml = cfg.choices.map(function (c, idx) {
      return '<button type="button" class="g-chip" data-choice-idx="' + idx + '">' + c.label + '</button>';
    }).join("") + (cfg.noOther ? "" : '<button type="button" class="g-chip g-chip--other" data-choice-other="1">Other</button>')
      + (cfg.skip ? '<button type="button" class="g-chip g-chip--skip" data-choice-skip="1">Skip</button>' : "");

    wrap.innerHTML =
      '<div class="g-step-card">' +
        '<p class="g-prompt">' + cfg.prompt + '</p>' +
        '<div class="g-choices-2x2">' + btnsHtml + '</div>' +
        '<form class="g-other-box" hidden autocomplete="off">' +
          '<label class="visually-hidden" for="g-other-in">' + cfg.otherPlaceholder + '</label>' +
          '<input class="g-other-input" id="g-other-in" type="text" placeholder="' + cfg.otherPlaceholder + '">' +
          '<button type="submit" class="g-other-go">Continue</button>' +
        '</form>' +
      '</div>';

    var otherForm = wrap.querySelector(".g-other-box");
    var otherInput = wrap.querySelector(".g-other-input");
    var otherBtn = wrap.querySelector("[data-choice-other]");

    wrap.addEventListener("click", function (e) {
      var btn = e.target.closest(".g-chip");
      if (!btn) return;
      if (btn.hasAttribute("data-choice-skip")) {
        if (stepId === "income") { state.income = null; state.incomeDone = true; state.incomeLabel = null; }
        state.answeredOrder.push(stepId);
        renderNextStep();
        return;
      }
      if (btn.hasAttribute("data-choice-other")) {
        btn.classList.add("is-selected");
        otherForm.hidden = false;
        otherInput.focus();
        scrollThreadToBottom();
        return;
      }
      var idx = parseInt(btn.dataset.choiceIdx, 10);
      var chosen = cfg.choices[idx];
      if (!chosen) return;
      chosen.apply();
      state.answeredOrder.push(stepId);
      renderNextStep();
    });

    otherForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var txt = (otherInput.value || "").trim();
      if (!txt) return;
      if (stepId === "income") {
        var inc = parseIncomeText(txt);
        if (inc) {
          state.income = inc; state.incomeDone = true; state.incomeLabel = "Earns about " + formatMoneyShort(inc);
          state.answeredOrder.push(stepId);
        } else {
          appendBotNote("Could you include a yearly income, like $180k, or tap Skip?");
        }
        renderNextStep();
        return;
      }
      var extracted = parseUserText(txt, stepId);
      if (isAnswered(stepId)) {
        state.answeredOrder.push(stepId);
      }
      if (extracted.length > 1) {
        appendBotNote("Got it — " + extracted.join(" · ") + ".");
      } else if (extracted.length === 0) {
        appendBotNote("Could you include a quick number or short phrase so I can tailor the chart?");
      }
      renderNextStep();
    });

    threadEl.appendChild(wrap);
    scrollThreadToBottom();
  }

  /* ---------- Bottom Plain-English Chat Input ---------- */
  function onBottomFormSubmit(e) {
    e.preventDefault();
    var val = (inputEl.value || "").trim();
    if (!val) return;
    inputEl.value = "";
    appendUserBubble(val);

    if (currentStepId === "income" && !state.inChart) {
      if (/^\s*(skip|no|prefer not|rather not)/i.test(val)) {
        state.income = null; state.incomeDone = true; renderNextStep(); return;
      }
      var incB = parseIncomeText(val);
      if (incB) {
        state.income = incB; state.incomeDone = true; state.incomeLabel = "Earns about " + formatMoneyShort(incB);
        appendBotNote("Got it — " + state.incomeLabel + ".");
      } else {
        appendBotNote("Could you include a yearly income, like $180k, or tap Skip?");
      }
      renderNextStep();
      return;
    }
    var extracted = parseUserText(val, currentStepId);
    if (extracted.length > 0) {
      var roleNote = state.role ? " (" + state.role + ")" : "";
      appendBotNote("Got it" + roleNote + " — " + extracted.join(" · ") + ".");
      if (state.inChart) {
        renderChartExperience();
      } else {
        renderNextStep();
      }
    } else {
      appendBotNote("Thanks for sharing. Pick a card above — or share your age, timeline, or rough savings.");
      if (!state.inChart) renderNextStep();
    }
  }


  /* ---------- LS-47: Acorns-style chart renderer (visual only; uses the same sim arrays) ---------- */
  var acornAnim = null;
  function renderAcornsChart(canvas, sim, ghostBeforeSim, instant, morphFrom) {
    if (acornAnim) { cancelAnimationFrame(acornAnim); acornAnim = null; }
    if (activeAnim) { cancelAnimationFrame(activeAnim); activeAnim = null; }
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var rect = canvas.getBoundingClientRect();
    var W = Math.max(240, Math.round(rect.width || 600));
    var H = Math.max(150, Math.round(rect.height || 260));
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var years = sim.years;
    var startAge = state.age || 60;
    var narrow = W < 380;
    var padL = narrow ? 14 : 18;
    var padR = narrow ? 16 : 22;
    var padT = 16;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var baseY = padT + plotH;
    function xAt(yr) { return padL + (yr / years) * plotW; }
    function yAt(v) { return padT + plotH - (Math.max(0, Math.min(sim.maxVal, v)) / sim.maxVal) * plotH; }

    var isAfter = sim.mode === "after";
    var FONT = '"Inter", "Atkinson Hyperlegible Next", system-ui, sans-serif';

    // Sample a series into [x, y] points up to progress (0..1 of the timeline), optionally morphed from another series.
    // Visual-only smoothing (display curve); headline numbers and results use the raw arrays.
    var smoothCache = [];
    function smoothed(arr) {
      for (var c = 0; c < smoothCache.length; c++) if (smoothCache[c][0] === arr) return smoothCache[c][1];
      var out = arr.slice();
      for (var pass = 0; pass < 2; pass++) {
        var src = out.slice();
        for (var i = 1; i < src.length - 1; i++) out[i] = src[i - 1] * 0.25 + src[i] * 0.5 + src[i + 1] * 0.25;
      }
      smoothCache.push([arr, out]);
      return out;
    }
    function pts(arr0, fromArr0, m, prog) {
      var arr = smoothed(arr0);
      var fromArr = fromArr0 ? smoothed(fromArr0) : null;
      var maxF = prog * years;
      var mi = Math.floor(maxF), fr = maxF - mi;
      var out = [];
      function val(i) { var v = arr[i]; if (fromArr && m < 1) v = lerp(fromArr[i], v, m); return v; }
      function valF() {
        var a = lerp(arr[mi], arr[Math.min(years, mi + 1)], fr);
        if (fromArr && m < 1) a = lerp(lerp(fromArr[mi], fromArr[Math.min(years, mi + 1)], fr), a, m);
        return a;
      }
      for (var i = 0; i <= mi; i++) out.push([xAt(i), yAt(val(i))]);
      if (mi < years && fr > 0) out.push([xAt(maxF), yAt(valF())]);
      return out;
    }
    function smooth(p, move) {
      if (!p.length) return;
      if (move) ctx.moveTo(p[0][0], p[0][1]); else ctx.lineTo(p[0][0], p[0][1]);
      for (var i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i];
        var cx = (a[0] + b[0]) / 2;
        ctx.bezierCurveTo(cx, a[1], cx, b[1], b[0], b[1]);
      }
    }
    function band(hi, lo, fill) {
      if (hi.length < 2) return;
      ctx.beginPath();
      smooth(hi, true);
      var rl = lo.slice().reverse();
      smooth(rl, false);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }

    // Sand grains: released from the Before band, drift down and fade (subtle, calm).
    var grains = null;
    if (morphFrom && !REDUCE_MOTION) {
      grains = [];
      var rs = 12345;
      function rnd() { rs = (rs * 1664525 + 1013904223) % 4294967296; return rs / 4294967296; }
      var count = narrow ? 90 : 150;
      for (var g = 0; g < count; g++) {
        var yr = rnd() * years;
        var i0 = Math.floor(yr), f0 = yr - i0;
        var hi = lerp(morphFrom.p90[i0], morphFrom.p90[Math.min(years, i0 + 1)], f0);
        var lo = lerp(morphFrom.p10[i0], morphFrom.p10[Math.min(years, i0 + 1)], f0);
        var v = lerp(lo, hi, rnd());
        grains.push({ x: xAt(yr), y: yAt(v), vx: (rnd() - 0.5) * 10, vy: 30 + rnd() * 70, d: rnd() * 0.45, s: 1 + rnd() * 1.6, warm: rnd() < 0.35 });
      }
    }

    function draw(prog, m, tSec) {
      ctx.clearRect(0, 0, W, H);
      var from = morphFrom;
      var mm = from ? m : 1;

      // Baseline hairline
      ctx.strokeStyle = "#ECEFEA";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, baseY + 0.5);
      ctx.lineTo(W - padR, baseY + 0.5);
      ctx.stroke();

      // Age labels
      ctx.fillStyle = "#8A948A";
      ctx.font = "500 13px " + FONT;
      ctx.textBaseline = "top";
      var nT = W < 420 ? 3 : 5;
      var ticks = [];
      for (var t = 0; t < nT; t++) ticks.push(Math.round((years * t) / (nT - 1)));
      ticks = ticks.filter(function (v, i, a) { return a.indexOf(v) === i; });
      for (var k = 0; k < ticks.length; k++) {
        var tx = xAt(ticks[k]);
        ctx.textAlign = k === 0 ? "left" : (k === ticks.length - 1 ? "right" : "center");
        ctx.fillText(k === 0 ? "Age " + startAge : (k === ticks.length - 1 ? "Age " + (startAge + ticks[k]) : String(startAge + ticks[k])), tx, baseY + 11);
      }

      // Retirement marker: tiny dot on baseline
      if (sim.retireAt > 0 && sim.retireAt < years) {
        var rx = xAt(sim.retireAt);
        ctx.fillStyle = "#C3CBC0";
        ctx.beginPath(); ctx.arc(rx, baseY, 3, 0, Math.PI * 2); ctx.fill();
        ctx.font = "600 12px " + FONT;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.lineWidth = 5;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.strokeText("Retire " + (startAge + sim.retireAt), rx, baseY - 7);
        ctx.fillStyle = "#6B756B";
        ctx.fillText("Retire " + (startAge + sim.retireAt), rx, baseY - 7);
      }

      // Ghost of the Before range in After view (fades in with the morph)
      if (isAfter && ghostBeforeSim && mm > 0.05) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (mm - 0.05) / 0.6);
        var gHi = pts(ghostBeforeSim.p90, null, 1, prog), gLo = pts(ghostBeforeSim.p10, null, 1, prog);
        band(gHi, gLo, "rgba(120, 132, 122, 0.10)");
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(110, 122, 112, 0.45)";
        ctx.beginPath(); smooth(gHi, true); ctx.stroke();
        ctx.beginPath(); smooth(gLo, true); ctx.stroke();
        ctx.restore();
      }

      // Outer band (10th–90th), soft gradient
      var hiP = pts(sim.p90, from ? from.p90 : null, mm, prog);
      var loP = pts(sim.p10, from ? from.p10 : null, mm, prog);
      var grad = ctx.createLinearGradient(0, padT, 0, baseY);
      if (isAfter && mm > 0.5 || (isAfter && !from)) {
        grad.addColorStop(0, "rgba(62, 184, 116, 0.40)");
        grad.addColorStop(1, "rgba(120, 214, 160, 0.10)");
      } else {
        grad.addColorStop(0, "rgba(122, 146, 124, 0.34)");
        grad.addColorStop(1, "rgba(160, 176, 160, 0.08)");
      }
      if (isAfter && from && mm <= 0.5) {
        grad = ctx.createLinearGradient(0, padT, 0, baseY);
        grad.addColorStop(0, "rgba(122, 146, 124, 0.34)");
        grad.addColorStop(1, "rgba(160, 176, 160, 0.08)");
      }
      band(hiP, loP, grad);

      // Inner band (25th–75th), slightly stronger
      var iHi = pts(sim.p75, from ? from.p75 : null, mm, prog);
      var iLo = pts(sim.p25, from ? from.p25 : null, mm, prog);
      var innerCol = (isAfter && (mm > 0.5 || !from)) ? "rgba(52, 170, 106, 0.22)" : "rgba(104, 128, 106, 0.18)";
      band(iHi, iLo, innerCol);

      // Median line
      var med = pts(sim.median, from ? from.median : null, mm, prog);
      var lineCol = (isAfter && (mm > 0.5 || !from)) ? "#1F9D5A" : "#4F6654";
      if (med.length > 1) {
        ctx.save();
        ctx.lineWidth = narrow ? 3.6 : 4.2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = lineCol;
        ctx.beginPath(); smooth(med, true); ctx.stroke();
        var end = med[med.length - 1];
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.arc(end[0], end[1], narrow ? 5.5 : 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = lineCol;
        ctx.beginPath(); ctx.arc(end[0], end[1], narrow ? 3.6 : 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Sand grains
      if (grains && tSec !== undefined) {
        ctx.save();
        for (var q = 0; q < grains.length; q++) {
          var gr = grains[q];
          var lt = tSec - gr.d;
          if (lt <= 0) continue;
          var life = 1.25;
          if (lt > life) continue;
          var a2 = 1 - lt / life;
          var gx = gr.x + gr.vx * lt + Math.sin(lt * 6 + q) * 1.5;
          var gy = gr.y + gr.vy * lt + 60 * lt * lt;
          if (gy > baseY + 6) continue;
          ctx.globalAlpha = 0.55 * a2;
          ctx.fillStyle = gr.warm ? "#D8BE86" : "#9DB59F";
          ctx.beginPath(); ctx.arc(gx, gy, gr.s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    if (instant || REDUCE_MOTION) { draw(1, 1); return; }

    var t0 = null;
    if (morphFrom) {
      var MORPH = 1500;
      (function () {
        function step(now) {
          if (t0 === null) t0 = now;
          var el = now - t0;
          var r = Math.min(1, el / MORPH);
          var e = r < 0.5 ? 4 * r * r * r : 1 - Math.pow(-2 * r + 2, 3) / 2;
          draw(1, e, el / 1000);
          if (el < MORPH + 1300) acornAnim = requestAnimationFrame(step);
          else { acornAnim = null; draw(1, 1); }
        }
        acornAnim = requestAnimationFrame(step);
      })();
      return;
    }
    var DUR = 1600;
    (function () {
      function step(now) {
        if (t0 === null) t0 = now;
        var r = Math.min(1, (now - t0) / DUR);
        var e = 1 - Math.pow(1 - r, 3);
        draw(e, 1);
        if (r < 1) acornAnim = requestAnimationFrame(step); else acornAnim = null;
      }
      acornAnim = requestAnimationFrame(step);
    })();
  }

  /* ---------- Results: Acorns-style Before / After chart (LS-47) ---------- */
  function medianEndLabel(sim) {
    var v = sim.median[sim.median.length - 1];
    if (v >= 1000000) return "$" + (v / 1000000).toFixed(2).replace(/\.?0+$/, "") + "M";
    if (v >= 1000) return "$" + Math.round(v / 1000).toLocaleString("en-US") + "k";
    return "$" + Math.round(v);
  }

  function renderChartExperience() {
    var existing = threadEl.querySelector(".g-chart-shell");
    if (existing) existing.remove();
    if (footEl) footEl.hidden = true;
    if (sheetEl) sheetEl.classList.add("is-results");
    threadEl.innerHTML = "";

    var beforeSim = runSimulation("before");
    var afterSim = runSimulation("after");
    // Shared vertical scale so Before and After (and the Before ghost outline) are directly comparable.
    beforeSim.maxVal = afterSim.maxVal = Math.max(beforeSim.maxVal, afterSim.maxVal);
    state.chartMode = "before";
    state.afterUnlocked = false;

    var shell = document.createElement("div");
    shell.className = "g-msg g-chart-shell";
    var endAge = currentAge() + horizonYears();

    shell.innerHTML =
      (simOutcomes(afterSim).ranOutPct > 50
        ? '<p class="g-weak-note" id="g-weak-note" hidden>This quick check can’t see your whole picture; your actual Social Security or other income could change the result. Talk with the team on an introductory call about the details. If it’s a fit, the team can later build a plan for you.</p>'
        : '') +
      '<div class="g-acorn-card" id="g-acorn-card">' +
        '<div class="g-ac-top">' +
          '<div class="g-seg" id="g-ba-toggle" role="group" aria-label="Compare Before and After" hidden>' +
            '<button type="button" class="g-seg-btn is-active" data-mode="before" aria-pressed="true">Before</button>' +
            '<button type="button" class="g-seg-btn" data-mode="after" aria-pressed="false">After</button>' +
          '</div>' +
          '<span class="g-ac-state" id="g-ac-state">Before a coordinated plan</span>' +
        '</div>' +
        '<p class="g-ac-num" id="g-ac-num">' + medianEndLabel(beforeSim) + '</p>' +
        '<p class="g-ac-sub" id="g-ac-sub">Middle outcome at age ' + endAge + '</p>' +
        '<div class="g-canvas-wrap"><canvas id="g-mc-canvas" role="img" aria-label="Illustration of possible portfolio paths from age ' + currentAge() + ' through age ' + endAge + '"></canvas></div>' +
        '<div class="g-ac-legend" aria-hidden="true">' +
          '<span class="g-ac-leg"><span class="g-ac-sw g-ac-sw--line"></span>Middle outcome</span>' +
          '<span class="g-ac-leg"><span class="g-ac-sw g-ac-sw--band"></span>Range of outcomes</span>' +
          '<span class="g-ac-leg" id="g-leg-ghost" hidden><span class="g-ac-sw g-ac-sw--ghost"></span>Before range</span>' +
        '</div>' +
      '</div>' +
      '<p class="g-caption">Simplified illustration only—not a personalized plan, projection, or promise of results. Modeled net of advisory fees using generic assumptions that may not hold; actual outcomes vary.</p>' +
      '<div id="g-after-extras" class="g-after-extras" hidden></div>' +
      (incomeStepApplies() && state.incomeDone && state.income > 0
        ? '<p class="g-income-note" id="g-income-note">Working years assume income of about ' + fmtMoneyShort(state.income) + ' a year, with what you don&rsquo;t spend added to savings.</p>'
        : '');

    threadEl.appendChild(shell);
    threadEl.scrollTop = 0;

    var canvas = shell.querySelector("#g-mc-canvas");
    var card = shell.querySelector("#g-acorn-card");
    var stateEl = shell.querySelector("#g-ac-state");
    var numEl = shell.querySelector("#g-ac-num");
    var ghostLegEl = shell.querySelector("#g-leg-ghost");
    var toggleWrap = shell.querySelector("#g-ba-toggle");
    var afterExtras = shell.querySelector("#g-after-extras");
    var weakNote = shell.querySelector("#g-weak-note");

    function showMode(mode, instant, morph) {
      state.chartMode = mode;
      var showWeak = !!weakNote && mode === "after" && state.afterUnlocked;
      if (weakNote) weakNote.hidden = !showWeak;
      sheetEl.classList.toggle("is-weak", showWeak);
      var sim = mode === "after" ? afterSim : beforeSim;
      card.classList.toggle("is-after", mode === "after");
      stateEl.textContent = mode === "after" ? "After a coordinated plan" : "Before a coordinated plan";
      numEl.textContent = medianEndLabel(sim);
      ghostLegEl.hidden = mode !== "after";
      toggleWrap.querySelectorAll(".g-seg-btn").forEach(function (b) {
        var on = b.dataset.mode === mode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      renderAcornsChart(canvas, sim, mode === "after" ? beforeSim : null, instant, morph ? beforeSim : null);
      updateActionBar();
    }

    toggleWrap.addEventListener("click", function (e) {
      var btn = e.target.closest(".g-seg-btn");
      if (!btn || btn.dataset.mode === state.chartMode) return;
      showMode(btn.dataset.mode, false, false);
    });

    chartCtl = {
      revealAfter: function () {
        if (state.afterUnlocked) return;
        state.afterUnlocked = true;
        toggleWrap.hidden = false;
        afterExtras.hidden = false;
        afterExtras.innerHTML = buildAfterOutcomesHTML(beforeSim, afterSim);
        var ao = afterExtras.querySelector("#g-after-outcomes");
        if (ao) ao.hidden = false;
        showMode("after", false, true);
        updateActionBar();
        threadEl.scrollTo({ top: 0, behavior: REDUCE_MOTION ? "auto" : "smooth" });
      }
    };

    updateActionBar();
    requestAnimationFrame(function () {
      if (!shell.isConnected || state.afterUnlocked) return;
      showMode("before", false, false);
      threadEl.scrollTop = 0;
    });
  }

  function restartGuide() {
    if (acornAnim) { cancelAnimationFrame(acornAnim); acornAnim = null; }
    if (activeAnim) { cancelAnimationFrame(activeAnim); activeAnim = null; }
    var reset = JSON.parse(JSON.stringify(INITIAL_STATE));
    reset.open = state.open;
    reset.minimized = state.minimized;
    Object.keys(state).forEach(function (key) { delete state[key]; });
    Object.assign(state, reset);
    chartCtl = null;
    currentStepId = null;
    threadEl.innerHTML = "";
    factsEl.innerHTML = "";
    factsEl.hidden = true;
    if (inputEl) inputEl.value = "";
    sheetEl.classList.remove("is-results", "is-weak");
    renderNextStep();
    updateActionBar();
    var prompt = threadEl.querySelector(".g-prompt");
    if (prompt) {
      prompt.setAttribute("tabindex", "-1");
      prompt.focus({ preventScroll: true });
    }
    threadEl.scrollTop = 0;
    requestAnimationFrame(function () { threadEl.scrollTop = 0; });
  }

  /* LS-47: sticky bottom action bar. Questions: schedule only.
     Results Before: "See how custom planning can improve plan outcomes" (primary) + schedule (secondary).
     Results After: schedule (primary). */
  function updateActionBar() {
    if (!barEl) return;
    var results = state.inChart;
    var showPlan = results && !state.afterUnlocked;
    var weak = results && state.afterUnlocked && state.chartMode === "after" && sheetEl.classList.contains("is-weak");
    barEl.classList.toggle("is-weak", weak);
    sheetEl.querySelector("#g-restart").hidden = !weak;
    sheetEl.querySelector("#g-weak-phone").hidden = !weak;
    barPlanBtn.hidden = !showPlan;
    barEl.classList.toggle("has-plan", showPlan);
    barBookLink.href = contactHref("30");
    barBookLink.classList.toggle("gab-btn--secondary", showPlan);
    if (results && state.assetTier === "under-500k" && !weak) {
      barBookLink.href = "start-resources.html";
      barBookLink.textContent = "Explore retirement resources";
    } else {
      barBookLink.textContent = "Schedule an introductory call";
    }
  }

  /* ---------- Open / Minimize / Close ---------- */
  function openGuide() {
    ensureShell();
    state.open = true;
    state.minimized = false;
    document.body.classList.add("guide-is-open");
    positionDesktopSheet();
    backdropEl.classList.add("is-open");
    sheetEl.classList.add("is-open");
    pillEl.hidden = true;
  }

  function minimizeGuide() {
    if (!sheetEl) return;
    state.open = false;
    state.minimized = true;
    backdropEl.classList.remove("is-open");
    sheetEl.classList.remove("is-open");
    pillEl.hidden = false;
    document.body.classList.remove("guide-is-open");
  }

  function closeGuide() {
    if (!sheetEl) return;
    state.open = false;
    state.minimized = false;
    backdropEl.classList.remove("is-open");
    sheetEl.classList.remove("is-open");
    pillEl.hidden = true;
    document.body.classList.remove("guide-is-open");
  }

  /* ---------- Intercept Plan-Check CTAs & Top-Nav While Open ---------- */
  document.addEventListener("click", function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var cta = e.target.closest ? e.target.closest('a[href="start.html"], a[data-cta^="plan-check-"]') : null;
    if (cta) {
      e.preventDefault();
      openGuide();
      return;
    }

    if (state.open) {
      var navLink = e.target.closest ? e.target.closest(".site-nav a") : null;
      if (navLink) {
        var href = (navLink.getAttribute("href") || "").split("?")[0].split("#")[0];
        var info = NAV_SUMMARIES[href];
        if (info) {
          e.preventDefault();
          var card = document.createElement("div");
          card.className = "g-msg";
          card.innerHTML =
            '<div class="g-nav-card">' +
              '<div class="g-nav-card-head"><h4>' + info.title + '</h4><span class="g-nav-card-tag">' + info.tag + '</span></div>' +
              '<ul class="g-nav-points">' + info.points.map(function (pt) { return '<li>' + pt + '</li>'; }).join("") + '</ul>' +
              '<div class="g-nav-actions">' +
                '<a class="g-link-btn" href="' + href + '">Open full page &rarr;</a>' +
                '<button type="button" class="g-link-btn" data-resume-guide>Continue plan check</button>' +
              '</div>' +
            '</div>';
          card.querySelector("[data-resume-guide]").addEventListener("click", function () {
            if (!state.inChart) renderNextStep();
          });
          threadEl.appendChild(card);
          scrollThreadToBottom();
        }
      }
    }
  }, true);

  /* ---------- Contact Page Handoff Banner ---------- */
  function hydrateContactPage() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("from") !== "guide") return;
    var form = document.querySelector("form.form");
    if (!form) return;
    var fmt = params.get("format") === "scottsdale" ? "In person in Scottsdale" : "Video call";
    var age = params.get("age");
    var banner = document.createElement("div");
    banner.className = "guide-contact-banner";
    banner.innerHTML = "<strong>From your 2-minute plan check:</strong> Preferred format — <strong>" + fmt + "</strong>" +
      (age ? " · Age " + age : "") + ". No paperwork or account statements needed for our first meeting, just a conversation.";
    form.parentNode.insertBefore(banner, form);
    var msg = form.querySelector("#message");
    if (msg && !msg.value) {
      msg.value = "Preferred meeting format: " + fmt + ".";
    }
  }

  /* ---------- Auto-Open on start.html or ?guide=open ---------- */
  function init() {
    var params = new URLSearchParams(window.location.search);
    if (document.body.getAttribute("data-auto-open-guide") === "true" || params.get("guide") === "open") {
      openGuide();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
