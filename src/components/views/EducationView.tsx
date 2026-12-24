import React, { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, ExternalLink, GraduationCap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AssignmentItem } from '../../types';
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
  ProgressBar,
  Select,
  Textarea,
} from '../ui/Primitives';

export const EducationView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);

  const [courseModal, setCourseModal] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cPlatform, setCPlatform] = useState('');
  const [cLessons, setCLessons] = useState('12');

  const [asgModal, setAsgModal] = useState(false);
  const [aTitle, setATitle] = useState('');
  const [aCourse, setACourse] = useState('');
  const [aType, setAType] = useState<AssignmentItem['type']>('Assignment');
  const [aDue, setADue] = useState(todayISO);

  const [studyTopic, setStudyTopic] = useState('');
  const [studyMinutes, setStudyMinutes] = useState('45');
  const [studyNotes, setStudyNotes] = useState('');

  const addCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      courses: [
        ...prev.courses,
        {
          id: createId('crs'),
          title: cTitle.trim(),
          platform: cPlatform.trim() || 'Self-Study',
          instructor: '',
          category: 'Education',
          totalLessons: Math.max(1, Number(cLessons) || 10),
          completedLessons: 0,
          status: 'Active',
          notes: '',
        },
      ],
    }));
    setCTitle('');
    setCPlatform('');
    setCourseModal(false);
    toast('Course added');
  };

  const addAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      assignments: [
        ...prev.assignments,
        {
          id: createId('asg'),
          title: aTitle.trim(),
          course: aCourse.trim() || 'General',
          type: aType,
          dueDate: aDue,
          status: 'Pending',
          notes: '',
        },
      ],
    }));
    setATitle('');
    setACourse('');
    setAsgModal(false);
    toast('Item added');
  };

  const logStudy = (e: React.FormEvent) => {
    e.preventDefault();
    const min = Number(studyMinutes);
    if (!studyTopic.trim() || !Number.isFinite(min) || min <= 0) return;
    updateState((prev) => ({
      ...prev,
      studySessions: [
        {
          id: createId('ss'),
          date: todayISO,
          durationMinutes: Math.round(min),
          topic: studyTopic.trim(),
          subject: 'Education',
          notes: studyNotes.trim(),
        },
        ...prev.studySessions,
      ],
    }));
    setStudyTopic('');
    setStudyNotes('');
    toast('Learning logged', `${min} min`);
  };

  const eduSessions = state.studySessions.filter((s) => s.subject === 'Education');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Education"
        subtitle="Track courses, assignments, resources, and study notes."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAsgModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Assignment
            </Button>
            <Button variant="primary" size="sm" onClick={() => setCourseModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Course
            </Button>
          </>
        }
      />

      {/* Courses */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.courses.map((c) => {
          const pct = Math.round((c.completedLessons / Math.max(1, c.totalLessons)) * 100);
          return (
            <Card key={c.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{c.title}</h2>
                  <MetaText items={[c.platform, c.status]} />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    confirm({
                      title: 'Delete course',
                      message: `Remove "${c.title}" and its lesson progress?`,
                      confirmLabel: 'Delete',
                      destructive: true,
                      onConfirm: () => {
                        updateState((prev) => ({
                          ...prev,
                          courses: prev.courses.filter((x) => x.id !== c.id),
                        }));
                        toast('Course removed', c.title, 'info');
                      },
                    })
                  }
                  aria-label={`Delete course '${c.title}'`}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">
                    {c.completedLessons}/{c.totalLessons} lessons
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{pct}%</span>
                </div>
                <ProgressBar value={pct} height="md" tone={pct === 100 ? 'emerald' : 'violet'} />
              </div>
              <div className="flex items-center justify-between pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      courses: prev.courses.map((x) => {
                        if (x.id !== c.id) return x;
                        const nextLessons = Math.min(x.totalLessons, x.completedLessons + 1);
                        return {
                          ...x,
                          completedLessons: nextLessons,
                          status: nextLessons >= x.totalLessons ? 'Completed' : 'Active',
                        };
                      }),
                    }))
                  }
                  disabled={c.completedLessons >= c.totalLessons}
                >
                  +1 Lesson
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Assignments & Exams
            </h2>
            {state.assignments.length === 0 ? (
              <EmptyState
                compact
                icon={<GraduationCap className="w-5 h-5" />}
                title="No assignments yet"
                description="Add upcoming homework, quizzes, or exams to stay ahead."
                actionLabel="Add Assignment"
                onAction={() => setAsgModal(true)}
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {state.assignments.map((a) => {
                  const done = a.status === 'Completed';
                  return (
                    <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            assignments: prev.assignments.map((x) =>
                              x.id === a.id ? { ...x, status: done ? 'Pending' : 'Completed' } : x
                            ),
                          }))
                        }
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                        ) : (
                          <Circle className="w-4.5 h-4.5 text-slate-400 mt-0.5 shrink-0" />
                        )}
                        <div>
                          <p className={`text-sm font-medium ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                            {a.title}
                          </p>
                          <MetaText items={[a.course, a.type, `Due ${formatReadableDate(a.dueDate)}`]} />
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          confirm({
                            title: 'Delete assignment',
                            message: `Remove "${a.title}"?`,
                            confirmLabel: 'Delete',
                            destructive: true,
                            onConfirm: () => {
                              updateState((prev) => ({
                                ...prev,
                                assignments: prev.assignments.filter((x) => x.id !== a.id),
                              }));
                              toast('Assignment removed', a.title, 'info');
                            },
                          })
                        }
                        aria-label={`Delete '${a.title}'`}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Saved Learning Resources
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.resources.map((r) => (
                <div key={r.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-violet-700 dark:hover:text-violet-400 inline-flex items-center gap-1"
                    >
                      {r.title} <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <MetaText items={[r.type, r.domain, `${r.progress}% read`]} />
                    {r.notes && <p className="text-xs text-slate-500 mt-1">{r.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              What I Learned Today
            </h2>
            <form onSubmit={logStudy} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <FieldLabel htmlFor="edu-topic" required>Study topic</FieldLabel>
                  <Input id="edu-topic" value={studyTopic} onChange={(e) => setStudyTopic(e.target.value)} placeholder="e.g., B-tree indexing" />
                </div>
                <div>
                  <FieldLabel htmlFor="edu-min">Minutes</FieldLabel>
                  <Input id="edu-min" type="number" min={5} value={studyMinutes} onChange={(e) => setStudyMinutes(e.target.value)} />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="edu-notes">Key takeaways</FieldLabel>
                <Textarea id="edu-notes" rows={3} value={studyNotes} onChange={(e) => setStudyNotes(e.target.value)} placeholder="Summarize the concept in your own words..." />
              </div>
              <Button variant="primary" type="submit" className="w-full">Save Study Note</Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Study Journal History
            </h2>
            {eduSessions.length === 0 ? (
              <EmptyState
                compact
                icon={<GraduationCap className="w-5 h-5" />}
                title="No study notes yet"
                description="Save what you learned today to build your study history."
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {eduSessions.map((s) => (
                  <div key={s.id} className="py-3">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{s.topic}</span>
                      <span className="font-mono text-xs text-violet-700 dark:text-violet-400">{s.durationMinutes}m</span>
                    </div>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{formatReadableDate(s.date)}</p>
                    {s.notes && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{s.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <Modal open={courseModal} onClose={() => setCourseModal(false)} title="Add Course">
        <form onSubmit={addCourse} className="space-y-4">
          <div>
            <FieldLabel htmlFor="c-title" required>Course title</FieldLabel>
            <Input id="c-title" value={cTitle} onChange={(e) => setCTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="c-plat">Platform</FieldLabel>
              <Input id="c-plat" value={cPlatform} onChange={(e) => setCPlatform(e.target.value)} placeholder="Coursera / University" />
            </div>
            <div>
              <FieldLabel htmlFor="c-len">Total lessons</FieldLabel>
              <Input id="c-len" type="number" min={1} value={cLessons} onChange={(e) => setCLessons(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCourseModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Course</Button>
          </div>
        </form>
      </Modal>

      <Modal open={asgModal} onClose={() => setAsgModal(false)} title="Add Assignment or Exam">
        <form onSubmit={addAssignment} className="space-y-4">
          <div>
            <FieldLabel htmlFor="a-title" required>Title</FieldLabel>
            <Input id="a-title" value={aTitle} onChange={(e) => setATitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="a-course">Course</FieldLabel>
              <Input id="a-course" value={aCourse} onChange={(e) => setACourse(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="a-type">Type</FieldLabel>
              <Select id="a-type" value={aType} onChange={(e) => setAType(e.target.value as AssignmentItem['type'])}>
                <option value="Assignment">Assignment</option>
                <option value="Exam">Exam</option>
                <option value="Quiz">Quiz</option>
                <option value="Project">Project</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="a-due">Due date</FieldLabel>
              <Input id="a-due" type="date" value={aDue} onChange={(e) => setADue(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAsgModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
