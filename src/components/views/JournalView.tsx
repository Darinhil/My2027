import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, BookOpen } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { JournalEntry, Mood } from '../../types';
import { formatDateISO } from '../../utils/calculations';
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
  Select,
  Textarea,
} from '../ui/Primitives';

const MOODS: Mood[] = ['Great', 'Good', 'Calm', 'Tired', 'Stressed', 'Challenged'];

export const JournalView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);

  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<'All' | Mood>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JournalEntry | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO);
  const [mood, setMood] = useState<Mood>('Good');
  const [tags, setTags] = useState('');
  const [content, setContent] = useState('');
  const [gratefulFor, setGratefulFor] = useState('');
  const [achieved, setAchieved] = useState('');
  const [learned, setLearned] = useState('');
  const [difficult, setDifficult] = useState('');
  const [improve, setImprove] = useState('');
  const [err, setErr] = useState('');

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDate(todayISO);
    setMood('Good');
    setTags('');
    setContent('');
    setGratefulFor('');
    setAchieved('');
    setLearned('');
    setDifficult('');
    setImprove('');
    setErr('');
    setModalOpen(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setDate(entry.date);
    setMood(entry.mood);
    setTags(entry.tags.join(', '));
    setContent(entry.content);
    setGratefulFor(entry.gratefulFor);
    setAchieved(entry.achieved);
    setLearned(entry.learned);
    setDifficult(entry.difficult);
    setImprove(entry.improve);
    setErr('');
    setModalOpen(true);
  };

  const saveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErr('Please enter both a title and entry text.');
      return;
    }
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (editing) {
      updateState((prev) => ({
        ...prev,
        journal: prev.journal.map((j) =>
          j.id === editing.id
            ? { ...j, title: title.trim(), date, mood, tags: tagList, content: content.trim(), gratefulFor, achieved, learned, difficult, improve }
            : j
        ),
      }));
      toast('Journal updated', title.trim());
    } else {
      updateState((prev) => ({
        ...prev,
        journal: [
          {
            id: createId('jr'),
            title: title.trim(),
            date,
            mood,
            tags: tagList,
            content: content.trim(),
            gratefulFor,
            achieved,
            learned,
            difficult,
            improve,
            createdAt: todayISO,
          },
          ...prev.journal,
        ],
      }));
      toast('Entry saved', title.trim());
    }
    setModalOpen(false);
  };

  const deleteEntry = (entry: JournalEntry) => {
    confirm({
      title: 'Delete journal entry',
      message: `Permanently delete "${entry.title}"?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({ ...prev, journal: prev.journal.filter((j) => j.id !== entry.id) }));
        toast('Entry deleted', entry.title, 'info');
      },
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.journal]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((j) => {
        if (moodFilter !== 'All' && j.mood !== moodFilter) return false;
        if (q && !`${j.title} ${j.content} ${j.tags.join(' ')} ${j.learned}`.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [state.journal, search, moodFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personal Journal"
        subtitle="Daily reflections, gratitude, and personal growth notes."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-4 h-4" /> New Entry
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search journal entries or tags..."
            aria-label="Search journal"
            className="pl-9"
          />
        </div>
        <Select
          value={moodFilter}
          onChange={(e) => setMoodFilter(e.target.value as 'All' | Mood)}
          aria-label="Filter by mood"
          className="sm:w-44"
        >
          <option value="All">All moods</option>
          {MOODS.map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-5 h-5" />}
          title="No journal entries found"
          description="Write a reflection to track how your thoughts and habits evolve across 2027."
          actionLabel="Write Entry"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <Card key={entry.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {entry.title}
                  </h2>
                  <MetaText
                    className="mt-0.5"
                    items={[formatReadableDate(entry.date), `Mood: ${entry.mood}`, entry.tags.join(', ')]}
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    aria-label={`Edit '${entry.title}'`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEntry(entry)}
                    aria-label={`Delete '${entry.title}'`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {entry.content}
              </p>
              {(entry.gratefulFor || entry.achieved || entry.learned || entry.difficult || entry.improve) && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  {entry.gratefulFor && (
                    <div>
                      <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Grateful for</p>
                      <p className="text-slate-700 dark:text-slate-300">{entry.gratefulFor}</p>
                    </div>
                  )}
                  {entry.achieved && (
                    <div>
                      <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Achieved</p>
                      <p className="text-slate-700 dark:text-slate-300">{entry.achieved}</p>
                    </div>
                  )}
                  {entry.learned && (
                    <div>
                      <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Learned</p>
                      <p className="text-slate-700 dark:text-slate-300">{entry.learned}</p>
                    </div>
                  )}
                  {entry.difficult && (
                    <div>
                      <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Difficult</p>
                      <p className="text-slate-700 dark:text-slate-300">{entry.difficult}</p>
                    </div>
                  )}
                  {entry.improve && (
                    <div>
                      <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">To improve</p>
                      <p className="text-slate-700 dark:text-slate-300">{entry.improve}</p>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Journal Entry' : 'New Journal Entry'} size="lg">
        <form onSubmit={saveEntry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <FieldLabel htmlFor="jr-title" required>Title</FieldLabel>
              <Input id="jr-title" value={title} onChange={(e) => { setTitle(e.target.value); setErr(''); }} />
            </div>
            <div className="sm:col-span-3">
              <FieldLabel htmlFor="jr-date">Date</FieldLabel>
              <Input id="jr-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="sm:col-span-3">
              <FieldLabel htmlFor="jr-mood">Mood</FieldLabel>
              <Select id="jr-mood" value={mood} onChange={(e) => setMood(e.target.value as Mood)}>
                {MOODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="jr-tags">Tags (comma separated)</FieldLabel>
            <Input id="jr-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="career, reflection, gratitude" />
          </div>
          <div>
            <FieldLabel htmlFor="jr-content" required>Journal entry</FieldLabel>
            <Textarea id="jr-content" rows={4} value={content} onChange={(e) => { setContent(e.target.value); setErr(''); }} />
            {err && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{err}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <FieldLabel htmlFor="jr-g">What am I grateful for?</FieldLabel>
              <Textarea id="jr-g" rows={2} value={gratefulFor} onChange={(e) => setGratefulFor(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="jr-a">What did I achieve?</FieldLabel>
              <Textarea id="jr-a" rows={2} value={achieved} onChange={(e) => setAchieved(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="jr-l">What did I learn?</FieldLabel>
              <Textarea id="jr-l" rows={2} value={learned} onChange={(e) => setLearned(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="jr-d">What was difficult?</FieldLabel>
              <Textarea id="jr-d" rows={2} value={difficult} onChange={(e) => setDifficult(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="jr-i">What should I improve?</FieldLabel>
              <Textarea id="jr-i" rows={2} value={improve} onChange={(e) => setImprove(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">{editing ? 'Save Changes' : 'Save Entry'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
