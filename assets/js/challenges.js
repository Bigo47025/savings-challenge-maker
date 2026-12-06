(function (root) {
  "use strict";

  function roundCents(n) {
    return Math.round(n * 100) / 100;
  }

  function distribute(total, n) {
    if (n < 1) throw new Error("Need at least one period");
    if (!(total >= 0)) throw new Error("Total must be zero or more");
    var cents = Math.round(Number(total) * 100);
    var base = Math.floor(cents / n);
    var rem = cents - base * n;
    var out = [];
    for (var i = 0; i < n; i++) out.push((base + (i < rem ? 1 : 0)) / 100);
    return out;
  }

  function sum(arr) {
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += arr[i];
    return roundCents(s);
  }

  function week52(direction, increment) {
    direction = direction || "forward";
    increment = increment == null ? 1 : Number(increment);
    if (!(increment > 0)) throw new Error("Increment must be greater than 0");
    var items = [];
    for (var w = 1; w <= 52; w++) {
      var step = direction === "reverse" ? (53 - w) : w;
      items.push({
        n: w,
        label: "Week " + w,
        amount: roundCents(step * increment)
      });
    }
    return {
      type: "52-week",
      direction: direction,
      increment: increment,
      items: items,
      total: sum(items.map(function (it) { return it.amount; }))
    };
  }

  // Closed-form check: 1+...+52 = 52*53/2 = 1378, times increment.
  function week52Total(increment) {
    increment = increment == null ? 1 : Number(increment);
    return roundCents(1378 * increment);
  }

  function envelopes100() {
    var items = [];
    for (var n = 1; n <= 100; n++) {
      items.push({ n: n, label: "Envelope " + n, amount: n });
    }
    return {
      type: "100-envelope",
      items: items,
      total: 5050 // 100*101/2
    };
  }

  function fiveDollar(count, goal) {
    count = Math.max(0, Math.floor(Number(count) || 0));
    var total = count * 5;
    return {
      type: "five-dollar",
      count: count,
      amountEach: 5,
      total: total,
      goal: goal == null || goal === "" ? null : Number(goal)
    };
  }

  function addDays(date, days) {
    var d = new Date(date.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function isoDay(date) {
    var y = date.getFullYear();
    var m = date.getMonth() + 1;
    var d = date.getDate();
    return y + "-" + (m < 10 ? "0" + m : m) + "-" + (d < 10 ? "0" + d : d);
  }

  function parseISODate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) throw new Error("Use a YYYY-MM-DD date");
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isoDay(d) !== s) throw new Error("Invalid date");
    return d;
  }

  function periodDates(start, end, frequency) {
    start = start instanceof Date ? startOfDay(start) : parseISODate(start);
    end = end instanceof Date ? startOfDay(end) : parseISODate(end);
    if (end.getTime() < start.getTime()) throw new Error("End date must be on or after the start date");
    var dates = [];
    if (frequency === "weekly") {
      var d = start;
      while (d.getTime() <= end.getTime()) {
        dates.push(new Date(d.getTime()));
        d = addDays(d, 7);
      }
    } else if (frequency === "biweekly") {
      var b = start;
      while (b.getTime() <= end.getTime()) {
        dates.push(new Date(b.getTime()));
        b = addDays(b, 14);
      }
    } else if (frequency === "monthly") {
      var i = 0;
      while (true) {
        var m = new Date(start.getFullYear(), start.getMonth() + i, start.getDate());
        // If the start day does not exist in a shorter month, JS rolls over;
        // pin to the last day of that month instead.
        if (m.getMonth() !== ((start.getMonth() + i) % 12) &&
            !(start.getMonth() + i >= 12 && m.getMonth() === (start.getMonth() + i) % 12)) {
          // handle year wrap: (startMonth + i) may be >= 12
        }
        var intendedMonth = start.getMonth() + i;
        var expectedMonth = ((intendedMonth % 12) + 12) % 12;
        if (m.getMonth() !== expectedMonth) {
          m = new Date(start.getFullYear(), start.getMonth() + i + 1, 0);
        }
        if (m.getTime() > end.getTime()) break;
        dates.push(m);
        i += 1;
        if (i > 600) throw new Error("Date range is too long");
      }
    } else {
      throw new Error("Frequency must be weekly, biweekly, or monthly");
    }
    if (dates.length < 1) throw new Error("Need at least one period in that date range");
    return dates;
  }

  function customGoal(goal, start, end, frequency) {
    goal = Number(goal);
    if (!(goal > 0)) throw new Error("Goal must be greater than 0");
    var dates = periodDates(start, end, frequency);
    var amounts = distribute(goal, dates.length);
    var items = dates.map(function (d, i) {
      return {
        n: i + 1,
        date: isoDay(d),
        label: "Period " + (i + 1),
        amount: amounts[i]
      };
    });
    return {
      type: "custom",
      frequency: frequency,
      start: isoDay(dates[0]),
      end: typeof end === "string" ? end : isoDay(end instanceof Date ? end : parseISODate(end)),
      items: items,
      perPeriod: amounts[0],
      periods: amounts.length,
      total: sum(amounts)
    };
  }

  // Current streak ending on today (or yesterday if today is not marked).
  function noSpendStreak(isoDates, today) {
    var set = {};
    (isoDates || []).forEach(function (s) { set[s] = true; });
    var cursor = today instanceof Date ? startOfDay(today) : parseISODate(today);
    if (!set[isoDay(cursor)]) cursor = addDays(cursor, -1);
    var n = 0;
    while (set[isoDay(cursor)]) {
      n += 1;
      cursor = addDays(cursor, -1);
      if (n > 4000) break;
    }
    return n;
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  function monthGrid(year, monthIndex) {
    var first = new Date(year, monthIndex, 1);
    var lead = first.getDay(); // 0 Sun
    var count = daysInMonth(year, monthIndex);
    var cells = [];
    for (var i = 0; i < lead; i++) cells.push(null);
    for (var d = 1; d <= count; d++) {
      cells.push({ day: d, iso: isoDay(new Date(year, monthIndex, d)) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return { year: year, monthIndex: monthIndex, cells: cells, count: count };
  }

  function countInMonth(isoDates, year, monthIndex) {
    var prefix = year + "-" + (monthIndex + 1 < 10 ? "0" + (monthIndex + 1) : String(monthIndex + 1)) + "-";
    var n = 0;
    (isoDates || []).forEach(function (s) { if (s.indexOf(prefix) === 0) n += 1; });
    return n;
  }

  function progress(checkedCount, totalCount) {
    if (!totalCount) return 0;
    return Math.max(0, Math.min(1, checkedCount / totalCount));
  }

  function money(n) {
    var v = roundCents(Number(n) || 0);
    var neg = v < 0;
    var abs = Math.abs(v);
    var parts = abs.toFixed(2).split(".");
    var whole = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-$" : "$") + whole + "." + parts[1];
  }

  var api = {
    distribute: distribute,
    sum: sum,
    week52: week52,
    week52Total: week52Total,
    envelopes100: envelopes100,
    fiveDollar: fiveDollar,
    periodDates: periodDates,
    customGoal: customGoal,
    noSpendStreak: noSpendStreak,
    daysInMonth: daysInMonth,
    monthGrid: monthGrid,
    countInMonth: countInMonth,
    progress: progress,
    money: money,
    isoDay: isoDay,
    parseISODate: parseISODate,
    addDays: addDays,
    startOfDay: startOfDay,
    roundCents: roundCents
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.SavingsMath = api;
})(typeof self !== "undefined" ? self : this);
