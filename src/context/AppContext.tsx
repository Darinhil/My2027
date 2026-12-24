import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AppState, ModuleId } from '../types';
import { buildSeedState } from '../data/seedData';
import { createId } from '../utils/helpers';

const STORAGE_KEY = 'my2027_app_state_v1';
const THEME_KEY = 'my2027_theme';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface AppContextValue {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  updateState: (updater: (prev: AppState) => AppState) => void;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  toast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  confirm: (options: ConfirmOptions) => void;
  pendingConfirm: ConfirmOptions | null;
  closeConfirm: () => void;
  resetDemoData: () => void;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  toggleTheme: () => void;
  isLoadingView: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const seed = buildSeedState();
      return {
        ...seed,
        ...parsed,
        profile: { ...seed.profile, ...(parsed.profile ?? {}) },
        settings: { ...seed.settings, ...(parsed.settings ?? {}) },
        healthTargets: { ...seed.healthTargets, ...(parsed.healthTargets ?? {}) },
      };
    }
  } catch {
    // Fallback cleanly to seed state if storage is corrupt
  }
  return buildSeedState();
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [activeModule, setActiveModuleState] = useState<ModuleId>('overview');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmOptions | null>(null);
  const [isLoadingView, setIsLoadingView] = useState(false);

  // Persist state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, state.settings.theme);
    } catch {
      // Ignore
    }
  }, [state.settings.theme]);

  const setActiveModule = useCallback((module: ModuleId) => {
    setActiveModuleState(module);
    setIsLoadingView(true);
    const t = window.setTimeout(() => setIsLoadingView(false), 90);
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => window.clearTimeout(t);
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => updater(prev));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'success') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    setPendingConfirm(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setPendingConfirm(null);
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildSeedState();
    setState((prev) => ({
      ...fresh,
      settings: { ...fresh.settings, theme: prev.settings.theme },
    }));
    toast('Demo data restored', 'All sections have been reset to the default 2027 workspace.', 'info');
  }, [toast]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<AppState>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.goals) || !Array.isArray(parsed.tasks)) {
          return { ok: false, error: 'Invalid backup structure. Expected a MY 2027 JSON export.' };
        }
        const seed = buildSeedState();
        setState({
          ...seed,
          ...parsed,
          profile: { ...seed.profile, ...(parsed.profile ?? {}) },
          settings: { ...seed.settings, ...(parsed.settings ?? {}) },
          healthTargets: { ...seed.healthTargets, ...(parsed.healthTargets ?? {}) },
        });
        toast('Backup restored', 'Your MY 2027 workspace data has been imported.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON file. Please check the file contents.' };
      }
    },
    [toast]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      setState,
      updateState,
      activeModule,
      setActiveModule,
      toast,
      toasts,
      dismissToast,
      confirm,
      pendingConfirm,
      closeConfirm,
      resetDemoData,
      importBackupJson,
      toggleTheme,
      isLoadingView,
    }),
    [
      state,
      updateState,
      activeModule,
      setActiveModule,
      toast,
      toasts,
      dismissToast,
      confirm,
      pendingConfirm,
      closeConfirm,
      resetDemoData,
      importBackupJson,
      toggleTheme,
      isLoadingView,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
