import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Level } from '@core';
import { cn } from '../lib/utils';

export const LEVEL: Record<Level, { label: string; chip: string; dot: string; box: string }> = {
  good: { label: 'Safe', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500', box: 'border-emerald-200 bg-emerald-50 text-emerald-900' },
  caution: { label: 'Caution', chip: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500', box: 'border-amber-200 bg-amber-50 text-amber-900' },
  danger: { label: 'Danger', chip: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-500', box: 'border-red-200 bg-red-50 text-red-900' },
};

export function Button({ variant = 'primary', loading, className, children, disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; loading?: boolean }) {
  const v = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 shadow-sm',
    secondary: 'bg-white dark:bg-[#141c2e] text-slate-700 dark:text-[#e5edf7] border border-slate-200 dark:border-[#243049] hover:bg-slate-50 dark:hover:bg-[#1a2540]',
    danger: 'bg-red-600 text-white hover:bg-red-700 dark:bg-[#f87171] dark:text-[#2d1517] dark:hover:opacity-90',
    ghost: 'text-slate-600 dark:text-[#8ea0b8] hover:bg-slate-100 dark:hover:bg-[#1a2540]',
  }[variant];
  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold',
        'transition-all duration-150 ease-in-out',
        'active:scale-[0.97]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:ring-offset-1',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
        v,
        className,
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {loading ? null : children}
    </button>
  );
}

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('rounded-2xl border border-slate-200 dark:border-[#243049] bg-white dark:bg-[#141c2e] p-4 shadow-sm sm:p-5 transition-shadow hover:shadow-md', className)}>{children}</div>
);

export const inputCls = 'w-full rounded-xl border border-slate-200 dark:border-[#243049] bg-white dark:bg-[#101828] px-3 py-2.5 text-sm text-slate-800 dark:text-[#e5edf7] placeholder:text-slate-400 dark:placeholder:text-[#8ea0b8] focus:border-brand-500 dark:focus:border-[#2dd4a7] focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:focus:ring-[#2dd4a7]/20';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((p, ref) => <input ref={ref} {...p} className={cn(inputCls, p.className)} />);
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cn(inputCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn(inputCls, 'min-h-[84px]', p.className)} />;

export function Fld({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-[#8ea0b8]">{label}</span>
      {children}
      {error
        ? <span className="mt-1 block text-xs text-red-600 dark:text-[#f87171]">{error}</span>
        : hint && <span className="mt-1 block text-xs text-slate-400 dark:text-[#8ea0b8]">{hint}</span>
      }
    </label>
  );
}

export function useFields<T extends Record<string, any>>(init: T) {
  const [v, setV] = useState<T>(init);
  const set = (k: keyof T, val: any) => setV((s) => ({ ...s, [k]: val }));
  const bind = (k: keyof T & string) => ({
    value: (v[k] ?? '') as any,
    onChange: (e: any) => set(k, e.target.type === 'checkbox' ? e.target.checked : e.target.value),
  });
  return { v, set, bind, setAll: setV };
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={cn(
          'max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white dark:bg-[#141c2e] p-5 shadow-xl animate-modal-enter sm:rounded-3xl',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl',
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 id="modal-title" className="text-lg font-bold text-slate-900 dark:text-[#e5edf7]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 dark:text-[#8ea0b8] hover:bg-slate-100 dark:hover:bg-[#1a2540] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 transition-all duration-150"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const LevelBadge = ({ level, children }: { level: Level; children?: ReactNode }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1', LEVEL[level].chip)}>
    <span className={cn('h-1.5 w-1.5 rounded-full', LEVEL[level].dot)} />{children ?? LEVEL[level].label}
  </span>
);

export const Notice = ({ level = 'good', children, className }: { level?: Level; children: ReactNode; className?: string }) => (
  <div className={cn('rounded-xl border px-3.5 py-3 text-sm leading-relaxed', LEVEL[level].box, className)}>{children}</div>
);

export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cn('h-6 w-6 animate-spin text-brand-600', className)} />;
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded-xl',
        'bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200',
        'dark:from-[#1a2540] dark:via-[#243049] dark:to-[#1a2540]',
        className,
      )}
    />
  );
}

export function SkeletonCard() {
  return (
    <Card className="space-y-3">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
    </Card>
  );
}

export function SkeletonRow() {
  return (
    <tr>
      <Td><Skeleton className="h-3 w-24" /></Td>
      <Td><Skeleton className="h-3 w-16" /></Td>
      <Td><Skeleton className="h-3 w-20" /></Td>
    </tr>
  );
}



export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 dark:border-[#243049] bg-white dark:bg-[#141c2e] px-6 py-10 text-center">
      {icon && <div className="mb-3 rounded-2xl bg-brand-50 dark:bg-[#12332b] p-3 text-brand-600 dark:text-[#2dd4a7]">{icon}</div>}
      <p className="font-semibold text-slate-800 dark:text-[#e5edf7]">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-[#8ea0b8]">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Stat = ({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Level }) => (
  <div className="rounded-2xl border border-slate-200 dark:border-[#243049] bg-white dark:bg-[#141c2e] p-4 shadow-sm transition-shadow hover:shadow-md">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-[#8ea0b8]">{label}</p>
    <p className={cn('mt-1 text-2xl font-extrabold text-slate-900 dark:text-[#e5edf7]', tone === 'danger' && 'text-red-600 dark:text-[#f87171]', tone === 'caution' && 'text-amber-600 dark:text-[#fbbf24]', tone === 'good' && 'text-emerald-600 dark:text-[#34d399]')}>{value}</p>
    {sub && <p className="mt-0.5 text-xs text-slate-500 dark:text-[#8ea0b8]">{sub}</p>}
  </div>
);

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100 dark:bg-[#0b1220] p-1">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)} className={cn('whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-150', value === t.id ? 'bg-white dark:bg-[#1a2540] text-brand-700 dark:text-[#2dd4a7] shadow-sm' : 'text-slate-500 dark:text-[#8ea0b8] hover:text-slate-800 dark:hover:text-[#e5edf7]')}>{t.label}</button>
      ))}
    </div>
  );
}

export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#e5edf7]">{title}</h1>{subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-[#8ea0b8]">{subtitle}</p>}</div>
    {actions}
  </div>
);

export const Th = ({ children }: { children?: ReactNode }) => <th className="whitespace-nowrap px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-[#8ea0b8]">{children}</th>;
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cn('whitespace-nowrap px-3 py-2.5 text-sm text-slate-700 dark:text-[#e5edf7]', className)}>{children}</td>;
