# FinSight — Personal Cashflow & Budget Ledger

A lightweight multi-currency (`INR`, `GBP`, `USD`) personal cashflow ledger, budget utilization monitor, and savings goal runway planner built with React, Vite, and Tailwind CSS.

## Live App
- https://kirtan061.github.io/finsight-wealth-tracker/

## What It Does
- **Live 6-Month Cashflow Chart**: Merges ledger entries directly into the rolling monthly series so adding or removing transactions updates bar heights and net cashflow immediately.
- **Budget Utilization & Thresholds**: Persistent category limits in `localStorage` with healthy, warning (`>= 80%`), and exceeded indicators.
- **Savings Goal Runway Planner**: Projects months remaining to reach target funds based on your live net monthly cashflow.
- **Multi-Currency Ledger & CSV Round-Trip**: Record dated transactions, filter by category/type, sort by recency or amount, import existing CSV exports, and export formatted CSVs in `INR`, `GBP`, or `USD`.

## Run & Test Locally
```bash
npm install
npm test
npm run dev
```
