import { useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Bell, CheckCircle2, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Empty, Spinner, Tabs } from '../components/ui';
import { ago, cn } from '../lib/utils';
import type { Alert } from '../types';

export default function Alerts() {
  const farm = useFarm();
  const save = useSave('alerts');
  const [tab, setTab] = useState<'open' | 'all'>('open');
  const rows = useRows<Alert>('alerts', ['30d'], (q) =>
    q.gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString())
      .order('created_at', { ascending: false })
      .limit(200),
  );
  const list = (rows.data ?? []).filter((a) => tab === 'all' || !a.resolved);
  const openCount = (rows.data ?? []).filter((a) => !a.resolved).length;
  const dangerCount = (rows.data ?? []).filter((a) => !a.resolved && a.severity === 'danger').length;
  const cautionCount = openCount - dangerCount;

  if (rows.isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>;

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className={cn(
        'relative overflow-hidden rounded-2xl px-5 py-5 shadow-md',
        dangerCount > 0
          ? 'bg-gradient-to-r from-red-700 via-red-600 to-rose-600'
          : openCount > 0
          ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500'
          : 'bg-gradient-to-r from-slate-800 via-slate-700 to-teal-800',
      )}>
        <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={cn(
              'grid h-11 w-11 place-items-center rounded-xl shadow-lg',
              dangerCount > 0 ? 'bg-red-900/40 ring-1 ring-red-400/40' : openCount > 0 ? 'bg-amber-900/40 ring-1 ring-amber-400/40' : 'bg-white/10',
            )}>
              {dangerCount > 0
                ? <ShieldAlert className="h-6 w-6 text-white" />
                : openCount > 0
                ? <AlertTriangle className="h-6 w-6 text-white" />
                : <ShieldCheck className="h-6 w-6 text-white" />}
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">Alerts</h1>
              <p className="text-xs text-white/70">
                Raised when a reading is outside the safe range
              </p>
            </div>
          </div>

          {/* Summary pills */}
          <div className="flex flex-wrap gap-2">
            {dangerCount > 0 && (
              <span className="flex items-center gap-1.5 rounded-full bg-red-900/50 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-red-400/30">
                <span className="h-2 w-2 rounded-full bg-red-300" />{dangerCount} danger
              </span>
            )}
            {cautionCount > 0 && (
              <span className="flex items-center gap-1.5 rounded-full bg-amber-900/50 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-amber-400/30">
                <span className="h-2 w-2 rounded-full bg-yellow-300" />{cautionCount} caution
              </span>
            )}
            {openCount === 0 && (
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-700/50 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-emerald-400/30">
                <CheckCircle2 className="h-3.5 w-3.5" /> All clear
              </span>
            )}
          </div>
        </div>
      </div>

      <Tabs
        tabs={[{ id: 'open', label: `Open (${openCount})` }, { id: 'all', label: 'Last 30 days' }]}
        value={tab}
        onChange={setTab}
      />

      {list.length === 0 ? (
        <Empty
          icon={<Bell className="h-7 w-7" />}
          title="No alerts"
          text="Your ponds are in the safe range. Keep logging water readings daily."
        />
      ) : (
        <div className="space-y-3">
          {list.map((a) => {
            const isResolved = a.resolved;
            const isDanger = !isResolved && a.severity === 'danger';
            const isCaution = !isResolved && a.severity === 'caution';
            return (
              <div
                key={a.id}
                className={cn(
                  'rounded-2xl border p-4 shadow-sm transition',
                  isResolved
                    ? 'border-slate-200 bg-white'
                    : isDanger
                    ? 'border-red-200 bg-red-50 shadow-red-100'
                    : 'border-amber-200 bg-amber-50 shadow-amber-100',
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className={cn(
                    'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                    isResolved ? 'bg-slate-100 text-slate-400'
                    : isDanger ? 'bg-red-100 text-red-600'
                    : 'bg-amber-100 text-amber-600',
                  )}>
                    {isResolved
                      ? <CheckCircle2 className="h-5 w-5" />
                      : isDanger
                      ? <ShieldAlert className="h-5 w-5" />
                      : <AlertTriangle className="h-5 w-5" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
                        isResolved ? 'bg-slate-100 text-slate-500'
                        : isDanger ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-700',
                      )}>
                        {isResolved ? 'Resolved' : a.severity}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {farm.ponds.find((p) => p.id === a.pond_id)?.name ?? 'Pond'}
                      </span>
                    </div>

                    <p className={cn(
                      'mt-1.5 font-semibold',
                      isDanger ? 'text-red-900' : isCaution ? 'text-amber-900' : 'text-slate-700',
                    )}>
                      {a.message}
                    </p>

                    {!isResolved && a.action && (
                      <p className={cn(
                        'mt-1 text-sm',
                        isDanger ? 'text-red-700' : 'text-amber-700',
                      )}>
                        <span className="font-semibold">Action:</span> {a.action}
                      </p>
                    )}

                    <p className="mt-1.5 text-xs text-slate-400">
                      {ago(a.created_at)}
                      {a.emailed_at && ' · emailed'}
                      {isResolved && a.resolved_at && ` · resolved ${ago(a.resolved_at)}`}
                    </p>
                  </div>

                  {!isResolved && (
                    <Button
                      variant="secondary"
                      className="shrink-0 !px-3 !py-1.5 text-xs"
                      onClick={() =>
                        save.update.mutate(
                          { id: a.id, resolved: true, resolved_at: new Date().toISOString() },
                          { onSuccess: () => toast.success('Resolved') },
                        )
                      }
                    >
                      <Shield className="h-3.5 w-3.5" /> Resolve
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
