const assert = require("assert");
const S = require("../assets/js/challenges.js");

// 52-week forward: $1..$52, total $1,378
const fwd = S.week52("forward", 1);
assert.strictEqual(fwd.items.length, 52);
assert.strictEqual(fwd.items[0].amount, 1);
assert.strictEqual(fwd.items[51].amount, 52);
assert.strictEqual(fwd.total, 1378);
assert.strictEqual(S.week52Total(1), 1378);

// Reverse starts at $52 and ends at $1, same total
const rev = S.week52("reverse", 1);
assert.strictEqual(rev.items[0].amount, 52);
assert.strictEqual(rev.items[51].amount, 1);
assert.strictEqual(rev.total, 1378);

// $5 increment: 5*(1+...+52) = $6,890
const big = S.week52("forward", 5);
assert.strictEqual(big.items[0].amount, 5);
assert.strictEqual(big.items[51].amount, 260);
assert.strictEqual(big.total, 6890);

// 100 envelopes: $1..$100 = $5,050
const env = S.envelopes100();
assert.strictEqual(env.items.length, 100);
assert.strictEqual(env.items[0].amount, 1);
assert.strictEqual(env.items[99].amount, 100);
assert.strictEqual(env.total, 5050);

// $5 bill challenge
const f = S.fiveDollar(12, 200);
assert.strictEqual(f.total, 60);
assert.strictEqual(f.count, 12);
assert.strictEqual(f.goal, 200);

// Distribute cents so the sum is exact
const parts = S.distribute(100, 3);
assert.deepStrictEqual(parts, [33.34, 33.33, 33.33]);
assert.strictEqual(S.sum(parts), 100);
assert.deepStrictEqual(S.distribute(10, 4), [2.5, 2.5, 2.5, 2.5]);
assert.strictEqual(S.sum(S.distribute(1378, 52)), 1378);

// Custom goal: $1,000, weekly, 10 weeks starting 2026-03-02 (a Monday)
const custom = S.customGoal(1000, "2026-03-02", "2026-05-04", "weekly");
assert.strictEqual(custom.periods, 10);
assert.strictEqual(custom.total, 1000);
assert.ok(custom.items.every((it) => it.amount === 100));
assert.strictEqual(custom.items[0].date, "2026-03-02");
assert.strictEqual(custom.items[9].date, "2026-05-04");

// Biweekly: 2026-01-01 to 2026-03-26 is 7 periods (Jan 1, 15, 29, Feb 12, 26, Mar 12, 26)
const bi = S.customGoal(700, "2026-01-01", "2026-03-26", "biweekly");
assert.strictEqual(bi.periods, 7);
assert.strictEqual(bi.total, 700);
assert.ok(bi.items.every((it) => it.amount === 100));

// Monthly pins Jan 31 → last day of February
const dates = S.periodDates("2026-01-31", "2026-03-31", "monthly");
assert.deepStrictEqual(dates.map(S.isoDay), ["2026-01-31", "2026-02-28", "2026-03-31"]);

// No-spend streak: today marked continues; today unmarked uses yesterday
const today = "2026-07-10";
assert.strictEqual(S.noSpendStreak(["2026-07-08", "2026-07-09", "2026-07-10"], today), 3);
assert.strictEqual(S.noSpendStreak(["2026-07-08", "2026-07-09"], today), 2);
assert.strictEqual(S.noSpendStreak(["2026-07-08", "2026-07-10"], today), 1);
assert.strictEqual(S.noSpendStreak(["2026-07-01"], today), 0);
assert.strictEqual(S.noSpendStreak([], today), 0);

// July 2026 starts on a Wednesday
const grid = S.monthGrid(2026, 6);
assert.strictEqual(grid.count, 31);
assert.strictEqual(grid.cells[0], null);
assert.strictEqual(grid.cells[1], null);
assert.strictEqual(grid.cells[2], null);
assert.strictEqual(grid.cells[3].iso, "2026-07-01");
assert.strictEqual(S.countInMonth(["2026-07-02", "2026-07-04", "2026-08-01"], 2026, 6), 2);

assert.strictEqual(S.progress(26, 52), 0.5);
assert.strictEqual(S.progress(0, 52), 0);
assert.strictEqual(S.progress(10, 0), 0);
assert.strictEqual(S.money(1378), "$1,378.00");
assert.strictEqual(S.money(5), "$5.00");

assert.throws(() => S.customGoal(0, "2026-01-01", "2026-02-01", "weekly"));
assert.throws(() => S.customGoal(100, "2026-02-01", "2026-01-01", "weekly"));
assert.throws(() => S.week52("forward", 0));

console.log("test_challenges.js ok");
