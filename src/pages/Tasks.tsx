import { useState } from 'react';
import toast from 'react-hot-toast';
import { Bot, CalendarClock, Check, ListChecks, Plus, Trash2, Wrench } from 'lucide-react';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Card, Empty, Fld, Input, Select, Spinner, useFields } from '../components/ui';
import { cn, fmtDate, todayISO } from '../lib/utils';
import type { Task } from '../types';

const PRIORITY_COLOR: Record<string, string> = {
  high: 'bg-red-100 text-red-700 border-red-200',
  normal: 'bg-slate-100 text-slate-600 border-slate-200',
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function Tasks() {
  const farm = useFarm();
  const save = useSave('tasks');
  const done = useRows<Task>('tasks', ['done'], (q) =>
    q.eq('done', true).order('done_at', { ascending: false }).limit(10),
  );
  const { v, bind, setAll } = useFields({ title: '', pond_id: '', due_on: todayISO() });
  const [showDone, setShowDone] = useState(false);
  const today = todayISO();

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save.insert.mutateAsync({ title: v.title, pond_id: v.pond_id || null, due_on: v.due_on, source: 'manual' });
      setAll({ title: '', pond_id: '', due_on: todayISO() });
    } catch (err: any) { toast.error(err.message); }
  };

  const pondName = (id: string | null) => farm.ponds.find((p) => p.id === id)?.name;

  const overdue = farm.tasks.filter((t) => t.due_on < today);
  const dueToday = farm.tasks.filter((t) => t.due_on === today);
  const upcoming = farm.tasks.filter((t) => t.due_on > today);

  if (farm.loading) return <div className="grid place-items-center py-20"><Spinner /></div>;

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-900 px-5 py-5 shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-indigo-500/20 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-24 w-24 rounded-full bg-brand-500/20 blur-2xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-500/20 ring-1 ring-indigo-400/30">
              <ListChecks className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">Tasks</h1>
              <p className="text-xs text-white/60">System reminders, AI plans &amp; your own tasks</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {overdue.length > 0 && (
              <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold text-red-200 ring-1 ring-red-400/30">
                {overdue.length} overdue
              </span>
            )}
            {dueToday.length > 0 && (
              <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200 ring-1 ring-amber-400/30">
                {dueToday.length} due today
              </span>
            )}
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
              {farm.tasks.length} total open
            </span>
          </div>
        </div>
      </div>

      {/* ── Add task ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-3 text-sm font-bold text-slate-700 flex items-center gap-2">
          <Plus className="h-4 w-4 text-brand-600" /> Add a task
        </p>
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-5">
          <Fld label="Task" className="sm:col-span-2">
            <Input required placeholder="e.g. Buy 10 bags of grower feed" {...bind('title')} />
          </Fld>
          <Fld label="Pond">
            <Select {...bind('pond_id')}>
              <option value="">None</option>
              {farm.ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Fld>
          <Fld label="Due">
            <Input type="date" {...bind('due_on')} />
          </Fld>
          <div className="flex items-end">
            <Button type="submit" className="w-full" loading={save.insert.isPending}>Add</Button>
          </div>
        </form>
      </div>

      {/* ── Task list ── */}
      {farm.tasks.length === 0 ? (
        <Empty
          icon={<ListChecks className="h-7 w-7" />}
          title="All caught up"
          text="Daily reminders appear automatically. AI plans can be added from the Insights page."
        />
      ) : (
        <div className="space-y-5">
          {/* Overdue */}
          {overdue.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-red-600">
                <CalendarClock className="h-3.5 w-3.5" /> Overdue
              </p>
              <TaskGroup tasks={overdue} today={today} farm={farm} save={save} pondName={pondName} />
            </div>
          )}

          {/* Due today */}
          {dueToday.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-600">
                <CalendarClock className="h-3.5 w-3.5" /> Due today
              </p>
              <TaskGroup tasks={dueToday} today={today} farm={farm} save={save} pondName={pondName} />
            </div>
          )}

          {/* Upcoming */}
          {upcoming.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                <CalendarClock className="h-3.5 w-3.5" /> Upcoming
              </p>
              <TaskGroup tasks={upcoming} today={today} farm={farm} save={save} pondName={pondName} />
            </div>
          )}
        </div>
      )}

      {/* ── Completed ── */}
      <button
        className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-slate-600 transition"
        onClick={() => setShowDone(!showDone)}
      >
        <Check className="h-4 w-4" />
        {showDone ? 'Hide' : 'Show'} recently completed
      </button>
      {showDone && (
        <div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50 p-3">
          {(done.data ?? []).map((t) => (
            <p key={t.id} className="text-sm text-slate-400 line-through">{t.title}</p>
          ))}
          {!done.data?.length && <p className="text-sm text-slate-400">Nothing completed yet.</p>}
        </div>
      )}
    </div>
  );
}

function TaskGroup({ tasks, today, farm, save, pondName }: {
  tasks: Task[];
  today: string;
  farm: any;
  save: any;
  pondName: (id: string | null) => string | undefined;
}) {
  return (
    <div className="space-y-2">
      {tasks.map((t) => {
        const isOverdue = t.due_on < today;
        return (
          <div
            key={t.id}
            className={cn(
              'flex items-start gap-3 rounded-2xl border p-3.5 shadow-sm transition',
              isOverdue ? 'border-red-100 bg-red-50' : 'border-slate-200 bg-white',
            )}
          >
            <button
              onClick={() => save.update.mutate({ id: t.id, done: true, done_at: new Date().toISOString() })}
              className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 border-slate-300 transition hover:border-brand-500 hover:bg-brand-50"
            >
              <Check className="h-3.5 w-3.5 text-brand-600 opacity-0 group-hover:opacity-100" />
            </button>

            <div className="min-w-0 flex-1">
              <p className={cn('font-semibold', isOverdue ? 'text-red-900' : 'text-slate-900')}>{t.title}</p>
              {t.detail && t.detail !== t.title && (
                <p className="mt-0.5 text-sm text-slate-500">{t.detail}</p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className={cn('text-xs font-semibold', isOverdue ? 'text-red-500' : t.due_on === today ? 'text-amber-600' : 'text-slate-400')}>
                  {isOverdue ? `Overdue · ` : t.due_on === today ? 'Today · ' : ''}{fmtDate(t.due_on)}
                </span>
                {pondName(t.pond_id) && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {pondName(t.pond_id)}
                  </span>
                )}
                {t.source === 'ai' && (
                  <span className="flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-600">
                    <Bot className="h-3 w-3" />AI
                  </span>
                )}
                {t.source === 'system' && (
                  <span className="flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-600">
                    <Wrench className="h-3 w-3" />System
                  </span>
                )}
                {t.priority === 'high' && (
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold border', PRIORITY_COLOR['high'])}>
                    High priority
                  </span>
                )}
              </div>
            </div>

            <button
              className="text-slate-300 transition hover:text-red-500"
              onClick={() => save.remove.mutate(t.id)}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

