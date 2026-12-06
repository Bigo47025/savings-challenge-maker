(function () {
  "use strict";

  var S = window.SavingsMath;
  var KEY = "savings-challenge-maker:v1";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { challenges: [], selectedId: null };
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.challenges)) return { challenges: [], selectedId: null };
      return data;
    } catch (err) {
      return { challenges: [], selectedId: null };
    }
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify({ challenges: state.challenges, selectedId: state.selectedId }));
  }

  function uid(prefix) {
    return (prefix || "ch") + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  }

  function todayISO() {
    return S.isoDay(new Date());
  }

  function sampleChallenges() {
    var fwd = S.week52("forward", 1);
    var checked = {};
    for (var i = 1; i <= 14; i++) checked[i] = true;
    var weeks = {
      id: "sample-52",
      type: "52-week",
      title: "Sample 52-week (forward)",
      createdAt: "2026-03-02",
      direction: "forward",
      increment: 1,
      items: fwd.items.map(function (it) {
        return { n: it.n, label: it.label, amount: it.amount, checked: !!checked[it.n] };
      }),
      total: fwd.total
    };
    var bills = {
      id: "sample-five",
      type: "five-dollar",
      title: "Sample $5 bill jar",
      createdAt: "2026-06-01",
      goal: 200,
      entries: [
        { id: "b1", date: "2026-06-03" },
        { id: "b2", date: "2026-06-08" },
        { id: "b3", date: "2026-06-14" },
        { id: "b4", date: "2026-06-19" },
        { id: "b5", date: "2026-06-27" },
        { id: "b6", date: "2026-07-02" },
        { id: "b7", date: "2026-07-09" },
        { id: "b8", date: "2026-07-16" },
        { id: "b9", date: "2026-07-23" },
        { id: "b10", date: "2026-08-01" },
        { id: "b11", date: "2026-08-12" }
      ]
    };
    var nospend = {
      id: "sample-nospend",
      type: "no-spend",
      title: "Sample no-spend days",
      createdAt: "2026-07-01",
      monthGoal: 10,
      dates: [
        "2026-07-02", "2026-07-05", "2026-07-06", "2026-07-09",
        "2026-07-12", "2026-07-13", "2026-07-16", "2026-07-19",
        "2026-07-20", "2026-07-23", "2026-07-26", "2026-07-27"
      ]
    };
    return [weeks, bills, nospend];
  }

  var stored = load();
  var state = {
    view: "home",
    challenges: stored.challenges,
    selectedId: stored.selectedId,
    formType: null,
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    draft: {}
  };

  function selected() {
    for (var i = 0; i < state.challenges.length; i++) {
      if (state.challenges[i].id === state.selectedId) return state.challenges[i];
    }
    return null;
  }

  function setView(name) {
    state.view = name;
    var tabs = document.querySelectorAll(".tabs button");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("on", tabs[i].getAttribute("data-view") === name);
    }
    ["home", "track", "print"].forEach(function (v) {
      var el = document.getElementById("view-" + v);
      var on = v === name;
      el.hidden = !on;
      el.classList.toggle("on", on);
    });
    render();
  }

  function totals(ch, opts) {
    if (!ch) return { saved: 0, goal: 0, checked: 0, count: 0, pct: 0 };
    if (ch.type === "five-dollar") {
      var saved = (ch.entries || []).length * 5;
      var goal = ch.goal || saved;
      return { saved: saved, goal: goal, checked: (ch.entries || []).length, count: ch.goal ? Math.ceil(ch.goal / 5) : (ch.entries || []).length, pct: ch.goal ? S.progress(saved, ch.goal) : (saved ? 1 : 0) };
    }
    if (ch.type === "no-spend") {
      var dates = ch.dates || [];
      var year = (opts && opts.year != null) ? opts.year : new Date().getFullYear();
      var month = (opts && opts.month != null) ? opts.month : new Date().getMonth();
      var monthCount = S.countInMonth(dates, year, month);
      var goal = ch.monthGoal || dates.length || 1;
      // Overall progress uses all-time days vs a soft goal of monthGoal * implied months, but
      // the ring is clearer as this month vs the monthly goal when one is set.
      return {
        saved: dates.length,
        goal: goal,
        checked: monthCount,
        count: goal,
        pct: S.progress(monthCount, goal),
        monthCount: monthCount,
        streak: S.noSpendStreak(dates, todayISO()),
        allDays: dates.length
      };
    }
    var items = ch.items || [];
    var checked = 0;
    var savedAmt = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].checked) {
        checked += 1;
        savedAmt += items[i].amount;
      }
    }
    return { saved: S.roundCents(savedAmt), goal: ch.total, checked: checked, count: items.length, pct: S.progress(checked, items.length) };
  }

  function updateHeader() {
    var el = document.getElementById("header-status");
    var ch = selected();
    if (!ch) {
      el.textContent = state.challenges.length ? (state.challenges.length + " saved") : "On this device";
      return;
    }
    var opts = (ch.type === "no-spend" && state.view === "track") ? { year: state.calYear, month: state.calMonth } : null;
    var t = totals(ch, opts);
    if (ch.type === "no-spend") {
      var label = (opts ? "in view" : "this month");
      el.textContent = t.monthCount + " no-spend day" + (t.monthCount === 1 ? "" : "s") + " " + label;
    } else el.textContent = S.money(t.saved) + " of " + S.money(t.goal);
  }

  function render() {
    if (state.view === "home") renderHome();
    if (state.view === "track") renderTrack();
    if (state.view === "print") renderPrint();
    updateHeader();
  }

  function ringSvg(pct) {
    var r = 56;
    var c = 2 * Math.PI * r;
    var frac = Math.max(0, Math.min(1, pct));
    var dash = (frac * c).toFixed(2);
    var arc = frac <= 0 ? "" : "<circle cx=\"70\" cy=\"70\" r=\"" + r + "\" fill=\"none\" stroke=\"#e8c56b\" stroke-width=\"12\" " +
      "stroke-linecap=\"round\" stroke-dasharray=\"" + dash + " " + c.toFixed(2) + "\" transform=\"rotate(-90 70 70)\"></circle>";
    return "<svg viewBox=\"0 0 140 140\" aria-hidden=\"true\">" +
      "<circle cx=\"70\" cy=\"70\" r=\"" + r + "\" fill=\"none\" stroke=\"#10241c\" stroke-width=\"12\"></circle>" +
      arc + "</svg>";
  }

  function renderHome() {
    var html = "<p class=\"muted\">Start a challenge, then check off weeks, envelopes, or no-spend days. Everything stays on this device.</p>";
    html += "<h2>Start a new challenge</h2><div class=\"challenge-grid\">";
    var types = [
      ["52-week", "52-week", "Set aside a rising (or falling) amount each week. The $1 version totals $1,378."],
      ["100-envelope", "100-envelope", "One envelope for every amount from $1 to $100. The set totals $5,050."],
      ["five-dollar", "$5 bill", "Park every $5 bill you come across and watch the jar grow."],
      ["custom", "Custom goal", "Pick a target, a date, and a weekly, biweekly, or monthly rhythm."],
      ["no-spend", "No-spend days", "Mark the days you spend nothing, and keep a streak."]
    ];
    for (var i = 0; i < types.length; i++) {
      var on = state.formType === types[i][0] ? " on" : "";
      html += "<button type=\"button\" class=\"challenge-pick" + on + "\" data-type=\"" + types[i][0] + "\" id=\"type-" + types[i][0] + "\">";
      html += "<strong>" + esc(types[i][1]) + "</strong><small>" + esc(types[i][2]) + "</small></button>";
    }
    html += "</div>";
    html += "<div id=\"new-form\"></div>";

    html += "<h2>Your challenges</h2>";
    html += "<div class=\"row-btns\"><button type=\"button\" class=\"btn\" id=\"load-sample\">Load sample challenges</button>";
    if (state.challenges.length) html += "<button type=\"button\" class=\"btn danger\" id=\"clear-all\">Clear all</button>";
    html += "</div>";
    if (!state.challenges.length) {
      html += "<p class=\"muted\">None yet. Create one above, or load the invented sample set to see tracking in action.</p>";
    } else {
      html += "<div class=\"challenge-grid\" id=\"saved-list\">";
      for (var j = 0; j < state.challenges.length; j++) {
        var ch = state.challenges[j];
        var t = totals(ch);
        var sub;
        if (ch.type === "no-spend") sub = t.allDays + " days logged · " + t.streak + "-day streak";
        else sub = S.money(t.saved) + " of " + S.money(t.goal) + " · " + Math.round(t.pct * 100) + "%";
        html += "<button type=\"button\" class=\"saved-row" + (ch.id === state.selectedId ? " on" : "") + "\" data-open=\"" + esc(ch.id) + "\">";
        html += "<strong>" + esc(ch.title) + "</strong><small>" + esc(sub) + "</small></button>";
      }
      html += "</div>";
    }
    document.getElementById("view-home").innerHTML = html;
    bindHome();
    if (state.formType) fillForm(state.formType);
  }

  function bindHome() {
    document.querySelectorAll("[data-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.formType = btn.getAttribute("data-type");
        state.draft = {};
        render();
      });
    });
    document.getElementById("load-sample").addEventListener("click", function () {
      var have = {};
      state.challenges.forEach(function (c) { have[c.id] = true; });
      sampleChallenges().forEach(function (c) {
        if (!have[c.id]) state.challenges.push(c);
      });
      if (!state.selectedId && state.challenges.length) state.selectedId = state.challenges[0].id;
      save();
      render();
    });
    var clear = document.getElementById("clear-all");
    if (clear) clear.addEventListener("click", function () {
      state.challenges = [];
      state.selectedId = null;
      save();
      render();
    });
    document.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedId = btn.getAttribute("data-open");
        save();
        setView("track");
      });
    });
  }

  function fillForm(type) {
    var box = document.getElementById("new-form");
    var html = "<div class=\"card\" id=\"builder\">";
    if (type === "52-week") {
      html += "<h3>52-week challenge</h3>";
      html += "<p class=\"muted\">Forward starts at the small amount and climbs. Reverse starts large and gets easier. Same total either way.</p>";
      html += "<div class=\"temps\"><button type=\"button\" class=\"chip on\" data-dir=\"forward\" id=\"dir-forward\">Forward</button>";
      html += "<button type=\"button\" class=\"chip\" data-dir=\"reverse\" id=\"dir-reverse\">Reverse</button></div>";
      html += "<label class=\"field\">Weekly increment ($) <input type=\"number\" id=\"f-inc\" min=\"1\" step=\"1\" value=\"1\"></label>";
      html += "<p id=\"f-preview\" class=\"muted\"></p>";
    } else if (type === "100-envelope") {
      html += "<h3>100-envelope challenge</h3>";
      html += "<p class=\"muted\">One hundred envelopes, labeled $1 through $100. Checking them off in order or at random is up to you. Total: $5,050.</p>";
    } else if (type === "five-dollar") {
      html += "<h3>$5 bill challenge</h3>";
      html += "<p class=\"muted\">Every time a $5 bill lands in your hand, set it aside and tap add. An optional goal gives the ring something to aim at.</p>";
      html += "<label class=\"field\">Goal (optional, $) <input type=\"number\" id=\"f-goal\" min=\"5\" step=\"5\" placeholder=\"e.g. 200\"></label>";
    } else if (type === "custom") {
      html += "<h3>Custom goal by date</h3>";
      var start = todayISO();
      var endD = new Date(); endD.setMonth(endD.getMonth() + 3);
      html += "<label class=\"field\">Goal ($) <input type=\"number\" id=\"f-goal\" min=\"1\" step=\"1\" value=\"500\"></label>";
      html += "<label class=\"field\">Start <input type=\"date\" id=\"f-start\" value=\"" + start + "\"></label>";
      html += "<label class=\"field\">End <input type=\"date\" id=\"f-end\" value=\"" + S.isoDay(endD) + "\"></label>";
      html += "<div class=\"temps\">";
      html += "<button type=\"button\" class=\"chip on\" data-freq=\"weekly\" id=\"freq-weekly\">Weekly</button>";
      html += "<button type=\"button\" class=\"chip\" data-freq=\"biweekly\" id=\"freq-biweekly\">Biweekly</button>";
      html += "<button type=\"button\" class=\"chip\" data-freq=\"monthly\" id=\"freq-monthly\">Monthly</button>";
      html += "</div>";
      html += "<p id=\"f-preview\" class=\"muted\"></p>";
    } else if (type === "no-spend") {
      html += "<h3>No-spend days</h3>";
      html += "<p class=\"muted\">Tap a day on the calendar when you spend nothing. Set an optional monthly target to feed the progress ring.</p>";
      html += "<label class=\"field\">Days-per-month goal (optional) <input type=\"number\" id=\"f-goal\" min=\"1\" step=\"1\" value=\"10\"></label>";
    }
    html += "<label class=\"field\">Name <input type=\"text\" id=\"f-title\" placeholder=\"A name for this challenge\" value=\"" + esc(defaultTitle(type)) + "\"></label>";
    html += "<div class=\"row-btns\"><button type=\"button\" class=\"btn primary\" id=\"create-ch\">Create challenge</button>";
    html += "<button type=\"button\" class=\"btn\" id=\"cancel-ch\">Cancel</button></div></div>";
    box.innerHTML = html;
    bindForm(type);
    updatePreview(type);
  }

  function defaultTitle(type) {
    return {
      "52-week": "52-week challenge",
      "100-envelope": "100-envelope challenge",
      "five-dollar": "$5 bill challenge",
      "custom": "Custom savings goal",
      "no-spend": "No-spend days"
    }[type] || "New challenge";
  }

  function bindForm(type) {
    document.getElementById("cancel-ch").addEventListener("click", function () {
      state.formType = null;
      render();
    });
    document.getElementById("create-ch").addEventListener("click", function () { createChallenge(type); });
    if (type === "52-week") {
      state.draft.direction = "forward";
      document.querySelectorAll("[data-dir]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.draft.direction = btn.getAttribute("data-dir");
          document.querySelectorAll("[data-dir]").forEach(function (b) { b.classList.toggle("on", b === btn); });
          updatePreview(type);
        });
      });
      document.getElementById("f-inc").addEventListener("input", function () { updatePreview(type); });
    }
    if (type === "custom") {
      state.draft.frequency = "weekly";
      document.querySelectorAll("[data-freq]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.draft.frequency = btn.getAttribute("data-freq");
          document.querySelectorAll("[data-freq]").forEach(function (b) { b.classList.toggle("on", b === btn); });
          updatePreview(type);
        });
      });
      ["f-goal", "f-start", "f-end"].forEach(function (id) {
        document.getElementById(id).addEventListener("input", function () { updatePreview(type); });
      });
    }
  }

  function updatePreview(type) {
    var el = document.getElementById("f-preview");
    if (!el) return;
    try {
      if (type === "52-week") {
        var inc = Number(document.getElementById("f-inc").value) || 1;
        var plan = S.week52(state.draft.direction || "forward", inc);
        el.textContent = "Week 1 is " + S.money(plan.items[0].amount) + ", week 52 is " + S.money(plan.items[51].amount) + ", total " + S.money(plan.total) + ".";
      } else if (type === "custom") {
        var plan2 = S.customGoal(
          Number(document.getElementById("f-goal").value),
          document.getElementById("f-start").value,
          document.getElementById("f-end").value,
          state.draft.frequency || "weekly"
        );
        el.textContent = plan2.periods + " " + plan2.frequency + " payments, about " + S.money(plan2.items[0].amount) + " each, totaling " + S.money(plan2.total) + ".";
      }
    } catch (err) {
      el.textContent = err.message || "Check the dates and amounts.";
    }
  }

  function createChallenge(type) {
    var titleEl = document.getElementById("f-title");
    var title = (titleEl && titleEl.value.trim()) || defaultTitle(type);
    var ch;
    try {
      if (type === "52-week") {
        var inc = Number(document.getElementById("f-inc").value) || 1;
        var plan = S.week52(state.draft.direction || "forward", inc);
        ch = {
          id: uid("w52"),
          type: "52-week",
          title: title,
          createdAt: todayISO(),
          direction: plan.direction,
          increment: plan.increment,
          items: plan.items.map(function (it) { return { n: it.n, label: it.label, amount: it.amount, checked: false }; }),
          total: plan.total
        };
      } else if (type === "100-envelope") {
        var env = S.envelopes100();
        ch = {
          id: uid("env"),
          type: "100-envelope",
          title: title,
          createdAt: todayISO(),
          items: env.items.map(function (it) { return { n: it.n, label: it.label, amount: it.amount, checked: false }; }),
          total: env.total
        };
      } else if (type === "five-dollar") {
        var g = document.getElementById("f-goal").value;
        ch = {
          id: uid("five"),
          type: "five-dollar",
          title: title,
          createdAt: todayISO(),
          goal: g === "" ? null : Number(g),
          entries: []
        };
      } else if (type === "custom") {
        var plan2 = S.customGoal(
          Number(document.getElementById("f-goal").value),
          document.getElementById("f-start").value,
          document.getElementById("f-end").value,
          state.draft.frequency || "weekly"
        );
        ch = {
          id: uid("goal"),
          type: "custom",
          title: title,
          createdAt: todayISO(),
          frequency: plan2.frequency,
          start: plan2.start,
          end: document.getElementById("f-end").value,
          items: plan2.items.map(function (it) { return { n: it.n, label: it.label, amount: it.amount, date: it.date, checked: false }; }),
          total: plan2.total
        };
      } else if (type === "no-spend") {
        var mg = document.getElementById("f-goal").value;
        ch = {
          id: uid("ns"),
          type: "no-spend",
          title: title,
          createdAt: todayISO(),
          monthGoal: mg === "" ? null : Number(mg),
          dates: []
        };
      }
    } catch (err) {
      alert(err.message || "Could not create that challenge.");
      return;
    }
    state.challenges.unshift(ch);
    state.selectedId = ch.id;
    state.formType = null;
    save();
    setView("track");
  }

  function renderTrack() {
    var ch = selected();
    var html = "";
    if (!ch) {
      html += "<p class=\"muted\">Pick or create a challenge first.</p>";
      html += "<div class=\"row-btns\"><button type=\"button\" class=\"btn primary\" id=\"back-home\">Go to challenges</button></div>";
      document.getElementById("view-track").innerHTML = html;
      document.getElementById("back-home").addEventListener("click", function () { setView("home"); });
      return;
    }
    var t = ch.type === "no-spend" ? totals(ch, { year: state.calYear, month: state.calMonth }) : totals(ch);
    html += "<h2 id=\"track-title\">" + esc(ch.title) + "</h2>";
    html += "<div class=\"ring-wrap\"><div class=\"ring\">" + ringSvg(t.pct) + "</div><div class=\"ring-label\">";
    if (ch.type === "no-spend") {
      html += "<strong>" + Math.round(t.pct * 100) + "%</strong><span>of the month goal</span>";
    } else {
      html += "<strong>" + Math.round(t.pct * 100) + "%</strong><span>" + S.money(t.saved) + " saved</span>";
    }
    html += "</div></div>";
    html += "<div class=\"metrics\">";
    if (ch.type === "no-spend") {
      var monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      html += metric(monthNames[state.calMonth] + " " + state.calYear, String(t.monthCount));
      html += metric("Streak", t.streak + (t.streak === 1 ? " day" : " days"));
      html += metric("All-time", String(t.allDays));
      if (ch.monthGoal) html += metric("Month goal", String(ch.monthGoal));
    } else {
      html += metric("Saved", S.money(t.saved));
      html += metric("Goal", S.money(t.goal));
      if (ch.type !== "five-dollar") html += metric("Checked off", t.checked + " / " + t.count);
      else html += metric("$5 bills", String((ch.entries || []).length));
    }
    html += "</div>";

    if (ch.type === "100-envelope") html += renderEnvelopes(ch);
    else if (ch.type === "five-dollar") html += renderFive(ch);
    else if (ch.type === "no-spend") html += renderCalendar(ch);
    else html += renderChecklist(ch);

    html += "<div class=\"row-btns no-print\">";
    html += "<button type=\"button\" class=\"btn\" id=\"goto-print\">Printable chart</button>";
    html += "<button type=\"button\" class=\"btn danger\" id=\"delete-ch\">Delete this challenge</button>";
    html += "</div>";
    document.getElementById("view-track").innerHTML = html;
    bindTrack(ch);
  }

  function metric(label, value) {
    return "<div class=\"metric\"><span>" + esc(label) + "</span><strong>" + esc(value) + "</strong></div>";
  }

  function renderChecklist(ch) {
    var html = "<div class=\"check-list\">";
    for (var i = 0; i < ch.items.length; i++) {
      var it = ch.items[i];
      var extra = it.date ? " · " + it.date : "";
      html += "<button type=\"button\" class=\"check-item" + (it.checked ? " on" : "") + "\" data-toggle=\"" + it.n + "\">";
      html += "<span class=\"box\">" + (it.checked ? "✓" : "") + "</span>";
      html += "<span>" + esc(it.label + extra) + "</span>";
      html += "<span class=\"amt\">" + S.money(it.amount) + "</span></button>";
    }
    html += "</div>";
    return html;
  }

  function renderEnvelopes(ch) {
    var html = "<p class=\"muted\">Tap an envelope when you fill it. Order is up to you.</p><div class=\"envelope-grid\">";
    for (var i = 0; i < ch.items.length; i++) {
      var it = ch.items[i];
      html += "<button type=\"button\" class=\"env" + (it.checked ? " on" : "") + "\" data-toggle=\"" + it.n + "\" aria-label=\"" + esc(it.label) + "\">";
      html += "<strong>" + it.n + "</strong><small>" + S.money(it.amount) + "</small></button>";
    }
    html += "</div>";
    return html;
  }

  function renderFive(ch) {
    var html = "<div class=\"row-btns\">";
    html += "<button type=\"button\" class=\"btn primary\" id=\"add-bill\">Add a $5 bill</button>";
    html += "<button type=\"button\" class=\"btn\" id=\"remove-bill\">Remove last</button>";
    html += "</div>";
    if (ch.entries && ch.entries.length) {
      html += "<div class=\"card\"><h3>Bills set aside</h3><ul>";
      for (var i = ch.entries.length - 1; i >= 0; i--) {
        html += "<li>" + esc(ch.entries[i].date) + " · $5</li>";
      }
      html += "</ul></div>";
    } else {
      html += "<p class=\"muted\">No bills logged yet.</p>";
    }
    return html;
  }

  function renderCalendar(ch) {
    var grid = S.monthGrid(state.calYear, state.calMonth);
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var set = {};
    (ch.dates || []).forEach(function (d) { set[d] = true; });
    var today = todayISO();
    var html = "<div class=\"month-nav\">";
    html += "<button type=\"button\" class=\"btn\" id=\"cal-prev\">Previous</button>";
    html += "<h3 id=\"cal-label\">" + months[grid.monthIndex] + " " + grid.year + "</h3>";
    html += "<button type=\"button\" class=\"btn\" id=\"cal-next\">Next</button></div>";
    html += "<div class=\"cal\" id=\"calendar\">";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(function (d) {
      html += "<div class=\"dow\">" + d + "</div>";
    });
    for (var i = 0; i < grid.cells.length; i++) {
      var cell = grid.cells[i];
      if (!cell) { html += "<div class=\"empty\"></div>"; continue; }
      var cls = "day";
      if (set[cell.iso]) cls += " on";
      if (cell.iso === today) cls += " today";
      html += "<button type=\"button\" class=\"" + cls + "\" data-day=\"" + cell.iso + "\">" + cell.day + "</button>";
    }
    html += "</div>";
    html += "<p class=\"muted\">Today is outlined in gold. Tinted days are no-spend days you have marked.</p>";
    return html;
  }

  function bindTrack(ch) {
    var print = document.getElementById("goto-print");
    if (print) print.addEventListener("click", function () { setView("print"); });
    document.getElementById("delete-ch").addEventListener("click", function () {
      state.challenges = state.challenges.filter(function (c) { return c.id !== ch.id; });
      state.selectedId = state.challenges[0] ? state.challenges[0].id : null;
      save();
      setView("home");
    });
    document.querySelectorAll("[data-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = Number(btn.getAttribute("data-toggle"));
        for (var i = 0; i < ch.items.length; i++) {
          if (ch.items[i].n === n) ch.items[i].checked = !ch.items[i].checked;
        }
        save();
        render();
      });
    });
    var add = document.getElementById("add-bill");
    if (add) add.addEventListener("click", function () {
      ch.entries = ch.entries || [];
      ch.entries.push({ id: uid("bill"), date: todayISO() });
      save();
      render();
    });
    var rem = document.getElementById("remove-bill");
    if (rem) rem.addEventListener("click", function () {
      if (ch.entries && ch.entries.length) ch.entries.pop();
      save();
      render();
    });
    var prev = document.getElementById("cal-prev");
    if (prev) prev.addEventListener("click", function () {
      state.calMonth -= 1;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; }
      render();
    });
    var next = document.getElementById("cal-next");
    if (next) next.addEventListener("click", function () {
      state.calMonth += 1;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; }
      render();
    });
    document.querySelectorAll("[data-day]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var iso = btn.getAttribute("data-day");
        ch.dates = ch.dates || [];
        var idx = ch.dates.indexOf(iso);
        if (idx >= 0) ch.dates.splice(idx, 1);
        else ch.dates.push(iso);
        ch.dates.sort();
        save();
        render();
      });
    });
  }

  function renderPrint() {
    var ch = selected();
    var html = "<h2>Printable chart</h2>";
    if (!ch) {
      html += "<p class=\"muted\">Select a challenge first.</p>";
      document.getElementById("view-print").innerHTML = html;
      return;
    }
    var t = totals(ch);
    html += "<div class=\"card\" id=\"print-area\">";
    html += "<h3>" + esc(ch.title) + "</h3>";
    if (ch.type === "no-spend") {
      html += "<p>All-time no-spend days: " + t.allDays + ". Current streak: " + t.streak + ". This month: " + t.monthCount + (ch.monthGoal ? " of " + ch.monthGoal : "") + ".</p>";
    } else {
      html += "<p>Progress: " + S.money(t.saved) + " of " + S.money(t.goal) + " (" + Math.round(t.pct * 100) + "%).</p>";
    }
    html += "<div class=\"row-btns no-print\"><button type=\"button\" class=\"btn primary\" id=\"do-print\">Print</button></div>";
    html += "<table class=\"print-chart\"><thead><tr><th></th><th>Item</th><th class=\"amt\">Amount</th></tr></thead><tbody>";
    if (ch.type === "five-dollar") {
      var entries = ch.entries || [];
      if (!entries.length) html += "<tr><td colspan=\"3\">No bills yet.</td></tr>";
      for (var i = 0; i < entries.length; i++) {
        html += "<tr class=\"done\"><td><span class=\"box-print\"></span></td><td>" + esc(entries[i].date) + "</td><td class=\"amt\">$5.00</td></tr>";
      }
      html += "<tr><td></td><td><strong>Total</strong></td><td class=\"amt\"><strong>" + S.money(t.saved) + "</strong></td></tr>";
    } else if (ch.type === "no-spend") {
      var dates = (ch.dates || []).slice().sort();
      if (!dates.length) html += "<tr><td colspan=\"3\">No days marked yet.</td></tr>";
      for (var d = 0; d < dates.length; d++) {
        html += "<tr class=\"done\"><td><span class=\"box-print\"></span></td><td>" + esc(dates[d]) + "</td><td class=\"amt\">1 day</td></tr>";
      }
    } else {
      for (var j = 0; j < ch.items.length; j++) {
        var it = ch.items[j];
        var label = it.label + (it.date ? " · " + it.date : "");
        html += "<tr class=\"" + (it.checked ? "done" : "") + "\"><td><span class=\"box-print\"></span></td><td>" + esc(label) + "</td><td class=\"amt\">" + S.money(it.amount) + "</td></tr>";
      }
      html += "<tr><td></td><td><strong>Total</strong></td><td class=\"amt\"><strong>" + S.money(ch.total) + "</strong></td></tr>";
    }
    html += "</tbody></table></div>";
    document.getElementById("view-print").innerHTML = html;
    var btn = document.getElementById("do-print");
    if (btn) btn.addEventListener("click", function () { window.print(); });
  }

  document.querySelectorAll(".tabs button").forEach(function (btn) {
    btn.addEventListener("click", function () { setView(btn.getAttribute("data-view")); });
  });

  render();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* offline cache is optional */ });
  }
})();
