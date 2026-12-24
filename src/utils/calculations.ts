import type {
  CurrencyCode,
  Goal,
  GoalCategory,
  Habit,
  HealthLog,
  SkillLevel,
  StudySession,
  Task,
  Transaction,
} from '../types';

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2027, (m || 1) - 1, d || 1);
}

export function addDaysISO(iso: string, delta: number): string {
  const dt = parseDateISO(iso);
  dt.setDate(dt.getDate() + delta);
  return formatDateISO(dt);
}

export function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}

export function getDaysRemainingIn2027(date: Date): {
  daysRemaining: number;
  label: string;
  isBefore2027: boolean;
} {
  const endOf2027 = new Date(2027, 11, 31);
  const startOf2027 = new Date(2027, 0, 1);
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const oneDay = 1000 * 60 * 60 * 24;

  if (current < startOf2027) {
    const daysUntilStart = Math.ceil((startOf2027.getTime() - current.getTime()) / oneDay);
    return {
      daysRemaining: 365,
      label: `${daysUntilStart}d until 2027 starts`,
      isBefore2027: true,
    };
  }

  if (current > endOf2027) {
    return {
      daysRemaining: 0,
      label: '2027 complete',
      isBefore2027: false,
    };
  }

  const remaining = Math.round((endOf2027.getTime() - current.getTime()) / oneDay);
  return {
    daysRemaining: remaining,
    label: `${remaining} days remaining in 2027`,
    isBefore2027: false,
  };
}

export function getGreetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function computeGoalProgressFromMilestones(goal: Pick<Goal, 'milestones' | 'progress' | 'status'>): number {
  if (goal.status === 'Completed') return 100;
  if (goal.milestones.length === 0) {
    return Math.min(100, Math.max(0, Math.round(goal.progress)));
  }
  const completedCount = goal.milestones.filter((m) => m.completed).length;
  return Math.round((completedCount / goal.milestones.length) * 100);
}

export function computeOverallGoalCompletion(goals: Goal[]): number {
  if (goals.length === 0) return 0;
  const total = goals.reduce((acc, g) => acc + computeGoalProgressFromMilestones(g), 0);
  return Math.round(total / goals.length);
}

export function computeCategoryGoalProgress(goals: Goal[], category: GoalCategory): number {
  const filtered = goals.filter((g) => g.category === category);
  if (filtered.length === 0) return 0;
  const total = filtered.reduce((acc, g) => acc + computeGoalProgressFromMilestones(g), 0);
  return Math.round(total / filtered.length);
}

export function computeHabitStreak(completedDates: string[], referenceDateISO: string): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);

  let cursor = referenceDateISO;
  if (!set.has(cursor)) {
    const yesterday = addDaysISO(referenceDateISO, -1);
    if (!set.has(yesterday)) return 0;
    cursor = yesterday;
  }

  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function computeBestHabitStreak(habits: Habit[], referenceDateISO: string): number {
  if (habits.length === 0) return 0;
  return Math.max(...habits.map((h) => computeHabitStreak(h.completedDates, referenceDateISO)));
}

export function computeHabitCompletionRate(habits: Habit[], datesISO: string[]): number {
  if (habits.length === 0 || datesISO.length === 0) return 0;
  const totalSlots = habits.length * datesISO.length;
  let completedSlots = 0;
  for (const habit of habits) {
    const set = new Set(habit.completedDates);
    for (const d of datesISO) {
      if (set.has(d)) completedSlots += 1;
    }
  }
  return Math.round((completedSlots / totalSlots) * 100);
}

export function getLastNDatesISO(referenceDateISO: string, count: number): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(addDaysISO(referenceDateISO, -i));
  }
  return dates;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  availableBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlySavings: number;
  savingsRate: number;
  expensesByCategory: Record<string, number>;
}

export function computeFinanceSummary(transactions: Transaction[], currentMonthPrefix: string): FinanceSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalSavings = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let monthlySavings = 0;
  const expensesByCategory: Record<string, number> = {};

  for (const tx of transactions) {
    const amount = Number.isFinite(tx.amount) ? Math.max(0, tx.amount) : 0;
    const isCurrentMonth = tx.date.startsWith(currentMonthPrefix);

    if (tx.type === 'income') {
      totalIncome += amount;
      if (isCurrentMonth) monthlyIncome += amount;
    } else if (tx.type === 'expense') {
      totalExpenses += amount;
      if (isCurrentMonth) {
        monthlyExpenses += amount;
        expensesByCategory[tx.category] = (expensesByCategory[tx.category] || 0) + amount;
      }
    } else if (tx.type === 'savings') {
      totalSavings += amount;
      if (isCurrentMonth) monthlySavings += amount;
    }
  }

  const availableBalance = Math.round((totalIncome - totalExpenses - totalSavings) * 100) / 100;
  const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

  return {
    totalIncome: Math.round(totalIncome * 100) / 100,
    totalExpenses: Math.round(totalExpenses * 100) / 100,
    totalSavings: Math.round(totalSavings * 100) / 100,
    availableBalance,
    monthlyIncome: Math.round(monthlyIncome * 100) / 100,
    monthlyExpenses: Math.round(monthlyExpenses * 100) / 100,
    monthlySavings: Math.round(monthlySavings * 100) / 100,
    savingsRate,
    expensesByCategory,
  };
}

