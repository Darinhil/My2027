import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Target,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  Briefcase,
  Code2,
  Languages,
  GraduationCap,
  Wallet,
  HeartPulse,
  Flame,
  BookOpen,
  BarChart3,
  Settings,
  Search,
  Bell,
  Plus,
  Sun,
  Moon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ModuleId } from '../../types';
import { cn } from '../../utils/helpers';
import { ConfirmDialog, ToastViewport, ViewSkeleton } from '../ui/Primitives';
import { QuickAddModal, SearchModal } from '../modals/GlobalModals';

export interface NavItem {
  id: ModuleId;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
  { id: 'goals', label: 'My Goals', group: 'Workspace', icon: Target },
  { id: 'planner', label: 'Daily Planner', group: 'Workspace', icon: CalendarCheck },
  { id: 'calendar', label: 'Calendar', group: 'Workspace', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', group: 'Workspace', icon: CheckSquare },
  { id: 'career', label: 'Career', group: 'Growth', icon: Briefcase },
  { id: 'programming', label: 'Programming', group: 'Growth', icon: Code2 },
  { id: 'english', label: 'English Learning', group: 'Growth', icon: Languages },
  { id: 'education', label: 'Education', group: 'Growth', icon: GraduationCap },
  { id: 'finance', label: 'Finance', group: 'Life', icon: Wallet },
  { id: 'health', label: 'Health', group: 'Life', icon: HeartPulse },
  { id: 'habits', label: 'Habits', group: 'Life', icon: Flame },
  { id: 'journal', label: 'Journal', group: 'Life', icon: BookOpen },
  { id: 'reports', label: 'Reports', group: 'System', icon: BarChart3 },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

const GROUPS = ['Workspace', 'Growth', 'Life', 'System'];

export const AppShell: React.FC<{
  children: React.ReactNode;
  quickAddSignal?: { tab: 'task' | 'goal' | 'expense' | 'journal'; nonce: number } | null;
}> = ({ children, quickAddSignal }) => {
  const {
    state,
    updateState,
    activeModule,
    setActiveModule,
    toggleTheme,
    toasts,
    dismissToast,
    pendingConfirm,
    closeConfirm,
    isLoadingView,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickTab, setQuickTab] = useState<'task' | 'goal' | 'expense' | 'journal'>('task');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const collapsed = state.settings.sidebarCollapsed;
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (quickAddSignal) {
      setQuickTab(quickAddSignal.tab);
      setQuickOpen(true);
    }
  }, [quickAddSignal]);

  // Keyboard shortcut Cmd/Ctrl + K for Search, Escape to close popovers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    if (!notifOpen && !profileOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileOpen && profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [notifOpen, profileOpen]);

  const currentDateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const activeItem = NAV_ITEMS.find((i) => i.id === activeModule) ?? NAV_ITEMS[0];

  const handleMarkAllRead = () => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const toggleSidebarCollapse = () => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, sidebarCollapsed: !prev.settings.sidebarCollapsed },
    }));
  };

  const renderNavLinks = (isMobile = false) => (
    <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
      {GROUPS.map((group) => {
        const items = NAV_ITEMS.filter((item) => item.group === group);
        return (
          <div key={group}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                {group}
              </p>
            )}
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    title={collapsed && !isMobile ? item.label : undefined}
                    onClick={() => {
                      setActiveModule(item.id);
                      if (isMobile) setMobileOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[38px]',
                      collapsed && !isMobile && 'justify-center px-0',
                      active
                        ? 'bg-violet-50 text-violet-900 dark:bg-violet-500/15 dark:text-violet-200 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0',
                        active
                          ? 'text-violet-700 dark:text-violet-300'
                          : 'text-slate-400 dark:text-slate-500'
                      )}
                    />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col sticky top-0 h-screen bg-[var(--bg-chrome)] border-r border-[var(--border-subtle)] shrink-0 transition-[width] duration-200',
          collapsed ? 'w-[68px]' : 'w-[244px]'
        )}
      >
        <div className="h-15 flex items-center justify-between px-4 border-b border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('overview')}
            className={cn(
              'flex items-center gap-2.5 font-display font-bold tracking-tight text-slate-900 dark:text-white cursor-pointer whitespace-nowrap',
              collapsed && 'mx-auto'
            )}
          >
            <span className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-violet-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
              27
            </span>
            {!collapsed && <span className="text-[15px]">MY 2027</span>}
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {renderNavLinks(false)}

        {collapsed && (
          <div className="p-3 border-t border-[var(--border-subtle)] flex justify-center">
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              aria-label="Expand sidebar"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] bg-[var(--bg-chrome)] border-r border-[var(--border-subtle)] flex flex-col h-full animate-panel-in">
            <div className="h-15 flex items-center justify-between px-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5 font-display font-bold text-slate-900 dark:text-white">
                <span className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-violet-600 text-white flex items-center justify-center text-xs font-bold">
                  27
                </span>
                <span>MY 2027</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-15 bg-[var(--bg-chrome)]/95 backdrop-blur border-b border-[var(--border-subtle)] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                {activeItem.group}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                {activeItem.label}
              </span>
              <span className="hidden md:inline text-slate-300 dark:text-slate-700 ml-2" aria-hidden="true">·</span>
              <span className="hidden md:inline text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {currentDateLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspace"
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:border-[var(--border-strong)] transition-colors cursor-pointer min-h-[36px]"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Search...</span>
              <kbd className="hidden md:inline font-mono text-[11px] text-slate-400 border border-[var(--border-subtle)] rounded px-1">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                setQuickTab('task');
                setQuickOpen(true);
              }}
              aria-label="Quick add"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Add</span>
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl shadow-xl z-40 animate-panel-in">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs text-violet-700 dark:text-violet-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {state.notifications.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-center text-slate-500">All caught up.</p>
                    ) : (
                      state.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            updateState((prev) => ({
                              ...prev,
                              notifications: prev.notifications.map((x) =>
                                x.id === n.id ? { ...x, read: true } : x
                              ),
                            }));
                            setActiveModule(n.module);
                            setNotifOpen(false);
                          }}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer',
                            !n.read && 'bg-violet-50/40 dark:bg-violet-950/20'
                          )}
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={state.settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
            >
              {state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Profile menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {!avatarFailed && state.profile.avatarUrl ? (
                  <img
                    src={state.profile.avatarUrl}
                    alt={state.profile.name}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-8 h-8 rounded-full object-cover border border-[var(--border-subtle)]"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-violet-600 text-white text-xs font-semibold flex items-center justify-center">
                    DT
                  </div>
                )}
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl shadow-xl z-40 py-2 animate-panel-in">
                  <div className="px-4 py-2 border-b border-[var(--border-subtle)]">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {state.profile.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {state.profile.roleTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModule('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Profile & Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModule('reports');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    2027 Analytics Report
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {isLoadingView ? <ViewSkeleton /> : children}
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>MY 2027 — Design Your Life. Build Your Future.</span>
          <span>Saved locally · Export backups in Settings</span>
        </footer>
      </div>

      <QuickAddModal open={quickOpen} initialTab={quickTab} onClose={() => setQuickOpen(false)} />
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        navLabels={NAV_ITEMS.map((i) => ({ id: i.id, label: i.label, group: i.group }))}
      />
      <ConfirmDialog pending={pendingConfirm} onClose={closeConfirm} />
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
