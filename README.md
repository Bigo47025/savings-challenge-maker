<div align="center">

<a href="https://bigo47025.github.io/savings-challenge-maker/"><img src="docs/hero.png" alt="Savings Challenge Maker screenshot" width="100%"></a>

# Savings Challenge Maker

**Pick a savings challenge, check it off as you go, and print a chart for the fridge.**

<a href="https://bigo47025.github.io/savings-challenge-maker/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-10b981?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="PWA" src="https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/savings-challenge-maker/)

</div>

Build and track savings challenges in your browser. Pick a plan, check off weeks or envelopes as you go, and print a chart. Progress stays on this device. There is no account and nothing is uploaded.

## Features

- **52-week challenge**, forward or reverse, with any weekly increment (the $1 version totals **$1,378**)
- **100-envelope challenge**, one envelope for every amount from $1 to $100 (the set totals **$5,050**)
- **$5 bill challenge**: set aside each $5 bill and, if you want, aim at a goal
- **Custom goal by date**: choose a target, a start and end date, and weekly, biweekly, or monthly payments that add up exactly
- **No-spend days**: mark days on a calendar, watch a streak, and compare the month to a goal
- A **progress ring**, checkable tracking saved in local storage, and a **printable chart** that is friendly to Save as PDF

The site works offline after the first visit, and it is built for a phone-sized screen. Sample challenges are invented.

## Screenshots

| Home | 52-week tracking |
| :---: | :---: |
| <img src="docs/screenshots/home.png" width="420" alt="Challenge picker and sample list"> | <img src="docs/screenshots/track.png" width="420" alt="Progress ring and checkable 52-week list"> |

| No-spend calendar | Printable chart |
| :---: | :---: |
| <img src="docs/screenshots/nospend.png" width="420" alt="July 2026 calendar with invented no-spend days"> | <img src="docs/screenshots/print.png" width="420" alt="Printable 52-week chart"> |

<img src="docs/screenshots/mobile.png" width="260" alt="52-week tracker on a phone-sized screen">

## How it works

### How the totals work

- A 52-week $1 challenge is 1 + 2 + … + 52 = 52 × 53 / 2 = **$1,378**. Reverse uses the same amounts in the opposite order. A $5 increment is five times that, or **$6,890**.
- The 100-envelope set is 1 + 2 + … + 100 = 100 × 101 / 2 = **$5,050**.
- A custom goal splits the target across the payments in the date range so the cents add up to the goal exactly.
- This is a planning tool, not a bank account or investment advice.

## Privacy

All progress stays in this browser's local storage. There is no account and no server. The sample 52-week, $5 bill, and no-spend data is invented for the demo.

## Tech

- JavaScript
- PWA
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/savings-challenge-maker.git
cd savings-challenge-maker
```

No build step and no packages.

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

Math tests:

```bash
node tests/test_challenges.js
```

## Project structure

```text
savings-challenge-maker/
├── assets/
│   ├── css/  # styles
│   │   └── styles.css  # The page
│   ├── img/  # icons and images
│   │   └── icon.svg
│   └── js/  # app code
│       ├── app.js  # The page
│       └── challenges.js  # 52-week, envelope, custom-goal, and streak math
├── docs/  # Screenshots used in this README
│   ├── screenshots/  # screenshots used in this README
│   │   ├── home.png
│   │   ├── mobile.png
│   │   ├── nospend.png
│   │   ├── print.png
│   │   └── track.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   ├── shots.js  # Headless Chrome script that captures those screenshots
│   └── test_challenges.js  # Checks the totals, date plans, and streak math in Node
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
├── manifest.json  # Offline cache
├── README.md
└── sw.js  # Offline cache
```

## License

Released under the [MIT License](LICENSE).

MIT. See [LICENSE](LICENSE).
