import React, { useMemo, useState } from 'react';
import { Plus, Trash2, ExternalLink, Clock, Code2 } from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { useApp } from '../../context/AppContext';
import type { ProjectStatus, SkillLevel, TechCategory } from '../../types';
import { formatDateISO, skillLevelToPercent } from '../../utils/calculations';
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
  SegmentedControl,
  Select,
  Textarea,
  statusTextClass,
} from '../ui/Primitives';
import { ChartCanvas } from '../ui/ChartCanvas';

const TECH_CATS: TechCategory[] = ['Frontend', 'Backend', 'Database', 'Tools'];
const LEVELS: SkillLevel[] = ['Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Expert'];

export const ProgrammingView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const isDark = state.settings.theme === 'dark';

  const [tab, setTab] = useState<'skills' | 'projects' | 'sessions'>('skills');
  const [catFilter, setCatFilter] = useState<'All' | TechCategory>('All');

  // Add skill modal
  const [skillModal, setSkillModal] = useState(false);
  const [skName, setSkName] = useState('');
  const [skCat, setSkCat] = useState<TechCategory>('Frontend');
  const [skLevel, setSkLevel] = useState<SkillLevel>('Beginner');
  const [skGoal, setSkGoal] = useState('');

  // Add project modal
  const [projModal, setProjModal] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pStack, setPStack] = useState('');
  const [pStatus, setPStatus] = useState<ProjectStatus>('In Progress');
  const [pProgress, setPProgress] = useState(25);
  const [pRepo, setPRepo] = useState('');
  const [pTarget, setPTarget] = useState('2027-03-31');

  // Add study session form
  const [ssTopic, setSsTopic] = useState('');
  const [ssMin, setSsMin] = useState('60');
  const [ssNotes, setSsNotes] = useState('');

  const avgByCat = useMemo(() => {
    return TECH_CATS.map((cat) => {
      const list = state.skills.filter((s) => s.category === cat);
      if (list.length === 0) return 0;
      return Math.round(list.reduce((sum, s) => sum + s.progress, 0) / list.length);
    });
  }, [state.skills]);

  const totalHours = useMemo(
    () => state.skills.reduce((sum, s) => sum + s.hoursLogged, 0),
    [state.skills]
  );

  const skillChartConfig = useMemo<ChartConfiguration<'bar'>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    return {
      type: 'bar',
      data: {
        labels: TECH_CATS,
        datasets: [
          {
            label: 'Average proficiency (%)',
            data: avgByCat,
            backgroundColor: [
              isDark ? '#8b5cf6' : '#6d28d9',
              isDark ? '#38bdf8' : '#0f172a',
              isDark ? '#34d399' : '#059669',
              isDark ? '#fbbf24' : '#d97706',
            ],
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
          x: { grid: { display: false }, ticks: { color: textColor, font: { size: 12 } } },
          y: { beginAtZero: true, max: 100, grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } },
        },
      },
    };
  }, [avgByCat, isDark]);

  const filteredSkills = state.skills.filter((s) => catFilter === 'All' || s.category === catFilter);
  const progSessions = state.studySessions.filter((s) => s.subject === 'Programming');

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skName.trim()) return;
    updateState((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          id: createId('sk'),
          name: skName.trim(),
          category: skCat,
          level: skLevel,
          progress: skillLevelToPercent(skLevel),
          goal: skGoal.trim() || 'Build practical fluency',
          hoursLogged: 0,
          lastPracticed: todayISO,
        },
      ],
    }));
    setSkName('');
    setSkGoal('');
    setSkillModal(false);
    toast('Technology added');
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      projects: [
        {
          id: createId('proj'),
          title: pTitle.trim(),
          description: pDesc.trim(),
          techStack: pStack.split(',').map((s) => s.trim()).filter(Boolean),
          status: pStatus,
          progress: pStatus === 'Completed' || pStatus === 'Deployed' ? 100 : pProgress,
          repoUrl: pRepo.trim() || undefined,
          targetDate: pTarget,
          achievements: '',
        },
        ...prev.projects,
      ],
    }));
    setPTitle('');
    setPDesc('');
    setPStack('');
    setPRepo('');
    setProjModal(false);
    toast('Project added');
  };

  const handleLogSession = (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = Number(ssMin);
    if (!ssTopic.trim() || !Number.isFinite(minutes) || minutes <= 0) return;
    updateState((prev) => ({
      ...prev,
      studySessions: [
        {
          id: createId('ss'),
          date: todayISO,
          durationMinutes: Math.round(minutes),
          topic: ssTopic.trim(),
          subject: 'Programming',
          notes: ssNotes.trim(),
        },
        ...prev.studySessions,
      ],
    }));
    setSsTopic('');
    setSsNotes('');
    toast('Study session logged', `${minutes} min`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programming"
        subtitle="Track tech skills, projects, and coding study sessions."
        actions={
          tab === 'projects' ? (
            <Button variant="primary" onClick={() => setProjModal(true)}>
              <Plus className="w-4 h-4" /> New Project
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setSkillModal(true)}>
              <Plus className="w-4 h-4" /> Add Technology
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card className="lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Skill Progress by Domain
          </h2>
          <ChartCanvas config={skillChartConfig} heightClass="h-48" ariaLabel="Programming proficiency by domain chart" />
        </Card>
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Technologies</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {state.skills.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">4 domains tracked</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Hours</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {totalHours}h
            </p>
            <p className="mt-1 text-xs text-slate-500">Cumulative practice</p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Projects</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {state.projects.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {state.projects.filter((p) => p.status === 'Completed' || p.status === 'Deployed').length} shipped
            </p>
          </Card>
          <Card>
            <p className="text-xs text-slate-500 dark:text-slate-400">Study Sessions</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {progSessions.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Logged recently</p>
          </Card>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Programming tabs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'skills', label: 'Tech Stack' },
            { value: 'projects', label: 'Personal Projects' },
            { value: 'sessions', label: 'Study Log' },
          ]}
        />
        {tab === 'skills' && (
          <SegmentedControl
            ariaLabel="Filter tech category"
            value={catFilter}
            onChange={setCatFilter}
            options={[
              { value: 'All', label: 'All' },
              { value: 'Frontend', label: 'Frontend' },
              { value: 'Backend', label: 'Backend' },
              { value: 'Database', label: 'Database' },
              { value: 'Tools', label: 'Tools' },
            ]}
          />
        )}
      </div>

      {tab === 'skills' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSkills.map((sk) => (
            <Card key={sk.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{sk.name}</h3>
                  <MetaText items={[sk.category, `${sk.hoursLogged}h logged`]} />
                </div>
                <Select
                  value={sk.level}
                  onChange={(e) => {
                    const nextLevel = e.target.value as SkillLevel;
                    updateState((prev) => ({
                      ...prev,
                      skills: prev.skills.map((x) =>
                        x.id === sk.id ? { ...x, level: nextLevel, progress: skillLevelToPercent(nextLevel) } : x
                      ),
                    }));
                  }}
                  aria-label={`Skill level for ${sk.name}`}
                  className="w-32 min-h-[34px] py-1 text-xs"
                >
                  {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </Select>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500 truncate pr-2">{sk.goal}</span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{sk.progress}%</span>
                </div>
                <ProgressBar value={sk.progress} tone={sk.progress >= 80 ? 'emerald' : sk.progress >= 50 ? 'violet' : 'amber'} />
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      skills: prev.skills.map((x) =>
                        x.id === sk.id
                          ? { ...x, hoursLogged: x.hoursLogged + 1, progress: Math.min(100, x.progress + 1), lastPracticed: todayISO }
                          : x
                      ),
                    }))
                  }
                  className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" /> +1 hr practice
                </button>
                <button
                  type="button"
                  onClick={() =>
                    confirm({
                      title: 'Remove technology',
                      message: `Delete "${sk.name}" and its logged practice hours?`,
                      confirmLabel: 'Delete',
                      destructive: true,
                      onConfirm: () => {
                        updateState((prev) => ({
                          ...prev,
                          skills: prev.skills.filter((x) => x.id !== sk.id),
                        }));
                        toast('Technology removed', sk.name, 'info');
                      },
                    })
                  }
                  aria-label={`Delete skill ${sk.name}`}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {state.projects.map((p) => (
            <Card key={p.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{p.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 mt-0.5">
                    <span className={statusTextClass(p.status)}>{p.status}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Target {formatReadableDate(p.targetDate)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    confirm({
                      title: 'Delete project',
                      message: `Remove "${p.title}" from your projects?`,
                      confirmLabel: 'Delete',
                      destructive: true,
                      onConfirm: () => {
                        updateState((prev) => ({
                          ...prev,
                          projects: prev.projects.filter((x) => x.id !== p.id),
                        }));
                        toast('Project removed', p.title, 'info');
                      },
                    })
                  }
                  aria-label={`Delete project ${p.title}`}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{p.description}</p>
              <MetaText items={p.techStack} />
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Progress</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{p.progress}%</span>
                </div>
                <ProgressBar value={p.progress} height="md" tone={p.progress === 100 ? 'emerald' : 'violet'} />
              </div>
              {(p.repoUrl || p.liveUrl) && (
                <div className="flex items-center gap-4 pt-1 text-xs">
                  {p.repoUrl && (
                    <a href={p.repoUrl} target="_blank" rel="noreferrer" className="text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1">
                      Repository <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {p.liveUrl && (
                    <a href={p.liveUrl} target="_blank" rel="noreferrer" className="text-slate-700 dark:text-slate-300 hover:underline inline-flex items-center gap-1">
                      Live Demo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'sessions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Record Study Session</h3>
            <form onSubmit={handleLogSession} className="space-y-3">
              <div>
                <FieldLabel htmlFor="ss-topic" required>Topic</FieldLabel>
                <Input id="ss-topic" value={ssTopic} onChange={(e) => setSsTopic(e.target.value)} placeholder="e.g., React Query caching patterns" />
              </div>
              <div>
                <FieldLabel htmlFor="ss-min" required>Duration (minutes)</FieldLabel>
                <Input id="ss-min" type="number" min={5} value={ssMin} onChange={(e) => setSsMin(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="ss-notes">Takeaways</FieldLabel>
                <Textarea id="ss-notes" rows={3} value={ssNotes} onChange={(e) => setSsNotes(e.target.value)} />
              </div>
              <Button variant="primary" type="submit" className="w-full">Log Session</Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">Recent Programming Sessions</h3>
            {progSessions.length === 0 ? (
              <EmptyState
                compact
                icon={<Code2 className="w-5 h-5" />}
                title="No study sessions yet"
                description="Log your first focused coding session on the left."
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {progSessions.map((s) => (
                  <div key={s.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{s.topic}</p>
                      <span className="font-mono text-xs tabular-nums text-violet-700 dark:text-violet-400 shrink-0">
                        {s.durationMinutes} min
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">{formatReadableDate(s.date)}</p>
                    {s.notes && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{s.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal open={skillModal} onClose={() => setSkillModal(false)} title="Add Technology">
        <form onSubmit={handleAddSkill} className="space-y-4">
          <div>
            <FieldLabel htmlFor="sk-name" required>Technology name</FieldLabel>
            <Input id="sk-name" value={skName} onChange={(e) => setSkName(e.target.value)} placeholder="e.g., Next.js" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="sk-cat">Category</FieldLabel>
              <Select id="sk-cat" value={skCat} onChange={(e) => setSkCat(e.target.value as TechCategory)}>
                {TECH_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="sk-lvl">Current level</FieldLabel>
              <Select id="sk-lvl" value={skLevel} onChange={(e) => setSkLevel(e.target.value as SkillLevel)}>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="sk-goal">Learning goal</FieldLabel>
            <Input id="sk-goal" value={skGoal} onChange={(e) => setSkGoal(e.target.value)} placeholder="What do you want to master?" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSkillModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Technology</Button>
          </div>
        </form>
      </Modal>

      <Modal open={projModal} onClose={() => setProjModal(false)} title="New Personal Project">
        <form onSubmit={handleAddProject} className="space-y-4">
          <div>
            <FieldLabel htmlFor="p-title" required>Project title</FieldLabel>
            <Input id="p-title" value={pTitle} onChange={(e) => setPTitle(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="p-desc">Description</FieldLabel>
            <Textarea id="p-desc" rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="p-stack">Tech stack (comma separated)</FieldLabel>
            <Input id="p-stack" value={pStack} onChange={(e) => setPStack(e.target.value)} placeholder="React, Node.js, PostgreSQL" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="p-status">Status</FieldLabel>
              <Select id="p-status" value={pStatus} onChange={(e) => setPStatus(e.target.value as ProjectStatus)}>
                {(['Planning', 'In Progress', 'Completed', 'Deployed', 'On Hold'] as ProjectStatus[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="p-target">Target date</FieldLabel>
              <Input id="p-target" type="date" value={pTarget} onChange={(e) => setPTarget(e.target.value)} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="p-prog">Progress ({pProgress}%)</FieldLabel>
            <input id="p-prog" type="range" min={0} max={100} value={pProgress} onChange={(e) => setPProgress(Number(e.target.value))} className="w-full accent-violet-600" />
          </div>
          <div>
            <FieldLabel htmlFor="p-repo">Repository URL</FieldLabel>
            <Input id="p-repo" value={pRepo} onChange={(e) => setPRepo(e.target.value)} placeholder="https://github.com/..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setProjModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Create Project</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
