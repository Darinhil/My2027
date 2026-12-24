import React, { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import { useApp } from '../../context/AppContext';
import type { GoalCategory } from '../../types';
import {
  computeCategoryGoalProgress,
  computeFinanceSummary,
  computeHabitCompletionRate,
  computeOverallGoalCompletion,
  computeTaskStats,
  formatCurrency,
  formatDateISO,
  getLastNDatesISO,
} from '../../utils/calculations';
import { Card, PageHeader, ProgressBar, SegmentedControl } from '../ui/Primitives';
import { ChartCanvas } from '../ui/ChartCanvas';

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';

export const ReportsView: React.FC = () => {
  const { state } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const isDark = state.settings.theme === 'dark';
  const currency = state.settings.currency;
  const [period, setPeriod] = useState<ReportPeriod>('weekly');

  const dayCount =
    period === 'daily' ? 1 : period === 'weekly' ? 7 : period === 'monthly' ? 30 : period === 'quarterly' ? 90 : 365;
  const periodDates = useMemo(() => getLastNDatesISO(todayISO, dayCount), [todayISO, dayCount]);
  const periodStart = periodDates[0];

  const habitConsistency = useMemo(
    () => computeHabitCompletionRate(state.habits, periodDates.slice(0, Math.min(periodDates.length, 30))),
    [state.habits, periodDates]
  );

  const studyMinutes = useMemo(
    () =>
      state.studySessions
        .filter((s) => s.date >= periodStart && s.date <= todayISO)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [state.studySessions, periodStart, todayISO]
  );

  const taskStats = useMemo(() => computeTaskStats(state.tasks, todayISO), [state.tasks, todayISO]);
  const goalPct = useMemo(() => computeOverallGoalCompletion(state.goals), [state.goals]);
  const finance = useMemo(
    () => computeFinanceSummary(state.transactions, todayISO.slice(0, 7)),
    [state.transactions, todayISO]
  );

  const categories: GoalCategory[] = ['Career', 'Programming', 'English', 'Education', 'Finance', 'Health'];
  const catProgress = categories.map((c) => computeCategoryGoalProgress(state.goals, c));

  const studyBySubject = useMemo(() => {
    const subjects: Array<'Programming' | 'English' | 'Education'> = ['Programming', 'English', 'Education'];
    return subjects.map((subj) =>
      Math.round(
        (state.studySessions
          .filter((s) => s.subject === subj)
          .reduce((sum, s) => sum + s.durationMinutes, 0) /
          60) *
          10
      ) / 10
    );
  }, [state.studySessions]);

  const goalRadarConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'bar',
      data: {
        labels: categories,
        datasets: [
          {
            label: 'Completion (%)',
            data: catProgress,
            backgroundColor: isDark ? '#8b5cf6' : '#6d28d9',
            borderRadius: 6,
            barPercentage: 0.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor } },
          y: { beginAtZero: true, max: 100, grid: { color: gridColor }, ticks: { color: textColor } },
        },
      },
    };
  }, [catProgress, isDark]);

  const studyPieConfig = useMemo<ChartConfiguration<'doughnut'>>(() => ({
    type: 'doughnut',
    data: {
      labels: ['Programming (hrs)', 'English (hrs)', 'Education (hrs)'],
      datasets: [
        {
          data: studyBySubject.some((v) => v > 0) ? studyBySubject : [1, 1, 1],
          backgroundColor: isDark ? ['#8b5cf6', '#34d399', '#38bdf8'] : ['#6d28d9', '#059669', '#0f172a'],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { position: 'bottom', labels: { color: isDark ? '#cbd5e1' : '#334155', boxWidth: 10 } },
      },
    },
  }), [isDark, studyBySubject]);

  const periodTitle: Record<ReportPeriod, string> = {
    daily: 'Daily Productivity Report',
    weekly: 'Weekly Progress Report',
    monthly: 'Monthly Summary Report',
    quarterly: 'Quarterly Review',
    annual: 'Annual 2027 Report',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Performance across goals, habits, study time, and finances."
        actions={
          <SegmentedControl<ReportPeriod>
            ariaLabel="Report timeframe"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'quarterly', label: 'Quarterly' },
              { value: 'annual', label: 'Annual 2027' },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-slate-500">Goal Completion</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">{goalPct}%</p>
          <div className="mt-2"><ProgressBar value={goalPct} tone="violet" /></div>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Task Completion</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">{taskStats.completionRate}%</p>
          <p className="mt-1 text-xs text-slate-500">{taskStats.completed} of {taskStats.total - taskStats.cancelled} active tasks</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Study Time ({period})</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {(studyMinutes / 60).toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500">{studyMinutes} minutes logged</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Habit Consistency</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">{habitConsistency}%</p>
          <div className="mt-2"><ProgressBar value={habitConsistency} tone="emerald" /></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
            {periodTitle[period]} — Goal Progress by Pillar
          </h2>
          <ChartCanvas config={goalRadarConfig} heightClass="h-64" ariaLabel="Goal completion percentage by category" />
        </Card>
        <Card className="lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Learning Time Allocation
          </h2>
          <ChartCanvas config={studyPieConfig} heightClass="h-64" ariaLabel="Learning time distribution chart" />
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Financial Snapshot</h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Total recorded income</dt>
              <dd className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                {formatCurrency(finance.totalIncome, currency)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Total recorded expenses</dt>
              <dd className="font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                {formatCurrency(finance.totalExpenses, currency)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Cumulative savings</dt>
              <dd className="font-mono tabular-nums font-semibold text-violet-700 dark:text-violet-400">
                {formatCurrency(finance.totalSavings, currency)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Savings rate</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {finance.savingsRate}%
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Career & Growth Summary</h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Job applications tracked</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {state.jobApplications.length}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Active interviews / offers</dt>
              <dd className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                {state.jobApplications.filter((j) => j.status === 'Interview' || j.status === 'Offer').length}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">Technologies tracked</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {state.skills.length}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-500">English words mastered</dt>
              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {state.vocab.filter((v) => v.mastered).length} / {state.vocab.length}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
};
