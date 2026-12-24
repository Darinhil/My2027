import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ExpenseCategory, GoalCategory, Mood, Priority } from '../../types';
import { formatDateISO } from '../../utils/calculations';
import { createId } from '../../utils/helpers';
import { Button, FieldLabel, Input, Modal, SegmentedControl, Select, Textarea } from '../ui/Primitives';

type QuickTab = 'task' | 'goal' | 'expense' | 'journal';

export const QuickAddModal: React.FC<{
  open: boolean;
  initialTab?: QuickTab;
  onClose: () => void;
}> = ({ open, initialTab = 'task', onClose }) => {
  const { updateState, toast } = useApp();
  const today = useMemo(() => formatDateISO(new Date()), []);
  const [tab, setTab] = useState<QuickTab>(initialTab);

  // Sync tab when reopened with a different initial tab
  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  // Task fields
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCat, setTaskCat] = useState<GoalCategory>('Programming');
  const [taskPriority, setTaskPriority] = useState<Priority>('Medium');
  const [taskDue, setTaskDue] = useState(today);
  const [taskError, setTaskError] = useState('');

  // Goal fields
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCat, setGoalCat] = useState<GoalCategory>('Career');
  const [goalTargetDate, setGoalTargetDate] = useState('2027-06-30');
  const [goalPriority, setGoalPriority] = useState<Priority>('High');
  const [goalError, setGoalError] = useState('');

  // Finance fields
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<'expense' | 'income' | 'savings'>('expense');
  const [txCategory, setTxCategory] = useState<ExpenseCategory>('Food');
  const [txError, setTxError] = useState('');

  // Journal fields
  const [jrTitle, setJrTitle] = useState('');
  const [jrMood, setJrMood] = useState<Mood>('Good');
  const [jrContent, setJrContent] = useState('');
  const [jrError, setJrError] = useState('');

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskError('Please enter a task title.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      tasks: [
        {
          id: createId('task'),
          title: taskTitle.trim(),
          description: '',
          category: taskCat,
          priority: taskPriority,
          status: 'To Do',
          dueDate: taskDue || today,
          subtasks: [],
          createdAt: today,
        },
        ...prev.tasks,
      ],
    }));
    toast('Task added', taskTitle.trim());
    setTaskTitle('');
    setTaskError('');
    onClose();
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) {
      setGoalError('Please enter a goal title.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      goals: [
        {
          id: createId('goal'),
          title: goalTitle.trim(),
          description: '',
          category: goalCat,
          startDate: today,
          targetDate: goalTargetDate || '2027-12-31',
          priority: goalPriority,
          targetMetric: '100%',
          currentValue: 0,
          targetValue: 100,
          progress: 0,
          status: 'In Progress',
          milestones: [],
          notes: '',
          createdAt: today,
        },
        ...prev.goals,
      ],
    }));
    toast('Goal created', goalTitle.trim());
    setGoalTitle('');
    setGoalError('');
    onClose();
  };

  const handleCreateTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!txTitle.trim()) {
      setTxError('Please enter a description.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setTxError('Enter an amount greater than 0.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      transactions: [
        {
          id: createId('tx'),
          type: txType,
          title: txTitle.trim(),
          amount: Math.round(num * 100) / 100,
          category: txType === 'savings' ? 'Savings' : txType === 'income' ? 'Salary' : txCategory,
          date: today,
          notes: '',
        },
        ...prev.transactions,
      ],
    }));
    toast(
      txType === 'expense' ? 'Expense recorded' : txType === 'income' ? 'Income recorded' : 'Savings added',
      `${txTitle.trim()} · $${num.toFixed(2)}`
    );
    setTxTitle('');
    setTxAmount('');
    setTxError('');
    onClose();
  };

  const handleCreateJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jrTitle.trim() || !jrContent.trim()) {
      setJrError('Please provide both a title and reflection text.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      journal: [
        {
          id: createId('jr'),
          title: jrTitle.trim(),
          date: today,
          mood: jrMood,
          tags: ['quick-note'],
          content: jrContent.trim(),
          gratefulFor: '',
          achieved: '',
          learned: '',
          difficult: '',
          improve: '',
          createdAt: today,
        },
        ...prev.journal,
      ],
    }));
    toast('Journal entry saved', jrTitle.trim());
    setJrTitle('');
    setJrContent('');
    setJrError('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick Add" subtitle="Capture a task, goal, transaction, or reflection in seconds.">
      <div className="mb-4">
        <SegmentedControl<QuickTab>
          ariaLabel="Quick add type"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'task', label: 'Task' },
            { value: 'goal', label: 'Goal' },
            { value: 'expense', label: 'Transaction' },
            { value: 'journal', label: 'Journal' },
          ]}
        />
      </div>

      {tab === 'task' && (
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <FieldLabel htmlFor="qa-task-title" required>Task title</FieldLabel>
            <Input
              id="qa-task-title"
              autoFocus
              value={taskTitle}
              onChange={(e) => {
                setTaskTitle(e.target.value);
                setTaskError('');
              }}
              placeholder="e.g., Practice SQL joins for 45 minutes"
            />
            {taskError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{taskError}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="qa-task-cat">Category</FieldLabel>
              <Select id="qa-task-cat" value={taskCat} onChange={(e) => setTaskCat(e.target.value as GoalCategory)}>
                {(['Career', 'Programming', 'English', 'Education', 'Finance', 'Health', 'Personal Growth', 'Lifestyle'] as GoalCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qa-task-pri">Priority</FieldLabel>
              <Select id="qa-task-pri" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as Priority)}>
                {(['Low', 'Medium', 'High', 'Urgent'] as Priority[]).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qa-task-due">Due date</FieldLabel>
              <Input id="qa-task-due" type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit">Add Task</Button>
          </div>
        </form>
      )}

      {tab === 'goal' && (
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <div>
            <FieldLabel htmlFor="qa-goal-title" required>Goal title</FieldLabel>
            <Input
              id="qa-goal-title"
              autoFocus
              value={goalTitle}
              onChange={(e) => {
                setGoalTitle(e.target.value);
                setGoalError('');
              }}
              placeholder="e.g., Ship 2 open-source TypeScript tools"
            />
            {goalError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{goalError}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="qa-goal-cat">Category</FieldLabel>
              <Select id="qa-goal-cat" value={goalCat} onChange={(e) => setGoalCat(e.target.value as GoalCategory)}>
                {(['Career', 'Programming', 'English', 'Education', 'Finance', 'Health', 'Personal Growth', 'Lifestyle'] as GoalCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qa-goal-pri">Priority</FieldLabel>
              <Select id="qa-goal-pri" value={goalPriority} onChange={(e) => setGoalPriority(e.target.value as Priority)}>
                {(['Low', 'Medium', 'High', 'Urgent'] as Priority[]).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qa-goal-date">Target date</FieldLabel>
              <Input id="qa-goal-date" type="date" value={goalTargetDate} onChange={(e) => setGoalTargetDate(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit">Create Goal</Button>
          </div>
        </form>
      )}

      {tab === 'expense' && (
        <form onSubmit={handleCreateTx} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="qa-tx-title" required>Description</FieldLabel>
              <Input
                id="qa-tx-title"
                autoFocus
                value={txTitle}
                onChange={(e) => {
                  setTxTitle(e.target.value);
                  setTxError('');
                }}
                placeholder="e.g., Lunch with classmates"
              />
            </div>
            <div>
              <FieldLabel htmlFor="qa-tx-amt" required>Amount (USD)</FieldLabel>
              <Input
                id="qa-tx-amt"
                type="number"
                step="0.01"
                min="0"
                value={txAmount}
                onChange={(e) => {
                  setTxAmount(e.target.value);
                  setTxError('');
                }}
                placeholder="12.50"
              />
            </div>
          </div>
          {txError && <p className="text-xs text-rose-600 dark:text-rose-400">{txError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="qa-tx-type">Type</FieldLabel>
              <Select id="qa-tx-type" value={txType} onChange={(e) => setTxType(e.target.value as 'expense' | 'income' | 'savings')}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="savings">Savings Transfer</option>
              </Select>
            </div>
            {txType === 'expense' && (
              <div>
                <FieldLabel htmlFor="qa-tx-cat">Category</FieldLabel>
                <Select id="qa-tx-cat" value={txCategory} onChange={(e) => setTxCategory(e.target.value as ExpenseCategory)}>
                  {(['Food', 'Transportation', 'Education', 'Technology', 'Family', 'Personal', 'Shopping', 'Other'] as ExpenseCategory[]).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit">Save Transaction</Button>
          </div>
        </form>
      )}

      {tab === 'journal' && (
        <form onSubmit={handleCreateJournal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="qa-jr-title" required>Entry title</FieldLabel>
              <Input
                id="qa-jr-title"
                autoFocus
                value={jrTitle}
                onChange={(e) => {
                  setJrTitle(e.target.value);
                  setJrError('');
                }}
                placeholder="Today's highlight"
              />
            </div>
            <div>
              <FieldLabel htmlFor="qa-jr-mood">Mood</FieldLabel>
              <Select id="qa-jr-mood" value={jrMood} onChange={(e) => setJrMood(e.target.value as Mood)}>
                {(['Great', 'Good', 'Calm', 'Tired', 'Stressed', 'Challenged'] as Mood[]).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="qa-jr-body" required>Reflection</FieldLabel>
            <Textarea
              id="qa-jr-body"
              rows={4}
              value={jrContent}
              onChange={(e) => {
                setJrContent(e.target.value);
                setJrError('');
              }}
              placeholder="Write what happened today, what you learned, or what you're grateful for..."
            />
            {jrError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{jrError}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit">Save Entry</Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export const SearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
  navLabels: Array<{ id: string; label: string; group: string }>;
}> = ({ open, onClose, navLabels }) => {
  const { state, setActiveModule } = useApp();
  const [query, setQuery] = useState('');

  React.useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = navLabels
      .filter((n) => !q || n.label.toLowerCase().includes(q) || n.group.toLowerCase().includes(q))
      .slice(0, 6)
      .map((n) => ({ id: `nav_${n.id}`, title: n.label, meta: `Section · ${n.group}`, module: n.id }));

    if (!q) return pages;

    const goals = state.goals
      .filter((g) => g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q))
      .slice(0, 4)
      .map((g) => ({ id: g.id, title: g.title, meta: `Goal · ${g.category}`, module: 'goals' }));

    const tasks = state.tasks
      .filter((t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      .slice(0, 4)
      .map((t) => ({ id: t.id, title: t.title, meta: `Task · ${t.status}`, module: 'tasks' }));

    const journal = state.journal
      .filter((j) => j.title.toLowerCase().includes(q) || j.content.toLowerCase().includes(q))
      .slice(0, 3)
      .map((j) => ({ id: j.id, title: j.title, meta: `Journal · ${j.date}`, module: 'journal' }));

    const projects = state.projects
      .filter((p) => p.title.toLowerCase().includes(q) || p.techStack.join(' ').toLowerCase().includes(q))
      .slice(0, 3)
      .map((p) => ({ id: p.id, title: p.title, meta: `Project · ${p.status}`, module: 'programming' }));

    const jobs = state.jobApplications
      .filter((j) => j.company.toLowerCase().includes(q) || j.position.toLowerCase().includes(q))
      .slice(0, 3)
      .map((j) => ({ id: j.id, title: `${j.position} — ${j.company}`, meta: `Career · ${j.status}`, module: 'career' }));

    const vocab = state.vocab
      .filter((v) => v.word.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q))
      .slice(0, 3)
      .map((v) => ({ id: v.id, title: v.word, meta: `English · ${v.partOfSpeech}`, module: 'english' }));

    return [...pages, ...goals, ...tasks, ...jobs, ...projects, ...journal, ...vocab].slice(0, 14);
  }, [query, navLabels, state]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl shadow-2xl overflow-hidden animate-panel-in">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search goals, tasks, projects, journal, or jump to a section..."
            aria-label="Search workspace"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[360px] overflow-y-auto py-2">
          {results.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching records found for “{query}”.
            </p>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setActiveModule(r.module as never);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-4 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {r.title}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                  {r.meta}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
