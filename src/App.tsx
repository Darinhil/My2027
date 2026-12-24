import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { OverviewView } from './components/views/OverviewView';
import { GoalsView } from './components/views/GoalsView';
import { PlannerView } from './components/views/PlannerView';
import { CalendarView } from './components/views/CalendarView';
import { TasksView } from './components/views/TasksView';
import { CareerView } from './components/views/CareerView';
import { ProgrammingView } from './components/views/ProgrammingView';
import { EnglishView } from './components/views/EnglishView';
import { EducationView } from './components/views/EducationView';
import { FinanceView } from './components/views/FinanceView';
import { HealthView } from './components/views/HealthView';
import { HabitsView } from './components/views/HabitsView';
import { JournalView } from './components/views/JournalView';
import { ReportsView } from './components/views/ReportsView';
import { SettingsView } from './components/views/SettingsView';

function WorkspaceContent() {
  const { activeModule } = useApp();
  const [quickAddSignal, setQuickAddSignal] = useState<{
    tab: 'task' | 'goal' | 'expense' | 'journal';
    nonce: number;
  } | null>(null);

  const handleQuickAdd = (tab: 'task' | 'goal' | 'expense' | 'journal') => {
    setQuickAddSignal({ tab, nonce: Date.now() });
  };

  const renderView = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewView onQuickAdd={handleQuickAdd} />;
      case 'goals':
        return <GoalsView />;
      case 'planner':
        return <PlannerView />;
      case 'calendar':
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'career':
        return <CareerView />;
      case 'programming':
        return <ProgrammingView />;
      case 'english':
        return <EnglishView />;
      case 'education':
        return <EducationView />;
      case 'finance':
        return <FinanceView />;
      case 'health':
        return <HealthView />;
      case 'habits':
        return <HabitsView />;
      case 'journal':
        return <JournalView />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <OverviewView onQuickAdd={handleQuickAdd} />;
    }
  };

  return <AppShell quickAddSignal={quickAddSignal}>{renderView()}</AppShell>;
}

export default function App() {
  return (
    <AppProvider>
      <WorkspaceContent />
    </AppProvider>
  );
}
