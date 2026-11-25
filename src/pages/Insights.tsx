import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ListPlus, Sparkles } from 'lucide-react';
import { callFn } from '../lib/supabase';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Card, Empty, LEVEL, LevelBadge, Notice, PageHeader, Select, Spinner, Td, Th } from '../components/ui';
import { ago, cn, num, todayISO, zmw } from '../lib/utils';
import type { AiInsight } from '../types';

function View({ row, pondId }: { row: AiInsight; pondId: string }) {
  const c = row.content; const ai = c.ai ?? {};
  const tasks = useSave('tasks');
  const lvl = c.score >= 75 ? 'good' : c.score >= 50 ? 'caution' : 'danger';
  const rl = c.risk.level === 'low' ? 'good' : c.risk.level === 'moderate' ? 'caution' : 'danger';
  const addPlan = () => tasks.insertMany.mutate((ai.plan ?? []).map((p: any) => ({
    pond_id: pondId, title: String(p.title).slice(0, 110), detail: p.detail, source: 'ai', priority: p.priority ?? 'normal',
    due_on: new Date(Date.now() + Math.min(6, Math.max(0, Number(p.day_offset) || 0)) * 864e5).toISOString().slice(0, 10),
  })), { onSuccess: () => toast.success('7-day plan added to tasks') });
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center gap-5">
          <div className={cn('grid h-24 w-24 shrink-0 place-items-center rounded-full border-8 text-3xl font-extrabold', lvl === 'good' ? 'border-emerald-400' : lvl === 'caution' ? 'border-amber-400' : 'border-red-400')}>{c.score}</div>
          <div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Pond health score</p><p className="text-xl font-extrabold text-slate-900">{ai.headline}</p><p className="mt-1 text-sm text-slate-600">{ai.narrative}</p></div>
        </div>
        {c.parts?.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{c.parts.map((p: any) => <span key={p.label} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{p.label} -{p.points}</span>)}</div>}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between"><p className="font-bold">Oxygen crash risk, next 24 h</p><LevelBadge level={rl}>{c.risk.level.toUpperCase()} {c.risk.score}</LevelBadge></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={cn('h-full', LEVEL[rl].dot)} style={{ width: `${c.risk.score}%` }} /></div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">{c.risk.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul>
          {c.weather && <p className="mt-3 text-xs text-slate-400">Forecast: {Math.round(c.weather.minTemp)} to {Math.round(c.weather.maxTemp)} °C, {Math.round(c.weather.cloudPct)}% cloud, {Math.round(c.weather.windKmh)} km/h wind, {num(c.weather.rainMm, 1)} mm rain</p>}
        </Card>
        <Card>
          <p className="font-bold">Market outlook</p>
          <p className="mt-1 text-2xl font-extrabold">{c.market?.median_price_per_kg_zmw ? `${zmw(c.market.median_price_per_kg_zmw)}/kg` : 'No price data'}</p>
          <p className="text-xs text-slate-400">median of {c.market?.live_fish_listings ?? 0} live fish listings</p>
          <p className="mt-3 text-sm text-slate-600">{ai.market_tip}</p>
        </Card>
      </div>
      {ai.priorities?.length > 0 && (
        <Card><p className="mb-3 font-bold">Priorities</p>
          <div className="space-y-3">{ai.priorities.map((p: any, i: number) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between gap-2"><p className="font-semibold">{p.title}</p><LevelBadge level={p.urgency === 'today' ? 'danger' : p.urgency === 'this_week' ? 'caution' : 'good'}>{String(p.urgency).replace('_', ' ')}</LevelBadge></div>
              <p className="mt-1 text-sm text-slate-500">{p.why}</p><p className="mt-1 text-sm font-medium text-slate-800">Do: {p.action}</p></div>))}</div></Card>
      )}
      {ai.plan?.length > 0 && (
        <Card><div className="mb-3 flex items-center justify-between"><p className="font-bold">Your 7-day plan</p><Button variant="secondary" onClick={addPlan} loading={tasks.insertMany.isPending}><ListPlus className="h-4 w-4" />Add to tasks</Button></div>
          <ol className="space-y-2">{[...ai.plan].sort((a: any, b: any) => a.day_offset - b.day_offset).map((p: any, i: number) => <li key={i} className="flex gap-3 text-sm"><span className="w-14 shrink-0 font-bold text-brand-700">{p.day_offset === 0 ? 'Today' : `Day ${p.day_offset + 1}`}</span><span><b>{p.title}</b>. {p.detail}</span></li>)}</ol></Card>
      )}
      {row.stats?.length > 0 && (
        <Card className="overflow-x-auto"><p className="mb-2 font-bold">14-day water statistics</p>
          <table className="min-w-full"><thead><tr><Th>Parameter</Th><Th>Readings</Th><Th>Average</Th><Th>Range</Th><Th>Trend per day</Th><Th>Out of safe range</Th></tr></thead>
            <tbody className="divide-y divide-slate-100">{row.stats.map((s: any) => <tr key={s.key}><Td className="font-semibold">{s.label}</Td><Td>{s.n}</Td><Td>{num(s.mean, 2)} {s.unit}</Td><Td>{num(s.min, 1)} to {num(s.max, 1)}</Td><Td className={Math.abs(s.slopePerDay) > 0.05 ? 'font-semibold text-amber-600' : ''}>{s.slopePerDay > 0 ? '+' : ''}{num(s.slopePerDay, 3)}</Td><Td className={s.outOfRangePct > 20 ? 'font-semibold text-red-600' : ''}>{num(s.outOfRangePct, 0)}%</Td></tr>)}</tbody></table></Card>
      )}
      <p className="text-center text-xs text-slate-400">Generated {ago(row.created_at)}. Scores and risk use fixed tilapia rules; the AI writes the explanation and plan.</p>
    </div>
  );
}

