import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Download,
  CheckSquare,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { GoalCategory, Priority, Task, TaskStatus } from '../../types';
import { buildTasksCsv, formatDateISO } from '../../utils/calculations';
import { createId, downloadTextFile, formatReadableDate } from '../../utils/helpers';
import {
  Button,
  Card,
  EmptyState,
  FieldLabel,
  Input,
  MetaText,
  Modal,
  PageHeader,
  SegmentedControl,
  Select,
  Textarea,
  priorityTextClass,
  statusTextClass,
} from '../ui/Primitives';

const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Completed', 'Cancelled'];
const CATEGORIES: GoalCategory[] = [
  'Career',
  'Programming',
  'English',
  'Education',
  'Finance',
  'Health',
  'Personal Growth',
  'Lifestyle',
];

export const TasksView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);

  const [view, setView] = useState<'list' | 'kanban' | 'calendar'>('list');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | GoalCategory>('All');
  const [priFilter, setPriFilter] = useState<'All' | Priority>('All');
  const [statFilter, setStatFilter] = useState<'All' | TaskStatus>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Programming');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('To Do');
  const [dueDate, setDueDate] = useState(todayISO);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState<Array<{ id: string; title: string; completed: boolean }>>([]);
  const [formErr, setFormErr] = useState('');

  const openCreate = (presetStatus: TaskStatus = 'To Do') => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Programming');
    setPriority('Medium');
    setStatus(presetStatus);
    setDueDate(todayISO);
    setSubtasks([]);
    setSubtaskDraft('');
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description);
    setCategory(t.category);
    setPriority(t.priority);
    setStatus(t.status);
    setDueDate(t.dueDate);
    setSubtasks(t.subtasks);
    setSubtaskDraft('');
    setFormErr('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormErr('Task title is required.');
      return;
    }
    if (editing) {
      updateState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === editing.id
            ? {
                ...t,
                title: title.trim(),
                description: description.trim(),
                category,
                priority,
                status,
                dueDate,
                subtasks,
                completedAt: status === 'Completed' ? t.completedAt ?? todayISO : undefined,
              }
            : t
        ),
      }));
      toast('Task updated', title.trim());
    } else {
      updateState((prev) => ({
        ...prev,
        tasks: [
          {
            id: createId('task'),
            title: title.trim(),
            description: description.trim(),
            category,
            priority,
            status,
            dueDate,
            subtasks,
            createdAt: todayISO,
            completedAt: status === 'Completed' ? todayISO : undefined,
          },
          ...prev.tasks,
        ],
      }));
      toast('Task created', title.trim());
    }
    setModalOpen(false);
  };

  const setTaskStatus = (taskId: string, nextStatus: TaskStatus) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'Completed' ? todayISO : undefined,
            }
          : t
      ),
    }));
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, completed: !s.completed } : s)),
            }
          : t
      ),
    }));
  };

  const deleteTask = (t: Task) => {
    confirm({
      title: 'Delete task',
      message: `Are you sure you want to delete "${t.title}"?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({ ...prev, tasks: prev.tasks.filter((x) => x.id !== t.id) }));
        toast('Task deleted', t.title, 'info');
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tasks.filter((t) => {
      if (catFilter !== 'All' && t.category !== catFilter) return false;
      if (priFilter !== 'All' && t.priority !== priFilter) return false;
      if (statFilter !== 'All' && t.status !== statFilter) return false;
      if (q && !`${t.title} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.tasks, catFilter, priFilter, statFilter, search]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of filtered) {
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        subtitle="Manage tasks in List, Kanban, or Calendar views."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                downloadTextFile('my2027-tasks.csv', buildTasksCsv(state.tasks), 'text/csv;charset=utf-8');
                toast('Tasks exported', 'Downloaded my2027-tasks.csv');
              }}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button variant="primary" size="sm" onClick={() => openCreate('To Do')}>
              <Plus className="w-4 h-4" /> New Task
            </Button>
          </>
        }
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="pl-9"
            />
          </div>
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value as 'All' | GoalCategory)} aria-label="Filter category" className="w-36">
            <option value="All">Category: All</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select value={priFilter} onChange={(e) => setPriFilter(e.target.value as 'All' | Priority)} aria-label="Filter priority" className="w-32">
            <option value="All">Priority: All</option>
            {(['Low', 'Medium', 'High', 'Urgent'] as Priority[]).map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
          <Select value={statFilter} onChange={(e) => setStatFilter(e.target.value as 'All' | TaskStatus)} aria-label="Filter status" className="w-36">
            <option value="All">Status: All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>

        <SegmentedControl
          ariaLabel="Task view mode"
          value={view}
          onChange={setView}
          options={[
            { value: 'list', label: 'List' },
            { value: 'kanban', label: 'Kanban' },
            { value: 'calendar', label: 'Calendar' },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-5 h-5" />}
          title="No tasks found"
          description="Create a task or clear your filters to see everything on your plate."
          actionLabel="Add Task"
          onAction={() => openCreate('To Do')}
        />
      ) : view === 'list' ? (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((t) => {
              const done = t.status === 'Completed';
              return (
                <div key={t.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-start gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <button
                    type="button"
                    onClick={() => setTaskStatus(t.id, done ? 'To Do' : 'Completed')}
                    aria-label={done ? `Reopen '${t.title}'` : `Complete '${t.title}'`}
                    className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0 self-start"
                  >
                    {done ? (
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-4.5 h-4.5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                      {t.title}
                    </p>
                    {t.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      <span>{t.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={priorityTextClass(t.priority)}>{t.priority}</span>
                      <span aria-hidden="true">·</span>
                      <span className={statusTextClass(t.status)}>{t.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Due {formatReadableDate(t.dueDate)}</span>
                    </div>
                    {t.subtasks.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
                        {t.subtasks.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => toggleSubtask(t.id, st.id)}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            {st.completed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span className={st.completed ? 'line-through text-slate-400' : ''}>{st.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-start">
                    <Select
                      value={t.status}
                      onChange={(e) => setTaskStatus(t.id, e.target.value as TaskStatus)}
                      aria-label={`Change status for '${t.title}'`}
                      className="w-32 min-h-[34px] text-xs py-1"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      aria-label={`Edit '${t.title}'`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(t)}
                      aria-label={`Delete '${t.title}'`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {STATUSES.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col);
            return (
              <div
                key={col}
                className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-3"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('text/plain');
                  if (id) setTaskStatus(id, col);
                }}
              >
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {col} <span className="font-mono text-slate-400 ml-1">{colTasks.length}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => openCreate(col)}
                    aria-label={`Add task to ${col}`}
                    className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                      className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-2 cursor-grab active:cursor-grabbing shadow-[0_1px_2px_rgba(15,23,42,0.02)] dark:shadow-none"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {t.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={`Edit '${t.title}'`}
                          className="text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 shrink-0 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{t.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={priorityTextClass(t.priority)}>{t.priority}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{t.dueDate.slice(5)}</span>
                      </div>
                      <Select
                        value={t.status}
                        onChange={(e) => setTaskStatus(t.id, e.target.value as TaskStatus)}
                        aria-label={`Move '${t.title}'`}
                        className="min-h-[34px] text-xs py-1"
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </Select>
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-6">Drop tasks here</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateIso, tasks]) => (
            <Card key={dateIso}>
              <h3 className="text-sm font-semibold font-mono text-slate-900 dark:text-slate-100 mb-3">
                {formatReadableDate(dateIso)}
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {tasks.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setTaskStatus(t.id, t.status === 'Completed' ? 'To Do' : 'Completed')}
                        aria-label={`Toggle '${t.title}'`}
                        className="cursor-pointer shrink-0"
                      >
                        {t.status === 'Completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <span className={`text-sm truncate ${t.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {t.title}
                      </span>
                    </div>
                    <MetaText items={[t.category, t.priority, t.status]} className="shrink-0" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'New Task'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="t-title" required>Task title</FieldLabel>
            <Input
              id="t-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormErr('');
              }}
              placeholder="e.g., Ship portfolio contact form validation"
            />
            {formErr && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{formErr}</p>}
          </div>
          <div>
            <FieldLabel htmlFor="t-desc">Description</FieldLabel>
            <Textarea id="t-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="t-cat">Category</FieldLabel>
              <Select id="t-cat" value={category} onChange={(e) => setCategory(e.target.value as GoalCategory)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="t-pri">Priority</FieldLabel>
              <Select id="t-pri" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {(['Low', 'Medium', 'High', 'Urgent'] as Priority[]).map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="t-stat">Status</FieldLabel>
              <Select id="t-stat" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="t-due">Due date</FieldLabel>
              <Input id="t-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>

          <div>
            <FieldLabel>Subtasks</FieldLabel>
            <div className="space-y-1.5 mb-2">
              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center justify-between text-xs gap-2 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg">
                  <span>{st.title}</span>
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                placeholder="Add subtask step..."
                className="text-xs min-h-[36px]"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!subtaskDraft.trim()) return;
                  setSubtasks((prev) => [...prev, { id: createId('st'), title: subtaskDraft.trim(), completed: false }]);
                  setSubtaskDraft('');
                }}
              >
                Add
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">{editing ? 'Save Changes' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
