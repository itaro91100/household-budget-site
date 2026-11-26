# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/itaro91100/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/itaro91100/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**Hearth & Ledger** — the Rivera family's household budget site: income, spending by category, monthly budgets, savings goals, bills and insights, all in one place, working offline in a browser on a desktop and on a phone.

## What it is

A family of four — Maya & Daniel Rivera, Sofia (9) and Leo (6) — keeps its November 2026 books here. $6,850 came in, $4,479.75 went out across twelve budget envelopes, $1,200 went to savings goals, and $1,170.25 is still safe to spend. Every figure on the site is computed from the family's own 51 transactions, so nothing is a placeholder.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: `app/` is plain static files, and the site keeps its data on the device it runs on.

## The five pages

- **Dashboard** — the month at a glance: income, spending, savings and safe-to-spend cards; a donut of spending by category; the five budgets closest to their limit; the latest transactions; goals and bills coming up.
- **Transactions** — all 51 November records, filterable by category and searchable by shop or note, plus a working add-transaction form: a new entry appears at once and every total on the site updates.
- **Budgets** — twelve monthly envelopes with progress bars, remaining amounts and status pills; each budget is editable and the new limit applies everywhere at once.
- **Goals** — four savings goals (emergency fund, summer holiday, new family car, kids' college fund) with progress, months-to-go, and working +$50 / +$100 / custom-amount contributions.
- **Insights** — November against October, category by category, with a working subscription list (cancel one and the monthly total drops) and five tips the numbers actually support.

## How it is built

- `main.ts` — the entrypoint: copies `app/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-frontend.ts`, unchanged from the kit).
- `app/index.html` — the shell: header, navigation, footer, and the script tags.
- `app/data.js` — the household's data: income, twelve categories with budgets, 51 transactions, four goals, upcoming bills, October figures and tips.
- `app/charts.js` — the chart helpers: a hand-drawn SVG donut, comparison bars, money and date formatting.
- `app/views.js` — the five pages, each a function that renders from the state.
- `app/app.js` — the router (hash routes), the state store (localStorage, with a graceful fallback), and the wiring for every control.
- `app/style.css` — the whole design: warm cream and deep green, system fonts only, responsive down to a phone.
- `screenshots/` — four real renders of the site in a browser: the dashboard, transactions and budgets at desktop size, and goals at phone size (390×844).
- `serve.ts` — a tiny static server for local development.

Everything the site runs, styles or shows is a file under `app/`; it loads nothing over the network, sets no cookie and registers no service worker.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vg0kgv1n&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
