import React, { useMemo, useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { useApp } from '../../context/AppContext';
import type { HealthLog } from '../../types';
import { computeWeeklyHealthAverage, formatDateISO, getLastNDatesISO } from '../../utils/calculations';
import { formatShortDay } from '../../utils/helpers';
import { Button, Card, FieldLabel, Input, PageHeader, ProgressBar, Textarea } from '../ui/Primitives';
import { ChartCanvas } from '../ui/ChartCanvas';

export const HealthView: React.FC = () => {
  const { state, updateState, toast } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const last7 = useMemo(() => getLastNDatesISO(todayISO, 7), [todayISO]);
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const isDark = state.settings.theme === 'dark';

  const targets = state.healthTargets;
  const log: HealthLog = state.healthLogs[selectedDate] ?? {
    date: selectedDate,
    waterLiters: 0,
    sleepHours: 0,
    sleepQuality: 3,
    exerciseMinutes: 0,
    workoutType: '',
    steps: 0,
    notes: '',
  };

  const weekly = useMemo(() => computeWeeklyHealthAverage(state.healthLogs, last7), [state.healthLogs, last7]);

  const updateLog = (patch: Partial<HealthLog>) => {
    updateState((prev) => ({
      ...prev,
      healthLogs: {
        ...prev.healthLogs,
        [selectedDate]: { ...log, ...patch, date: selectedDate },
      },
    }));
  };

  const chartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'bar',
      data: {
        labels: last7.map((d) => formatShortDay(d)),
        datasets: [
          {
            label: 'Exercise (min)',
            data: last7.map((d) => state.healthLogs[d]?.exerciseMinutes ?? 0),
            backgroundColor: isDark ? '#34d399' : '#059669',
            borderRadius: 6,
          },
          {
            label: 'Sleep (hrs × 10)',
            data: last7.map((d) => Math.round((state.healthLogs[d]?.sleepHours ?? 0) * 10)),
            backgroundColor: isDark ? '#8b5cf6' : '#6d28d9',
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
  }, [isDark, last7, state.healthLogs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Health & Fitness"
        subtitle="Track hydration, sleep, workouts, and daily steps."
        actions={
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Select health date"
            className="w-40 min-h-[36px] text-xs font-mono"
          />
        }
      />

      {/* Daily Trackers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-slate-500">Water Intake</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {log.waterLiters.toFixed(1)}L
          </p>
          <div className="mt-2">
            <ProgressBar value={(log.waterLiters / Math.max(0.5, targets.waterLiters)) * 100} tone="violet" />
            <p className="mt-1 text-xs text-slate-500">Target {targets.waterLiters}L</p>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => updateLog({ waterLiters: Math.max(0, Math.round((log.waterLiters - 0.25) * 100) / 100) })}>
              <Minus className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" variant="primary" onClick={() => updateLog({ waterLiters: Math.round((log.waterLiters + 0.25) * 100) / 100 })}>
              <Plus className="w-3.5 h-3.5" /> 250ml
            </Button>
          </div>
        </Card>

        <Card>
          <p className="text-xs text-slate-500">Sleep</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {log.sleepHours.toFixed(1)}h
          </p>
          <div className="mt-2">
            <ProgressBar value={(log.sleepHours / Math.max(1, targets.sleepHours)) * 100} tone="emerald" />
            <p className="mt-1 text-xs text-slate-500">Target {targets.sleepHours}h · Quality {log.sleepQuality}/5</p>
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              type="number"
              step="0.1"
              min="0"
              max="16"
              value={log.sleepHours}
              aria-label="Sleep hours"
              onChange={(e) => updateLog({ sleepHours: Math.max(0, Number(e.target.value) || 0) })}
              className="min-h-[34px] text-xs font-mono"
            />
          </div>
        </Card>

        <Card>
          <p className="text-xs text-slate-500">Exercise</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {log.exerciseMinutes}m
          </p>
          <div className="mt-2">
            <ProgressBar value={(log.exerciseMinutes / Math.max(1, targets.exerciseMinutes)) * 100} tone="emerald" />
            <p className="mt-1 text-xs text-slate-500">Target {targets.exerciseMinutes} min</p>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => updateLog({ exerciseMinutes: Math.max(0, log.exerciseMinutes - 10) })}>
              -10m
            </Button>
            <Button size="sm" variant="primary" onClick={() => updateLog({ exerciseMinutes: log.exerciseMinutes + 15 })}>
              +15m
            </Button>
          </div>
        </Card>

        <Card>
          <p className="text-xs text-slate-500">Daily Steps</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {log.steps.toLocaleString()}
          </p>
          <div className="mt-2">
            <ProgressBar value={(log.steps / Math.max(1, targets.steps)) * 100} tone="amber" />
            <p className="mt-1 text-xs text-slate-500">Target {targets.steps.toLocaleString()}</p>
          </div>
          <div className="mt-3">
            <Input
              type="number"
              step="250"
              min="0"
              value={log.steps}
              aria-label="Daily steps"
              onChange={(e) => updateLog({ steps: Math.max(0, Number(e.target.value) || 0) })}
              className="min-h-[34px] text-xs font-mono"
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Weekly Activity Summary</h2>
                <p className="text-xs text-slate-500">
                  Avg {weekly.avgWater}L water · Avg {weekly.avgSleep}h sleep · {weekly.totalExercise}m total exercise
                </p>
              </div>
            </div>
            <ChartCanvas config={chartConfig} heightClass="h-60" ariaLabel="Weekly exercise and sleep chart" />
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Weekly Workout Schedule</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.workoutSchedule.map((wk) => (
                <div key={wk.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {wk.day} · {wk.focus}
                    </p>
                    <p className="text-slate-500 mt-0.5">{wk.exercises}</p>
                  </div>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {wk.durationMinutes} min
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Workout & Wellness Notes</h2>
            <div className="space-y-3">
              <div>
                <FieldLabel htmlFor="hl-type">Workout type</FieldLabel>
                <Input id="hl-type" value={log.workoutType} onChange={(e) => updateLog({ workoutType: e.target.value })} placeholder="e.g., 5K run, Strength training" />
              </div>
              <div>
                <FieldLabel htmlFor="hl-qual">Sleep quality (1–5)</FieldLabel>
                <input
                  id="hl-qual"
                  type="range"
                  min={1}
                  max={5}
                  value={log.sleepQuality}
                  onChange={(e) => updateLog({ sleepQuality: Number(e.target.value) as HealthLog['sleepQuality'] })}
                  className="w-full accent-violet-600"
                />
              </div>
              <div>
                <FieldLabel htmlFor="hl-notes">How did you feel today?</FieldLabel>
                <Textarea id="hl-notes" rows={3} value={log.notes} onChange={(e) => updateLog({ notes: e.target.value })} />
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Custom Daily Targets</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="tg-water">Water (L)</FieldLabel>
                <Input
                  id="tg-water"
                  type="number"
                  step="0.1"
                  value={targets.waterLiters}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      healthTargets: { ...prev.healthTargets, waterLiters: Math.max(0.5, Number(e.target.value) || 2.5) },
                    }))
                  }
                />
              </div>
              <div>
                <FieldLabel htmlFor="tg-sleep">Sleep (hrs)</FieldLabel>
                <Input
                  id="tg-sleep"
                  type="number"
                  step="0.5"
                  value={targets.sleepHours}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      healthTargets: { ...prev.healthTargets, sleepHours: Math.max(4, Number(e.target.value) || 7.5) },
                    }))
                  }
                />
              </div>
              <div>
                <FieldLabel htmlFor="tg-ex">Exercise (min)</FieldLabel>
                <Input
                  id="tg-ex"
                  type="number"
                  step="5"
                  value={targets.exerciseMinutes}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      healthTargets: { ...prev.healthTargets, exerciseMinutes: Math.max(10, Number(e.target.value) || 30) },
                    }))
                  }
                />
              </div>
              <div>
                <FieldLabel htmlFor="tg-steps">Daily steps</FieldLabel>
                <Input
                  id="tg-steps"
                  type="number"
                  step="500"
                  value={targets.steps}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      healthTargets: { ...prev.healthTargets, steps: Math.max(1000, Number(e.target.value) || 8000) },
                    }))
                  }
                />
              </div>
            </div>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => toast('Targets saved', 'Your daily wellness targets are updated.')}>
              Save Targets
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
