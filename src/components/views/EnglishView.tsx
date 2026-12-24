import React, { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Languages } from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { useApp } from '../../context/AppContext';
import type { EnglishPracticeLog } from '../../types';
import { formatDateISO, getLastNDatesISO } from '../../utils/calculations';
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
  Textarea,
} from '../ui/Primitives';
import { ChartCanvas } from '../ui/ChartCanvas';

export const EnglishView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const last7 = useMemo(() => getLastNDatesISO(todayISO, 7), [todayISO]);
  const isDark = state.settings.theme === 'dark';

  const [vocabModal, setVocabModal] = useState(false);
  const [word, setWord] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [pos, setPos] = useState('Noun');

  const [logSkill, setLogSkill] = useState<EnglishPracticeLog['skill']>('Speaking');
  const [logMin, setLogMin] = useState('20');
  const [logTopic, setLogTopic] = useState('');

  const todayMinutes = useMemo(
    () =>
      state.englishPracticeLogs
        .filter((l) => l.date === todayISO)
        .reduce((sum, l) => sum + l.minutes, 0),
    [state.englishPracticeLogs, todayISO]
  );

  const weeklyMinutes = useMemo(
    () =>
      last7.map((d) =>
        state.englishPracticeLogs
          .filter((l) => l.date === d)
          .reduce((sum, l) => sum + l.minutes, 0)
      ),
    [last7, state.englishPracticeLogs]
  );

  const masteredCount = state.vocab.filter((v) => v.mastered).length;
  const dailyGoal = state.settings.englishDailyGoalMinutes || 45;
  const goalPct = Math.min(100, Math.round((todayMinutes / dailyGoal) * 100));

  const chartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'bar',
      data: {
        labels: last7.map((d) => formatShortDay(d)),
        datasets: [
          {
            label: 'Practice minutes',
            data: weeklyMinutes,
            backgroundColor: isDark ? '#8b5cf6' : '#6d28d9',
            borderRadius: 6,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor, font: { size: 11 } } },
          y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } },
        },
      },
    };
  }, [isDark, last7, weeklyMinutes]);

  const addVocab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !meaning.trim()) return;
    updateState((prev) => ({
      ...prev,
      vocab: [
        {
          id: createId('voc'),
          word: word.trim(),
          meaning: meaning.trim(),
          exampleSentence: example.trim(),
          partOfSpeech: pos,
          dateAdded: todayISO,
          mastered: false,
        },
        ...prev.vocab,
      ],
    }));
    setWord('');
    setMeaning('');
    setExample('');
    setVocabModal(false);
    toast('Vocabulary word added');
  };

  const addPractice = (e: React.FormEvent) => {
    e.preventDefault();
    const min = Number(logMin);
    if (!logTopic.trim() || !Number.isFinite(min) || min <= 0) return;
    updateState((prev) => ({
      ...prev,
      englishPracticeLogs: [
        {
          id: createId('ep'),
          date: todayISO,
          skill: logSkill,
          minutes: Math.round(min),
          topic: logTopic.trim(),
          completed: true,
        },
        ...prev.englishPracticeLogs,
      ],
    }));
    setLogTopic('');
    toast('Practice logged', `${logSkill} · ${min} min`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="English Learning"
        subtitle="Build speaking fluency, vocabulary, and daily study habits."
        actions={
          <Button variant="primary" onClick={() => setVocabModal(true)}>
            <Plus className="w-4 h-4" /> Add Word
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Today’s Study Time</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {todayMinutes}m
          </p>
          <div className="mt-2">
            <ProgressBar value={goalPct} tone={goalPct >= 100 ? 'emerald' : 'violet'} />
            <p className="mt-1 text-xs text-slate-500">Goal: {dailyGoal} min/day</p>
          </div>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Vocabulary Words</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {state.vocab.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{masteredCount} mastered</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Weekly Total</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {weeklyMinutes.reduce((a, b) => a + b, 0)}m
          </p>
          <p className="mt-1 text-xs text-slate-500">Past 7 days</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500 dark:text-slate-400">Completed Lessons</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {state.englishPracticeLogs.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across 5 skill areas</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Daily Practice Checklist
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.englishChecklist.map((item) => {
                const done = item.completedDates.includes(todayISO);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        englishChecklist: prev.englishChecklist.map((c) => {
                          if (c.id !== item.id) return c;
                          return {
                            ...c,
                            completedDates: done
                              ? c.completedDates.filter((d) => d !== todayISO)
                              : [...c.completedDates, todayISO],
                          };
                        }),
                      }))
                    }
                    className="w-full py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {done ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                      )}
                      <span className={`text-sm truncate ${done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {item.label}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-slate-400 shrink-0">{item.targetMinutes}m</span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Log Practice Session
            </h2>
            <form onSubmit={addPractice} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="ep-skill">Skill</FieldLabel>
                  <Select id="ep-skill" value={logSkill} onChange={(e) => setLogSkill(e.target.value as EnglishPracticeLog['skill'])}>
                    {(['Speaking', 'Listening', 'Reading', 'Writing', 'Grammar'] as EnglishPracticeLog['skill'][]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="ep-min">Minutes</FieldLabel>
                  <Input id="ep-min" type="number" min={1} value={logMin} onChange={(e) => setLogMin(e.target.value)} />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="ep-topic" required>Topic / activity</FieldLabel>
                <Input id="ep-topic" value={logTopic} onChange={(e) => setLogTopic(e.target.value)} placeholder="e.g., Shadowing interview answers" />
              </div>
              <Button variant="primary" type="submit" className="w-full">Save Practice</Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Weekly Practice Trend
            </h2>
            <ChartCanvas config={chartConfig} heightClass="h-48" ariaLabel="Weekly English practice minutes bar chart" />
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Vocabulary Notebook
              </h2>
              <Button variant="secondary" size="sm" onClick={() => setVocabModal(true)}>
                <Plus className="w-3.5 h-3.5" /> New Word
              </Button>
            </div>
            {state.vocab.length === 0 ? (
              <EmptyState
                compact
                icon={<Languages className="w-5 h-5" />}
                title="No vocabulary words yet"
                description="Save new English words with definitions and example sentences."
                actionLabel="Add Word"
                onAction={() => setVocabModal(true)}
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {state.vocab.map((v) => (
                  <div key={v.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              vocab: prev.vocab.map((x) =>
                                x.id === v.id ? { ...x, mastered: !x.mastered } : x
                              ),
                            }))
                          }
                          aria-label={`Mark '${v.word}' as ${v.mastered ? 'learning' : 'mastered'}`}
                          className="cursor-pointer"
                        >
                          {v.mastered ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{v.word}</span>
                        <MetaText items={[v.partOfSpeech, v.mastered ? 'Mastered' : 'Learning']} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 pl-6">{v.meaning}</p>
                      {v.exampleSentence && (
                        <p className="text-xs italic text-slate-500 dark:text-slate-400 mt-1 pl-6">
                          “{v.exampleSentence}”
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        confirm({
                          title: 'Delete vocabulary word',
                          message: `Remove "${v.word}" from your notebook?`,
                          confirmLabel: 'Delete',
                          destructive: true,
                          onConfirm: () => {
                            updateState((prev) => ({ ...prev, vocab: prev.vocab.filter((x) => x.id !== v.id) }));
                            toast('Word removed', v.word, 'info');
                          },
                        })
                      }
                      aria-label={`Delete word '${v.word}'`}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Recent Practice Logs
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.englishPracticeLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{log.topic}</span>
                    <MetaText items={[log.skill, formatReadableDate(log.date)]} />
                  </div>
                  <span className="font-mono tabular-nums text-violet-700 dark:text-violet-400 shrink-0">
                    {log.minutes} min
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={vocabModal} onClose={() => setVocabModal(false)} title="Add Vocabulary Word">
        <form onSubmit={addVocab} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="voc-word" required>Word</FieldLabel>
              <Input id="voc-word" value={word} onChange={(e) => setWord(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="voc-pos">Part of speech</FieldLabel>
              <Select id="voc-pos" value={pos} onChange={(e) => setPos(e.target.value)}>
                <option value="Noun">Noun</option>
                <option value="Verb">Verb</option>
                <option value="Adjective">Adjective</option>
                <option value="Adverb">Adverb</option>
                <option value="Phrase">Phrase</option>
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="voc-mean" required>Meaning</FieldLabel>
            <Input id="voc-mean" value={meaning} onChange={(e) => setMeaning(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="voc-ex">Example sentence</FieldLabel>
            <Textarea id="voc-ex" rows={2} value={example} onChange={(e) => setExample(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setVocabModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Word</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
