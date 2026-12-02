(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
  var DAY = 864e5;
  var today = new Date(); today.setHours(0, 0, 0, 0);
  function d(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  var MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function fmt(s) { var x = d(s); return x.getDate() + " " + MON[x.getMonth()] + " " + x.getFullYear(); }
  function daysTo(s) { return Math.round((d(s) - today) / DAY); }
  function rel(n) {
    if (n === 0) return "today";
    if (n < 0) return "in force";
    if (n < 60) return "in " + n + " day" + (n === 1 ? "" : "s");
    var m = Math.round(n / 30.4); return "in " + m + " months";
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Quick check: a subset of the tool's rules, same triggers ---------- */
  var RULES = [
    { id: "gdpr", t: "GDPR baseline", law: "Regulation (EU) 2016/679", when: function (a) { return a.eu && a.personal; }, s: "applies", dates: [] },
    { id: "cookies", t: "Cookies and device storage", law: "PKE art. 399–400; Directive 2002/58/EC", when: function (a) { return a.eu && a.cookies; }, s: "applies", dates: [] },
    { id: "marketing", t: "Electronic direct marketing", law: "PKE art. 398 and 400; GDPR", when: function (a) { return a.eu && a.marketing; }, s: "applies", dates: [] },
    { id: "consumer", t: "Online consumer contracts and the withdrawal button", law: "Directive (EU) 2023/2673", when: function (a) { return a.eu && a.sells; }, s: "applies", dates: [] },
    { id: "pl-eservices", t: "Polish e-services terms (regulamin)", law: "Act on Providing Services by Electronic Means", when: function (a) { return a.eu && a.pl && (a.saas || a.sells || a.ugc); }, s: "check", dates: [] },
    { id: "eaa", t: "Accessibility of e-commerce and digital services", law: "Directive 2019/882; Polish Accessibility Act", when: function (a) { return a.eu && a.sells && !a.micro; }, s: "applies", dates: [] },
    { id: "dsa", t: "Digital Services Act", law: "Regulation (EU) 2022/2065", when: function (a) { return a.eu && a.ugc; }, s: "applies", dates: [] },
    { id: "data-act", t: "Data Act: cloud and SaaS switching", law: "Regulation (EU) 2023/2854, Ch. VI", when: function (a) { return a.eu && a.saas; }, s: "applies", dates: [["2027-01-12", "Switching charges banned"]] },
    { id: "cra", t: "Cyber Resilience Act", law: "Regulation (EU) 2024/2847", when: function (a) { return a.eu && a.app; }, s: "applies", dates: [["2026-09-11", "Reporting obligations apply"], ["2027-12-11", "Full requirements apply"]] },
    { id: "pld", t: "Product liability for software", law: "Directive (EU) 2024/2853", when: function (a) { return a.eu && (a.app || a.saas); }, s: "check", dates: [["2026-12-09", "New liability rules for software placed on the market"]] },
    { id: "ai-lit", t: "AI Act: AI literacy and prohibited practices", law: "Regulation (EU) 2024/1689, Arts 4–5", when: function (a) { return a.eu && a.ai; }, s: "applies", dates: [] },
    { id: "ai-50", t: "AI Act: transparency (Article 50)", law: "AI Act Art 50", when: function (a) { return a.eu && a.ai; }, s: "applies", dates: [["2026-08-02", "Article 50 applies"], ["2026-12-02", "Marking grace period ends"]] },
    { id: "ksef", t: "KSeF mandatory e-invoicing", law: "Polish VAT Act, art. 106ni", when: function (a) { return a.pl && a.vat; }, s: "applies", dates: [["2026-04-01", "Mandatory for most taxpayers"], ["2027-01-01", "Administrative penalties start"]] },
    // Industry-driven: these depend on the sector, not on a single toggle.
    { id: "gdpr-risk", t: "GDPR higher-risk processing", law: "GDPR Arts 8, 9, 35, 37", when: function (a) { return a.eu && a.personal && a.sens; }, s: "applies", dates: [] },
    { id: "ai-high", t: "AI Act: high-risk systems", law: "AI Act Arts 6–49, Annex III", when: function (a) { return a.eu && a.ai && a.hrai; }, s: "check", dates: [["2027-12-02", "Stand-alone high-risk AI rules apply"]] },
    { id: "reg-cust", t: "Security demands from regulated customers", law: "NIS2 supply-chain duties; DORA ICT third-party risk", when: function (a) { return a.eu && a.reg; }, s: "check", dates: [] }
  ];
  var KEYS = ["eu", "pl", "micro", "personal", "cookies", "marketing", "sells", "ugc", "saas", "app", "ai", "vat"];
  // Each industry sets the toggles plus sector traits the toggles can't express:
  // sens = special-category or children's data, hrai = AI use in an Annex III area, reg = customers are regulated (finance, critical sectors).
  var PRESETS = {
    invoice: { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 1, marketing: 0, sells: 1, ugc: 0, saas: 1, app: 0, ai: 1, vat: 1 },
    fintech: { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 1, marketing: 1, sells: 1, ugc: 0, saas: 1, app: 1, ai: 1, vat: 1, hrai: 1, reg: 1 },
    health:  { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 1, marketing: 0, sells: 1, ugc: 0, saas: 0, app: 1, ai: 1, vat: 1, sens: 1, hrai: 1 },
    edtech:  { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 1, marketing: 0, sells: 1, ugc: 1, saas: 1, app: 0, ai: 1, vat: 1, sens: 1, hrai: 1 },
    hr:      { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 0, marketing: 0, sells: 0, ugc: 0, saas: 1, app: 0, ai: 1, vat: 1, hrai: 1 },
    ecom:    { eu: 1, pl: 1, micro: 0, personal: 1, cookies: 1, marketing: 1, sells: 1, ugc: 0, saas: 0, app: 0, ai: 0, vat: 1 },
    market:  { eu: 1, pl: 1, micro: 0, personal: 1, cookies: 1, marketing: 1, sells: 1, ugc: 1, saas: 0, app: 0, ai: 0, vat: 1 },
    media:   { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 1, marketing: 1, sells: 1, ugc: 1, saas: 0, app: 1, ai: 1, vat: 1 },
    mobile:  { eu: 1, pl: 0, micro: 1, personal: 1, cookies: 1, marketing: 0, sells: 1, ugc: 0, saas: 0, app: 1, ai: 1, vat: 0 },
    tool:    { eu: 1, pl: 1, micro: 1, personal: 1, cookies: 0, marketing: 0, sells: 0, ugc: 0, saas: 1, app: 1, ai: 0, vat: 1, reg: 1 }
  };
  var TRAITS = ["sens", "hrai", "reg"];
  var industrySel = document.getElementById("industry"), industry = "invoice";
  var inputs = {};
  KEYS.forEach(function (k) { inputs[k] = document.getElementById("t-" + k); });
  var obs = document.getElementById("obs"), tally = document.getElementById("tally"), next = document.getElementById("next");
  var shown = {};

  function state() {
    var a = {}, p = PRESETS[industry] || {};
    KEYS.forEach(function (k) { a[k] = !!(inputs[k] && inputs[k].checked); });
    TRAITS.forEach(function (k) { a[k] = !!p[k]; });
    return a;
  }
  function render(animate) {
    var a = state();
    var hits = RULES.filter(function (r) { return r.when(a); });
    var nA = hits.filter(function (r) { return r.s === "applies"; }).length;
    var nC = hits.length - nA;
    tally.innerHTML = '<div><span class="n a tnum">' + nA + '</span><span>apply</span></div><div><span class="n c tnum">' + nC + '</span><span>to check with a lawyer</span></div>';
    var up = [];
    hits.forEach(function (r) { r.dates.forEach(function (x) { if (daysTo(x[0]) >= 0) up.push({ r: r, d: x[0], what: x[1] }); }); });
    up.sort(function (p, q) { return d(p.d) - d(q.d); });
    next.innerHTML = up.length
      ? '<strong>Next date: ' + fmt(up[0].d) + '</strong><span>' + esc(up[0].r.t) + ', ' + rel(daysTo(up[0].d)) + '</span>'
      : '<strong>No upcoming dates for this setup.</strong><span>The rules that apply are already in force.</span>';
    if (!hits.length) {
      obs.innerHTML = '<li class="empty">Nothing in this preview applies yet. Turn on what your product does.</li>';
      shown = {}; return;
    }
    var html = "", fresh = [];
    hits.forEach(function (r) {
      html += '<li class="ob" data-id="' + r.id + '"><span class="t">' + esc(r.t) + '</span><span class="law">' + esc(r.law) + '</span><span class="pill ' + r.s + '">' + (r.s === "applies" ? "Applies" : "Check") + '</span></li>';
      if (!shown[r.id]) fresh.push(r.id);
    });
    obs.innerHTML = html;
    var nextShown = {}; hits.forEach(function (r) { nextShown[r.id] = 1; }); shown = nextShown;
    if (animate && !reduce && obs.animate) {
      fresh.forEach(function (id, i) {
        var el = obs.querySelector('[data-id="' + id + '"]');
        if (el && el.animate) el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: i * 40, easing: EASE, fill: "backwards" });
      });
    }
  }
  function setPreset(name) {
    var p = PRESETS[name]; if (!p) return;
    industry = name;
    if (industrySel) industrySel.value = name;
    KEYS.forEach(function (k) { if (inputs[k]) inputs[k].checked = !!p[k]; });
  }
  if (industrySel) industrySel.addEventListener("change", function () { setPreset(industrySel.value); render(true); });
  // Manual toggles fine-tune the setup; the industry's sector traits stay in effect.
  KEYS.forEach(function (k) {
    if (inputs[k]) inputs[k].addEventListener("change", function () { render(true); });
  });
  setPreset(industrySel && PRESETS[industrySel.value] ? industrySel.value : "invoice"); render(false);

  /* ---------- Deadline calendar ---------- */
  var CAL = [
    ["2026-04-01", "KSeF e-invoicing becomes mandatory", "Polish VAT Act, art. 106ni"],
    ["2026-04-03", "NIS2 in force in Poland", "Amended KSC Act, Dz.U. 2026 poz. 252"],
    ["2026-06-19", "Withdrawal button required", "Directive (EU) 2023/2673"],
    ["2026-08-02", "AI Act Article 50 transparency applies", "AI Act Art 50"],
    ["2026-09-11", "CRA vulnerability reporting applies", "Regulation (EU) 2024/2847"],
    ["2026-09-12", "Data access by design for new connected products", "Data Act, Ch. II–III"],
    ["2026-10-03", "KSC registration deadline", "Amended KSC Act"],
    ["2026-12-02", "AI output marking grace period ends", "AI Act Art 50"],
    ["2026-12-09", "New product liability rules cover software", "Directive (EU) 2024/2853"],
    ["2027-01-01", "KSeF administrative penalties start", "Deferral to end of 2027 proposed, not yet law"],
    ["2027-01-12", "Cloud switching charges banned", "Data Act, Ch. VI"],
    ["2027-04-03", "KSC core duties due", "Amended KSC Act"],
    ["2027-12-02", "Stand-alone high-risk AI systems", "AI Act Arts 6–49, Annex III"],
    ["2027-12-11", "Cyber Resilience Act fully applies", "Regulation (EU) 2024/2847"],
    ["2028-04-03", "Most KSC fines can be imposed", "Amended KSC Act"],
    ["2028-08-02", "High-risk AI in regulated products", "AI Act"]
  ];
  var tl = document.getElementById("tl"), nextIdx = -1, lastPast = -1;
  CAL.forEach(function (c, i) {
    var n = daysTo(c[0]);
    if (n < 0) lastPast = i; else if (nextIdx < 0) nextIdx = i;
  });
  var html = "";
  CAL.forEach(function (c, i) {
    var n = daysTo(c[0]);
    var cls = n < 0 ? "past" : (i === nextIdx ? "next" : "");
    html += '<li class="' + cls + '"><span class="d">' + fmt(c[0]) + '</span><span class="w">' + esc(c[1]) + '<small class="mono">' + esc(c[2]) + '</small></span><span class="st">' + rel(n) + '</span></li>';
  });
  tl.insertAdjacentHTML("beforeend", html);
  var cdN = document.getElementById("cd-n"), cdU = document.getElementById("cd-u");
  if (nextIdx >= 0) {
    var nn = daysTo(CAL[nextIdx][0]);
    cdN.textContent = nn;
    cdU.textContent = (nn === 1 ? "day" : "days") + " until " + fmt(CAL[nextIdx][0]);
    document.getElementById("cd-what").textContent = CAL[nextIdx][1] + ". After that: " + (CAL[nextIdx + 1] ? CAL[nextIdx + 1][1].toLowerCase() + ", " + rel(daysTo(CAL[nextIdx + 1][0])) + "." : "nothing else on the calendar yet.");
    document.getElementById("cd-law").textContent = CAL[nextIdx][2];
  } else {
    cdN.textContent = CAL.length; cdU.textContent = "deadlines now in force";
  }
  // Fill the line down to the midpoint between the last passed date and the next one.
  var items = tl.querySelectorAll("li");
  function fillTarget() {
    if (lastPast < 0) return 0;
    var first = items[0], a = items[lastPast], b = items[Math.min(lastPast + 1, items.length - 1)];
    var top = first.offsetTop + 20, bottom = items[items.length - 1].offsetTop + 20;
    var y = lastPast + 1 < items.length ? (a.offsetTop + b.offsetTop) / 2 + 20 : bottom;
    return Math.max(0, Math.min(1, (y - top) / Math.max(1, bottom - top)));
  }
  var fill = tl.querySelector(".fill");
  function placeFill(f) { fill.style.top = (items[0].offsetTop + 20) + "px"; fill.style.bottom = (tl.offsetHeight - items[items.length - 1].offsetTop - 20) + "px"; fill.style.setProperty("--f", f); }
  placeFill(fillTarget());
  window.addEventListener("resize", function () { placeFill(fillTarget()); });

  /* ---------- Coverage index ---------- */
  var AREAS = [
    ["Privacy", [["GDPR baseline", "Regulation (EU) 2016/679; Polish Act on Personal Data Protection 2018"], ["GDPR higher-risk processing", "GDPR Arts 8, 9, 35, 37"], ["Cookies and device storage", "PKE art. 399–400; Directive 2002/58/EC", 1], ["Electronic direct marketing", "PKE art. 398 and 400; GDPR", 1]]],
    ["Consumer", [["Online contracts and the withdrawal button", "Directive 2011/83/EU as amended by Directive (EU) 2023/2673"], ["E-services terms (regulamin)", "Act on Providing Services by Electronic Means", 1]]],
    ["Accessibility", [["E-commerce and digital services", "Directive 2019/882 (EAA); Polish Accessibility Act 2024"]]],
    ["Platforms", [["Digital Services Act", "Regulation (EU) 2022/2065"]]],
    ["Data", [["Cloud and SaaS switching", "Regulation (EU) 2023/2854, Ch. VI"], ["Connected products", "Regulation (EU) 2023/2854, Ch. II–III"]]],
    ["Security", [["Cyber Resilience Act", "Regulation (EU) 2024/2847"], ["NIS2 in Poland (KSC Act)", "Dz.U. 2026 poz. 252, implementing Directive (EU) 2022/2555", 1], ["NIS2 in another EU country", "Directive (EU) 2022/2555 as transposed"], ["Security demands from regulated customers", "NIS2 supply-chain duties; DORA ICT third-party risk"]]],
    ["Liability", [["Product liability for software", "Directive (EU) 2024/2853"]]],
    ["AI", [["AI literacy and prohibited practices", "AI Act Arts 4–5"], ["Transparency (Article 50)", "AI Act Art 50"], ["High-risk systems", "AI Act Arts 6–49, Annex III"], ["General-purpose AI models", "AI Act Arts 53–55"]]],
    ["Tax", [["KSeF mandatory e-invoicing", "Polish VAT Act, art. 106ni", 1]]],
    ["Employment", [["Whistleblower procedure", "Whistleblower Protection Act of 14 June 2024", 1]]]
  ];
  var areasEl = document.getElementById("areas"), ah = "";
  AREAS.forEach(function (ar) {
    ah += '<div class="area" data-r><h3>' + ar[0] + ' <span>' + ar[1].length + '</span></h3><ul class="rules">';
    ar[1].forEach(function (r) { ah += '<li><span class="rt">' + esc(r[0]) + (r[2] ? '<span class="pl">PL</span>' : '') + '</span><span class="rl">' + esc(r[1]) + '</span></li>'; });
    ah += '</ul></div>';
  });
  areasEl.innerHTML = ah;

  /* ---------- Hero word swap: every 5 s, blur-fade both paired words ---------- */
  var swaps = Array.prototype.slice.call(document.querySelectorAll(".swap"));
  function sizeSwap(s) { var on = s.querySelector(".w.on"); if (on) s.style.width = Math.ceil(on.getBoundingClientRect().width) + "px"; }
  function sizeAll(instant) {
    swaps.forEach(function (s) {
      if (instant) s.style.transition = "none";
      sizeSwap(s);
      if (instant) { void s.offsetWidth; s.style.transition = ""; }
    });
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { sizeAll(true); });
  window.addEventListener("resize", function () { sizeAll(true); });
  // Let the blur spill past the line once the load-in rise has finished.
  document.querySelectorAll(".hero h1 .ln").forEach(function (ln) {
    var inner = ln.firstElementChild;
    function open() { ln.style.overflow = "visible"; }
    if (reduce) open(); else inner.addEventListener("animationend", open, { once: true });
  });
  setInterval(function () {
    if (document.hidden) return;
    swaps.forEach(function (s) {
      var ws = s.querySelectorAll(".w"), cur = s.querySelector(".w.on");
      var nxt = ws[(Array.prototype.indexOf.call(ws, cur) + 1) % ws.length];
      cur.classList.remove("on"); nxt.classList.add("on");
      sizeSwap(s);
    });
  }, 7000);

  /* ---------- Nav: blue underline on the selected section ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  function setActive(id) { navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + id); }); }
  navLinks.forEach(function (a) { a.addEventListener("click", function () { setActive(a.getAttribute("href").slice(1)); }); });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["how", "deadlines", "coverage", "sitemap", "security", "compare", "plan", "faq"].forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
    var heroEl = document.querySelector(".hero");
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) setActive(""); }, { rootMargin: "-45% 0px -50% 0px" }).observe(heroEl);
  }

  /* ---------- Footer wordmark: fit "Achillees" to the full content width ---------- */
  var fName = document.querySelector(".f-name"), fWord = fName && fName.firstElementChild;
  var SLICE = 0.84;   // keep the top 84% of the letters (ascender top to baseline); the rest is cut off
  var measureCtx = document.createElement("canvas").getContext("2d");
  function fitName() {
    if (!fWord) return;
    fName.style.height = "";
    fName.style.fontSize = "100px";
    var w = fWord.getBoundingClientRect().width, avail = fName.clientWidth;
    if (!(w > 0 && avail > 0)) return;
    var fs = 100 * avail / w;
    fName.style.fontSize = fs.toFixed(2) + "px";
    // Slice: find the baseline (marker) and the ink top (canvas ascent), then clip the box part-way down.
    var mark = fWord.querySelector("i");
    if (!mark || !measureCtx) return;
    var cs = getComputedStyle(fName);
    measureCtx.font = cs.fontWeight + " " + fs + "px " + cs.fontFamily;
    var ascent = measureCtx.measureText(fWord.textContent).actualBoundingBoxAscent;
    var baseline = mark.getBoundingClientRect().top - fName.getBoundingClientRect().top;
    if (ascent > 0 && baseline > ascent) fName.style.height = (baseline - ascent * (1 - SLICE)).toFixed(1) + "px";
  }
  fitName();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);
  window.addEventListener("resize", fitName);

  /* ---------- Scroll reveal, both directions: blur-fade with Motion (motion.dev, the vanilla Framer Motion).
     Each element hides only once it is fully off-screen, and blurs back in every time it re-enters:
     from below when scrolling down, from above when scrolling up. Nothing is hidden at rest on screen. ---------- */
  if (reduce || !("IntersectionObserver" in window)) return;
  var M = window.Motion;
  var EASE_ARR = [0.23, 1, 0.32, 1];
  var SHIFT = 28, BLUR = "blur(12px)";

  function targets(el) {
    if (el.matches(".shead, .plan-points")) return Array.prototype.slice.call(el.children);
    if (el.id === "tl") return Array.prototype.slice.call(el.querySelectorAll("li"));
    if (el.matches(".faq .list")) return Array.prototype.slice.call(el.querySelectorAll("details"));
    return [el];
  }
  var revealItems = [];   // own name: `items` already holds the timeline rows used to place its fill line
  document.querySelectorAll("[data-r]").forEach(function (el) {
    targets(el).forEach(function (t) { if (revealItems.indexOf(t) < 0) revealItems.push(t); });
  });

  // Scroll direction, so a batch staggers in the order the reader meets it.
  var lastY = window.scrollY, dir = "down";
  window.addEventListener("scroll", function () {
    var y = window.scrollY; if (y !== lastY) dir = y > lastY ? "down" : "up"; lastY = y;
  }, { passive: true });

  var running = new WeakMap(), hidden = new WeakMap();   // hidden: element -> the offset it waits at (+ below, - above)
  function stop(t) { var c = running.get(t); if (c) { try { c.stop ? c.stop() : c.cancel(); } catch (e) {} running.delete(t); } }
  function hide(t, above) {
    stop(t);
    var off = above ? -SHIFT : SHIFT;
    t.style.opacity = "0";
    t.style.filter = BLUR;
    t.style.transform = "translateY(" + off + "px)";
    hidden.set(t, off);
  }
  function show(t, delay) {
    var off = hidden.get(t); hidden.delete(t);
    stop(t);
    // Explicit start keyframes: Motion caches the last value it animated to, so it must be told where to start.
    var kf = { opacity: [0, 1], filter: [BLUR, "blur(0px)"], transform: ["translateY(" + off + "px)", "translateY(0px)"] };
    if (M && M.animate) {
      running.set(t, M.animate(t, kf, { duration: 0.9, delay: delay, ease: EASE_ARR }));
    } else if (t.animate) {
      t.style.opacity = "1"; t.style.filter = "blur(0px)"; t.style.transform = "translateY(0px)";
      running.set(t, t.animate([{ opacity: 0, filter: BLUR, transform: kf.transform[0] }, { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" }], { duration: 900, delay: delay * 1000, easing: EASE, fill: "backwards" }));
    } else {
      t.style.opacity = ""; t.style.filter = ""; t.style.transform = "";
    }
  }

  var io = new IntersectionObserver(function (entries) {
    var entering = [];
    entries.forEach(function (e) {
      if (e.isIntersecting) { if (hidden.has(e.target)) entering.push(e); }   // WeakMap.has
      else { hide(e.target, e.boundingClientRect.top < 0); }   // fully off-screen: reset, remembering which side it left by
    });
    entering.sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
    if (dir === "up") entering.reverse();
    entering.forEach(function (e, i) { show(e.target, Math.min(i, 5) * 0.06); });
  }, { threshold: 0 });
  revealItems.forEach(function (t) { io.observe(t); });

  // The timeline's fill line redraws down to today each time the calendar comes back into view.
  var fillAnim = null;
  new IntersectionObserver(function (es) {
    var e = es[0];
    if (e.isIntersecting) {
      if (fillAnim) fillAnim.cancel();
      var f = fillTarget();
      fillAnim = fill.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(" + f + ")" }], { duration: 1400, delay: 150, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "both" });
    }
  }, { threshold: 0 }).observe(tl);
})();
