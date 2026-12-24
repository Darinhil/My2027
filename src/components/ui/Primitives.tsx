import React, { useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { cn } from '../../utils/helpers';
import type { ConfirmOptions, ToastMessage } from '../../context/AppContext';

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
          {subtitle}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
    )}
  </div>
);

function hasClassToken(className: string | undefined, pattern: RegExp): boolean {
  if (!className) return false;
  return className.split(/\s+/).some((token) => pattern.test(token));
}

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <section
    className={cn(
      'bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none',
      !hasClassToken(className, /^p-/) && 'p-5',
      className
    )}
  >
    {children}
  </section>
);

export const CardHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, action, className }) => (
  <div className={cn('flex items-start justify-between gap-3 mb-4', className)}>
    <div className="min-w-0">
      <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'secondary', size = 'md', className, type = 'button', ...props }) => {
  const styles = {
    primary:
      'bg-slate-900 text-white hover:bg-slate-800 dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500',
    accent:
      'bg-violet-700 text-white hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500',
    secondary:
      'bg-[var(--bg-card)] text-slate-700 border border-[var(--border-subtle)] hover:bg-slate-50 hover:border-[var(--border-strong)] dark:text-slate-200 dark:hover:bg-slate-800/70',
    ghost:
      'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500',
  };

  const sizes = {
    sm: cn(
      !hasClassToken(className, /^px-/) && 'px-3',
      !hasClassToken(className, /^py-/) && 'py-1.5',
      !hasClassToken(className, /^text-(xs|sm|base|lg|xl|\[)/) && 'text-xs',
      !hasClassToken(className, /^min-h-/) && 'min-h-[34px]'
    ),
    md: cn(
      !hasClassToken(className, /^px-/) && 'px-4',
      !hasClassToken(className, /^py-/) && 'py-2',
      !hasClassToken(className, /^text-(xs|sm|base|lg|xl|\[)/) && 'text-sm',
      !hasClassToken(className, /^min-h-/) && 'min-h-[38px]'
    ),
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        styles[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

export const FieldLabel: React.FC<{
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
}> = ({ htmlFor, children, required }) => (
  <label
    htmlFor={htmlFor}
    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
  >
    {children}
    {required && <span className="text-rose-600 dark:text-rose-400 ml-0.5">*</span>}
  </label>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className,
  ...props
}) => (
  <input
    className={cn(
      'rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 hover:border-[var(--border-strong)] focus:border-violet-600 dark:focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-600/15 transition-colors',
      !hasClassToken(className, /^w-/) && 'w-full',
      !hasClassToken(className, /^p(x)?-/) && 'px-3',
      !hasClassToken(className, /^p(y)?-/) && 'py-2',
      !hasClassToken(className, /^text-(xs|sm|base|lg|xl|\[)/) && 'text-sm',
      !hasClassToken(className, /^min-h-/) && 'min-h-[38px]',
      className
    )}
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className,
  ...props
}) => (
  <select
    className={cn(
      'rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-slate-900 dark:text-slate-100 hover:border-[var(--border-strong)] focus:border-violet-600 dark:focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-600/15 transition-colors cursor-pointer',
      !hasClassToken(className, /^w-/) && 'w-full',
      !hasClassToken(className, /^p(x)?-/) && 'px-3',
      !hasClassToken(className, /^p(y)?-/) && 'py-2',
      !hasClassToken(className, /^text-(xs|sm|base|lg|xl|\[)/) && 'text-sm',
      !hasClassToken(className, /^min-h-/) && 'min-h-[38px]',
      className
    )}
    {...props}
  />
);

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className,
  ...props
}) => (
  <textarea
    className={cn(
      'rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 hover:border-[var(--border-strong)] focus:border-violet-600 dark:focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-600/15 transition-colors resize-y',
      !hasClassToken(className, /^w-/) && 'w-full',
      !hasClassToken(className, /^p(x)?-/) && 'px-3',
      !hasClassToken(className, /^p(y)?-/) && 'py-2',
      !hasClassToken(className, /^text-(xs|sm|base|lg|xl|\[)/) && 'text-sm',
      className
    )}
    {...props}
  />
);

export const ProgressBar: React.FC<{
  value: number;
  tone?: 'violet' | 'emerald' | 'amber' | 'slate';
  height?: 'sm' | 'md';
  label?: string;
}> = ({ value, tone = 'violet', height = 'sm', label }) => {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const fill = {
    violet: 'bg-violet-600 dark:bg-violet-400',
    emerald: 'bg-emerald-600 dark:bg-emerald-400',
    amber: 'bg-amber-500 dark:bg-amber-400',
    slate: 'bg-slate-800 dark:bg-slate-300',
  }[tone];

  return (
    <div
      className={cn(
        'w-full rounded-full bg-slate-100 dark:bg-slate-800/90 overflow-hidden',
        height === 'sm' ? 'h-1.5' : 'h-2'
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
    >
      <div
        className={cn('h-full w-full rounded-full transition-transform duration-300 ease-out origin-left', fill)}
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}> = ({ icon, title, description, actionLabel, onAction, compact }) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center px-4 text-center border border-dashed border-[var(--border-subtle)] rounded-xl bg-[var(--bg-subtle)]/50',
      compact ? 'py-7' : 'py-11'
    )}
  >
    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800/90 border border-[var(--border-subtle)] text-slate-500 dark:text-slate-400 flex items-center justify-center mb-2.5">
      {icon}
    </div>
    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <Button variant="primary" size="sm" onClick={onAction} className="mt-4">
        {actionLabel}
      </Button>
    )}
  </div>
);

export const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
}) => (
  <div
    role="tablist"
    aria-label={ariaLabel}
    className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/70 rounded-lg border border-transparent dark:border-[var(--border-subtle)]"
  >
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          role="tab"
          aria-selected={active}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            'px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer',
            active
              ? 'bg-[var(--bg-card)] text-slate-900 dark:text-slate-50 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          )}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'md', children }) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl shadow-2xl max-h-[88vh] flex flex-col animate-panel-in',
          widths
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-subtle)] shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  pending: ConfirmOptions | null;
  onClose: () => void;
}> = ({ pending, onClose }) => {
  if (!pending) return null;
  return (
    <Modal open={!!pending} onClose={onClose} title={pending.title} size="sm">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
          {pending.message}
        </p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={pending.destructive === false ? 'primary' : 'danger'}
          size="sm"
          onClick={() => {
            pending.onConfirm();
            onClose();
          }}
        >
          {pending.confirmLabel ?? 'Confirm'}
        </Button>
      </div>
    </Modal>
  );
};

