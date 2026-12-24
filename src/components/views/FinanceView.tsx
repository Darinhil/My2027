import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Download, Pencil, Wallet } from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { useApp } from '../../context/AppContext';
import type { ExpenseCategory, IncomeCategory, Transaction, TransactionType } from '../../types';
import {
  buildTransactionsCsv,
  computeFinanceSummary,
  formatCurrency,
  formatDateISO,
} from '../../utils/calculations';
import { createId, downloadTextFile, formatReadableDate } from '../../utils/helpers';
import {
  Button,
  Card,
  EmptyState,
  FieldLabel,
  Input,
  MetaText,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '../ui/Primitives';
import { ChartCanvas } from '../ui/ChartCanvas';

const EXPENSE_CATS: ExpenseCategory[] = [
  'Food',
  'Transportation',
  'Education',
  'Technology',
  'Family',
  'Personal',
  'Shopping',
  'Other',
];

const INCOME_CATS: IncomeCategory[] = ['Salary', 'Freelance', 'Scholarship', 'Gift', 'Side Project', 'Other'];

export const FinanceView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const monthPrefix = todayISO.slice(0, 7);
  const currency = state.settings.currency;
  const isDark = state.settings.theme === 'dark';

  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCat, setTxCat] = useState<string>('Food');
  const [txDate, setTxDate] = useState(todayISO);
  const [txNotes, setTxNotes] = useState('');
  const [txErr, setTxErr] = useState('');

  const [sgModal, setSgModal] = useState(false);
  const [sgTitle, setSgTitle] = useState('');
  const [sgTarget, setSgTarget] = useState('1000');
  const [sgCurrent, setSgCurrent] = useState('0');
  const [sgDate, setSgDate] = useState('2027-12-31');

  const summary = useMemo(
    () => computeFinanceSummary(state.transactions, monthPrefix),
    [state.transactions, monthPrefix]
  );

  const totalMonthlyBudget = useMemo(
    () => state.budgets.reduce((sum, b) => sum + b.monthlyLimit, 0),
    [state.budgets]
  );

  const budgetUsedPct =
    totalMonthlyBudget > 0 ? Math.min(100, Math.round((summary.monthlyExpenses / totalMonthlyBudget) * 100)) : 0;

  // Monthly history for last 5 months
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const months: Array<{ label: string; prefix: string; income: number; expense: number; savings: number }> = [];
    for (let i = 4; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-US', { month: 'short' });
      const inc = state.transactions
        .filter((t) => t.type === 'income' && t.date.startsWith(prefix))
        .reduce((s, t) => s + t.amount, 0);
      const exp = state.transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(prefix))
        .reduce((s, t) => s + t.amount, 0);
      const sav = state.transactions
        .filter((t) => t.type === 'savings' && t.date.startsWith(prefix))
        .reduce((s, t) => s + t.amount, 0);
      months.push({ label, prefix, income: inc, expense: exp, savings: sav });
    }
    return months;
  }, [state.transactions]);

  const cumulativeSavings = useMemo(() => {
    let run = 0;
    return monthlySeries.map((m) => {
      run += m.savings;
      return Math.round(run * 100) / 100;
    });
  }, [monthlySeries]);

  const incomeExpenseConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'bar',
      data: {
        labels: monthlySeries.map((m) => m.label),
        datasets: [
          {
            label: 'Income',
            data: monthlySeries.map((m) => m.income),
            backgroundColor: isDark ? '#34d399' : '#059669',
            borderRadius: 6,
          },
          {
            label: 'Expenses',
            data: monthlySeries.map((m) => m.expense),
            backgroundColor: isDark ? '#fb7185' : '#e11d48',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { color: textColor, boxWidth: 10 } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor } },
          y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor } },
        },
      },
    };
  }, [isDark, monthlySeries]);

  const categoryConfig = useMemo<ChartConfiguration<'doughnut'>>(() => {
    const entries = Object.entries(summary.expensesByCategory);
    const labels = entries.length > 0 ? entries.map(([k]) => k) : ['No expenses'];
    const data = entries.length > 0 ? entries.map(([, v]) => v) : [1];
    return {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor:
              entries.length > 0
                ? isDark
                  ? ['#8b5cf6', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#fb7185', '#94a3b8', '#a78bfa']
                  : ['#6d28d9', '#0284c7', '#059669', '#d97706', '#0f172a', '#e11d48', '#64748b', '#9333ea']
                : ['#cbd5e1'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'right',
            labels: { color: isDark ? '#cbd5e1' : '#334155', boxWidth: 10, font: { size: 11 } },
          },
        },
      },
    };
  }, [isDark, summary.expensesByCategory]);

  const savingsConfig = useMemo<ChartConfiguration<'line'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'line',
      data: {
        labels: monthlySeries.map((m) => m.label),
        datasets: [
          {
            label: 'Cumulative Savings (USD)',
            data: cumulativeSavings,
            borderColor: isDark ? '#a78bfa' : '#6d28d9',
            backgroundColor: isDark ? 'rgba(167,139,250,0.15)' : 'rgba(109,40,217,0.1)',
            fill: true,
            tension: 0.35,
            pointRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor } },
          y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor } },
        },
      },
    };
  }, [cumulativeSavings, isDark, monthlySeries]);

  const openCreate = () => {
    setEditing(null);
    setTxType('expense');
    setTxTitle('');
    setTxAmount('');
    setTxCat('Food');
    setTxDate(todayISO);
    setTxNotes('');
    setTxErr('');
    setModalOpen(true);
  };

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setTxType(tx.type);
    setTxTitle(tx.title);
    setTxAmount(String(tx.amount));
    setTxCat(tx.category);
    setTxDate(tx.date);
    setTxNotes(tx.notes);
    setTxErr('');
    setModalOpen(true);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!txTitle.trim()) {
      setTxErr('Description is required.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setTxErr('Amount must be greater than 0.');
      return;
    }
    const categoryValue = txType === 'savings' ? 'Savings' : txCat;
    if (editing) {
      updateState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === editing.id
            ? { ...t, type: txType, title: txTitle.trim(), amount: Math.round(num * 100) / 100, category: categoryValue as Transaction['category'], date: txDate, notes: txNotes.trim() }
            : t
        ),
      }));
      toast('Transaction updated', txTitle.trim());
    } else {
      updateState((prev) => ({
        ...prev,
        transactions: [
          { id: createId('tx'), type: txType, title: txTitle.trim(), amount: Math.round(num * 100) / 100, category: categoryValue as Transaction['category'], date: txDate, notes: txNotes.trim() },
          ...prev.transactions,
        ],
      }));
      toast('Transaction recorded', `${txTitle.trim()} · ${formatCurrency(num, currency)}`);
    }
    setModalOpen(false);
  };

  const handleDeleteTx = (tx: Transaction) => {
    confirm({
      title: 'Delete transaction',
      message: `Remove "${tx.title}" from your ledger?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== tx.id),
        }));
        toast('Transaction removed', tx.title, 'info');
      },
    });
  };

  const filteredTx = [...state.transactions]
    .filter((t) => typeFilter === 'all' || t.type === typeFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        subtitle="Track income, expenses, budgets, and savings goals."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                downloadTextFile(
                  'my2027-transactions.csv',
                  buildTransactionsCsv(state.transactions),
                  'text/csv;charset=utf-8'
                );
                toast('Export complete', 'Downloaded my2027-transactions.csv');
              }}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4" /> Record Transaction
            </Button>
          </>
        }
      />

      {/* Financial KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Income</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(summary.totalIncome, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">All recorded inflows</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Expenses</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">This month: {formatCurrency(summary.monthlyExpenses, currency)}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Available Balance</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.availableBalance, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Income minus spend & saved</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Savings</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-violet-700 dark:text-violet-400">
            {formatCurrency(summary.totalSavings, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{summary.savingsRate}% savings rate</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Budget</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {budgetUsedPct}%
          </p>
          <div className="mt-2">
            <ProgressBar value={budgetUsedPct} tone={budgetUsedPct > 90 ? 'amber' : 'emerald'} />
            <p className="mt-1 text-xs text-slate-500">Limit {formatCurrency(totalMonthlyBudget, currency)}</p>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Income vs Expenses
          </h2>
          <ChartCanvas config={incomeExpenseConfig} heightClass="h-52" ariaLabel="Monthly income vs expenses bar chart" />
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Spending by Category (This Month)
          </h2>
          <ChartCanvas config={categoryConfig} heightClass="h-52" ariaLabel="Spending by category doughnut chart" />
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Savings Growth
          </h2>
          <ChartCanvas config={savingsConfig} heightClass="h-52" ariaLabel="Cumulative savings growth line chart" />
        </Card>
      </div>

      {/* Budgets & Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Monthly Category Budgets
          </h2>
          <div className="space-y-3.5">
            {state.budgets.map((b) => {
              const spent = summary.expensesByCategory[b.category] || 0;
              const pct = b.monthlyLimit > 0 ? Math.min(100, Math.round((spent / b.monthlyLimit) * 100)) : 0;
              return (
                <div key={b.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{b.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-slate-500">
                        {formatCurrency(spent, currency)} / {formatCurrency(b.monthlyLimit, currency)}
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={5}
                        value={b.monthlyLimit}
                        aria-label={`${b.category} monthly budget`}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          updateState((prev) => ({
                            ...prev,
                            budgets: prev.budgets.map((x) =>
                              x.category === b.category ? { ...x, monthlyLimit: val } : x
                            ),
                          }));
                        }}
                        className="w-20 px-2 py-1 text-xs font-mono rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] text-right text-slate-900 dark:text-slate-100 focus:border-violet-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <ProgressBar value={pct} tone={spent > b.monthlyLimit ? 'amber' : 'violet'} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Savings Goals</h2>
            <Button variant="secondary" size="sm" onClick={() => setSgModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          </div>
          <div className="space-y-4">
            {state.savingsGoals.map((sg) => {
              const pct = sg.targetAmount > 0 ? Math.min(100, Math.round((sg.currentAmount / sg.targetAmount) * 100)) : 0;
              return (
                <div key={sg.id} className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{sg.title}</p>
                    <span className="font-mono text-xs tabular-nums text-violet-700 dark:text-violet-400">
                      {pct}%
                    </span>
                  </div>
                  <MetaText
                    className="mt-0.5 font-mono"
                    items={[
                      `${formatCurrency(sg.currentAmount, currency)} of ${formatCurrency(sg.targetAmount, currency)}`,
                      `Due ${formatReadableDate(sg.targetDate)}`,
                    ]}
                  />
                  <div className="mt-2">
                    <ProgressBar value={pct} height="md" tone={pct >= 100 ? 'emerald' : 'violet'} />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          savingsGoals: prev.savingsGoals.map((x) =>
                            x.id === sg.id ? { ...x, currentAmount: x.currentAmount + 50 } : x
                          ),
                        }))
                      }
                    >
                      +$50
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        confirm({
                          title: 'Remove savings goal',
                          message: `Delete "${sg.title}" from your savings goals?`,
                          confirmLabel: 'Remove',
                          destructive: true,
                          onConfirm: () => {
                            updateState((prev) => ({
                              ...prev,
                              savingsGoals: prev.savingsGoals.filter((x) => x.id !== sg.id),
                            }));
                            toast('Savings goal removed', sg.title, 'info');
                          },
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Transaction Ledger */}
      <Card className="p-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Transactions</h2>
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            aria-label="Filter transactions by type"
            className="sm:w-40 min-h-[34px] text-xs"
          >
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
            <option value="savings">Savings</option>
          </Select>
        </div>
        {filteredTx.length === 0 ? (
          <div className="p-5">
            <EmptyState
              compact
              icon={<Wallet className="w-5 h-5" />}
              title="No matching transactions"
              description="Record an income, expense, or savings transfer to populate your ledger."
              actionLabel="Record Transaction"
              onAction={openCreate}
            />
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500">{formatReadableDate(tx.date)}</td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">{tx.title}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{tx.category}</td>
                  <td className="py-3 px-4 text-xs capitalize text-slate-600 dark:text-slate-300">{tx.type}</td>
                  <td
                    className={`py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : tx.type === 'savings'
                        ? 'text-violet-700 dark:text-violet-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(tx)}
                        aria-label={`Edit '${tx.title}'`}
                        className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(tx)}
                        aria-label={`Delete '${tx.title}'`}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Transaction' : 'Record Transaction'}>
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="tx-type">Type</FieldLabel>
              <Select
                id="tx-type"
                value={txType}
                onChange={(e) => {
                  const next = e.target.value as TransactionType;
                  setTxType(next);
                  setTxCat(next === 'income' ? 'Salary' : next === 'savings' ? 'Savings' : 'Food');
                }}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="savings">Savings</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="tx-date">Date</FieldLabel>
              <Input id="tx-date" type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="tx-title" required>Description</FieldLabel>
            <Input id="tx-title" value={txTitle} onChange={(e) => { setTxTitle(e.target.value); setTxErr(''); }} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="tx-amt" required>Amount (USD base)</FieldLabel>
              <Input id="tx-amt" type="number" step="0.01" min="0" value={txAmount} onChange={(e) => { setTxAmount(e.target.value); setTxErr(''); }} />
            </div>
            {txType !== 'savings' && (
              <div>
                <FieldLabel htmlFor="tx-cat">Category</FieldLabel>
                <Select id="tx-cat" value={txCat} onChange={(e) => setTxCat(e.target.value)}>
                  {(txType === 'income' ? INCOME_CATS : EXPENSE_CATS).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          {txErr && <p className="text-xs text-rose-600 dark:text-rose-400">{txErr}</p>}
          <div>
            <FieldLabel htmlFor="tx-notes">Notes</FieldLabel>
            <Textarea id="tx-notes" rows={2} value={txNotes} onChange={(e) => setTxNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">{editing ? 'Save Changes' : 'Save Transaction'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={sgModal} onClose={() => setSgModal(false)} title="Add Savings Goal">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!sgTitle.trim()) return;
            updateState((prev) => ({
              ...prev,
              savingsGoals: [
                ...prev.savingsGoals,
                {
                  id: createId('sg'),
                  title: sgTitle.trim(),
                  targetAmount: Math.max(1, Number(sgTarget) || 1000),
                  currentAmount: Math.max(0, Number(sgCurrent) || 0),
                  targetDate: sgDate,
                  notes: '',
                },
              ],
            }));
            setSgTitle('');
            setSgModal(false);
            toast('Savings goal added');
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel htmlFor="sg-title" required>Goal title</FieldLabel>
            <Input id="sg-title" value={sgTitle} onChange={(e) => setSgTitle(e.target.value)} placeholder="e.g., Travel fund" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="sg-target">Target ($)</FieldLabel>
              <Input id="sg-target" type="number" min={1} value={sgTarget} onChange={(e) => setSgTarget(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="sg-cur">Saved ($)</FieldLabel>
              <Input id="sg-cur" type="number" min={0} value={sgCurrent} onChange={(e) => setSgCurrent(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="sg-date">Target date</FieldLabel>
              <Input id="sg-date" type="date" value={sgDate} onChange={(e) => setSgDate(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSgModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
