import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Plus,
  Download,
  Trash2,
  Search,
  Code2,
} from 'lucide-react';

const CURRENCIES = {
  INR: { symbol: '₹', rate: 1 },
  GBP: { symbol: '£', rate: 0.0094 },
  USD: { symbol: '$', rate: 0.012 },
};

const CATEGORIES = ['Salary & Freelance', 'Investments', 'Cloud & SaaS', 'Housing', 'Food & Travel'];

const INITIAL_TRANSACTIONS = [
  { id: 1, title: 'Full-Stack Client Milestone', category: 'Salary & Freelance', type: 'income', amountInr: 85000, date: '2026-12-02' },
  { id: 2, title: 'Index Fund SIP', category: 'Investments', type: 'expense', amountInr: 20000, date: '2026-12-04' },
  { id: 3, title: 'PostgreSQL & Cloud Hosting', category: 'Cloud & SaaS', type: 'expense', amountInr: 3400, date: '2026-12-06' },
  { id: 4, title: 'Apartment Rent & Utilities', category: 'Housing', type: 'expense', amountInr: 18500, date: '2026-12-07' },
  { id: 5, title: 'AI Prototype Consulting', category: 'Salary & Freelance', type: 'income', amountInr: 42000, date: '2026-12-10' },
  { id: 6, title: 'Groceries & Commute', category: 'Food & Travel', type: 'expense', amountInr: 6800, date: '2026-12-12' },
];

const MONTHLY_HISTORY = [
  { month: 'Jul', income: 92, expense: 44 },
  { month: 'Aug', income: 105, expense: 48 },
  { month: 'Sep', income: 98, expense: 41 },
  { month: 'Oct', income: 118, expense: 52 },
  { month: 'Nov', income: 112, expense: 46 },
  { month: 'Dec', income: 127, expense: 48.7 },
];