export const ToastViewport: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))]"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'warning'
            ? AlertTriangle
            : t.tone === 'error'
            ? AlertCircle
            : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : t.tone === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : t.tone === 'error'
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-violet-600 dark:text-violet-400';

        return (
          <div
            key={t.id}
            className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-lg animate-panel-in"
          >
            <Icon className={cn('w-4 h-4 mt-0.5 shrink-0', iconColor)} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t.title}</p>
              {t.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const ViewSkeleton: React.FC = () => (
  <div className="space-y-4 animate-skeleton" aria-busy="true" aria-label="Loading view">
    <div className="h-8 w-56 rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 rounded-xl bg-slate-200/60 dark:bg-slate-800/60" />
      ))}
    </div>
    <div className="h-64 rounded-xl bg-slate-200/50 dark:bg-slate-800/50" />
  </div>
);

export const MetaText: React.FC<{ items: Array<string | number | null | undefined>; className?: string }> = ({
  items,
  className,
}) => {
  const valid = items.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (valid.length === 0) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400', className)}>
      {valid.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span aria-hidden="true">·</span>}
          <span>{item}</span>
        </React.Fragment>
      ))}
    </div>
  );
};

export function priorityTextClass(priority: string): string {
  switch (priority) {
    case 'Urgent':
      return 'text-rose-700 dark:text-rose-400 font-medium';
    case 'High':
      return 'text-amber-700 dark:text-amber-400 font-medium';
    case 'Medium':
      return 'text-violet-700 dark:text-violet-400 font-medium';
    default:
      return 'text-slate-600 dark:text-slate-400';
  }
}

export function statusTextClass(status: string): string {
  switch (status) {
    case 'Completed':
    case 'Deployed':
    case 'Offer':
      return 'text-emerald-700 dark:text-emerald-400 font-medium';
    case 'In Progress':
    case 'Interview':
    case 'Active':
      return 'text-violet-700 dark:text-violet-400 font-medium';
    case 'Cancelled':
    case 'Rejected':
      return 'text-rose-700 dark:text-rose-400 font-medium';
    case 'On Hold':
    case 'Pending':
      return 'text-amber-700 dark:text-amber-400 font-medium';
    default:
      return 'text-slate-600 dark:text-slate-400 font-medium';
  }
}
