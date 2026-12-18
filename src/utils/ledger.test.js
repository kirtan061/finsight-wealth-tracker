import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BASELINE_MONTHS,
  buildMonthlyCashflow,
  computeBudgetHealth,
  computeLedgerSummary,
  convertFromInr,
  convertToInr,
  formatMoney,
  parseTransactionsCsv,
  projectGoalRunway,
  serializeTransactionsCsv,
} from './ledger.js';

const SAMPLE_TX = [
  { id: 1, title: 'Client Retainer', category: 'Salary & Freelance', type: 'income', amountInr: 100000, date: '2026-12-02' },
  { id: 2, title: 'Index SIP', category: 'Investments', type: 'expense', amountInr: 22000, date: '2026-12-05' },
  { id: 3, title: 'Rent & Power', category: 'Housing', type: 'expense', amountInr: 18000, date: '2026-12-07' },
  { id: 4, title: 'Cloud DB', category: 'Cloud & SaaS', type: 'expense', amountInr: 6000, date: '2026-12-09' },
];

test('currency conversion and formatting handle INR, GBP, and USD accurately', () => {
  assert.equal(convertFromInr(10000, 'INR'), 10000);
  assert.equal(convertFromInr(10000, 'USD'), 120);
  assert.equal(convertToInr(120, 'USD'), 10000);
  assert.equal(formatMoney(125000, 'INR'), '₹1,25,000');
  assert.equal(formatMoney(-500, 'USD'), '-$6.00');
});

test('computeLedgerSummary aggregates income, outflow, savings rate, and top category', () => {
  const summary = computeLedgerSummary(SAMPLE_TX);
  assert.equal(summary.income, 100000);
  assert.equal(summary.expense, 46000);
  assert.equal(summary.balance, 54000);
  assert.equal(summary.savingsRate, 54);
  assert.equal(summary.topExpenseCategory, 'Investments');
  assert.equal(summary.spendingByCategory['Cloud & SaaS'], 6000);
});

test('buildMonthlyCashflow merges December transactions dynamically into 6-month series', () => {
  const series = buildMonthlyCashflow(SAMPLE_TX, BASELINE_MONTHS);
  assert.equal(series.length, 6);
  const dec = series.find((m) => m.key === '2026-12');
  assert.equal(dec.income, 100000);
  assert.equal(dec.expense, 46000);
  const nov = series.find((m) => m.key === '2026-11');
  assert.equal(nov.income, 112000);
});

test('computeBudgetHealth flags healthy, warning (>=80%), and exceeded categories', () => {
  const health = computeBudgetHealth(
    { Investments: 25000, Housing: 20000, 'Cloud & SaaS': 5000 },
    { Investments: 22000, Housing: 12000, 'Cloud & SaaS': 6000 },
  );
  const byCat = Object.fromEntries(health.map((item) => [item.category, item]));
  assert.equal(byCat.Investments.status, 'warning');
  assert.equal(byCat.Housing.status, 'healthy');
  assert.equal(byCat['Cloud & SaaS'].status, 'exceeded');
  assert.equal(byCat['Cloud & SaaS'].remaining, -1000);
});

test('projectGoalRunway calculates months remaining and handles non-positive savings', () => {
  const runway = projectGoalRunway(
    { id: 'emergency', name: 'Emergency Fund', targetInr: 300000, savedInr: 185000 },
    50000,
  );
  assert.equal(runway.remaining, 115000);
  assert.equal(runway.progressPct, 62);
  assert.equal(runway.monthsRemaining, 3);
  assert.equal(runway.reachable, true);

  const stalled = projectGoalRunway(
    { id: 'emergency', name: 'Emergency Fund', targetInr: 300000, savedInr: 185000 },
    0,
  );
  assert.equal(stalled.monthsRemaining, null);
  assert.equal(stalled.reachable, false);
});

test('CSV serialization and parsing round-trip quoted descriptions and currencies', () => {
  const txWithQuotes = [
    { id: 10, date: '2026-12-15', title: 'AWS, RDS & Backups', category: 'Cloud & SaaS', type: 'expense', amountInr: 5000 },
    { id: 11, date: '2026-12-16', title: 'Advisory "Retainer"', category: 'Salary & Freelance', type: 'income', amountInr: 25000 },
  ];
  const csv = serializeTransactionsCsv(txWithQuotes, 'USD');
  const parsed = parseTransactionsCsv(csv, 'INR');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].title, 'AWS, RDS & Backups');
  assert.equal(parsed[0].type, 'expense');
  assert.equal(parsed[0].amountInr, 5000);
  assert.equal(parsed[1].title, 'Advisory "Retainer"');
  assert.equal(parsed[1].type, 'income');
  assert.equal(parsed[1].amountInr, 25000);
});