export function computeTaskStats(tasks: Task[], todayISO: string) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const todo = tasks.filter((t) => t.status === 'To Do').length;
  const cancelled = tasks.filter((t) => t.status === 'Cancelled').length;
  const dueToday = tasks.filter((t) => t.dueDate === todayISO);
  const completedToday = dueToday.filter((t) => t.status === 'Completed').length;
  const overdue = tasks.filter(
    (t) => t.status !== 'Completed' && t.status !== 'Cancelled' && t.dueDate < todayISO
  ).length;
  const activeTotal = Math.max(1, total - cancelled);
  const completionRate = total === 0 ? 0 : Math.round((completed / activeTotal) * 100);

  return {
    total,
    completed,
    inProgress,
    todo,
    cancelled,
    dueTodayCount: dueToday.length,
    completedToday,
    overdue,
    completionRate,
  };
}

export function computeWeeklyLearningMinutes(
  sessions: StudySession[],
  datesISO: string[]
): { byDate: number[]; totalMinutes: number; totalHours: number } {
  const byDate = datesISO.map((d) =>
    sessions.filter((s) => s.date === d).reduce((sum, s) => sum + s.durationMinutes, 0)
  );
  const totalMinutes = byDate.reduce((sum, m) => sum + m, 0);
  return {
    byDate,
    totalMinutes,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
  };
}

export function computeWeeklyHealthAverage(logs: Record<string, HealthLog>, datesISO: string[]) {
  const entries = datesISO.map((d) => logs[d]).filter(Boolean);
  if (entries.length === 0) {
    return { avgWater: 0, avgSleep: 0, totalExercise: 0, avgSteps: 0 };
  }
  const avgWater = Math.round((entries.reduce((s, e) => s + e.waterLiters, 0) / entries.length) * 10) / 10;
  const avgSleep = Math.round((entries.reduce((s, e) => s + e.sleepHours, 0) / entries.length) * 10) / 10;
  const totalExercise = entries.reduce((s, e) => s + e.exerciseMinutes, 0);
  const avgSteps = Math.round(entries.reduce((s, e) => s + e.steps, 0) / entries.length);
  return { avgWater, avgSleep, totalExercise, avgSteps };
}

export function skillLevelToPercent(level: SkillLevel): number {
  switch (level) {
    case 'Beginner':
      return 20;
    case 'Elementary':
      return 40;
    case 'Intermediate':
      return 60;
    case 'Advanced':
      return 80;
    case 'Expert':
      return 100;
  }
}

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string; rateFromUSD: number }> = {
  USD: { symbol: '$', label: 'US Dollar (USD)', rateFromUSD: 1 },
  EUR: { symbol: '€', label: 'Euro (EUR)', rateFromUSD: 0.92 },
  GBP: { symbol: '£', label: 'British Pound (GBP)', rateFromUSD: 0.79 },
  SGD: { symbol: 'S$', label: 'Singapore Dollar (SGD)', rateFromUSD: 1.34 },
  JPY: { symbol: '¥', label: 'Japanese Yen (JPY)', rateFromUSD: 152 },
  KHR: { symbol: '៛', label: 'Cambodian Riel (KHR)', rateFromUSD: 4050 },
};

export function formatCurrency(amountUSD: number, currency: CurrencyCode = 'USD'): string {
  const meta = CURRENCY_META[currency];
  const converted = amountUSD * meta.rateFromUSD;
  const isZeroDecimal = currency === 'JPY' || currency === 'KHR';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: isZeroDecimal ? 0 : 2,
      maximumFractionDigits: isZeroDecimal ? 0 : 2,
    }).format(converted);
  } catch {
    return `${meta.symbol}${converted.toFixed(isZeroDecimal ? 0 : 2)}`;
  }
}

export function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(transactions: Transaction[]): string {
  const header = ['ID', 'Date', 'Type', 'Title', 'Category', 'Amount (USD)', 'Notes'];
  const rows = transactions.map((t) =>
    [t.id, t.date, t.type, t.title, t.category, t.amount.toFixed(2), t.notes].map(escapeCsvCell).join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function buildTasksCsv(tasks: Task[]): string {
  const header = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Due Date', 'Start Time', 'End Time', 'Description'];
  const rows = tasks.map((t) =>
    [t.id, t.title, t.category, t.priority, t.status, t.dueDate, t.startTime ?? '', t.endTime ?? '', t.description]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
