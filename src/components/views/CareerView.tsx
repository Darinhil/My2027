import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Circle,
  ExternalLink,
  Briefcase,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CareerMilestone, JobApplication, JobStatus } from '../../types';
import { formatDateISO } from '../../utils/calculations';
import { createId, formatReadableDate, isValidUrl } from '../../utils/helpers';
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
  statusTextClass,
} from '../ui/Primitives';

const JOB_STATUSES: JobStatus[] = ['Interested', 'Applied', 'Interview', 'Offer', 'Rejected'];

export const CareerView: React.FC = () => {
  const { state, updateState, toast, confirm } = useApp();
  const todayISO = useMemo(() => formatDateISO(new Date()), []);
  const [tab, setTab] = useState<'applications' | 'roadmap'>('applications');
  const [statusFilter, setStatusFilter] = useState<'All' | JobStatus>('All');

  // Job modal
  const [jobModal, setJobModal] = useState(false);
  const [editJob, setEditJob] = useState<JobApplication | null>(null);
  const [company, setCompany] = useState('');
  const [position, setPosition] = useState('');
  const [applicationDate, setApplicationDate] = useState(todayISO);
  const [jobLink, setJobLink] = useState('');
  const [status, setStatus] = useState<JobStatus>('Applied');
  const [interviewDate, setInterviewDate] = useState('');
  const [location, setLocation] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [notes, setNotes] = useState('');
  const [jobErr, setJobErr] = useState('');

  // Milestone modal
  const [msModal, setMsModal] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msType, setMsType] = useState<CareerMilestone['type']>('Roadmap');
  const [msDate, setMsDate] = useState(todayISO);
  const [msOrg, setMsOrg] = useState('');
  const [msDesc, setMsDesc] = useState('');

  const openJobCreate = () => {
    setEditJob(null);
    setCompany('');
    setPosition('');
    setApplicationDate(todayISO);
    setJobLink('');
    setStatus('Applied');
    setInterviewDate('');
    setLocation('Phnom Penh');
    setSalaryRange('');
    setNotes('');
    setJobErr('');
    setJobModal(true);
  };

  const openJobEdit = (job: JobApplication) => {
    setEditJob(job);
    setCompany(job.company);
    setPosition(job.position);
    setApplicationDate(job.applicationDate);
    setJobLink(job.jobLink);
    setStatus(job.status);
    setInterviewDate(job.interviewDate ?? '');
    setLocation(job.location);
    setSalaryRange(job.salaryRange ?? '');
    setNotes(job.notes);
    setJobErr('');
    setJobModal(true);
  };

  const saveJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !position.trim()) {
      setJobErr('Company and position are required.');
      return;
    }
    if (!isValidUrl(jobLink)) {
      setJobErr('Enter a valid URL starting with https:// or http://.');
      return;
    }
    if (editJob) {
      updateState((prev) => ({
        ...prev,
        jobApplications: prev.jobApplications.map((j) =>
          j.id === editJob.id
            ? {
                ...j,
                company: company.trim(),
                position: position.trim(),
                applicationDate,
                jobLink: jobLink.trim(),
                status,
                interviewDate: interviewDate || undefined,
                location: location.trim(),
                salaryRange: salaryRange.trim() || undefined,
                notes: notes.trim(),
              }
            : j
        ),
      }));
      toast('Application updated', company.trim());
    } else {
      updateState((prev) => ({
        ...prev,
        jobApplications: [
          {
            id: createId('job'),
            company: company.trim(),
            position: position.trim(),
            applicationDate,
            jobLink: jobLink.trim(),
            status,
            interviewDate: interviewDate || undefined,
            location: location.trim(),
            salaryRange: salaryRange.trim() || undefined,
            notes: notes.trim(),
          },
          ...prev.jobApplications,
        ],
      }));
      toast('Application added', company.trim());
    }
    setJobModal(false);
  };

  const deleteJob = (job: JobApplication) => {
    confirm({
      title: 'Delete application',
      message: `Remove your application for ${job.position} at ${job.company}?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          jobApplications: prev.jobApplications.filter((x) => x.id !== job.id),
        }));
        toast('Application deleted', job.company, 'info');
      },
    });
  };

  const saveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      careerMilestones: [
        {
          id: createId('cm'),
          title: msTitle.trim(),
          type: msType,
          date: msDate,
          organization: msOrg.trim() || undefined,
          completed: false,
          description: msDesc.trim(),
        },
        ...prev.careerMilestones,
      ],
    }));
    setMsTitle('');
    setMsOrg('');
    setMsDesc('');
    setMsModal(false);
    toast('Career milestone added');
  };

  const filteredJobs = state.jobApplications.filter(
    (j) => statusFilter === 'All' || j.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career"
        subtitle={`Target: ${state.profile.targetRole}`}
        actions={
          tab === 'applications' ? (
            <Button variant="primary" onClick={openJobCreate}>
              <Plus className="w-4 h-4" /> Add Application
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setMsModal(true)}>
              <Plus className="w-4 h-4" /> Add Milestone
            </Button>
          )
        }
      />

      {/* Pipeline Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {JOB_STATUSES.map((s) => {
          const count = state.jobApplications.filter((j) => j.status === s).length;
          return (
            <button
              key={s}
              type="button"
              onClick={() => {
                setTab('applications');
                setStatusFilter((prev) => (prev === s ? 'All' : s));
              }}
              className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                statusFilter === s && tab === 'applications'
                  ? 'border-violet-600 bg-violet-50/40 dark:bg-violet-950/25'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]'
              }`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{s}</p>
              <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {count}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Career section tabs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'applications', label: 'Job Applications' },
            { value: 'roadmap', label: 'Roadmap & Achievements' },
          ]}
        />
        {tab === 'applications' && (
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | JobStatus)}
            aria-label="Filter applications by status"
            className="sm:w-44"
          >
            <option value="All">All statuses</option>
            {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        )}
      </div>

      {tab === 'applications' ? (
        filteredJobs.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="w-5 h-5" />}
            title="No job applications here"
            description="Track companies you're interested in, interviews, and offers."
            actionLabel="Add Application"
            onAction={openJobCreate}
          />
        ) : (
          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Role & Company</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Applied</th>
                    <th className="py-3 px-4">Interview</th>
                    <th className="py-3 px-4">Compensation</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {job.position}
                          </span>
                          {job.jobLink && (
                            <a
                              href={job.jobLink}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open job posting for ${job.company}`}
                              className="text-slate-400 hover:text-violet-600"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <MetaText items={[job.company, job.location]} className="mt-0.5" />
                      </td>
                      <td className="py-3.5 px-4">
                        <Select
                          value={job.status}
                          onChange={(e) => {
                            const next = e.target.value as JobStatus;
                            updateState((prev) => ({
                              ...prev,
                              jobApplications: prev.jobApplications.map((x) =>
                                x.id === job.id ? { ...x, status: next } : x
                              ),
                            }));
                            toast('Status updated', `${job.company} → ${next}`, 'info');
                          }}
                          aria-label={`Status for ${job.company}`}
                          className={`w-32 min-h-[34px] py-1 text-xs ${statusTextClass(job.status)}`}
                        >
                          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </Select>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {formatReadableDate(job.applicationDate)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {job.interviewDate ? formatReadableDate(job.interviewDate) : '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {job.salaryRange || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openJobEdit(job)}
                            aria-label={`Edit ${job.company}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteJob(job)}
                            aria-label={`Delete ${job.company}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.careerMilestones.map((ms) => (
            <Card key={ms.id} className="flex items-start gap-3">
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    careerMilestones: prev.careerMilestones.map((m) =>
                      m.id === ms.id ? { ...m, completed: !m.completed } : m
                    ),
                  }))
                }
                aria-label={`Toggle milestone '${ms.title}'`}
                className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0"
              >
                {ms.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Circle className="w-5 h-5" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${ms.completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                  {ms.title}
                </p>
                <MetaText className="mt-0.5" items={[ms.type, ms.organization, formatReadableDate(ms.date)]} />
                {ms.description && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ms.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    careerMilestones: prev.careerMilestones.filter((m) => m.id !== ms.id),
                  }))
                }
                aria-label={`Delete '${ms.title}'`}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={jobModal} onClose={() => setJobModal(false)} title={editJob ? 'Edit Application' : 'Add Job Application'}>
        <form onSubmit={saveJob} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="jb-co" required>Company</FieldLabel>
              <Input id="jb-co" value={company} onChange={(e) => { setCompany(e.target.value); setJobErr(''); }} />
            </div>
            <div>
              <FieldLabel htmlFor="jb-pos" required>Position</FieldLabel>
              <Input id="jb-pos" value={position} onChange={(e) => { setPosition(e.target.value); setJobErr(''); }} />
            </div>
          </div>
          {jobErr && <p className="text-xs text-rose-600 dark:text-rose-400">{jobErr}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="jb-stat">Status</FieldLabel>
              <Select id="jb-stat" value={status} onChange={(e) => setStatus(e.target.value as JobStatus)}>
                {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="jb-appdate">Application date</FieldLabel>
              <Input id="jb-appdate" type="date" value={applicationDate} onChange={(e) => setApplicationDate(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="jb-intdate">Interview date</FieldLabel>
              <Input id="jb-intdate" type="date" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="jb-loc">Location</FieldLabel>
              <Input id="jb-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Phnom Penh / Remote" />
            </div>
            <div>
              <FieldLabel htmlFor="jb-sal">Salary range</FieldLabel>
              <Input id="jb-sal" value={salaryRange} onChange={(e) => setSalaryRange(e.target.value)} placeholder="$700 – $1,000 / mo" />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="jb-link">Job link</FieldLabel>
            <Input id="jb-link" value={jobLink} onChange={(e) => setJobLink(e.target.value)} placeholder="https://..." />
          </div>
          <div>
            <FieldLabel htmlFor="jb-notes">Notes</FieldLabel>
            <Textarea id="jb-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setJobModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">{editJob ? 'Save Changes' : 'Add Application'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={msModal} onClose={() => setMsModal(false)} title="Add Career Milestone">
        <form onSubmit={saveMilestone} className="space-y-4">
          <div>
            <FieldLabel htmlFor="ms-title" required>Title</FieldLabel>
            <Input id="ms-title" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} placeholder="e.g., AWS Cloud Practitioner" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="ms-type">Type</FieldLabel>
              <Select id="ms-type" value={msType} onChange={(e) => setMsType(e.target.value as CareerMilestone['type'])}>
                {(['Roadmap', 'Achievement', 'Experience', 'Certification', 'Internship', 'Project'] as CareerMilestone['type'][]).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="ms-date">Date</FieldLabel>
              <Input id="ms-date" type="date" value={msDate} onChange={(e) => setMsDate(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ms-org">Organization</FieldLabel>
              <Input id="ms-org" value={msOrg} onChange={(e) => setMsOrg(e.target.value)} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="ms-desc">Description</FieldLabel>
            <Textarea id="ms-desc" rows={2} value={msDesc} onChange={(e) => setMsDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setMsModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Add Milestone</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
