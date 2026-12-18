export const CURRENCIES = {
  INR: { symbol: '₹', rate: 1, locale: 'en-IN' },
  GBP: { symbol: '£', rate: 0.0094, locale: 'en-GB' },
  USD: { symbol: '$', rate: 0.012, locale: 'en-US' },
};

export const INITIAL_BUDGETS = {
  Investments: 25000,
  Housing: 20000,
  'Cloud & SaaS': 5000,
  'Food & Travel': 10000,
};

export const INITIAL_GOALS = [
  { id: 'emergency', name: '6-Month Emergency Runway', targetInr: 300000, savedInr: 185000 },
  { id: 'hardware', name: 'Workstation & Cloud Lab Fund', targetInr: 120000, savedInr: 64000 },
];

export const BASELINE_MONTHS = [
  { key: '2026-07', month: 'Jul', income: 92000, expense: 44000 },
  { key: '2026-08', month: 'Aug', income: 105000, expense: 48000 },
  { key: '2026-09', month: 'Sep', income: 98000, expense: 41000 },
  { key: '2026-10', month: 'Oct', income: 118000, expense: 52000 },
  { key: '2026-11', month: 'Nov', income: 112000, expense: 46000 },
  { key: '2026-12', month: 'Dec', income: 0, expense: 0 },
];

export function convertFromInr(inrValue, currency = 'INR') {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  return inrValue * cfg.rate;
}

export function convertToInr(amount, currency = 'INR') {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount / cfg.rate);
}

export function formatMoney(inrValue, currency = 'INR') {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  const converted = convertFromInr(inrValue, currency);
  const absFormatted = Math.abs(converted).toLocaleString(cfg.locale, {
    minimumFractionDigits: currency === 'INR' ? 0 : 2,
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
  });
  return converted < 0 ? `-${cfg.symbol}${absFormatted}` : `${cfg.symbol}${absFormatted}`;
}

export function computeLedgerSummary(transactions = []) {
  let income = 0;
  let expense = 0;
  const spendingByCategory = {};

  for (const tx of transactions) {
    const amount = Number(tx.amountInr) || 0;
    if (tx.type === 'income') {
      income += amount;
    } else if (tx.type === 'expense') {
      expense += amount;
      const cat = tx.category || 'Uncategorized';
      spendingByCategory[cat] = (spendingByCategory[cat] || 0) + amount;
    }
  }

  const balance = income - expense;
  const savingsRate = income > 0 ? Math.max(0, Math.round((balance / income) * 100)) : 0;

  let topExpenseCategory = null;
  let topAmount = -1;
  for (const [cat, val] of Object.entries(spendingByCategory)) {
    if (val > topAmount) {
      topAmount = val;
      topExpenseCategory = cat;
    }
  }

  return {
    income,
    expense,
    balance,
    savingsRate,
    spendingByCategory,
    topExpenseCategory,
  };
}

export function buildMonthlyCashflow(transactions = [], baselineMonths = BASELINE_MONTHS) {
  const monthMap = new Map(
    baselineMonths.map((m) => [
      m.key,
      { key: m.key, month: m.month, income: m.income, expense: m.expense },
    ]),
  );

  for (const tx of transactions) {
    if (!tx.date || typeof tx.date !== 'string') continue;
    const key = tx.date.slice(0, 7);
    const bucket = monthMap.get(key);
    if (!bucket) continue;
    const amt = Number(tx.amountInr) || 0;
    if (tx.type === 'income') bucket.income += amt;
    if (tx.type === 'expense') bucket.expense += amt;
  }

  return Array.from(monthMap.values());
}

export function computeBudgetHealth(budgets = {}, spendingByCategory = {}) {
  return Object.entries(budgets).map(([category, rawLimit]) => {
    const limit = Math.max(1, Number(rawLimit) || 0);
    const spent = spendingByCategory[category] || 0;
    const pct = Math.min(100, Math.round((spent / limit) * 100));
    const rawPct = Math.round((spent / limit) * 100);
    let status = 'healthy';
    if (spent > limit) status = 'exceeded';
    else if (rawPct >= 80) status = 'warning';

    return {
      category,
      limit,
      spent,
      remaining: limit - spent,
      pct,
      rawPct,
      status,
    };
  });
}

export function projectGoalRunway(goal, monthlySavingsInr) {
  const target = Math.max(0, Number(goal.targetInr) || 0);
  const saved = Math.max(0, Number(goal.savedInr) || 0);
  const remaining = Math.max(0, target - saved);
  const progressPct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 100;

  if (remaining === 0) {
    return { ...goal, remaining: 0, progressPct: 100, monthsRemaining: 0, reachable: true };
  }
  if (!Number.isFinite(monthlySavingsInr) || monthlySavingsInr <= 0) {
    return { ...goal, remaining, progressPct, monthsRemaining: null, reachable: false };
  }
  const monthsRemaining = Math.ceil(remaining / monthlySavingsInr);
  return { ...goal, remaining, progressPct, monthsRemaining, reachable: true };
}

export function serializeTransactionsCsv(transactions = [], currency = 'INR') {
  const header = ['Date', 'Description', 'Category', 'Type', `Amount (${currency})`].join(',');
  const rows = transactions.map((t) =>
    [
      t.date || '',
      `"${String(t.title || '').replace(/"/g, '""')}"`,
      `"${String(t.category || 'Uncategorized').replace(/"/g, '""')}"`,
      t.type === 'income' ? 'income' : 'expense',
      convertFromInr(Number(t.amountInr) || 0, currency).toFixed(2),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

function splitCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseTransactionsCsv(csvText, fallbackCurrency = 'INR') {
  if (!csvText || typeof csvText !== 'string') return [];
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const header = splitCsvLine(lines[0]);
  const amountHeader = header[4] || '';
  const currencyMatch = amountHeader.match(/\(([A-Z]{3})\)/);
  const detectedCurrency =
    currencyMatch && CURRENCIES[currencyMatch[1]] ? currencyMatch[1] : fallbackCurrency;

  const parsed = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 5) continue;
    const [date, title, category, rawType, rawAmount] = cols;
    const numeric = parseFloat(rawAmount.replace(/[^0-9.-]/g, ''));
    if (!title || Number.isNaN(numeric) || numeric <= 0) continue;

    const normalizedType = rawType.toLowerCase() === 'income' ? 'income' : 'expense';
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : new Date().toISOString().slice(0, 10);

    parsed.push({
      id: Date.now() + i,
      date: validDate,
      title,
      category: category || 'Food & Travel',
      type: normalizedType,
      amountInr: convertToInr(numeric, detectedCurrency),
    });
  }
  return parsed;
}
