import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Plus,
  Search,
  Trash2,
  ExternalLink,
  SlidersHorizontal,
} from 'lucide-react';

const CURRENCIES = {
  INR: { symbol: '₹', rate: 1 },
  GBP: { symbol: '£', rate: 0.0094 },
  USD: { symbol: '$', rate: 0.012 },
};

const INITIAL_BUDGETS = {
  Investments: 25000,
  Housing: 20000,
  'Cloud & SaaS': 5000,
  'Food & Travel': 10000,
};

const INITIAL_TRANSACTIONS = [
  { id: 1, title: 'Full-Stack Client Milestone', category: 'Salary & Freelance', type: 'income', amountInr: 85000, date: '2026-12-02' },
  { id: 2, title: 'Nifty 50 Index SIP', category: 'Investments', type: 'expense', amountInr: 20000, date: '2026-12-04' },
  { id: 3, title: 'PostgreSQL & Cloud Hosting', category: 'Cloud & SaaS', type: 'expense', amountInr: 3400, date: '2026-12-06' },
  { id: 4, title: 'Apartment Rent & Utilities', category: 'Housing', type: 'expense', amountInr: 18500, date: '2026-12-07' },
  { id: 5, title: 'AI Prototype Consulting', category: 'Salary & Freelance', type: 'income', amountInr: 42000, date: '2026-12-10' },
  { id: 6, title: 'Groceries & Metro Pass', category: 'Food & Travel', type: 'expense', amountInr: 6800, date: '2026-12-12' },
];

const MONTHLY_HISTORY = [
  { month: 'Jul', income: 92000, expense: 44000 },
  { month: 'Aug', income: 105000, expense: 48000 },
  { month: 'Sep', income: 98000, expense: 41000 },
  { month: 'Oct', income: 118000, expense: 52000 },
  { month: 'Nov', income: 112000, expense: 46000 },
  { month: 'Dec', income: 127000, expense: 48700 },
];

