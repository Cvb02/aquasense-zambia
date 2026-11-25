import { Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { feedPlan } from '@core';
import { useSave, type useFarm } from '../../hooks/data';
import { Button, Card, Fld, Input, LevelBadge, Notice, Select, Td, Th, useFields } from '../../components/ui';
import { fmtTime, isToday, nowLocalInput, num, zmw } from '../../lib/utils';
import type { Pond } from '../../types';

export default function FeedTab({ pond, farm }: { pond: Pond; farm: ReturnType<typeof useFarm> }) {
  const save = useSave('feed_logs');
  const mb = farm.metricsFor(pond.id);
  const latest = farm.latestLog(pond.id);
  const fresh = latest && Date.now() - Date.parse(latest.recorded_at) < 36 * 3600e3 ? latest : null;
  const feeds = farm.feeds.filter((f) => f.pond_id === pond.id);
  const { v, bind, setAll } = useFields({ feed_type: 'starter', amount_kg: '', cost: '', fed_at: nowLocalInput() });

  if (!mb) return <Notice level="caution">Start a stocking batch in the Growth tab first. The feed plan needs the number and weight of your fish.</Notice>;
  const plan = feedPlan(mb.m.weight, mb.m.biomassKg, fresh);
  const fedToday = feeds.filter((f) => isToday(f.fed_at)).reduce((s, f) => s + Number(f.amount_kg), 0);
  const pct = plan.dailyKg > 0 ? Math.min(100, (fedToday / plan.dailyKg) * 100) : fedToday > 0 ? 100 : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save.insert.mutateAsync({ pond_id: pond.id, batch_id: mb.batch.id, feed_type: v.feed_type, amount_kg: Number(v.amount_kg), cost: Number(v.cost || 0), fed_at: new Date(v.fed_at).toISOString() });
      toast.success('Feeding logged'); setAll({ feed_type: plan.stage.type, amount_kg: '', cost: '', fed_at: nowLocalInput() });
    } catch (err: any) { toast.error(err.message); }
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold">Today's feed plan</p><LevelBadge level={plan.multiplier === 0 ? 'danger' : plan.multiplier < 1 ? 'caution' : 'good'}>{plan.multiplier === 0 ? 'DO NOT FEED' : plan.multiplier < 1 ? 'REDUCED' : 'NORMAL'}</LevelBadge></div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['Feed type', plan.stage.type, plan.stage.form], ['Protein', plan.stage.protein, 'crude protein'], ['Total today', `${num(plan.dailyKg, 2)} kg`, `${plan.stage.ratePct}% of ${num(mb.m.biomassKg, 1)} kg fish`], ['Per meal', `${num(plan.perMealKg, 2)} kg`, `${plan.stage.perDay} meals a day`]]
            .map(([l, val, s]) => <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className="text-lg font-extrabold capitalize">{val}</p><p className="text-xs text-slate-400">{s}</p></div>)}
        </div>
        <p className="mt-3 text-xs text-slate-500">Based on average weight {num(mb.m.weight, 0)} g ({mb.m.weightSource === 'sampled' ? 'from your last sampling' : 'estimated from age, weigh 10 fish to improve this'}).</p>
        {plan.notes.map((n, i) => <Notice key={i} level={plan.multiplier === 0 ? 'danger' : 'caution'} className="mt-2">{n}</Notice>)}
        <div className="mt-4"><div className="mb-1 flex justify-between text-xs font-semibold text-slate-500"><span>Fed today: {num(fedToday, 2)} kg</span><span>Plan: {num(plan.dailyKg, 2)} kg</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} /></div></div>
        <p className="mt-3 text-xs text-slate-500">Use one single feeding point. Feed only what the fish finish in about 15 minutes. Never feed when oxygen is low.</p>
      </Card>

      <Card>
        <p className="mb-3 font-bold">Log a feeding</p>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Fld label="Feed type"><Select {...bind('feed_type')}><option value="starter">Starter</option><option value="grower">Grower</option><option value="finisher">Finisher</option></Select></Fld>
          <Fld label="Amount (kg)"><Input required type="number" min="0.01" step="0.01" {...bind('amount_kg')} /></Fld>
          <Fld label="Cost (K)" hint="Optional, for profit tracking"><Input type="number" min="0" step="0.5" {...bind('cost')} /></Fld>
          <Fld label="Time"><Input type="datetime-local" {...bind('fed_at')} /></Fld>
          <div className="flex items-end"><Button type="submit" className="w-full" loading={save.insert.isPending}>Save</Button></div>
        </form>
      </Card>

      <Card className="overflow-x-auto">
        <p className="mb-2 font-bold">Feeding history · total {num(mb.m.feedKg, 1)} kg · FCR {mb.m.fcr ? num(mb.m.fcr, 2) : '-'}</p>
        <table className="min-w-full"><thead><tr><Th>Time</Th><Th>Type</Th><Th>Kg</Th><Th>Cost</Th><Th /></tr></thead>
          <tbody className="divide-y divide-slate-100">{feeds.slice(0, 15).map((f) => (
            <tr key={f.id}><Td>{fmtTime(f.fed_at)}</Td><Td className="capitalize">{f.feed_type}</Td><Td>{f.amount_kg}</Td><Td>{f.cost ? zmw(f.cost) : '-'}</Td><Td><button className="text-slate-400 hover:text-red-600" onClick={() => save.remove.mutate(f.id)}><Trash2 className="h-4 w-4" /></button></Td></tr>))}</tbody></table>
        {feeds.length === 0 && <p className="py-4 text-center text-sm text-slate-400">No feedings logged yet.</p>}
      </Card>
    </div>
  );
}
