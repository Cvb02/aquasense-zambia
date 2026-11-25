import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { useMarketIndex, useSave, type useFarm } from '../../hooks/data';
import { Button, Card, Fld, Input, Notice, Select, Stat, Td, Th, useFields } from '../../components/ui';
import { fmtDate, num, todayISO, zmw } from '../../lib/utils';
import type { Pond } from '../../types';

export default function FinanceTab({ pond, farm }: { pond: Pond; farm: ReturnType<typeof useFarm> }) {
  const exp = useSave('expenses'), sal = useSave('sales');
  const mkt = useMarketIndex();
  const mb = farm.metricsFor(pond.id);
  const ex = useFields({ spent_on: todayISO(), category: 'labour', amount: '', description: '' });
  const sl = useFields({ sold_on: todayISO(), weight_kg: '', fish_count: '', price_per_kg: '', buyer: '' });
  if (!mb) return <Notice level="caution">Start a stocking batch in the Growth tab first. Costs and sales are tracked per batch.</Notice>;
  const { batch, m } = mb;
  const myExp = farm.expenses.filter((e) => e.batch_id === batch.id);
  const mySales = farm.sales.filter((s) => s.batch_id === batch.id);

  const addExp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await exp.insert.mutateAsync({ pond_id: pond.id, batch_id: batch.id, spent_on: ex.v.spent_on, category: ex.v.category, amount: Number(ex.v.amount), description: ex.v.description || null });
      ex.setAll({ spent_on: todayISO(), category: 'labour', amount: '', description: '' }); toast.success('Expense saved');
    } catch (err: any) { toast.error(err.message); }
  };
  const addSale = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sal.insert.mutateAsync({ pond_id: pond.id, batch_id: batch.id, sold_on: sl.v.sold_on, weight_kg: Number(sl.v.weight_kg), fish_count: sl.v.fish_count ? Number(sl.v.fish_count) : null, price_per_kg: Number(sl.v.price_per_kg), buyer: sl.v.buyer || null });
      sl.setAll({ sold_on: todayISO(), weight_kg: '', fish_count: '', price_per_kg: '', buyer: '' }); toast.success('Sale saved');
    } catch (err: any) { toast.error(err.message); }
  };
  const bars = [{ n: 'Fingerlings', v: m.fingerlingCost, c: '#2563eb' }, { n: 'Feed', v: m.feedCost, c: '#d97706' }, { n: 'Other', v: m.otherCost, c: '#7c3aed' }, { n: 'Revenue', v: m.revenue, c: '#0d9470' }];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Total cost" value={zmw(m.totalCost)} sub={`feed ${zmw(m.feedCost)} · fingerlings ${zmw(m.fingerlingCost)}`} />
        <Stat label="Revenue" value={zmw(m.revenue)} sub={`${num(m.soldKg, 1)} kg sold`} />
        <Stat label="Profit so far" value={zmw(m.profit)} tone={m.profit >= 0 ? 'good' : 'danger'} sub={m.roiPct != null ? `ROI ${num(m.roiPct, 0)}%` : undefined} />
        <Stat label="Cost per kg" value={m.costPerKg ? zmw(m.costPerKg) : '-'} sub="all costs ÷ fish weight" />
        <Stat label="Break-even price" value={m.breakEvenPerKg ? `${zmw(m.breakEvenPerKg)}/kg` : '-'} sub={`at ${num(m.expectedHarvestKg, 0)} kg expected harvest`} />
        <Stat label="Market median" value={mkt.median ? `${zmw(mkt.median)}/kg` : '-'} sub={mkt.count ? `from ${mkt.count} live listings` : 'no fish listings yet'} />
      </div>
      {mkt.median && m.breakEvenPerKg && (m.breakEvenPerKg > mkt.median
        ? <Notice level="caution">Your break-even price ({zmw(m.breakEvenPerKg)}/kg) is above the market median ({zmw(mkt.median)}/kg). Cut feed waste, improve survival, or look for a better buyer on the Market page.</Notice>
        : <Notice level="good">At the market median of {zmw(mkt.median)}/kg you would earn about {zmw((mkt.median - m.breakEvenPerKg) * m.expectedHarvestKg)} profit on the expected harvest.</Notice>)}

      <Card>
        <p className="mb-2 font-bold">Costs and revenue</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={bars} margin={{ left: -10 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="n" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={(v) => zmw(Number(v))} />
            <Bar dataKey="v" radius={[8, 8, 0, 0]}>{bars.map((b, i) => <Cell key={i} fill={b.c} />)}</Bar></BarChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="mb-3 font-bold">Add expense</p>
          <form onSubmit={addExp} className="grid grid-cols-2 gap-3">
            <Fld label="Date"><Input type="date" {...ex.bind('spent_on')} /></Fld>
            <Fld label="Category"><Select {...ex.bind('category')}><option value="labour">Labour</option><option value="liner">Pond liner</option><option value="transport">Transport</option><option value="electricity">Electricity or fuel</option><option value="medication">Medication</option><option value="equipment">Equipment</option><option value="water">Water</option><option value="other">Other</option></Select></Fld>
            <Fld label="Amount (K)"><Input required type="number" min="0" step="0.5" {...ex.bind('amount')} /></Fld>
            <Fld label="Description"><Input {...ex.bind('description')} /></Fld>
            <div className="col-span-2"><Button type="submit" loading={exp.insert.isPending}>Save expense</Button></div>
          </form>
          <p className="mt-2 text-xs text-slate-400">Fingerling cost comes from the batch and feed cost from your feeding logs.</p>
        </Card>
        <Card>
          <p className="mb-3 font-bold">Record a sale</p>
          <form onSubmit={addSale} className="grid grid-cols-2 gap-3">
            <Fld label="Date"><Input type="date" {...sl.bind('sold_on')} /></Fld>
            <Fld label="Weight sold (kg)"><Input required type="number" min="0.1" step="0.1" {...sl.bind('weight_kg')} /></Fld>
            <Fld label="Number of fish"><Input type="number" min="1" {...sl.bind('fish_count')} /></Fld>
            <Fld label="Price per kg (K)" hint={mkt.median ? `Market median ${zmw(mkt.median)}/kg` : undefined}><Input required type="number" min="0" step="0.5" {...sl.bind('price_per_kg')} /></Fld>
            <Fld label="Buyer" className="col-span-2"><Input {...sl.bind('buyer')} /></Fld>
            <div className="col-span-2"><Button type="submit" loading={sal.insert.isPending}>Save sale</Button></div>
          </form>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        <p className="mb-2 font-bold">Expenses and sales</p>
        <table className="min-w-full"><thead><tr><Th>Date</Th><Th>Type</Th><Th>Details</Th><Th>Amount</Th><Th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {[...myExp.map((e) => ({ id: e.id, d: e.spent_on, t: 'Expense', x: `${e.category}${e.description ? ': ' + e.description : ''}`, a: -Number(e.amount), del: () => exp.remove.mutate(e.id) })),
              ...mySales.map((s) => ({ id: s.id, d: s.sold_on, t: 'Sale', x: `${s.weight_kg} kg @ ${zmw(s.price_per_kg)}${s.buyer ? ' to ' + s.buyer : ''}`, a: Number(s.weight_kg) * Number(s.price_per_kg), del: () => sal.remove.mutate(s.id) }))]
              .sort((a, b) => b.d.localeCompare(a.d)).map((r) => (
                <tr key={r.id}><Td>{fmtDate(r.d)}</Td><Td>{r.t}</Td><Td className="capitalize">{r.x}</Td><Td className={r.a >= 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>{zmw(r.a)}</Td><Td><button className="text-slate-400 hover:text-red-600" onClick={r.del}><Trash2 className="h-4 w-4" /></button></Td></tr>))}
          </tbody></table>
        {myExp.length + mySales.length === 0 && <p className="py-4 text-center text-sm text-slate-400">Nothing recorded yet.</p>}
      </Card>
    </div>
  );
}
