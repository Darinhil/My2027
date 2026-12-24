import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Bell, CalendarDays } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CalendarEvent, EventCategory } from '../../types';
import { addDaysISO, formatDateISO, parseDateISO } from '../../utils/calculations';
import {
  createId,
  formatMonthYear,
  formatReadableDate,
  formatShortDay,
  getMonthDaysMatrix,
} from '../../utils/helpers';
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
} from '../ui/Primitives';

const EVENT_COLORS: Record<EventCategory, string> = {
  Personal: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  Career: 'bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
  Education: 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  Health: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  Finance: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  Deadline: 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
};

export const CalendarView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const [view, setView] = useState<'monthly' | 'weekly' | 'daily'>('monthly');
  const [cursorISO, setCursorISO] = useState(todayISO);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayISO);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [category, setCategory] = useState<EventCategory>('Personal');
  const [reminderMinutes, setReminderMinutes] = useState(30);
  const [formErr, setFormErr] = useState('');

  const cursorDate = parseDateISO(cursorISO);
  const year = cursorDate.getFullYear();
  const monthIndex = cursorDate.getMonth();

  const monthMatrix = useMemo(() => getMonthDaysMatrix(year, monthIndex), [year, monthIndex]);

  const weekDates = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(start);
      dt.setDate(start.getDate() + i);
      return formatDateISO(dt);
    });
  }, [cursorISO]);

  const openCreate = (presetDate = cursorISO) => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDate(presetDate);
    setStartTime('10:00');
    setEndTime('11:00');
    setCategory('Personal');
    setReminderMinutes(30);
    setFormErr('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setCategory(ev.category);
    setReminderMinutes(ev.reminderMinutes);
    setFormErr('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormErr('Event title is required.');
      return;
    }
    if (editing) {
      updateState((prev) => ({
        ...prev,
        events: prev.events.map((x) =>
          x.id === editing.id
            ? { ...x, title: title.trim(), description: description.trim(), date, startTime, endTime, category, reminderMinutes }
            : x
        ),
      }));
      toast('Event updated', title.trim());
    } else {
      updateState((prev) => ({
        ...prev,
        events: [
          ...prev.events,
          { id: createId('ev'), title: title.trim(), description: description.trim(), date, startTime, endTime, category, reminderMinutes },
        ],
      }));
      toast('Event added', title.trim());
    }
    setModalOpen(false);
  };

  const handleDelete = (ev: CalendarEvent) => {
    confirm({
      title: 'Delete event',
      message: `Delete "${ev.title}" from your calendar?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({ ...prev, events: prev.events.filter((x) => x.id !== ev.id) }));
        toast('Event removed', ev.title, 'info');
      },
    });
  };

  const stepPeriod = (dir: -1 | 1) => {
    if (view === 'monthly') {
      const next = new Date(year, monthIndex + dir, 1);
      setCursorISO(formatDateISO(next));
    } else if (view === 'weekly') {
      setCursorISO(addDaysISO(cursorISO, dir * 7));
    } else {
      setCursorISO(addDaysISO(cursorISO, dir));
    }
  };

  const itemsForDate = (iso: string) => {
    const events = state.events
      .filter((e) => e.date === iso)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const deadlines = state.tasks.filter((t) => t.dueDate === iso && t.status !== 'Cancelled');
    return { events, deadlines };
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        subtitle="View events, reminders, and deadlines across your schedule."
        actions={
          <Button variant="primary" onClick={() => openCreate(cursorISO)}>
            <Plus className="w-4 h-4" /> Add Event
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => stepPeriod(-1)} aria-label="Previous period">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 min-w-[160px] text-center">
            {view === 'monthly'
              ? formatMonthYear(year, monthIndex)
              : view === 'weekly'
              ? `${formatReadableDate(weekDates[0])} – ${formatReadableDate(weekDates[6])}`
              : formatReadableDate(cursorISO)}
          </h2>
          <Button variant="secondary" size="sm" onClick={() => stepPeriod(1)} aria-label="Next period">
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCursorISO(todayISO)}>
            Today
          </Button>
        </div>

        <SegmentedControl
          ariaLabel="Calendar view mode"
          value={view}
          onChange={setView}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'daily', label: 'Daily' },
          ]}
        />
      </div>

      {view === 'monthly' && (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="px-3 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)]">
                {monthMatrix.map((cell) => {
                  const { events, deadlines } = itemsForDate(cell.iso);
                  const isToday = cell.iso === todayISO;
                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[112px] p-2 ${
                        cell.inMonth ? 'bg-[var(--bg-card)]' : 'bg-[var(--bg-subtle)]/70 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCursorISO(cell.iso);
                            setView('daily');
                          }}
                          className={`w-6 h-6 text-xs font-mono tabular-nums rounded-md flex items-center justify-center cursor-pointer ${
                            isToday
                              ? 'bg-violet-700 text-white font-semibold'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {cell.day}
                        </button>
                        <button
                          type="button"
                          onClick={() => openCreate(cell.iso)}
                          aria-label={`Add event on ${cell.iso}`}
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        {events.slice(0, 2).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => openEdit(ev)}
                            className={`w-full text-left px-1.5 py-1 rounded text-xs font-medium truncate cursor-pointer ${EVENT_COLORS[ev.category]}`}
                          >
                            {ev.startTime} {ev.title}
                          </button>
                        ))}
                        {deadlines.slice(0, 2).map((t) => (
                          <p
                            key={t.id}
                            className="px-1.5 py-0.5 text-xs text-rose-700 dark:text-rose-400 truncate"
                          >
                            Due: {t.title}
                          </p>
                        ))}
                        {events.length + deadlines.length > 4 && (
                          <p className="text-xs text-slate-400 px-1">
                            +{events.length + deadlines.length - 4} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {view === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDates.map((iso) => {
            const { events, deadlines } = itemsForDate(iso);
            const isToday = iso === todayISO;
            return (
              <Card key={iso} className="p-3 min-h-[240px]">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-slate-500">{formatShortDay(iso)}</p>
                    <p className={`text-sm font-mono font-semibold tabular-nums ${isToday ? 'text-violet-700 dark:text-violet-400' : 'text-slate-900 dark:text-slate-100'}`}>
                      {Number(iso.slice(8, 10))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreate(iso)}
                    aria-label={`Add event on ${iso}`}
                    className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => openEdit(ev)}
                      className={`w-full text-left p-2 rounded-lg text-xs cursor-pointer ${EVENT_COLORS[ev.category]}`}
                    >
                      <p className="font-semibold truncate">{ev.title}</p>
                      <p className="text-xs font-mono opacity-80">{ev.startTime}–{ev.endTime}</p>
                    </button>
                  ))}
                  {deadlines.map((t) => (
                    <p key={t.id} className="text-xs text-rose-700 dark:text-rose-400 px-1 truncate">
                      Due: {t.title}
                    </p>
                  ))}
                  {events.length === 0 && deadlines.length === 0 && (
                    <p className="text-xs text-slate-400 py-4 text-center">Clear</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Events on {formatReadableDate(cursorISO)}
              </h3>
              <Button variant="secondary" size="sm" onClick={() => openCreate(cursorISO)}>
                <Plus className="w-3.5 h-3.5" /> New Event
              </Button>
            </div>
            {itemsForDate(cursorISO).events.length === 0 ? (
              <EmptyState
                compact
                icon={<CalendarDays className="w-5 h-5" />}
                title="No events scheduled"
                description="Nothing on your calendar for this date."
                actionLabel="Add Event"
                onAction={() => openCreate(cursorISO)}
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {itemsForDate(cursorISO).events.map((ev) => (
                  <div key={ev.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{ev.title}</p>
                      <MetaText
                        className="mt-0.5 font-mono tabular-nums"
                        items={[`${ev.startTime} – ${ev.endTime}`, ev.category, `${ev.reminderMinutes}m reminder`]}
                      />
                      {ev.description && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        aria-label={`Edit '${ev.title}'`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ev)}
                        aria-label={`Delete '${ev.title}'`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Task Deadlines
            </h3>
            {itemsForDate(cursorISO).deadlines.length === 0 ? (
              <EmptyState
                compact
                icon={<CalendarDays className="w-5 h-5" />}
                title="No task deadlines"
                description="No tasks are due on this date."
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {itemsForDate(cursorISO).deadlines.map((t) => (
                  <div key={t.id} className="py-3">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.title}</p>
                    <MetaText className="mt-0.5" items={[t.category, t.priority, t.status]} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Event' : 'New Event'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="ev-title" required>Event title</FieldLabel>
            <Input
              id="ev-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormErr('');
              }}
              placeholder="e.g., Technical interview practice"
            />
            {formErr && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{formErr}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="ev-date">Date</FieldLabel>
              <Input id="ev-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ev-start">Start time</FieldLabel>
              <Input id="ev-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ev-end">End time</FieldLabel>
              <Input id="ev-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="ev-cat">Category</FieldLabel>
              <Select id="ev-cat" value={category} onChange={(e) => setCategory(e.target.value as EventCategory)}>
                {(['Personal', 'Career', 'Education', 'Health', 'Finance', 'Deadline'] as EventCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="ev-rem">
                <span className="inline-flex items-center gap-1"><Bell className="w-3 h-3" /> Reminder (minutes before)</span>
              </FieldLabel>
              <Select id="ev-rem" value={String(reminderMinutes)} onChange={(e) => setReminderMinutes(Number(e.target.value))}>
                <option value="5">5 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
                <option value="120">2 hours</option>
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="ev-desc">Notes</FieldLabel>
            <Textarea id="ev-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">{editing ? 'Save Event' : 'Add Event'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