export function App() {
  const [currency, setCurrency] = useState('INR');
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('finsight_tx_v1');
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });
  const [filterType, setFilterType] = useState('all');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: CATEGORIES[0],
  });

  useEffect(() => {
    try {
      localStorage.setItem('finsight_tx_v1', JSON.stringify(transactions));
    } catch {
      // ignore storage quota errors
    }
  }, [transactions]);

  const formatMoney = (inrValue) => {
    const { symbol, rate } = CURRENCIES[currency];
    const converted = inrValue * rate;
    return `${symbol}${converted.toLocaleString(undefined, {
      maximumFractionDigits: currency === 'INR' ? 0 : 2,
    })}`;
  };

  const totals = useMemo(() => {
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amountInr, 0);
    const expense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amountInr, 0);
    const balance = income - expense;
    const savingsRate = income > 0 ? Math.max(0, Math.round((balance / income) * 100)) : 0;
    return { income, expense, balance, savingsRate };
  }, [transactions]);

  const categoryTotals = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amountInr;
      });
    const maxVal = Math.max(1, ...Object.values(map));
    return Object.entries(map).map(([name, value]) => ({
      name,
      value,
      pct: Math.round((value / maxVal) * 100),
    }));
  }, [transactions]);

  const visibleTx = transactions.filter((t) => {
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (query.trim() && !t.title.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const handleAdd = (e) => {
    e.preventDefault();
    const numeric = parseFloat(form.amount);
    if (!form.title.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    const inrAmount = numeric / CURRENCIES[currency].rate;
    const entry = {
      id: Date.now(),
      title: form.title.trim(),
      category: form.category,
      type: form.type,
      amountInr: Math.round(inrAmount),
      date: new Date().toISOString().slice(0, 10),
    };
    setTransactions((prev) => [entry, ...prev]);
    setForm((prev) => ({ ...prev, title: '', amount: '' }));
  };

  const handleExportCsv = () => {
    const rows = [
      ['Date', 'Title', 'Category', 'Type', `Amount (${currency})`].join(','),
      ...transactions.map((t) =>
        [
          t.date,
          `"${t.title.replace(/"/g, '""')}"`,
          `"${t.category}"`,
          t.type,
          (t.amountInr * CURRENCIES[currency].rate).toFixed(2),
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsight-cashflow-${currency.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#0A0F1F]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/40">
              <Wallet className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                FinSight <span className="text-emerald-400">Wealth Tracker</span>
              </h1>
              <p className="text-xs text-slate-400">
                Real-Time Cashflow, Savings &amp; Multi-Currency Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-slate-800 bg-[#060913] p-1">
              {Object.keys(CURRENCIES).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                    currency === code
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-400/50 transition-colors"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              Export CSV
            </button>

            <a
              href="https://github.com/kirtan061/finsight-wealth-tracker"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              <Code2 className="h-4 w-4" />
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {/* KPI Row */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-[#0B191B] to-[#0A101F] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
              <span>Net Cashflow Balance</span>
              <Wallet className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-black tabular-nums text-white">
              {formatMoney(totals.balance)}
            </p>
            <p className="mt-1 text-xs text-slate-400">Active month net liquidity</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-cyan-300">
              <span>Total Income</span>
              <TrendingUp className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-black tabular-nums text-white">
              {formatMoney(totals.income)}
            </p>
            <p className="mt-1 text-xs text-emerald-400">+13.4% vs previous month</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-300">
              <span>Total Outflow</span>
              <TrendingDown className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-black tabular-nums text-white">
              {formatMoney(totals.expense)}
            </p>
            <p className="mt-1 text-xs text-slate-400">Includes investments &amp; fixed bills</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-violet-300">
              <span>Savings Rate</span>
              <PiggyBank className="h-4 w-4" />
            </div>
            <p className="mt-2 text-3xl font-black tabular-nums text-white">
              {totals.savingsRate}%
            </p>
            <p className="mt-1 text-xs text-slate-400">Target benchmark: 35%+</p>
          </div>
        </section>

        {/* Chart & Category Breakdown */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                6-Month Cashflow Trend (k INR)
              </h2>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Income
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" /> Expense
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
              {MONTHLY_HISTORY.map((m) => (
                <div key={m.month} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="flex items-end gap-1.5 w-full justify-center h-40">
                    <div
                      title={`Income: ₹${m.income}k`}
                      style={{ height: `${Math.round((m.income / 140) * 100)}%` }}
                      className="w-4 sm:w-6 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400"
                    />
                    <div
                      title={`Expense: ₹${m.expense}k`}
                      style={{ height: `${Math.round((m.expense / 140) * 100)}%` }}
                      className="w-4 sm:w-6 rounded-t-md bg-gradient-to-t from-violet-600 to-violet-400"
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-400">{m.month}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4">
              Allocation Breakdown
            </h2>
            <div className="space-y-3.5">
              {categoryTotals.map((cat) => (
                <div key={cat.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">{cat.name}</span>
                    <span className="font-mono text-emerald-300">{formatMoney(cat.value)}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${cat.pct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Add Transaction + Ledger */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAdd}
            className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Log New Entry
            </h2>
            <input
              type="text"
              placeholder="Description (e.g. AWS Invoice)"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-slate-800 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="1"
                step="any"
                placeholder={`Amount (${currency})`}
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full rounded-xl border border-slate-800 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-xl border border-slate-800 bg-[#060913] px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-xl border border-slate-800 bg-[#060913] px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Transaction
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Transaction Ledger ({visibleTx.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Filter..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="rounded-xl border border-slate-800 bg-[#060913] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                {['all', 'income', 'expense'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterType(tab)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                      filterType === tab
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {visibleTx.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#060913] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{tx.title}</p>
                    <p className="text-xs text-slate-400">
                      {tx.category} • {tx.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        tx.type === 'income' ? 'text-emerald-400' : 'text-rose-300'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amountInr)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${tx.title}`}
                      onClick={() =>
                        setTransactions((prev) => prev.filter((item) => item.id !== tx.id))
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
