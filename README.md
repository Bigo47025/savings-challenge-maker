<div align="center">

![Home screen with challenge types and invented sample challenges](docs/home.png)

[![Live](https://img.shields.io/badge/Live_app-GitHub_Pages-e8c56b?style=flat-square&labelColor=10241c)](https://bigo47025.github.io/savings-challenge-maker/)
[![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square&labelColor=10241c)](LICENSE)

</div>

# Savings Challenge Maker

Build and track savings challenges in your browser. Pick a plan, check off weeks or envelopes as you go, and print a chart. Progress stays on this device. There is no account and nothing is uploaded.

**[Open the live app](https://bigo47025.github.io/savings-challenge-maker/)**

## What you can do

- **52-week challenge**, forward or reverse, with any weekly increment (the $1 version totals **$1,378**)
- **100-envelope challenge**, one envelope for every amount from $1 to $100 (the set totals **$5,050**)
- **$5 bill challenge**: set aside each $5 bill and, if you want, aim at a goal
- **Custom goal by date**: choose a target, a start and end date, and weekly, biweekly, or monthly payments that add up exactly
- **No-spend days**: mark days on a calendar, watch a streak, and compare the month to a goal
- A **progress ring**, checkable tracking saved in local storage, and a **printable chart** that is friendly to Save as PDF

The site works offline after the first visit, and it is built for a phone-sized screen. Sample challenges are invented.

## Examples

| Home | 52-week tracking |
| :---: | :---: |
| <img src="docs/home.png" width="420" alt="Challenge picker and sample list"> | <img src="docs/track.png" width="420" alt="Progress ring and checkable 52-week list"> |

| No-spend calendar | Printable chart |
| :---: | :---: |
| <img src="docs/nospend.png" width="420" alt="July 2026 calendar with invented no-spend days"> | <img src="docs/print.png" width="420" alt="Printable 52-week chart"> |

<img src="docs/mobile.png" width="260" alt="52-week tracker on a phone-sized screen">

## How the totals work

- A 52-week $1 challenge is 1 + 2 + … + 52 = 52 × 53 / 2 = **$1,378**. Reverse uses the same amounts in the opposite order. A $5 increment is five times that, or **$6,890**.
- The 100-envelope set is 1 + 2 + … + 100 = 100 × 101 / 2 = **$5,050**.
- A custom goal splits the target across the payments in the date range so the cents add up to the goal exactly.
- This is a planning tool, not a bank account or investment advice.

## Privacy

All progress stays in this browser's local storage. There is no account and no server. The sample 52-week, $5 bill, and no-spend data is invented for the demo.

## Run it yourself

No build step and no packages.

```bash
git clone https://github.com/Bigo47025/savings-challenge-maker
cd savings-challenge-maker
python3 -m http.server 8000     # then open http://localhost:8000
```

Math tests:

```bash
node tests/test_challenges.js
```

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page |
| `challenges.js` | 52-week, envelope, custom-goal, and streak math |
| `sw.js`, `manifest.json` | Offline cache |
| `docs/` | Screenshots used in this README |
| `tests/shots.js` | Headless Chrome script that captures those screenshots |
| `tests/test_challenges.js` | Checks the totals, date plans, and streak math in Node |

## License

MIT. See [LICENSE](LICENSE).
