import React, { useMemo, useState } from 'react';
import {
  Plus,
  Target,
  Pencil,
  Trash2,
  CheckCircle2,
  Circle,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Goal, GoalCategory, GoalStatus, Priority } from '../../types';
import { computeGoalProgressFromMilestones, formatDateISO } from '../../utils/calculations';
import { createId, formatReadableDate } from '../../utils/helpers';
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
  priorityTextClass,
  statusTextClass,
} from '../ui/Primitives';

const GOAL_CATEGORIES: GoalCategory[] = [
  'Career',
  'Programming',
  'English',
  'Education',
  'Finance',
  'Health',
  'Personal Growth',
  'Lifestyle',
];

export const GoalsView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);

  const [categoryFilter, setCategoryFilter] = useState<'All' | GoalCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | GoalStatus>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [newMilestoneText, setNewMilestoneText] = useState<Record<string, string>>({});

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Career');
  const [priority, setPriority] = useState<Priority>('High');
  const [status, setStatus] = useState<GoalStatus>('In Progress');
  const [startDate, setStartDate] = useState(todayISO);
  const [targetDate, setTargetDate] = useState('2027-06-30');
  const [targetMetric, setTargetMetric] = useState('');
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Career');
    setPriority('High');
    setStatus('In Progress');
    setStartDate(todayISO);
    setTargetDate('2027-06-30');
    setTargetMetric('');
    setProgress(0);
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (goal: Goal) => {
    setEditing(goal);
    setTitle(goal.title);
    setDescription(goal.description);
    setCategory(goal.category);
    setPriority(goal.priority);
    setStatus(goal.status);
    setStartDate(goal.startDate);
    setTargetDate(goal.targetDate);
    setTargetMetric(goal.targetMetric);
    setProgress(goal.progress);
    setNotes(goal.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Goal title is required.');
      return;
    }
    if (editing) {
      updateState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === editing.id
            ? {
                ...g,
                title: title.trim(),
                description: description.trim(),
                category,
                priority,
                status,
                startDate,
                targetDate,
                targetMetric: targetMetric.trim(),
                progress: status === 'Completed' ? 100 : g.milestones.length > 0 ? computeGoalProgressFromMilestones({ ...g, status }) : Number(progress),
                notes: notes.trim(),
              }
            : g
        ),
      }));
      toast('Goal updated', title.trim());
    } else {
      const next: Goal = {
        id: createId('goal'),
        title: title.trim(),
        description: description.trim(),
        category,
        startDate,
        targetDate,
        priority,
        targetMetric: targetMetric.trim() || '100%',
        currentValue: 0,
        targetValue: 100,
        progress: status === 'Completed' ? 100 : Number(progress),
        status,
        milestones: [],
        notes: notes.trim(),
        createdAt: todayISO,
      };
      updateState((prev) => ({ ...prev, goals: [next, ...prev.goals] }));
      toast('Goal created', next.title);
    }
    setModalOpen(false);
  };

  const handleDelete = (goal: Goal) => {
    confirm({
      title: 'Delete goal',
      message: `Are you sure you want to delete "${goal.title}" and all of its milestones?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goal.id) }));
        toast('Goal deleted', goal.title, 'info');
      },
    });
  };

  const toggleGoalComplete = (goal: Goal) => {
    const nextStatus: GoalStatus = goal.status === 'Completed' ? 'In Progress' : 'Completed';
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goal.id
          ? {
              ...g,
              status: nextStatus,
              progress:
                nextStatus === 'Completed'
                  ? 100
                  : computeGoalProgressFromMilestones({ ...g, status: nextStatus }),
            }
          : g
      ),
    }));
    toast(nextStatus === 'Completed' ? 'Goal completed' : 'Goal reopened', goal.title);
  };

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const pct = computeGoalProgressFromMilestones({ ...g, milestones, status: g.status === 'Completed' ? 'In Progress' : g.status });
        return {
          ...g,
          milestones,
          progress: pct,
          status: pct === 100 ? 'Completed' : g.status === 'Completed' ? 'In Progress' : g.status,
        };
      }),
    }));
  };

  const addMilestone = (goalId: string) => {
    const text = (newMilestoneText[goalId] ?? '').trim();
    if (!text) return;
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = [...g.milestones, { id: createId('ms'), title: text, completed: false }];
        return {
          ...g,
          milestones,
          progress: computeGoalProgressFromMilestones({ ...g, milestones }),
        };
      }),
    }));
    setNewMilestoneText((prev) => ({ ...prev, [goalId]: '' }));
    toast('Milestone added');
  };

  const removeMilestone = (goalId: string, milestoneId: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = g.milestones.filter((m) => m.id !== milestoneId);
        return {
          ...g,
          milestones,
          progress: milestones.length > 0 ? computeGoalProgressFromMilestones({ ...g, milestones }) : g.progress,
        };
      }),
    }));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.goals.filter((g) => {
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && g.status !== statusFilter) return false;
      if (q && !`${g.title} ${g.description} ${g.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.goals, categoryFilter, statusFilter, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Goals"
        subtitle="Track measurable 2027 goals and milestones."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4" /> New Goal
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search goals..."
            aria-label="Search goals"
            className="pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | GoalCategory)}
          aria-label="Filter by category"
          className="md:w-48"
        >
          <option value="All">All categories</option>
          {GOAL_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | GoalStatus)}
          aria-label="Filter by status"
          className="md:w-44"
        >
          <option value="All">All statuses</option>
          {(['Not Started', 'In Progress', 'Completed', 'On Hold'] as GoalStatus[]).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
      </div>

      {/* Goals Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Target className="w-5 h-5" />}
          title="No matching goals"
          description="Create your first goal or adjust filters to view your 2027 roadmap."
          actionLabel="Create Goal"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((goal) => {
            const pct = computeGoalProgressFromMilestones(goal);
            return (
              <Card key={goal.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {goal.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>{goal.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={priorityTextClass(goal.priority)}>{goal.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span className={statusTextClass(goal.status)}>{goal.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleGoalComplete(goal)}
                      aria-label={goal.status === 'Completed' ? `Reopen '${goal.title}'` : `Complete '${goal.title}'`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <CheckCircle2 className={`w-4 h-4 ${goal.status === 'Completed' ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      aria-label={`Edit '${goal.title}'`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(goal)}
                      aria-label={`Delete '${goal.title}'`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {goal.description && (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {goal.description}
                  </p>
                )}

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <MetaText items={[`Target: ${formatReadableDate(goal.targetDate)}`, goal.targetMetric]} />
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {pct}%
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    height="md"
                    tone={pct === 100 ? 'emerald' : pct >= 50 ? 'violet' : 'amber'}
                    label={`${goal.title} progress`}
                  />
                </div>

                {/* Milestones */}
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex-1 flex flex-col">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Milestones ({goal.milestones.filter((m) => m.completed).length}/{goal.milestones.length})
                  </p>
                  <div className="space-y-2 mb-3">
                    {goal.milestones.map((ms) => (
                      <div key={ms.id} className="flex items-center justify-between gap-2 group">
                        <button
                          type="button"
                          onClick={() => toggleMilestone(goal.id, ms.id)}
                          className="flex items-center gap-2 text-left text-xs min-w-0 cursor-pointer"
                        >
                          {ms.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`truncate ${
                              ms.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {ms.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMilestone(goal.id, ms.id)}
                          aria-label={`Remove milestone '${ms.title}'`}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-rose-600 cursor-pointer transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <form
                    className="flex gap-2 mt-auto"
                    onSubmit={(e) => {
                      e.preventDefault();
                      addMilestone(goal.id);
                    }}
                  >
                    <Input
                      value={newMilestoneText[goal.id] ?? ''}
                      onChange={(e) =>
                        setNewMilestoneText((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      placeholder="Add a milestone..."
                      aria-label={`Add milestone for ${goal.title}`}
                      className="min-h-[36px] text-xs"
                    />
                    <Button type="submit" variant="secondary" size="sm">
                      Add
                    </Button>
                  </form>
                </div>

                {goal.notes && (
                  <p className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    {goal.notes}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Goal' : 'Create New Goal'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="goal-title" required>Goal title</FieldLabel>
            <Input
              id="goal-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError('');
              }}
              placeholder="e.g., Reach B2 English Fluency"
            />
            {formError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{formError}</p>}
          </div>
          <div>
            <FieldLabel htmlFor="goal-desc">Description</FieldLabel>
            <Textarea
              id="goal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why does this goal matter in 2027?"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="goal-cat">Category</FieldLabel>
              <Select id="goal-cat" value={category} onChange={(e) => setCategory(e.target.value as GoalCategory)}>
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="goal-pri">Priority</FieldLabel>
              <Select id="goal-pri" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {(['Low', 'Medium', 'High', 'Urgent'] as Priority[]).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="goal-status">Status</FieldLabel>
              <Select id="goal-status" value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>
                {(['Not Started', 'In Progress', 'Completed', 'On Hold'] as GoalStatus[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="goal-start">Start date</FieldLabel>
              <Input id="goal-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="goal-target">Target date</FieldLabel>
              <Input id="goal-target" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="goal-metric">Measurable target</FieldLabel>
              <Input
                id="goal-metric"
                value={targetMetric}
                onChange={(e) => setTargetMetric(e.target.value)}
                placeholder="e.g., $3,000 saved"
              />
            </div>
          </div>
          {(!editing || editing.milestones.length === 0) && (
            <div>
              <FieldLabel htmlFor="goal-prog">Manual progress ({progress}%)</FieldLabel>
              <input
                id="goal-prog"
                type="range"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full accent-violet-600 cursor-pointer"
              />
            </div>
          )}
          <div>
            <FieldLabel htmlFor="goal-notes">Notes</FieldLabel>
            <Textarea
              id="goal-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Strategy, habits, or reminders..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">{editing ? 'Save Changes' : 'Create Goal'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
