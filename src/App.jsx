import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Upload,
  Plus,
  Search,
  Trash2,
  ExternalLink,
  SlidersHorizontal,
  RotateCcw,
  Target,
} from 'lucide-react';
import {
  BASELINE_MONTHS,
  CURRENCIES,
  INITIAL_BUDGETS,
  INITIAL_GOALS,
  buildMonthlyCashflow,
  computeBudgetHealth,
  computeLedgerSummary,
  convertToInr,
  formatMoney,
  parseTransactionsCsv,
  projectGoalRunway,
  serializeTransactionsCsv,
} from './utils/ledger';

const INITIAL_TRANSACTIONS = [
  { id: 1, title: 'Full-Stack Client Milestone', category: 'Salary & Freelance', type: 'income', amountInr: 85000, date: '2026-12-02' },
  { id: 2, title: 'Nifty 50 Index SIP', category: 'Investments', type: 'expense', amountInr: 20000, date: '2026-12-04' },
  { id: 3, title: 'PostgreSQL & Cloud Hosting', category: 'Cloud & SaaS', type: 'expense', amountInr: 3400, date: '2026-12-06' },
  { id: 4, title: 'Apartment Rent & Utilities', category: 'Housing', type: 'expense', amountInr: 18500, date: '2026-12-07' },
  { id: 5, title: 'AI Prototype Consulting', category: 'Salary & Freelance', type: 'income', amountInr: 42000, date: '2026-12-10' },
  { id: 6, title: 'Groceries & Metro Pass', category: 'Food & Travel', type: 'expense', amountInr: 6800, date: '2026-12-12' },
];

