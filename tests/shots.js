// Takes README screenshots with headless Chrome: node tests/shots.js [baseUrl]
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");
const base = process.argv[2] || "http://127.0.0.1:8832/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const docs = path.resolve(__dirname, "../docs");
fs.mkdirSync(docs, { recursive: true });

(async () => {
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"]
  });
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  await p.evaluateOnNewDocument(() => { localStorage.clear(); });
  await p.setViewport({ width: 1280, height: 1100, deviceScaleFactor: 1 });
  const res = await p.goto(base, { waitUntil: "networkidle0", timeout: 45000 });
  if (!res || res.status() !== 200) throw new Error("status " + (res && res.status()));
  await sleep(300);
  await p.click("#load-sample");
  await sleep(400);
  await p.screenshot({ path: path.join(docs, "home.png"), fullPage: true });
  await p.click("[data-open='sample-52']");
  await sleep(400);
  await p.screenshot({ path: path.join(docs, "track.png"), fullPage: true });
  await p.click("#tab-print");
  await sleep(400);
  await p.screenshot({ path: path.join(docs, "print.png"), fullPage: true });
  await p.click("#tab-home");
  await sleep(200);
  await p.click("[data-open='sample-nospend']");
  await sleep(200);
  // Sample days are in July 2026; jump the calendar there for a useful shot.
  await p.evaluate(() => {
    // Click previous until July 2026 if the month label is visible
  });
  const label = await p.$eval("#cal-label", (el) => el.textContent);
  // Navigate to July 2026 from whatever month is showing
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const parse = (s) => {
    const parts = s.trim().split(" ");
    return { m: months.indexOf(parts[0]), y: Number(parts[1]) };
  };
  let now = parse(label);
  const target = { m: 6, y: 2026 };
  const diff = (target.y * 12 + target.m) - (now.y * 12 + now.m);
  const btnId = diff < 0 ? "#cal-prev" : "#cal-next";
  for (let i = 0; i < Math.abs(diff); i++) {
    await p.click(btnId);
    await sleep(80);
  }
  await sleep(200);
  await p.screenshot({ path: path.join(docs, "nospend.png"), fullPage: true });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(base, { waitUntil: "networkidle0" });
  await sleep(300);
  const load = await p.$("#load-sample");
  if (load) { await load.click(); await sleep(400); }
  const row = await p.waitForSelector("[data-open='sample-52']", { timeout: 8000 });
  await row.click();
  await sleep(400);
  await p.screenshot({ path: path.join(docs, "mobile.png"), fullPage: true });
  await b.close();
  if (errors.length) {
    console.error("CONSOLE ERRORS:\n" + errors.join("\n"));
    process.exit(2);
  }
  console.log("savings shots ok");
})().catch((e) => { console.error(e); process.exit(1); });