export function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [currency, setCurrency] = useState('INR');
  const [hoveredMonth, setHoveredMonth] = useState(MONTHLY_HISTORY[MONTHLY_HISTORY.length - 1]);
  const [budgets, setBudgets] = useState(INITIAL_BUDGETS);
  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('finsight_tx_v2');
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
    category: 'Food & Travel',
  });

  useEffect(() => {
    try {
      localStorage.setItem('finsight_tx_v2', JSON.stringify(transactions));
    } catch {
      // ignore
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

  const spendingByCategory = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amountInr;
      });
    return map;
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
    const inrAmount = Math.round(numeric / CURRENCIES[currency].rate);
    setTransactions((prev) => [
      {
        id: Date.now(),
        title: form.title.trim(),
        category: form.category,
        type: form.type,
        amountInr: inrAmount,
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setForm((prev) => ({ ...prev, title: '', amount: '' }));
  };

  const handleExportCsv = () => {
    const rows = [
      ['Date', 'Description', 'Category', 'Type', `Amount (${currency})`].join(','),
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
    a.download = `finsight-ledger-${currency.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] font-sans">
      {/* Crisp Daylight Header */}
      <header className="border-b border-[#E5E7EB] bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111827] text-xs font-bold text-white">
                FS
              </span>
              <span className="text-base font-bold tracking-tight text-[#111827]">
                FinSight
              </span>
            </div>

            <nav className="hidden sm:flex items-center gap-1">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'budgets', label: 'Budgets' },
                { id: 'ledger', label: 'Transactions' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#F3F4F6] text-[#111827] font-semibold'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5">
              {Object.keys(CURRENCIES).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    currency === code
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <a
              href="https://github.com/kirtan061/finsight-wealth-tracker"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1F2937] transition-colors"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex sm:hidden border-t border-[#E5E7EB] px-4 py-1.5 gap-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'budgets', label: 'Budgets' },
            { id: 'ledger', label: 'Transactions' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold ${
                activeTab === tab.id ? 'bg-[#111827] text-white' : 'text-[#6B7280]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {/* Top Metrics Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Net Monthly Cashflow</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-[#111827]">
              {formatMoney(totals.balance)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#059669]">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Healthy liquidity
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Total Inflow</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-[#111827]">
              {formatMoney(totals.income)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#059669]">
              <ArrowUpRight className="h-3.5 w-3.5" />
              +13.4% vs Nov
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Total Outflow</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-[#111827]">
              {formatMoney(totals.expense)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
              <ArrowDownRight className="h-3.5 w-3.5" />
              Across {Object.keys(spendingByCategory).length} categories
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Savings Rate</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-[#059669]">
              {totals.savingsRate}%
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Target benchmark: 35%</p>
          </div>
        </section>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Interactive Cashflow Chart */}
            <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">6-Month Cashflow</h2>
                  <p className="text-xs text-[#6B7280]">
                    {hoveredMonth.month}: Inflow <strong className="text-[#111827]">{formatMoney(hoveredMonth.income)}</strong> • Outflow <strong className="text-[#111827]">{formatMoney(hoveredMonth.expense)}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-[#6B7280]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#059669]" /> Inflow
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#CBD5E1]" /> Outflow
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-3 items-end h-52 border-b border-[#E5E7EB] pb-3">
                {MONTHLY_HISTORY.map((m) => {
                  const active = hoveredMonth.month === m.month;
                  return (
                    <button
                      key={m.month}
                      type="button"
                      onMouseEnter={() => setHoveredMonth(m)}
                      onClick={() => setHoveredMonth(m)}
                      className={`flex flex-col items-center gap-2 h-full justify-end rounded-lg p-1 transition-colors ${
                        active ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-end gap-1.5 w-full justify-center h-40">
                        <div
                          style={{ height: `${Math.round((m.income / 140000) * 100)}%` }}
                          className="w-4 sm:w-6 rounded-t bg-[#059669]"
                        />
                        <div
                          style={{ height: `${Math.round((m.expense / 140000) * 100)}%` }}
                          className="w-4 sm:w-6 rounded-t bg-[#CBD5E1]"
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#4B5563]">{m.month}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Spend vs Budget */}
            <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-sm font-bold text-[#111827]">Monthly Budget Utilization</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('budgets')}
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  Adjust limits
                </button>
              </div>
              <div className="space-y-4">
                {Object.entries(budgets).map(([cat, limit]) => {
                  const spent = spendingByCategory[cat] || 0;
                  const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));
                  const over = spent > limit;
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-[#374151]">{cat}</span>
                        <span className="tabular-nums text-[#6B7280]">
                          <strong className={over ? 'text-[#DC2626]' : 'text-[#111827]'}>
                            {formatMoney(spent)}
                          </strong>{' '}
                          / {formatMoney(limit)}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full ${over ? 'bg-[#DC2626]' : 'bg-[#059669]'}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Budgets Tab */}
        {activeTab === 'budgets' && (
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 max-w-3xl">
            <div className="flex items-center gap-2 mb-5">
              <SlidersHorizontal className="h-4 w-4 text-[#059669]" />
              <h2 className="text-sm font-bold text-[#111827]">Edit Category Limits (INR Base)</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Object.entries(budgets).map(([cat, limit]) => (
                <div key={cat} className="rounded-lg border border-[#E5E7EB] p-4">
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    {cat}
                  </label>
                  <input
                    type="number"
                    min="500"
                    step="500"
                    value={limit}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setBudgets((prev) => ({ ...prev, [cat]: val }));
                    }}
                    className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm font-semibold tabular-nums text-[#111827] focus:border-[#059669] focus:outline-none"
                  />
                  <p className="mt-1.5 text-xs text-[#6B7280]">
                    Current spend: {formatMoney(spendingByCategory[cat] || 0)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Transactions Section (Always visible in Overview & Ledger tab) */}
        {(activeTab === 'overview' || activeTab === 'ledger') && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAdd}
              className="lg:col-span-4 rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3.5 h-fit"
            >
              <h2 className="text-sm font-bold text-[#111827]">Record Transaction</h2>
              <input
                type="text"
                placeholder="Merchant or description"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder={`Amount (${currency})`}
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                />
                <select
                  value={form.type}
                  onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
              >
                <option value="Salary & Freelance">Salary &amp; Freelance</option>
                {Object.keys(budgets).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1F2937] transition-colors"
              >
                <Plus className="h-4 w-4" />
                Save Entry
              </button>
            </form>

            <div className="lg:col-span-8 rounded-xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-sm font-bold text-[#111827]">
                  Ledger ({visibleTx.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9CA3AF]" />
                    <input
                      type="text"
                      placeholder="Search..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="rounded-lg border border-[#D1D5DB] pl-8 pr-3 py-1.5 text-xs text-[#111827] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  {['all', 'income', 'expense'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilterType(tab)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${
                        filterType === tab
                          ? 'bg-[#111827] text-white'
                          : 'bg-[#F3F4F6] text-[#4B5563]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#F3F4F6] max-h-[340px] overflow-y-auto">
                {visibleTx.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-semibold text-[#111827]">{tx.title}</p>
                      <p className="text-xs text-[#6B7280]">
                        {tx.category} • {tx.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          tx.type === 'income' ? 'text-[#059669]' : 'text-[#111827]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '−'}
                        {formatMoney(tx.amountInr)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${tx.title}`}
                        onClick={() =>
                          setTransactions((prev) => prev.filter((item) => item.id !== tx.id))
                        }
                        className="rounded p-1 text-[#9CA3AF] hover:bg-[#FEE2E2] hover:text-[#DC2626] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