export default function Insights() {
  const farm = useFarm(); const qc = useQueryClient();
  const [pondId, setPondId] = useState('');
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { if (!pondId && farm.ponds[0]) setPondId(farm.ponds[0].id); }, [farm.ponds]);
  const hist = useRows<AiInsight>('ai_insights', [pondId], (q) => q.eq('pond_id', pondId).order('created_at', { ascending: false }).limit(10), !!pondId);
  const current = hist.data?.find((h) => h.id === sel) ?? hist.data?.[0];

  const run = async () => {
    setBusy(true);
    try { const r = await callFn<AiInsight>('ai-insights', { pond_id: pondId }); setSel(r.id); await qc.invalidateQueries({ queryKey: ['ai_insights'] }); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  if (farm.loading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  if (!farm.ponds.length) return <Empty title="Add a pond first" text="AI insights need your pond readings and batch data." />;
  const noData = !farm.logs.some((l) => l.pond_id === pondId);

  return (
    <div className="space-y-5">
      <PageHeader title="AI insights" subtitle="Trend analysis, oxygen risk forecast, health score and a 7-day plan." actions={
        <div className="flex gap-2"><Select value={pondId} onChange={(e) => { setPondId(e.target.value); setSel(null); }}>{farm.ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select><Button onClick={run} loading={busy}><Sparkles className="h-4 w-4" />Analyse pond</Button></div>} />
      {noData && <Notice level="caution">This pond has no readings in the last 30 days. The analysis will be limited. Log water quality for better results.</Notice>}
      {busy && <Card className="grid place-items-center py-14"><Spinner /><p className="mt-3 text-sm text-slate-500">Crunching your numbers and the weather forecast...</p></Card>}
      {!busy && current && <View row={current} pondId={pondId} />}
      {!busy && !current && !hist.isLoading && <Empty icon={<Sparkles className="h-7 w-7" />} title="No analysis yet" text="Press Analyse pond to generate your first report." />}
      {(hist.data?.length ?? 0) > 1 && (
        <Card><p className="mb-2 text-sm font-bold">Earlier reports</p><div className="flex flex-wrap gap-2">{hist.data!.map((h) => <button key={h.id} onClick={() => setSel(h.id)} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', current?.id === h.id ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-500')}>{ago(h.created_at)} · score {h.content?.score}</button>)}</div></Card>
      )}
    </div>
  );
}
