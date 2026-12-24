import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTasksCsv,
  buildTransactionsCsv,
  computeFinanceSummary,
  computeGoalProgressFromMilestones,
  computeHabitStreak,
  computeOverallGoalCompletion,
  computeTaskStats,
  getDayOfYear,
  getDaysRemainingIn2027,
  skillLevelToPercent,
} from './calculations';
import type { Goal, Task, Transaction } from '../types';

test('goal progress calculates from milestones when present', () => {
  assert.equal(
    computeGoalProgressFromMilestones({
      status: 'In Progress',
      progress: 10,
      milestones: [
        { id: '1', title: 'A', completed: true },
        { id: '2', title: 'B', completed: true },
        { id: '3', title: 'C', completed: false },
        { id: '4', title: 'D', completed: false },
      ],
    }),
    50
  );

  assert.equal(
    computeGoalProgressFromMilestones({
      status: 'Completed',
      progress: 40,
      milestones: [{ id: '1', title: 'A', completed: false }],
    }),
    100
  );
});

test('overall goal completion averages all goals accurately', () => {
  const sampleGoals: Goal[] = [
    {
      id: 'g1',
      title: 'G1',
      description: '',
      category: 'Career',
      startDate: '2027-01-01',
      targetDate: '2027-06-01',
      priority: 'High',
      targetMetric: '',
      currentValue: 0,
      targetValue: 1,
      progress: 50,
      status: 'In Progress',
      milestones: [],
      notes: '',
      createdAt: '2026-12-24',
    },
    {
      id: 'g2',
      title: 'G2',
      description: '',
      category: 'Finance',
      startDate: '2027-01-01',
      targetDate: '2027-12-31',
      priority: 'High',
      targetMetric: '',
      currentValue: 1,
      targetValue: 1,
      progress: 100,
      status: 'Completed',
      milestones: [],
      notes: '',
      createdAt: '2026-12-24',
    },
  ];
  assert.equal(computeOverallGoalCompletion(sampleGoals), 75);
});

test('habit streak counts consecutive days ending today or yesterday', () => {
  assert.equal(
    computeHabitStreak(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'], '2026-12-24'),
    4
  );
  assert.equal(computeHabitStreak(['2026-12-22', '2026-12-23'], '2026-12-24'), 2);
  assert.equal(computeHabitStreak(['2026-12-20', '2026-12-21'], '2026-12-24'), 0);
});

test('finance summary computes totals, balance, monthly figures, and savings rate', () => {
  const txs: Transaction[] = [
    { id: '1', type: 'income', title: 'Salary', amount: 1200, category: 'Salary', date: '2026-12-01', notes: '' },
    { id: '2', type: 'expense', title: 'Food', amount: 250.5, category: 'Food', date: '2026-12-10', notes: '' },
    { id: '3', type: 'savings', title: 'Emergency Fund', amount: 300, category: 'Savings', date: '2026-12-15', notes: '' },
    { id: '4', type: 'expense', title: 'Old Course', amount: 100, category: 'Education', date: '2026-11-15', notes: '' },
  ];
  const summary = computeFinanceSummary(txs, '2026-12');
  assert.equal(summary.totalIncome, 1200);
  assert.equal(summary.totalExpenses, 350.5);
  assert.equal(summary.totalSavings, 300);
  assert.equal(summary.availableBalance, 549.5);
  assert.equal(summary.monthlyExpenses, 250.5);
  assert.equal(summary.monthlySavings, 300);
  assert.equal(summary.savingsRate, 25);
  assert.equal(summary.expensesByCategory.Food, 250.5);
});

test('task stats count completed today, overdue, and completion rate', () => {
  const tasks: Task[] = [
    {
      id: 't1',
      title: 'T1',
      description: '',
      category: 'Career',
      priority: 'High',
      status: 'Completed',
      dueDate: '2026-12-24',
      subtasks: [],
      createdAt: '2026-12-20',
    },
    {
      id: 't2',
      title: 'T2',
      description: '',
      category: 'Programming',
      priority: 'Medium',
      status: 'To Do',
      dueDate: '2026-12-20',
      subtasks: [],
      createdAt: '2026-12-18',
    },
    {
      id: 't3',
      title: 'T3',
      description: '',
      category: 'English',
      priority: 'Low',
      status: 'Cancelled',
      dueDate: '2026-12-24',
      subtasks: [],
      createdAt: '2026-12-19',
    },
  ];
  const stats = computeTaskStats(tasks, '2026-12-24');
  assert.equal(stats.completedToday, 1);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.completionRate, 50);
});

test('date math and skill level mapping work cleanly', () => {
  const dec24 = new Date(2026, 11, 24);
  assert.equal(getDayOfYear(dec24), 358);
  const pre2027 = getDaysRemainingIn2027(dec24);
  assert.equal(pre2027.isBefore2027, true);
  assert.equal(pre2027.daysRemaining, 365);

  const mid2027 = new Date(2027, 6, 1);
  const in2027 = getDaysRemainingIn2027(mid2027);
  assert.equal(in2027.isBefore2027, false);
  assert.equal(in2027.daysRemaining, 183);

  assert.equal(skillLevelToPercent('Advanced'), 80);
});

test('CSV exporters quote special characters safely', () => {
  const csv = buildTransactionsCsv([
    {
      id: 'tx1',
      type: 'expense',
      title: 'Coffee, Tea',
      amount: 4.5,
      category: 'Food',
      date: '2026-12-24',
      notes: 'Said "hello"',
    },
  ]);
  assert.match(csv, /"Coffee, Tea"/);
  assert.match(csv, /"Said ""hello"""/);

  const taskCsv = buildTasksCsv([
    {
      id: 't1',
      title: 'Ship portfolio, v1',
      description: 'Notes',
      category: 'Career',
      priority: 'High',
      status: 'In Progress',
      dueDate: '2026-12-30',
      subtasks: [],
      createdAt: '2026-12-24',
    },
  ]);
  assert.match(taskCsv, /"Ship portfolio, v1"/);
});