const STORAGE_KEYS = {
  tx: 'finsight_tx_v2',
  budgets: 'finsight_budgets_v2',
  goals: 'finsight_goals_v2',
};

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [currency, setCurrency] = useState('INR');
  const [budgets, setBudgets] = useState(() => readStorage(STORAGE_KEYS.budgets, INITIAL_BUDGETS));
  const [goals, setGoals] = useState(() => readStorage(STORAGE_KEYS.goals, INITIAL_GOALS));
  const [transactions, setTransactions] = useState(() =>
    readStorage(STORAGE_KEYS.tx, INITIAL_TRANSACTIONS),
  );
  const [selectedMonthKey, setSelectedMonthKey] = useState('2026-12');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const csvInputRef = useRef(null);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Food & Travel',
    date: new Date().toISOString().slice(0, 10),
  });

  const [goalForm, setGoalForm] = useState({
    name: '',
    target: '',
    saved: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.tx, JSON.stringify(transactions));
    } catch {
      // ignore storage quota failures
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
    } catch {
      // ignore storage quota failures
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(goals));
    } catch {
      // ignore storage quota failures
    }
  }, [goals]);

  const showNotice = (msg) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? '' : curr));
    }, 3500);
  };

  const money = (inrValue) => formatMoney(inrValue, currency);

  const totals = useMemo(() => computeLedgerSummary(transactions), [transactions]);

  const monthlyCashflow = useMemo(
    () => buildMonthlyCashflow(transactions, BASELINE_MONTHS),
    [transactions],
  );

  const activeMonth =
    monthlyCashflow.find((m) => m.key === selectedMonthKey) ||
    monthlyCashflow[monthlyCashflow.length - 1];

  const chartScaleMax = useMemo(() => {
    const peak = monthlyCashflow.reduce(
      (max, m) => Math.max(max, m.income, m.expense),
      100000,
    );
    return Math.ceil(peak / 20000) * 20000;
  }, [monthlyCashflow]);

  const budgetHealth = useMemo(
    () => computeBudgetHealth(budgets, totals.spendingByCategory),
    [budgets, totals.spendingByCategory],
  );

  const goalRunways = useMemo(
    () => goals.map((goal) => projectGoalRunway(goal, totals.balance)),
    [goals, totals.balance],
  );

  const visibleTx = useMemo(() => {
    const filtered = transactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (filterCategory !== 'all' && t.category !== filterCategory) return false;
      if (query.trim() && !t.title.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'amount') return b.amountInr - a.amountInr;
      return String(b.date).localeCompare(String(a.date)) || b.id - a.id;
    });
  }, [transactions, filterType, filterCategory, query, sortBy]);

  const handleAdd = (e) => {
    e.preventDefault();
    const numeric = parseFloat(form.amount);
    if (!form.title.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    const inrAmount = convertToInr(numeric, currency);
    setTransactions((prev) => [
      {
        id: Date.now(),
        title: form.title.trim(),
        category: form.category,
        type: form.type,
        amountInr: inrAmount,
        date: form.date || new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setForm((prev) => ({ ...prev, title: '', amount: '' }));
    showNotice('Entry saved to ledger.');
  };

  const handleAddGoal = (e) => {
    e.preventDefault();
    const targetNum = parseFloat(goalForm.target);
    const savedNum = parseFloat(goalForm.saved || '0');
    if (!goalForm.name.trim() || Number.isNaN(targetNum) || targetNum <= 0) return;
    setGoals((prev) => [
      ...prev,
      {
        id: `goal-${Date.now()}`,
        name: goalForm.name.trim(),
        targetInr: convertToInr(targetNum, currency),
        savedInr: Number.isNaN(savedNum) || savedNum < 0 ? 0 : convertToInr(savedNum, currency),
      },
    ]);
    setGoalForm({ name: '', target: '', saved: '' });
    showNotice('Savings goal added.');
  };

  const handleExportCsv = () => {
    const csv = serializeTransactionsCsv(transactions, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsight-ledger-${currency.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Exported ${transactions.length} entries (${currency}).`);
  };

  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseTransactionsCsv(text, currency);
      if (imported.length === 0) {
        showNotice('No valid rows found in CSV.');
      } else {
        setTransactions((prev) => [...imported, ...prev]);
        showNotice(`Imported ${imported.length} entries from ${file.name}.`);
      }
    } catch {
      showNotice('Could not read CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetDemo = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgets(INITIAL_BUDGETS);
    setGoals(INITIAL_GOALS);
    showNotice('Restored sample ledger, budgets, and goals.');
  };

  const novMonth = monthlyCashflow.find((m) => m.key === '2026-11');
  const novIncome = novMonth?.income || 1;
  const inflowDeltaPct = Math.round(((totals.income - novIncome) / novIncome) * 100);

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

            <nav className="hidden sm:flex items-center gap-1" aria-label="Primary sections">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'budgets', label: 'Budgets & Goals' },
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

          <div className="flex items-center gap-2">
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

            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleImportCsv}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              title="Import FinSight CSV"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB] transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              title="Export ledger as CSV"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset sample data"
              className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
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
            { id: 'budgets', label: 'Budgets & Goals' },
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
        {notice && (
          <div
            role="status"
            className="rounded-lg border border-[#D1FAE5] bg-[#ECFDF5] px-4 py-2.5 text-xs font-medium text-[#065F46]"
          >
            {notice}
          </div>
        )}

        {/* Top Metrics Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Net Monthly Cashflow</p>
            <p
              className={`mt-2 text-2xl font-extrabold tracking-tight tabular-nums ${
                totals.balance < 0 ? 'text-[#DC2626]' : 'text-[#111827]'
              }`}
            >
              {money(totals.balance)}
            </p>
            <p
              className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                totals.balance >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
              }`}
            >
              {totals.balance >= 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {totals.balance >= 0 ? 'Positive net cashflow' : 'Outflow exceeds inflow'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Total Inflow</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-[#111827]">
              {money(totals.income)}
            </p>
            <p
              className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                inflowDeltaPct >= 0 ? 'text-[#059669]' : 'text-[#6B7280]'
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              {inflowDeltaPct >= 0 ? `+${inflowDeltaPct}%` : `${inflowDeltaPct}%`} vs Nov
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Total Outflow</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums text-[#111827]">
              {money(totals.expense)}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
              <ArrowDownRight className="h-3.5 w-3.5" />
              {totals.topExpenseCategory
                ? `Top: ${totals.topExpenseCategory}`
                : 'No expenses logged'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs font-medium text-[#6B7280]">Savings Rate</p>
            <p
              className={`mt-2 text-2xl font-extrabold tracking-tight tabular-nums ${
                totals.savingsRate >= 35 ? 'text-[#059669]' : 'text-[#D97706]'
              }`}
            >
              {totals.savingsRate}%
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Target benchmark: 35%</p>
          </div>
        </section>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Interactive Live Cashflow Chart */}
            <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">6-Month Cashflow</h2>
                  <p className="text-xs text-[#6B7280]">
                    {activeMonth.month}: Inflow{' '}
                    <strong className="text-[#111827]">{money(activeMonth.income)}</strong> •
                    Outflow{' '}
                    <strong className="text-[#111827]">{money(activeMonth.expense)}</strong> • Net{' '}
                    <strong
                      className={
                        activeMonth.income - activeMonth.expense >= 0
                          ? 'text-[#059669]'
                          : 'text-[#DC2626]'
                      }
                    >
                      {money(activeMonth.income - activeMonth.expense)}
                    </strong>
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
                {monthlyCashflow.map((m) => {
                  const active = activeMonth.key === m.key;
                  const inHeight = Math.max(
                    m.income > 0 ? 4 : 0,
                    Math.round((m.income / chartScaleMax) * 100),
                  );
                  const outHeight = Math.max(
                    m.expense > 0 ? 4 : 0,
                    Math.round((m.expense / chartScaleMax) * 100),
                  );
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onMouseEnter={() => setSelectedMonthKey(m.key)}
                      onClick={() => setSelectedMonthKey(m.key)}
                      className={`flex flex-col items-center gap-2 h-full justify-end rounded-lg p-1 transition-colors ${
                        active ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-end gap-1.5 w-full justify-center h-40">
                        <div
                          style={{ height: `${inHeight}%` }}
                          className="w-4 sm:w-6 rounded-t bg-[#059669] transition-all duration-200"
                        />
                        <div
                          style={{ height: `${outHeight}%` }}
                          className="w-4 sm:w-6 rounded-t bg-[#CBD5E1] transition-all duration-200"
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
                {budgetHealth.map((item) => {
                  const barColor =
                    item.status === 'exceeded'
                      ? 'bg-[#DC2626]'
                      : item.status === 'warning'
                        ? 'bg-[#D97706]'
                        : 'bg-[#059669]';
                  const textColor =
                    item.status === 'exceeded'
                      ? 'text-[#DC2626]'
                      : item.status === 'warning'
                        ? 'text-[#D97706]'
                        : 'text-[#111827]';
                  return (
                    <div key={item.category}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-[#374151]">{item.category}</span>
                        <span className="tabular-nums text-[#6B7280]">
                          <strong className={textColor}>{money(item.spent)}</strong> /{' '}
                          {money(item.limit)} ({item.rawPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                        <div
                          style={{ width: `${item.pct}%` }}
                          className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Budgets & Goals Tab */}
        {activeTab === 'budgets' && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex items-center gap-2 mb-5">
                <SlidersHorizontal className="h-4 w-4 text-[#059669]" />
                <h2 className="text-sm font-bold text-[#111827]">
                  Edit Category Limits (INR Base)
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {budgetHealth.map((item) => (
                  <div key={item.category} className="rounded-lg border border-[#E5E7EB] p-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#374151]">
                        {item.category}
                      </label>
                      <span
                        className={`text-[11px] font-semibold ${
                          item.status === 'exceeded'
                            ? 'text-[#DC2626]'
                            : item.status === 'warning'
                              ? 'text-[#D97706]'
                              : 'text-[#059669]'
                        }`}
                      >
                        {item.rawPct}%
                      </span>
                    </div>
                    <input
                      type="number"
                      min="500"
                      step="500"
                      value={budgets[item.category]}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setBudgets((prev) => ({ ...prev, [item.category]: val }));
                      }}
                      className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm font-semibold tabular-nums text-[#111827] focus:border-[#059669] focus:outline-none"
                    />
                    <p className="mt-1.5 text-xs text-[#6B7280]">
                      Current spend: {money(item.spent)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Savings Goal Runway Planner */}
            <div className="lg:col-span-6 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-[#059669]" />
                  <h2 className="text-sm font-bold text-[#111827]">Savings Goal Runway</h2>
                </div>
                <span className="text-xs text-[#6B7280]">
                  Based on {money(Math.max(0, totals.balance))}/mo net
                </span>
              </div>

              <div className="space-y-3.5">
                {goalRunways.map((goal) => (
                  <div key={goal.id} className="rounded-lg border border-[#E5E7EB] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#111827]">{goal.name}</p>
                      <button
                        type="button"
                        aria-label={`Remove ${goal.name}`}
                        onClick={() =>
                          setGoals((prev) => prev.filter((item) => item.id !== goal.id))
                        }
                        className="rounded p-1 text-[#9CA3AF] hover:bg-[#FEE2E2] hover:text-[#DC2626] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs text-[#6B7280] tabular-nums">
                      <span>
                        {money(goal.savedInr)} of {money(goal.targetInr)} ({goal.progressPct}%)
                      </span>
                      <span className="font-semibold text-[#111827]">
                        {goal.remaining === 0
                          ? 'Funded'
                          : goal.reachable
                            ? `~${goal.monthsRemaining} mo left`
                            : 'Needs positive cashflow'}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                      <div
                        style={{ width: `${goal.progressPct}%` }}
                        className="h-full rounded-full bg-[#059669] transition-all duration-200"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddGoal}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 pt-2 border-t border-[#F3F4F6]"
              >
                <input
                  type="text"
                  placeholder="New goal (e.g. Tax Reserve)"
                  value={goalForm.name}
                  onChange={(e) => setGoalForm((p) => ({ ...p, name: e.target.value }))}
                  className="sm:col-span-5 rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                />
                <input
                  type="number"
                  min="1"
                  placeholder={`Target (${currency})`}
                  value={goalForm.target}
                  onChange={(e) => setGoalForm((p) => ({ ...p, target: e.target.value }))}
                  className="sm:col-span-3 rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  placeholder={`Saved (${currency})`}
                  value={goalForm.saved}
                  onChange={(e) => setGoalForm((p) => ({ ...p, saved: e.target.value }))}
                  className="sm:col-span-2 rounded-lg border border-[#D1D5DB] px-3 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#059669] focus:outline-none"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-lg bg-[#111827] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1F2937] transition-colors"
                >
                  Add
                </button>
              </form>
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
              <div className="grid grid-cols-2 gap-2.5">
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
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#059669] focus:outline-none"
                />
              </div>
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
                      className="w-36 sm:w-44 rounded-lg border border-[#D1D5DB] pl-8 pr-3 py-1.5 text-xs text-[#111827] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Filter by category"
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#374151] focus:border-[#059669] focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    <option value="Salary & Freelance">Salary &amp; Freelance</option>
                    {Object.keys(budgets).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort transactions"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#374151] focus:border-[#059669] focus:outline-none"
                  >
                    <option value="date">Newest</option>
                    <option value="amount">Highest Amount</option>
                  </select>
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

              {visibleTx.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#6B7280]">
                  No matching entries. Clear your search or add a new transaction.
                </div>
              ) : (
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
                          {money(tx.amountInr)}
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
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
