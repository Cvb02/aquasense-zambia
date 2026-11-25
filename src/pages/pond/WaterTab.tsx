import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { PARAMS, evaluateReading, type Finding, type ParamKey } from '@core';
import { callFn } from '../../lib/supabase';
import { useRows, useSave } from '../../hooks/data';
import { Button, Card, Empty, Fld, Input, Notice, Select, Tabs, Td, Th, useFields } from '../../components/ui';
import { TrendChart } from '../../components/Charts';
import { fmtTime, nowLocalInput } from '../../lib/utils';
import type { Pond, WaterLog } from '../../types';

export default function WaterTab({ pond }: { pond: Pond }) {
  const qc = useQueryClient();
  const save = useSave('water_logs');
  const logs = useRows<WaterLog>('water_logs', ['pond', pond.id], (q) => q.eq('pond_id', pond.id).gte('recorded_at', new Date(Date.now() - 90 * 864e5).toISOString()).order('recorded_at', { ascending: true }).limit(1500));
  const { v, bind, set, setAll } = useFields({ when: nowLocalInput(), temperature_c: '', dissolved_oxygen: '', ph: '', ammonia_tan: '', secchi_cm: '', water_colour: '', fish_surfacing: false, notes: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Finding[] | null>(null);
  const [param, setParam] = useState<ParamKey>('temperature_c');
  const rows = logs.data ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await callFn<{ findings: Finding[] }>('ingest-reading', { pond_id: pond.id, ...v, recorded_at: new Date(v.when).toISOString() });
      setResult(r.findings);
      setAll({ when: nowLocalInput(), temperature_c: '', dissolved_oxygen: '', ph: '', ammonia_tan: '', secchi_cm: '', water_colour: '', fish_surfacing: false, notes: '' });
      qc.invalidateQueries(); toast.success('Reading saved');
    } catch (err: any) { toast.error(err.message); } finally { setBusy(false); }
  };

  const series = rows.filter((l) => l[param] != null).map((l) => ({ t: Date.parse(l.recorded_at), v: Number(l[param]) }));
  const bad = result?.filter((f) => f.level !== 'good') ?? [];

  return (
    <div className="space-y-4">
      <Card>
        <p className="mb-1 font-bold">Log a water reading</p>
        <p className="mb-3 text-sm text-slate-500">Fill only what you measured. Measure at the same time every morning. Dip the thermometer about 30 cm below the surface.</p>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {(Object.keys(PARAMS) as ParamKey[]).map((k) => (
              <Fld key={k} label={`${PARAMS[k].label}${PARAMS[k].unit ? ` (${PARAMS[k].unit})` : ''}`} hint={`Safe: ${PARAMS[k].safe}`}>
                <Input type="number" step={PARAMS[k].step} min="0" {...bind(k)} />
              </Fld>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Fld label="Time of reading"><Input type="datetime-local" {...bind('when')} /></Fld>
            <Fld label="Water colour"><Select {...bind('water_colour')}><option value="">Not noted</option><option value="clear">Clear</option><option value="light_green">Light green</option><option value="green">Dark green</option><option value="brown">Brown</option><option value="milky">Milky</option><option value="dark">Black or dark</option></Select></Fld>
            <Fld label="Notes"><Input {...bind('notes')} /></Fld>
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-800">
            <input type="checkbox" checked={v.fish_surfacing} onChange={(e) => set('fish_surfacing', e.target.checked)} />Fish are gulping air at the surface (no oxygen meter needed)
          </label>
          <Button type="submit" loading={busy}>Save and check</Button>
        </form>
        {result && (
          <div className="mt-4 space-y-2">
            {bad.length === 0 ? <Notice level="good">All readings are in the safe range.</Notice>
              : bad.map((f, i) => <Notice key={i} level={f.level}><p className="font-semibold">{f.message}</p><p className="mt-1">{f.action}</p></Notice>)}
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="font-bold">Trend (90 days)</p>
          <Tabs tabs={(Object.keys(PARAMS) as ParamKey[]).map((k) => ({ id: k, label: PARAMS[k].label.replace(' (TAN)', '') }))} value={param} onChange={setParam} /></div>
        {series.length < 2 ? <Empty title="Not enough data for a chart" text={`Log at least two ${PARAMS[param].label.toLowerCase()} readings. The green band shows the safe range.`} /> : <TrendChart data={series} param={param} />}
      </Card>

      <Card className="overflow-x-auto">
        <p className="mb-2 font-bold">Recent readings</p>
        <table className="min-w-full"><thead><tr><Th>Time</Th><Th>Temp</Th><Th>DO</Th><Th>pH</Th><Th>NH₃/TAN</Th><Th>Secchi</Th><Th>Status</Th><Th /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {[...rows].reverse().slice(0, 15).map((l) => {
              const f = evaluateReading(l).filter((x) => x.level !== 'good');
              return (
                <tr key={l.id}><Td>{fmtTime(l.recorded_at)}{l.source === 'device' && ' 📡'}</Td><Td>{l.temperature_c ?? '-'}</Td><Td>{l.dissolved_oxygen ?? '-'}</Td><Td>{l.ph ?? '-'}</Td><Td>{l.ammonia_tan ?? '-'}</Td><Td>{l.secchi_cm ?? '-'}</Td>
                  <Td className={f.length ? 'font-semibold text-red-600' : 'text-emerald-600'}>{f.length ? f.map((x) => x.label).join(', ') : 'OK'}</Td>
                  <Td><button className="text-slate-400 hover:text-red-600" onClick={() => confirm('Delete this reading?') && save.remove.mutate(l.id)}><Trash2 className="h-4 w-4" /></button></Td></tr>
              );
            })}
          </tbody></table>
        {rows.length === 0 && <p className="py-4 text-center text-sm text-slate-400">No readings yet.</p>}
      </Card>
    </div>
  );
}
