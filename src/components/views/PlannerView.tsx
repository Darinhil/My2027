import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowRightCircle,
  Trash2,
  CalendarCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DailyReview, Priority } from '../../types';
import { addDaysISO, formatDateISO } from '../../utils/calculations';
import { createId, formatReadableDate } from '../../utils/helpers';
import {
  Button,
  Card,
  EmptyState,
  FieldLabel,
  Input,
  MetaText,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
  priorityTextClass,
} from '../ui/Primitives';

export const PlannerView: React.FC = () => {
  const { state, updateState, toast } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // Add task form
  const [taskTitle, setTaskTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [taskErr, setTaskErr] = useState('');

  // Add routine form
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('07:00');

  const review: DailyReview = state.dailyReviews[selectedDate] ?? {
    date: selectedDate,
    topPriorities: ['', '', ''],
    accomplished: '',
    learned: '',
    problems: '',
    improveTomorrow: '',
    dailyNotes: '',
    productivityScore: 7,
  };

  const dayTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => t.dueDate === selectedDate && t.status !== 'Cancelled')
        .sort((a, b) => (a.startTime ?? '23:59').localeCompare(b.startTime ?? '23:59')),
    [state.tasks, selectedDate]
  );

  const completedCount = dayTasks.filter((t) => t.status === 'Completed').length;
  const pct = dayTasks.length === 0 ? 0 : Math.round((completedCount / dayTasks.length) * 100);

  const updateReview = (patch: Partial<DailyReview>) => {
    updateState((prev) => ({
      ...prev,
      dailyReviews: {
        ...prev.dailyReviews,
        [selectedDate]: {
          ...review,
          ...patch,
          date: selectedDate,
        },
      },
    }));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskErr('Enter a task title.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      tasks: [
        {
          id: createId('task'),
          title: taskTitle.trim(),
          description: '',
          category: 'Personal Growth',
          priority,
          status: 'To Do',
          dueDate: selectedDate,
          startTime,
          endTime,
          subtasks: [],
          createdAt: todayISO,
        },
        ...prev.tasks,
      ],
    }));
    setTaskTitle('');
    setTaskErr('');
    toast('Planned task added');
  };

  const moveToTomorrow = (taskId: string) => {
    const nextDate = addDaysISO(selectedDate, 1);
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, dueDate: nextDate } : t)),
    }));
    toast('Moved to next day', formatReadableDate(nextDate), 'info');
  };

  const toggleTask = (taskId: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const done = t.status !== 'Completed';
        return {
          ...t,
          status: done ? 'Completed' : 'To Do',
          completedAt: done ? selectedDate : undefined,
        };
      }),
    }));
  };

  const toggleRoutine = (routineId: string) => {
    updateState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => {
        if (r.id !== routineId) return r;
        const exists = r.completedDates.includes(selectedDate);
        return {
          ...r,
          completedDates: exists
            ? r.completedDates.filter((d) => d !== selectedDate)
            : [...r.completedDates, selectedDate],
        };
      }),
    }));
  };

  const addRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      routines: [
        ...prev.routines,
        { id: createId('rt'), title: routineTitle.trim(), time: routineTime, completedDates: [] },
      ],
    }));
    setRoutineTitle('');
    toast('Routine added');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Planner"
        subtitle="Plan time blocks, top priorities, and daily review."
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Previous day"
              onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              aria-label="Select planner date"
              className="w-40 min-h-[34px] text-xs font-mono"
            />
            <Button
              variant="secondary"
              size="sm"
              aria-label="Next day"
              onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            {selectedDate !== todayISO && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedDate(todayISO)}>
                Today
              </Button>
            )}
          </div>
        }
      />

      {/* Productivity Summary */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatReadableDate(selectedDate)} · Daily Execution
            </h2>
            <MetaText items={[`${completedCount} of ${dayTasks.length} tasks done`, `Productivity rating: ${review.productivityScore}/10`]} />
          </div>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {pct}%
          </span>
        </div>
        <ProgressBar value={pct} height="md" tone={pct >= 80 ? 'emerald' : 'violet'} label="Daily task completion" />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Top 3 Priorities + Time-Blocked Tasks */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Top 3 Priorities
            </h2>
            <div className="space-y-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <Input
                    value={review.topPriorities[idx]}
                    onChange={(e) => {
                      const next = [...review.topPriorities] as [string, string, string];
                      next[idx] = e.target.value;
                      updateReview({ topPriorities: next });
                    }}
                    placeholder={`Priority ${idx + 1} for today...`}
                    aria-label={`Priority ${idx + 1}`}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Scheduled Tasks
            </h2>
            <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-5">
              <div className="sm:col-span-5">
                <Input
                  value={taskTitle}
                  onChange={(e) => {
                    setTaskTitle(e.target.value);
                    setTaskErr('');
                  }}
                  placeholder="Add a task for this day..."
                  aria-label="New scheduled task title"
                />
              </div>
              <div className="sm:col-span-2">
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} aria-label="Start time" />
              </div>
              <div className="sm:col-span-2">
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} aria-label="End time" />
              </div>
              <div className="sm:col-span-2">
                <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} aria-label="Priority">
                  {(['Low', 'Medium', 'High', 'Urgent'] as Priority[]).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-1">
                <Button variant="primary" type="submit" className="w-full px-0" aria-label="Add task">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {taskErr && <p className="sm:col-span-12 text-xs text-rose-600 dark:text-rose-400">{taskErr}</p>}
            </form>

            {dayTasks.length === 0 ? (
              <EmptyState
                compact
                icon={<CalendarCheck className="w-5 h-5" />}
                title="No tasks scheduled"
                description={`Add a time-blocked task above for ${formatReadableDate(selectedDate)}.`}
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {dayTasks.map((t) => {
                  const done = t.status === 'Completed';
                  return (
                    <div key={t.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        onClick={() => toggleTask(t.id)}
                        aria-label={done ? `Mark '${t.title}' incomplete` : `Mark '${t.title}' complete`}
                        className="cursor-pointer shrink-0 text-slate-400 hover:text-emerald-600"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-4.5 h-4.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {t.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className="font-mono tabular-nums">
                            {t.startTime || '--:--'} – {t.endTime || '--:--'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={priorityTextClass(t.priority)}>{t.priority}</span>
                        </div>
                      </div>
                      {!done && (
                        <button
                          type="button"
                          onClick={() => moveToTomorrow(t.id)}
                          title="Move unfinished task to tomorrow"
                          aria-label={`Move '${t.title}' to next day`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                        >
                          <ArrowRightCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Daily Routines + Daily Review */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Daily Routines
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 mb-4">
              {state.routines.map((rt) => {
                const checked = rt.completedDates.includes(selectedDate);
                return (
                  <div key={rt.id} className="flex items-center justify-between gap-2 py-2.5 group">
                    <button
                      type="button"
                      onClick={() => toggleRoutine(rt.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      {checked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${checked ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                          {rt.title}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-400">{rt.time}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          routines: prev.routines.filter((x) => x.id !== rt.id),
                        }))
                      }
                      aria-label={`Delete routine '${rt.title}'`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
            <form onSubmit={addRoutine} className="flex gap-2">
              <Input
                value={routineTitle}
                onChange={(e) => setRoutineTitle(e.target.value)}
                placeholder="New routine step..."
                aria-label="New routine title"
                className="text-xs min-h-[36px]"
              />
              <Input
                type="time"
                value={routineTime}
                onChange={(e) => setRoutineTime(e.target.value)}
                aria-label="Routine time"
                className="w-24 text-xs min-h-[36px]"
              />
              <Button type="submit" variant="secondary" size="sm">Add</Button>
            </form>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Daily Review</h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                Score: {review.productivityScore}/10
              </span>
            </div>
            <div className="space-y-3">
              <div>
                <FieldLabel htmlFor="rev-score">Daily productivity rating</FieldLabel>
                <input
                  id="rev-score"
                  type="range"
                  min={1}
                  max={10}
                  value={review.productivityScore}
                  onChange={(e) => updateReview({ productivityScore: Number(e.target.value) })}
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>
              <div>
                <FieldLabel htmlFor="rev-acc">What did I accomplish today?</FieldLabel>
                <Textarea
                  id="rev-acc"
                  rows={2}
                  value={review.accomplished}
                  onChange={(e) => updateReview({ accomplished: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="rev-learn">What did I learn today?</FieldLabel>
                <Textarea
                  id="rev-learn"
                  rows={2}
                  value={review.learned}
                  onChange={(e) => updateReview({ learned: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="rev-prob">What problems did I face?</FieldLabel>
                <Textarea
                  id="rev-prob"
                  rows={2}
                  value={review.problems}
                  onChange={(e) => updateReview({ problems: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="rev-imp">What can I improve tomorrow?</FieldLabel>
                <Textarea
                  id="rev-imp"
                  rows={2}
                  value={review.improveTomorrow}
                  onChange={(e) => updateReview({ improveTomorrow: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="rev-notes">Notes</FieldLabel>
                <Textarea
                  id="rev-notes"
                  rows={2}
                  value={review.dailyNotes}
                  onChange={(e) => updateReview({ dailyNotes: e.target.value })}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
