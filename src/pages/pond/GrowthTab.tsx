import { useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { densityCheck, modelWeight } from '@core';
import { useSave, type useFarm } from '../../hooks/data';
import { Button, Card, Fld, Input, Modal, Notice, Select, Stat, Td, Th, Textarea, useFields } from '../../components/ui';
import { fmtDate, num, todayISO, zmw } from '../../lib/utils';
import type { Pond } from '../../types';

export default function GrowthTab({ pond, farm }: { pond: Pond; farm: ReturnType<typeof useFarm> }) {
  const batches = useSave('batches'), samplings = useSave('samplings'), mort = useSave('mortalities');
  const mb = farm.metricsFor(pond.id);
  const past = farm.batches.filter((b) => b.pond_id === pond.id && b.status === 'harvested');
  const nb = useFields({ name: '', stocked_on: todayISO(), fingerlings: '', start_weight_g: '5', cost_per_fingerling: '', source: '', target_weight_g: '350' });
  const sm = useFields({ sampled_on: todayISO(), weights: '', notes: '' });
  const mo = useFields({ recorded_on: todayISO(), count: '', cause: 'unknown', notes: '' });
  const [harvest, setHarvest] = useState(false);
  const [hDate, setHDate] = useState(todayISO());

  if (!mb) {
    const rec = Math.floor(pond.area_m2 * pond.depth_m * ({ none: 2.5, splash: 4, mechanical: 8 }[pond.aeration]));
    const submit = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        await batches.insert.mutateAsync({ pond_id: pond.id, name: nb.v.name, stocked_on: nb.v.stocked_on, fingerlings: Number(nb.v.fingerlings), start_weight_g: Number(nb.v.start_weight_g), cost_per_fingerling: Number(nb.v.cost_per_fingerling || 0), source: nb.v.source || null, target_weight_g: Number(nb.v.target_weight_g) });
        toast.success('Batch started');
      } catch (err: any) { toast.error(err.message); }
    };
    return (
      <div className="space-y-4">
        <Card>
          <p className="font-bold">Start a stocking batch</p>
          <p className="mb-3 text-sm text-slate-500">A batch is one group of fingerlings stocked together. Everything (feed, growth, mortality, money) is tracked per batch.</p>
          <Notice level="good" className="mb-3">Suggested stocking for this pond ({num(pond.area_m2 * pond.depth_m, 0)} m³, {pond.aeration === 'none' ? 'no aeration' : pond.aeration + ' aeration'}): up to about <b>{rec}</b> fingerlings.</Notice>
          <form onSubmit={submit} className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Fld label="Batch name"><Input required placeholder="Cycle 1" {...nb.bind('name')} /></Fld>
            <Fld label="Stocking date"><Input required type="date" {...nb.bind('stocked_on')} /></Fld>
            <Fld label="Number of fingerlings"><Input required type="number" min="1" {...nb.bind('fingerlings')} /></Fld>
            <Fld label="Start weight (g)"><Input required type="number" min="0.1" step="0.1" {...nb.bind('start_weight_g')} /></Fld>
            <Fld label="Cost per fingerling (K)"><Input type="number" min="0" step="0.1" {...nb.bind('cost_per_fingerling')} /></Fld>
            <Fld label="Target harvest weight (g)"><Input required type="number" min="50" {...nb.bind('target_weight_g')} /></Fld>
            <Fld label="Hatchery or source" className="col-span-2 lg:col-span-3"><Input {...nb.bind('source')} /></Fld>
            <div className="col-span-2 lg:col-span-3"><Button type="submit" loading={batches.insert.isPending}>Start batch</Button></div>
          </form>
        </Card>
        {past.length > 0 && <PastBatches batches={past} farm={farm} />}
      </div>
    );
  }

  const { batch, m } = mb;
  const dens = densityCheck(pond.area_m2, pond.depth_m, pond.aeration, m.alive, m.biomassKg);
  const mySamples = farm.samplings.filter((s) => s.batch_id === batch.id).sort((a, b) => a.sampled_on.localeCompare(b.sampled_on));
  const myMort = farm.mortalities.filter((x) => x.batch_id === batch.id);

  const maxAge = Math.max(m.ageDays + 30, 120);
  const chart: Record<number, { age: number; model?: number; actual?: number }> = {};
  for (let a = 0; a <= maxAge; a += 10) chart[a] = { age: a, model: Math.round(modelWeight(a, batch.start_weight_g)) };
  mySamples.forEach((s) => { const a = Math.round((Date.parse(s.sampled_on) - Date.parse(batch.stocked_on)) / 864e5); chart[a] = { ...(chart[a] ?? { age: a }), actual: Number(s.avg_weight_g) }; });
  const chartData = Object.values(chart).sort((a, b) => a.age - b.age);

  const addSample = async (e: React.FormEvent) => {
    e.preventDefault();
    const weights = sm.v.weights.split(/[\s,;]+/).map(Number).filter((x) => x > 0);
    if (weights.length < 3) return toast.error('Enter at least 3 fish weights. 10 is best.');
    try {
      await samplings.insert.mutateAsync({ pond_id: pond.id, batch_id: batch.id, sampled_on: sm.v.sampled_on, weights_g: weights, avg_weight_g: weights.reduce((a, b) => a + b, 0) / weights.length, notes: sm.v.notes || null });
      sm.setAll({ sampled_on: todayISO(), weights: '', notes: '' }); toast.success('Sampling saved');
    } catch (err: any) { toast.error(err.message); }
  };
  const addMort = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await mort.insert.mutateAsync({ pond_id: pond.id, batch_id: batch.id, recorded_on: mo.v.recorded_on, count: Number(mo.v.count), cause: mo.v.cause, notes: mo.v.notes || null });
      mo.setAll({ recorded_on: todayISO(), count: '', cause: 'unknown', notes: '' }); toast.success('Mortality recorded');
    } catch (err: any) { toast.error(err.message); }
  };
  const closeBatch = async () => {
    try { await batches.update.mutateAsync({ id: batch.id, status: 'harvested', harvested_on: hDate }); setHarvest(false); toast.success('Batch closed'); } catch (err: any) { toast.error(err.message); }
  };
  const weights = sm.v.weights.split(/[\s,;]+/).map(Number).filter((x) => x > 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Age" value={`${m.ageDays} d`} sub={`stocked ${fmtDate(batch.stocked_on)}`} />
        <Stat label="Avg weight" value={`${num(m.weight, 0)} g`} sub={`${m.weightSource === 'sampled' ? 'sampled' : 'estimated'} · expected ${num(m.expectedWeight, 0)} g`} tone={m.growthIndex >= 90 ? 'good' : m.growthIndex >= 70 ? 'caution' : 'danger'} />
        <Stat label="Survival" value={`${num(m.survivalPct, 0)}%`} sub={`${num(m.alive, 0)} of ${batch.fingerlings} alive`} tone={m.survivalPct >= 85 ? 'good' : m.survivalPct >= 70 ? 'caution' : 'danger'} />
        <Stat label="Harvest" value={m.daysToTarget != null ? `${m.daysToTarget} d` : '-'} sub={m.harvestDate ? `${fmtDate(m.harvestDate)} at ${batch.target_weight_g} g` : 'target not reachable'} />
      </div>
      <Notice level={dens.level}><b>Stocking density {num(dens.fishPerM2, 1)} fish/m² ({Math.round(dens.loadPct)}% of safe load).</b> {dens.text}</Notice>

      <Card>
        <p className="mb-2 font-bold">Growth curve</p>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="age" tick={{ fontSize: 11 }} label={{ value: 'days', position: 'insideBottomRight', offset: -2, fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} unit="g" /><Tooltip /><Legend />
            <Line name="Expected (model)" dataKey="model" stroke="#94a3b8" strokeDasharray="5 4" dot={false} />
            <Line name="Your sampling" dataKey="actual" stroke="#0d9470" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="font-bold">Sample 10 fish</p>
          <p className="mb-3 text-sm text-slate-500">Catch 10 random fish, weigh each in grams, and type the weights. Repeat every 2 weeks.</p>
          <form onSubmit={addSample} className="space-y-3">
            <Fld label="Date"><Input type="date" {...sm.bind('sampled_on')} /></Fld>
            <Fld label="Weights in grams" hint={weights.length ? `${weights.length} fish, average ${num(weights.reduce((a, b) => a + b, 0) / weights.length, 1)} g` : 'Example: 52 48 61 55 47 50 58 53 49 56'}><Textarea required {...sm.bind('weights')} /></Fld>
            <Button type="submit" loading={samplings.insert.isPending}>Save sampling</Button>
          </form>
          {mySamples.length > 0 && <ul className="mt-3 space-y-1 text-sm text-slate-600">{[...mySamples].reverse().slice(0, 5).map((s) => <li key={s.id} className="flex justify-between"><span>{fmtDate(s.sampled_on)} · {s.weights_g.length} fish</span><span className="flex items-center gap-2 font-semibold">{num(s.avg_weight_g, 1)} g<button className="text-slate-400 hover:text-red-600" onClick={() => samplings.remove.mutate(s.id)}><Trash2 className="h-3.5 w-3.5" /></button></span></li>)}</ul>}
        </Card>
        <Card>
          <p className="font-bold">Record dead fish</p>
          <p className="mb-3 text-sm text-slate-500">Remove dead fish quickly and log them. Sudden spikes usually follow a water problem.</p>
          <form onSubmit={addMort} className="space-y-3">
            <div className="grid grid-cols-2 gap-3"><Fld label="Date"><Input type="date" {...mo.bind('recorded_on')} /></Fld><Fld label="Number dead"><Input required type="number" min="1" {...mo.bind('count')} /></Fld></div>
            <Fld label="Likely cause"><Select {...mo.bind('cause')}><option value="unknown">Unknown</option><option value="low_oxygen">Low oxygen</option><option value="disease">Disease</option><option value="predator">Predator</option><option value="cold">Cold</option><option value="handling">Handling</option><option value="ammonia">Ammonia or bad water</option></Select></Fld>
            <Button type="submit" variant="secondary" loading={mort.insert.isPending}>Save</Button>
          </form>
          {myMort.length > 0 && <table className="mt-3 min-w-full"><tbody className="divide-y divide-slate-100">{myMort.slice(0, 6).map((x) => <tr key={x.id}><Td>{fmtDate(x.recorded_on)}</Td><Td>{x.count}</Td><Td className="capitalize">{x.cause.replace('_', ' ')}</Td><Td><button className="text-slate-400 hover:text-red-600" onClick={() => mort.remove.mutate(x.id)}><Trash2 className="h-4 w-4" /></button></Td></tr>)}</tbody></table>}
        </Card>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-bold">Finished harvesting?</p><p className="text-sm text-slate-500">Record your sales in the Money tab first, then close the batch to start a new cycle.</p></div>
        <Button variant="secondary" onClick={() => setHarvest(true)}>Close batch</Button>
      </Card>
      <Modal open={harvest} onClose={() => setHarvest(false)} title="Close this batch">
        <div className="space-y-3"><Fld label="Harvest date"><Input type="date" value={hDate} onChange={(e) => setHDate(e.target.value)} /></Fld><Button onClick={closeBatch} loading={batches.update.isPending} className="w-full">Close batch</Button></div>
      </Modal>
      {past.length > 0 && <PastBatches batches={past} farm={farm} />}
    </div>
  );
}

function PastBatches({ batches, farm }: { batches: ReturnType<typeof useFarm>['batches']; farm: ReturnType<typeof useFarm> }) {
  return (
    <Card className="overflow-x-auto">
      <p className="mb-2 font-bold">Past batches</p>
      <table className="min-w-full"><thead><tr><Th>Batch</Th><Th>Dates</Th><Th>Survival</Th><Th>FCR</Th><Th>Cost/kg</Th><Th>Profit</Th></tr></thead>
        <tbody className="divide-y divide-slate-100">{batches.map((b) => { const m = farm.metricsOf(b); return (
          <tr key={b.id}><Td className="font-semibold">{b.name}</Td><Td>{fmtDate(b.stocked_on)} to {b.harvested_on ? fmtDate(b.harvested_on) : '-'}</Td><Td>{num(m.survivalPct, 0)}%</Td><Td>{m.fcr ? num(m.fcr, 2) : '-'}</Td><Td>{m.soldKg > 0 ? zmw(m.totalCost / m.soldKg) : '-'}</Td><Td className={m.profit >= 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>{zmw(m.profit)}</Td></tr>); })}</tbody></table>
    </Card>
  );
}
