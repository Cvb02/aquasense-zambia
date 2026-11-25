import { useState } from 'react';
import toast from 'react-hot-toast';
import { Bot, Check, ListChecks, Trash2, Wrench } from 'lucide-react';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Card, Empty, Fld, Input, PageHeader, Select, Spinner, useFields } from '../components/ui';
import { cn, fmtDate, todayISO } from '../lib/utils';
import type { Task } from '../types';

export default function Tasks() {
  const farm = useFarm(); const save = useSave('tasks');
  const done = useRows<Task>('tasks', ['done'], (q) => q.eq('done', true).order('done_at', { ascending: false }).limit(10));
  const { v, bind, setAll } = useFields({ title: '', pond_id: '', due_on: todayISO() });
  const [showDone, setShowDone] = useState(false);
  const today = todayISO();
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await save.insert.mutateAsync({ title: v.title, pond_id: v.pond_id || null, due_on: v.due_on, source: 'manual' }); setAll({ title: '', pond_id: '', due_on: todayISO() }); } catch (err: any) { toast.error(err.message); }
  };
  const pondName = (id: string | null) => farm.ponds.find((p) => p.id === id)?.name;
  if (farm.loading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  return (
    <div className="space-y-5">
      <PageHeader title="Tasks" subtitle="Reminders from the system and the AI, plus your own." />
      <Card><form onSubmit={add} className="grid gap-3 sm:grid-cols-5">
        <Fld label="New task" className="sm:col-span-2"><Input required placeholder="e.g. Buy 10 bags of grower feed" {...bind('title')} /></Fld>
        <Fld label="Pond"><Select {...bind('pond_id')}><option value="">None</option>{farm.ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Fld>
        <Fld label="Due"><Input type="date" {...bind('due_on')} /></Fld>
        <div className="flex items-end"><Button type="submit" className="w-full" loading={save.insert.isPending}>Add</Button></div></form></Card>
      {farm.tasks.length === 0 ? <Empty icon={<ListChecks className="h-7 w-7" />} title="All caught up" text="Daily reminders appear automatically, and AI plans can be added from the Insights page." /> : (
        <div className="space-y-2">{farm.tasks.map((t) => (
          <Card key={t.id} className="flex items-start gap-3 !p-3.5">
            <button onClick={() => save.update.mutate({ id: t.id, done: true, done_at: new Date().toISOString() })} className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-slate-300 hover:bg-brand-50"><Check className="h-4 w-4 text-brand-600 opacity-0 hover:opacity-100" /></button>
            <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{t.title}</p>{t.detail && t.detail !== t.title && <p className="text-sm text-slate-500">{t.detail}</p>}
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400"><span className={cn(t.due_on < today && 'font-bold text-red-500')}>{t.due_on < today ? 'Overdue · ' : t.due_on === today ? 'Today · ' : ''}{fmtDate(t.due_on)}</span>{pondName(t.pond_id) && <span>· {pondName(t.pond_id)}</span>}{t.source === 'ai' && <span className="flex items-center gap-1"><Bot className="h-3 w-3" />AI</span>}{t.source === 'system' && <span className="flex items-center gap-1"><Wrench className="h-3 w-3" />System</span>}{t.priority === 'high' && <span className="font-bold text-red-500">High priority</span>}</p></div>
            <button className="text-slate-300 hover:text-red-600" onClick={() => save.remove.mutate(t.id)}><Trash2 className="h-4 w-4" /></button>
          </Card>))}</div>
      )}
      <button className="text-sm font-semibold text-slate-500" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide' : 'Show'} recently completed</button>
      {showDone && <div className="space-y-1">{(done.data ?? []).map((t) => <p key={t.id} className="text-sm text-slate-400 line-through">{t.title}</p>)}{!done.data?.length && <p className="text-sm text-slate-400">Nothing completed yet.</p>}</div>}
    </div>
  );
}
