import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { depthAdvice, densityCheck, linerStatus, oxygenRisk } from '@core';
import { useSave, usePondWeather, type useFarm } from '../../hooks/data';
import { Button, Card, Notice, LevelBadge } from '../../components/ui';
import { OxygenRiskCard, ParamTiles } from '../../components/Widgets';
import { fmtDate, num, zmw } from '../../lib/utils';
import type { Pond } from '../../types';

export default function OverviewTab({ pond, farm, go }: { pond: Pond; farm: ReturnType<typeof useFarm>; go: (t: string) => void }) {
  const wx = usePondWeather(pond);
  const alerts = useSave('alerts');
  const latest = farm.latestLog(pond.id);
  const fresh = latest && Date.now() - Date.parse(latest.recorded_at) < 48 * 3600e3 ? latest : null;
  const mb = farm.metricsFor(pond.id);
  const dens = mb ? densityCheck(pond.area_m2, pond.depth_m, pond.aeration, mb.m.alive, mb.m.biomassKg) : null;
  const vol = pond.area_m2 * pond.depth_m;
  const risk = oxygenRisk({ weather: wx.data?.next24, latest: fresh, loadPct: dens?.loadPct ?? 0, aeration: pond.aeration });
  const liner = linerStatus(pond.lining, pond.liner_installed_on, pond.liner_guarantee_months);
  const open = farm.alerts.filter((a) => a.pond_id === pond.id);
  const depth = depthAdvice(pond.depth_m);

  return (
    <div className="space-y-4">
      {open.map((a) => (
        <Notice key={a.id} level={a.severity}>
          <div className="flex items-start gap-3"><div className="flex-1"><p className="font-semibold">{a.message}</p>{a.action && <p className="mt-1">{a.action}</p>}</div>
            <button className="rounded-lg bg-white/70 px-2.5 py-1 text-xs font-bold" onClick={() => alerts.update.mutate({ id: a.id, resolved: true, resolved_at: new Date().toISOString() }, { onSuccess: () => toast.success('Resolved') })}>Resolve</button></div>
        </Notice>
      ))}
      <Card><p className="mb-3 font-bold">Latest water quality</p><ParamTiles log={latest} />
        <Button variant="secondary" className="mt-3" onClick={() => go('water')}>Log water now</Button></Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <OxygenRiskCard risk={risk} wx={wx.data} />
        <Card className="space-y-3">
          <p className="font-bold">Pond design check</p>
          <p className="text-sm text-slate-600">{num(pond.area_m2, 0)} m² × {pond.depth_m} m = <b>{num(vol, 0)} m³</b> of water · {pond.aeration === 'none' ? 'no aeration' : pond.aeration === 'splash' ? 'splash pipe aeration' : 'mechanical aeration'}</p>
          <Notice level={depth.level}>{depth.text}</Notice>
          {dens && <Notice level={dens.level}><b>{num(dens.fishPerM2, 1)} fish/m², {num(dens.kgPerM3, 2)} kg/m³ ({Math.round(dens.loadPct)}% of safe load).</b> {dens.text}</Notice>}
          {!pond.single_feeding_point && <Notice level="caution">Use one single feeding point. Fish learn where food falls, which makes appetite easy to watch and cuts waste.</Notice>}
          {pond.water_source !== 'borehole' && <Notice level="caution">Your water source is {pond.water_source}. Fresh borehole water is the safest for filling and water changes.</Notice>}
          {liner && <Notice level={liner.level}>{liner.text} (guarantee ends {fmtDate(liner.expiresOn)})</Notice>}
        </Card>
      </div>
      {mb ? (
        <Card>
          <div className="flex items-center justify-between"><p className="font-bold">{mb.batch.name} · day {mb.m.ageDays}</p><LevelBadge level={mb.m.growthIndex >= 90 ? 'good' : mb.m.growthIndex >= 70 ? 'caution' : 'danger'}>Growth {Math.round(mb.m.growthIndex)}% of expected</LevelBadge></div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['Avg weight', `${num(mb.m.weight, 0)} g`, mb.m.weightSource === 'sampled' ? 'from sampling' : 'estimated'], ['Fish alive', num(mb.m.alive, 0), `${num(mb.m.survivalPct, 0)}% survival`],
              ['Biomass', `${num(mb.m.biomassKg, 1)} kg`, `FCR ${mb.m.fcr ? num(mb.m.fcr, 2) : '-'}`], ['Harvest in', mb.m.daysToTarget != null ? `${mb.m.daysToTarget} days` : '-', mb.m.harvestDate ? fmtDate(mb.m.harvestDate) : `target ${mb.batch.target_weight_g} g`]]
              .map(([l, v, s]) => <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className="text-xl font-extrabold">{v}</p><p className="text-xs text-slate-400">{s}</p></div>)}
          </div>
          <p className="mt-3 text-sm text-slate-500">Costs so far {zmw(mb.m.totalCost)} · break-even {mb.m.breakEvenPerKg ? `${zmw(mb.m.breakEvenPerKg)}/kg` : '-'}. <Link className="font-semibold text-brand-700" to="/insights">See AI insights</Link></p>
        </Card>
      ) : <Notice level="caution">No active stocking batch. <button className="font-bold underline" onClick={() => go('growth')}>Start one in the Growth tab</button> to unlock feed plans, growth tracking and finance.</Notice>}
    </div>
  );
}
