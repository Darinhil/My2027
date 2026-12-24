import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Check, Flame } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { GoalCategory, Habit } from '../../types';
import {
  computeBestHabitStreak,
  computeHabitCompletionRate,
  computeHabitStreak,
  formatDateISO,
  getLastNDatesISO,
} from '../../utils/calculations';
import { createId, formatReadableDate, formatShortDay } from '../../utils/helpers';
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
} from '../ui/Primitives';

export const HabitsView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const last7 = useMemo(() => getLastNDatesISO(todayISO, 7), [todayISO]);
  const last30 = useMemo(() => getLastNDatesISO(todayISO, 30), [todayISO]);
  const heatmapDays = useMemo(() => getLastNDatesISO(todayISO, 112), [todayISO]); // 16 weeks x 7 days

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Personal Growth');
  const [frequency, setFrequency] = useState<Habit['frequency']>('Daily');
  const [targetDays, setTargetDays] = useState('7');

  const bestStreak = useMemo(() => computeBestHabitStreak(state.habits, todayISO), [state.habits, todayISO]);
  const rate7 = useMemo(() => computeHabitCompletionRate(state.habits, last7), [state.habits, last7]);
  const rate30 = useMemo(() => computeHabitCompletionRate(state.habits, last30), [state.habits, last30]);

  const toggleDate = (habitId: string, dateIso: string) => {
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const has = h.completedDates.includes(dateIso);
        return {
          ...h,
          completedDates: has
            ? h.completedDates.filter((d) => d !== dateIso)
            : [...h.completedDates, dateIso].sort(),
        };
      }),
    }));
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    updateState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: createId('hb'),
          title: title.trim(),
          category,
          frequency,
          targetDaysPerWeek: Math.min(7, Math.max(1, Number(targetDays) || 7)),
          color: '#7c3aed',
          completedDates: [],
          createdAt: todayISO,
        },
      ],
    }));
    setTitle('');
    setModalOpen(false);
    toast('Habit created', title.trim());
  };

  const deleteHabit = (habit: Habit) => {
    confirm({
      title: 'Delete habit',
      message: `Remove "${habit.title}" and its check-in history?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habit.id),
        }));
        toast('Habit deleted', habit.title, 'info');
      },
    });
  };

  // Build heatmap columns (16 weeks)
  const weeks = useMemo(() => {
    const out: string[][] = [];
    for (let i = 0; i < heatmapDays.length; i += 7) {
      out.push(heatmapDays.slice(i, i + 7));
    }
    return out;
  }, [heatmapDays]);

  const heatmapCellColor = (dateIso: string) => {
    if (state.habits.length === 0) return 'bg-slate-100 dark:bg-slate-800';
    const count = state.habits.filter((h) => h.completedDates.includes(dateIso)).length;
    const ratio = count / state.habits.length;
    if (count === 0) return 'bg-slate-100 dark:bg-slate-800/80';
    if (ratio < 0.35) return 'bg-violet-200 dark:bg-violet-900/70';
    if (ratio < 0.65) return 'bg-violet-400 dark:bg-violet-700';
    if (ratio < 0.9) return 'bg-violet-600 dark:bg-violet-500';
    return 'bg-slate-900 dark:bg-violet-300';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habit Tracker"
        subtitle="Build consistency with streaks and weekly check-ins."
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> New Habit
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs text-slate-500">Current Best Streak</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Flame className="w-5 h-5 text-violet-600 dark:text-violet-400" /> {bestStreak} days
          </p>
          <p className="mt-1 text-xs text-slate-500">Keep daily momentum alive</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">7-Day Completion</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {rate7}%
          </p>
          <div className="mt-2">
            <ProgressBar value={rate7} tone={rate7 >= 75 ? 'emerald' : 'violet'} />
          </div>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">30-Day Consistency</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {rate30}%
          </p>
          <div className="mt-2">
            <ProgressBar value={rate30} tone={rate30 >= 75 ? 'emerald' : 'violet'} />
          </div>
        </Card>
      </div>

      {/* Weekly Check-in Matrix */}
      {state.habits.length === 0 ? (
        <EmptyState
          icon={<Flame className="w-5 h-5" />}
          title="No habits tracked yet"
          description="Create a small daily habit to start building streaks and consistency."
          actionLabel="New Habit"
          onAction={() => setModalOpen(true)}
        />
      ) : (
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Habit</th>
                {last7.map((d) => (
                  <th key={d} className={`py-3 px-2 text-center font-mono ${d === todayISO ? 'text-violet-700 dark:text-violet-400 font-semibold' : ''}`}>
                    <div>{formatShortDay(d)}</div>
                    <div className="text-xs opacity-80">{d.slice(8, 10)}</div>
                  </th>
                ))}
                <th className="py-3 px-4 text-right">Streak</th>
                <th className="py-3 px-4 text-right">30d Rate</th>
                <th className="py-3 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {state.habits.map((h) => {
                const streak = computeHabitStreak(h.completedDates, todayISO);
                const done30 = last30.filter((d) => h.completedDates.includes(d)).length;
                const pct30 = Math.round((done30 / 30) * 100);
                return (
                  <tr key={h.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2 px-4">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{h.title}</p>
                      <MetaText items={[h.category, h.frequency]} />
                    </td>
                    {last7.map((d) => {
                      const checked = h.completedDates.includes(d);
                      return (
                        <td key={d} className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => toggleDate(h.id, d)}
                            aria-label={`${checked ? 'Uncheck' : 'Check'} '${h.title}' on ${d}`}
                            aria-pressed={checked}
                            className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                              checked
                                ? 'bg-violet-700 text-white dark:bg-violet-500'
                                : 'bg-slate-100 text-transparent hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {streak}d
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {pct30}%
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteHabit(h)}
                        aria-label={`Delete habit '${h.title}'`}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      )}

      {/* GitHub-style Contribution Heatmap */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              16-Week Consistency Heatmap
            </h2>
            <p className="text-xs text-slate-500">
              Each square represents daily habit completion across all {state.habits.length} habits.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>Less</span>
            <span className="w-3 h-3 rounded-xs bg-slate-100 dark:bg-slate-800" />
            <span className="w-3 h-3 rounded-xs bg-violet-200 dark:bg-violet-900/70" />
            <span className="w-3 h-3 rounded-xs bg-violet-400 dark:bg-violet-700" />
            <span className="w-3 h-3 rounded-xs bg-violet-600 dark:bg-violet-500" />
            <span className="w-3 h-3 rounded-xs bg-slate-900 dark:bg-violet-300" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-flex gap-1.5" role="grid" aria-label="16-week habit consistency heatmap">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((iso) => {
                  const completed = state.habits.filter((h) => h.completedDates.includes(iso)).length;
                  return (
                    <div
                      key={iso}
                      title={`${formatReadableDate(iso)}: ${completed}/${state.habits.length} habits completed`}
                      className={`w-4 h-4 rounded-[3px] transition-transform hover:scale-110 ${heatmapCellColor(iso)} ${
                        iso === todayISO ? 'ring-2 ring-offset-1 ring-violet-600 dark:ring-offset-[var(--bg-card)]' : ''
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Habit">
        <form onSubmit={addHabit} className="space-y-4">
          <div>
            <FieldLabel htmlFor="hb-title" required>Habit name</FieldLabel>
            <Input id="hb-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Read 20 pages before sleep" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="hb-cat">Category</FieldLabel>
              <Select id="hb-cat" value={category} onChange={(e) => setCategory(e.target.value as GoalCategory)}>
                {(['Career', 'Programming', 'English', 'Education', 'Finance', 'Health', 'Personal Growth', 'Lifestyle'] as GoalCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="hb-freq">Frequency</FieldLabel>
              <Select id="hb-freq" value={frequency} onChange={(e) => setFrequency(e.target.value as Habit['frequency'])}>
                <option value="Daily">Daily</option>
                <option value="Weekdays">Weekdays</option>
                <option value="Weekly">Weekly</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="hb-target">Target days/week</FieldLabel>
              <Input id="hb-target" type="number" min={1} max={7} value={targetDays} onChange={(e) => setTargetDays(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
