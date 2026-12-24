import React, { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Sun, Moon } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CurrencyCode } from '../../types';
import {
  CURRENCY_META,
  buildTasksCsv,
  buildTransactionsCsv,
} from '../../utils/calculations';
import { downloadTextFile } from '../../utils/helpers';
import {
  Button,
  Card,
  FieldLabel,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '../ui/Primitives';

export const SettingsView: React.FC = () => {
  const { state, updateState, toast, confirm, resetDemoData, importBackupJson } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [roleTitle, setRoleTitle] = useState(state.profile.roleTitle);
  const [targetRole, setTargetRole] = useState(state.profile.targetRole);
  const [location, setLocation] = useState(state.profile.location);
  const [bio, setBio] = useState(state.profile.bio);
  const [nameError, setNameError] = useState('');

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Full name is required.');
      return;
    }
    setNameError('');
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: name.trim(),
        email: email.trim(),
        roleTitle: roleTitle.trim(),
        targetRole: targetRole.trim(),
        location: location.trim(),
        bio: bio.trim(),
      },
    }));
    toast('Profile updated', 'Your personal details have been saved.');
  };

  const handleBackupJson = () => {
    downloadTextFile(
      'my2027-backup.json',
      JSON.stringify(state, null, 2),
      'application/json;charset=utf-8'
    );
    toast('Backup created', 'Downloaded my2027-backup.json');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result ?? ''));
      if (!res.ok) {
        toast('Import failed', res.error, 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Profile, appearance, currency, and local backups."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile */}
        <Card className="lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Profile Information</h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="pr-name" required>Full name</FieldLabel>
                <Input
                  id="pr-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setNameError('');
                  }}
                />
                {nameError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{nameError}</p>}
              </div>
              <div>
                <FieldLabel htmlFor="pr-email">Email</FieldLabel>
                <Input id="pr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="pr-role">Current role / title</FieldLabel>
                <Input id="pr-role" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} />
              </div>
              <div>
                <FieldLabel htmlFor="pr-target">Target career role</FieldLabel>
                <Input id="pr-target" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="pr-loc">Location</FieldLabel>
              <Input id="pr-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="pr-bio">Bio</FieldLabel>
              <Textarea id="pr-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            <div className="flex justify-end">
              <Button variant="primary" type="submit">Save Profile</Button>
            </div>
          </form>
        </Card>

        {/* Preferences & Exports */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Appearance & Locale</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Color Theme</p>
                <p className="text-xs text-slate-500">Switch between light and dark workspace</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
                    },
                  }))
                }
              >
                {state.settings.theme === 'dark' ? (
                  <><Sun className="w-3.5 h-3.5" /> Light</>
                ) : (
                  <><Moon className="w-3.5 h-3.5" /> Dark</>
                )}
              </Button>
            </div>

            <div>
              <FieldLabel htmlFor="set-currency">Default display currency</FieldLabel>
              <Select
                id="set-currency"
                value={state.settings.currency}
                onChange={(e) => {
                  const currency = e.target.value as CurrencyCode;
                  updateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, currency },
                  }));
                  toast('Currency updated', CURRENCY_META[currency].label, 'info');
                }}
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>{CURRENCY_META[code].label}</option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="set-eng-goal">Daily English study goal (minutes)</FieldLabel>
              <Input
                id="set-eng-goal"
                type="number"
                min={10}
                max={240}
                value={state.settings.englishDailyGoalMinutes}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      englishDailyGoalMinutes: Math.max(10, Number(e.target.value) || 45),
                    },
                  }))
                }
              />
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Notifications</h2>
            {[
              { key: 'notificationsEnabled' as const, label: 'Enable in-app reminders' },
              { key: 'deadlineReminders' as const, label: 'Task & event deadline alerts' },
              { key: 'habitReminders' as const, label: 'Daily habit check-in nudges' },
              { key: 'weeklyReportDigest' as const, label: 'Weekly analytics summary' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                <input
                  type="checkbox"
                  checked={state.settings[item.key]}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, [item.key]: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-violet-600 rounded cursor-pointer"
                />
              </label>
            ))}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Data Export & Backup</h2>
            <p className="text-xs text-slate-500">
              All records are persisted locally in this browser. Export CSV spreadsheets or save a full JSON backup anytime.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  downloadTextFile('my2027-transactions.csv', buildTransactionsCsv(state.transactions), 'text/csv;charset=utf-8');
                  toast('Exported CSV', 'my2027-transactions.csv');
                }}
              >
                <Download className="w-3.5 h-3.5" /> Finance CSV
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  downloadTextFile('my2027-tasks.csv', buildTasksCsv(state.tasks), 'text/csv;charset=utf-8');
                  toast('Exported CSV', 'my2027-tasks.csv');
                }}
              >
                <Download className="w-3.5 h-3.5" /> Tasks CSV
              </Button>
              <Button variant="secondary" size="sm" onClick={handleBackupJson}>
                <Download className="w-3.5 h-3.5" /> JSON Backup
              </Button>
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="w-3.5 h-3.5" /> Restore JSON
              </Button>
              <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="ghost"
                size="sm"
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                onClick={() =>
                  confirm({
                    title: 'Reset workspace to demo data',
                    message: 'This will replace your current local changes with the initial MY 2027 starter dataset.',
                    confirmLabel: 'Reset Data',
                    destructive: true,
                    onConfirm: resetDemoData,
                  })
                }
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset to Default Data
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
