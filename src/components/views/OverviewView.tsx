import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  Plus,
  Target,
  Wallet,
  BookOpen,
  Flame,
  CalendarDays,
} from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { useApp } from '../../context/AppContext';
import type { GoalCategory } from '../../types';
import {
  computeBestHabitStreak,
  computeCategoryGoalProgress,
  computeFinanceSummary,
  computeOverallGoalCompletion,
  computeTaskStats,
  computeWeeklyLearningMinutes,
  formatCurrency,
  formatDateISO,
  getDayOfYear,
  getDaysRemainingIn2027,
  getGreetingForHour,
  getLastNDatesISO,
} from '../../utils/calculations';
import { formatReadableDate, formatShortDay } from '../../utils/helpers';
import { Button, Card, CardHeader, EmptyState, MetaText, ProgressBar, priorityTextClass } from '../ui/Primitives';
import { ChartCanvas } from '../ui/ChartCanvas';

export const OverviewView: React.FC<{
  onQuickAdd: (tab: 'task' | 'goal' | 'expense' | 'journal') => void;
}> = ({ onQuickAdd }) => {
  const { state, updateState, setActiveModule, toast } = useApp();
  const now = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => formatDateISO(now), [now]);
  const monthPrefix = todayISO.slice(0, 7);
  const last7 = useMemo(() => getLastNDatesISO(todayISO, 7), [todayISO]);
  const isDark = state.settings.theme === 'dark';

  const firstName = state.profile.name.split(' ')[0] || 'Darinhil';
  const greeting = getGreetingForHour(now.getHours());
  const dayOfYear = getDayOfYear(now);
  const days2027 = getDaysRemainingIn2027(now);

  const taskStats = useMemo(() => computeTaskStats(state.tasks, todayISO), [state.tasks, todayISO]);
  const activeGoals = state.goals.filter((g) => g.status !== 'Completed').length;
  const overallGoalPct = useMemo(() => computeOverallGoalCompletion(state.goals), [state.goals]);
  const bestStreak = useMemo(() => computeBestHabitStreak(state.habits, todayISO), [state.habits, todayISO]);
  const finance = useMemo(
    () => computeFinanceSummary(state.transactions, monthPrefix),
    [state.transactions, monthPrefix]
  );

  const learningStats = useMemo(
    () => computeWeeklyLearningMinutes(state.studySessions, last7),
    [state.studySessions, last7]
  );

  const focusTasks = useMemo(() => {
    const tops = state.tasks.filter(
      (t) => t.status !== 'Cancelled' && (t.isTopPriority || t.dueDate === todayISO)
    );
    return (tops.length > 0 ? tops : state.tasks.filter((t) => t.status !== 'Cancelled')).slice(0, 5);
  }, [state.tasks, todayISO]);

  const upcomingDeadlines = useMemo(() => {
    return state.tasks
      .filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled' && t.dueDate >= todayISO)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3);
  }, [state.tasks, todayISO]);

  const upcomingEvents = useMemo(() => {
    return [...state.events]
      .filter((ev) => ev.date >= todayISO)
      .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
      .slice(0, 4);
  }, [state.events, todayISO]);

  const progressAreas: Array<{ category: GoalCategory; label: string }> = [
    { category: 'Career', label: 'Career' },
    { category: 'Programming', label: 'Programming' },
    { category: 'English', label: 'English' },
    { category: 'Finance', label: 'Finance' },
    { category: 'Health', label: 'Health' },
  ];

  const weeklyHabitCounts = useMemo(
    () =>
      last7.map((d) =>
        state.habits.length === 0
          ? 0
          : Math.round(
              (state.habits.filter((h) => h.completedDates.includes(d)).length / state.habits.length) * 100
            )
      ),
    [last7, state.habits]
  );

  const weeklyTasksDone = useMemo(
    () =>
      last7.map(
        (d) => state.tasks.filter((t) => t.completedAt === d || (t.status === 'Completed' && t.dueDate === d)).length
      ),
    [last7, state.tasks]
  );

  const chartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'bar',
      data: {
        labels: last7.map((d) => formatShortDay(d)),
        datasets: [
          {
            label: 'Learning (hrs)',
            data: learningStats.byDate.map((m) => Math.round((m / 60) * 10) / 10),
            backgroundColor: isDark ? '#8b5cf6' : '#6d28d9',
            borderRadius: 6,
            barPercentage: 0.55,
          },
          {
            label: 'Tasks completed',
            data: weeklyTasksDone,
            backgroundColor: isDark ? '#475569' : '#0f172a',
            borderRadius: 6,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 12 } },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor, font: { size: 12 } } },
          y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor, font: { size: 12 } } },
        },
      },
    };
  }, [isDark, last7, learningStats.byDate, weeklyTasksDone]);

  const habitConsistencyAvg = useMemo(() => {
    if (weeklyHabitCounts.length === 0) return 0;
    return Math.round(weeklyHabitCounts.reduce((a, b) => a + b, 0) / weeklyHabitCounts.length);
  }, [weeklyHabitCounts]);

  const toggleTask = (taskId: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const done = t.status !== 'Completed';
        return {
          ...t,
          status: done ? 'Completed' : 'To Do',
          completedAt: done ? todayISO : undefined,
        };
      }),
    }));
    toast('Task updated', undefined, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance leading-tight">
              {greeting}, {firstName}!
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {formatReadableDate(todayISO)} · Day {dayOfYear} of {now.getFullYear()} ·{' '}
              {days2027.isBefore2027 ? `${days2027.daysRemaining} days ahead in 2027` : days2027.label}
            </p>
          </div>
          <Button variant="primary" size="md" onClick={() => onQuickAdd('task')} className="self-start sm:self-auto">
            <Plus className="w-4 h-4" /> Add Task
          </Button>
        </div>

        {/* Calm secondary quick-action strip */}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onQuickAdd('goal')}>
            <Target className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" /> Add Goal
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onQuickAdd('expense')}>
            <Wallet className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" /> Record Expense
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onQuickAdd('journal')}>
            <BookOpen className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" /> Write Journal
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setActiveModule('habits')}>
            <Flame className="w-3.5 h-3.5" /> Track Habit
          </Button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {[
          {
            label: "Today's Tasks",
            value: `${taskStats.completedToday}/${Math.max(taskStats.dueTodayCount, 1)}`,
            sub: `${taskStats.completionRate}% overall done`,
            onClick: () => setActiveModule('tasks'),
          },
          {
            label: 'Active Goals',
            value: String(activeGoals),
            sub: `${state.goals.length} total tracked`,
            onClick: () => setActiveModule('goals'),
          },
          {
            label: 'Habit Streak',
            value: `${bestStreak}d`,
            sub: `${habitConsistencyAvg}% this week`,
            onClick: () => setActiveModule('habits'),
          },
          {
            label: 'Monthly Savings',
            value: formatCurrency(finance.monthlySavings, state.settings.currency),
            sub: `${finance.savingsRate}% savings rate`,
            onClick: () => setActiveModule('finance'),
          },
          {
            label: 'Goal Completion',
            value: `${overallGoalPct}%`,
            sub: 'Average across goals',
            onClick: () => setActiveModule('goals'),
          },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="text-left bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.sub}</p>
          </button>
        ))}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's Focus + Weekly Overview */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader
              title="Today’s Focus"
              subtitle="Priorities and tasks requiring attention"
              action={
                <button
                  type="button"
                  onClick={() => setActiveModule('planner')}
                  className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Open Planner <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />

            {focusTasks.length === 0 ? (
              <EmptyState
                compact
                icon={<CheckCircle2 className="w-5 h-5" />}
                title="All clear for today"
                description="Add a priority task to keep your day focused."
                actionLabel="Add Task"
                onAction={() => onQuickAdd('task')}
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {focusTasks.map((task) => {
                  const completed = task.status === 'Completed';
                  return (
                    <div key={task.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label={completed ? `Mark '${task.title}' incomplete` : `Mark '${task.title}' complete`}
                        className="mt-0.5 text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer shrink-0"
                      >
                        {completed ? (
                          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-4.5 h-4.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={priorityTextClass(task.priority)}>{task.priority}</span>
                          {task.startTime && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{task.startTime}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {upcomingDeadlines.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Upcoming deadlines
                </p>
                <div className="space-y-1.5">
                  {upcomingDeadlines.map((d) => (
                    <div key={d.id} className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-700 dark:text-slate-300 truncate">{d.title}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                        {formatReadableDate(d.dueDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Weekly Overview"
              subtitle={`${learningStats.totalHours} hrs learned · ${habitConsistencyAvg}% habit consistency`}
              action={
                <button
                  type="button"
                  onClick={() => setActiveModule('reports')}
                  className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Full Report <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />
            <ChartCanvas
              config={chartConfig}
              heightClass="h-60"
              ariaLabel="Weekly learning hours and completed tasks bar chart"
            />
          </Card>
        </div>

        {/* Right: Goal Progress + Upcoming Events */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader
              title="Goal Progress"
              subtitle="Completion across your core pillars"
              action={
                <button
                  type="button"
                  onClick={() => setActiveModule('goals')}
                  className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  All Goals <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />
            <div className="space-y-4">
              {progressAreas.map(({ category, label }) => {
                const pct = computeCategoryGoalProgress(state.goals, category);
                return (
                  <div key={category}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{label}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {pct}%
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      height="md"
                      tone={pct >= 70 ? 'emerald' : pct >= 40 ? 'violet' : 'amber'}
                      label={`${label} goal progress`}
                    />
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Upcoming Events"
              subtitle="Schedule and reminders"
              action={
                <button
                  type="button"
                  onClick={() => setActiveModule('calendar')}
                  className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Calendar <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />

            {upcomingEvents.length === 0 ? (
              <EmptyState
                compact
                icon={<CalendarDays className="w-5 h-5" />}
                title="No upcoming events"
                description="Schedule meetings, interviews, or reminders on your calendar."
                actionLabel="Open Calendar"
                onAction={() => setActiveModule('calendar')}
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {upcomingEvents.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                    <div className="w-9 h-9 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                      <CalendarDays className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {ev.title}
                      </p>
                      <MetaText
                        className="mt-0.5 font-mono tabular-nums"
                        items={[formatReadableDate(ev.date), `${ev.startTime} – ${ev.endTime}`, ev.category]}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
