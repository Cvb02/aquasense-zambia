import { Link } from 'react-router-dom';
import { ArrowRight, Check, Fish, Plus } from 'lucide-react';
import { densityCheck, evaluateReading, oxygenRisk, worstLevel } from '@core';
import { useAuth } from '../context/AuthContext';
import { usePondWeather, useFarm, useSave } from '../hooks/data';
import { Button, Card, Empty, LEVEL, LevelBadge, Spinner } from '../components/ui';
import { OxygenRiskCard } from '../components/Widgets';
import { ago, cn, num, todayISO } from '../lib/utils';
import type { Pond } from '../types';

function PondCard({ pond, farm }: { pond: Pond; farm: ReturnType<typeof useFarm> }) {
  const wx = usePondWeather(pond);
  const latest = farm.latestLog(pond.id);
  const fresh = latest && Date.now() - Date.parse(latest.recorded_at) < 48 * 3600e3 ? latest : null;
  const findings = fresh ? evaluateReading(fresh) : [];
  const worst = worstLevel(findings);
  const mb = farm.metricsFor(pond.id);
  const dens = mb ? densityCheck(pond.area_m2, pond.depth_m, pond.aeration, mb.m.alive, mb.m.biomassKg) : null;
  const risk = oxygenRisk({ weather: wx.data?.next24, latest: fresh, loadPct: dens?.loadPct ?? 0, aeration: pond.aeration });
  return (
    <Link to={`/ponds/${pond.id}`} className="group block">
      <Card className={cn('transition group-hover:shadow-md', fresh && worst !== 'good' && LEVEL[worst].box.split(' ')[0])}>
        <div className="flex items-start justify-between gap-2">
          <div><p className="font-bold text-slate-900">{pond.name}</p><p className="text-xs text-slate-500">{num(pond.area_m2, 0)} m² · {pond.depth_m} m deep</p></div>
          {fresh ? <LevelBadge level={worst} /> : <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">No recent reading</span>}
        </div>
        {mb ? (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{num(mb.m.weight, 0)}<span className="text-xs">g</span></p><p className="text-[11px] text-slate-500">avg weight</p></div>
            <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{num(mb.m.alive, 0)}</p><p className="text-[11px] text-slate-500">fish alive</p></div>
            <div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-extrabold">{mb.m.daysToTarget ?? '-'}</p><p className="text-[11px] text-slate-500">days to {mb.batch.target_weight_g}g</p></div>
          </div>
        ) : <p className="mt-3 text-sm text-slate-500">No active batch. Start one in the Growth tab.</p>}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>Oxygen risk: <b className={risk.level === 'low' ? 'text-emerald-600' : risk.level === 'moderate' ? 'text-amber-600' : 'text-red-600'}>{risk.level} ({risk.score})</b></span>
          <span className="flex items-center gap-1 font-semibold text-brand-600">Open <ArrowRight className="h-3.5 w-3.5" /></span>
        </div>
        {latest && <p className="mt-1 text-[11px] text-slate-400">Last reading {ago(latest.recorded_at)}</p>}
      </Card>
    </Link>
  );
}

export default function Dashboard() {
  const { profile } = useAuth();
  const farm = useFarm();
  const tasks = useSave('tasks');
  const first = farm.ponds.find((p) => p.latitude != null) ?? farm.ponds[0];
  const wx = usePondWeather(first);

  if (farm.loading) return <div className="grid place-items-center py-24"><Spinner /></div>;

  const biomass = farm.ponds.reduce((s, p) => s + (farm.metricsFor(p.id)?.m.biomassKg ?? 0), 0);
  const today = todayISO();
  const due = farm.tasks.filter((t) => t.due_on <= today).slice(0, 6);
  const name = profile?.full_name?.split(' ')[0];

  if (!farm.ponds.length) {
    return (
      <div>
        <h1 className="mb-1 text-2xl font-extrabold tracking-tight text-slate-900">Welcome{name ? `, ${name}` : ''}</h1>
        <p className="mb-5 text-sm text-slate-500">Let us set up your first pond.</p>
        <Empty icon={<Fish className="h-7 w-7" />} title="No ponds yet" text="Add a pond, start a stocking batch, then log water quality. The AI advisor, feed plans and risk forecasts all work from your real pond data."
          action={<div className="flex flex-wrap justify-center gap-2"><Link to="/ponds?new=1"><Button><Plus className="h-4 w-4" />Add my first pond</Button></Link><Link to="/site-advisor"><Button variant="secondary">Check a pond site first</Button></Link></div>} />
      </div>
    );
  }

  return (
    <div
      className="-m-4 sm:-m-6 min-h-screen p-4 sm:p-6"
      style={{
        backgroundImage: 'url(/pond-hero.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center 60%',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Subtle dark overlay — just enough to read text, not hide the pond */}
      <div className="fixed inset-0 bg-black/25 pointer-events-none" />

      <div className="relative z-10 space-y-4">

        {/* Greeting */}
        <div className="pt-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-md">Hello{name ? `, ${name}` : ''}</h1>
          <p className="mt-1 text-sm text-white/90 drop-shadow">Here is how your ponds are doing right now.</p>
        </div>

        {/* Stat cards */}
        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl bg-white px-4 py-3 shadow">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Active ponds</p>
            <p className="text-2xl font-extrabold text-slate-900">{farm.ponds.length}</p>
          </div>
          <div className="rounded-xl bg-white px-4 py-3 shadow">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Fish in water</p>
            <p className="text-2xl font-extrabold text-slate-900">{num(biomass, 0)} <span className="text-base font-bold">kg</span></p>
            <p className="text-[10px] text-slate-500">estimated live weight</p>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            {farm.ponds.map((p) => <PondCard key={p.id} pond={p} farm={farm} />)}
          </div>
          <div className="space-y-4 lg:col-span-2">
            <div className="grid grid-cols-2 gap-3">
              <Link to="/alerts">
                <Card className="transition hover:shadow-md hover:border-brand-300 cursor-pointer">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Open alerts</p>
                  <p className={cn('mt-1 text-3xl font-extrabold', farm.alerts.some((a) => a.severity === 'danger') ? 'text-red-600' : farm.alerts.length ? 'text-amber-600' : 'text-slate-900')}>{farm.alerts.length}</p>
                </Card>
              </Link>
              <Link to="/tasks">
                <Card className="transition hover:shadow-md hover:border-brand-300 cursor-pointer">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Tasks due</p>
                  <p className={cn('mt-1 text-3xl font-extrabold', due.length ? 'text-amber-600' : 'text-slate-900')}>{due.length}</p>
                </Card>
              </Link>
            </div>
            {wx.data && (() => {
              const r = oxygenRisk({ weather: wx.data.next24, latest: null, loadPct: 0, aeration: first?.aeration ?? 'none' });
              return (
                <Link to="/ponds">
                  <div className="transition hover:shadow-md hover:opacity-90 cursor-pointer rounded-2xl">
                    <OxygenRiskCard risk={r} wx={wx.data} />
                  </div>
                </Link>
              );
            })()}
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <p className="mb-1 font-bold text-slate-900">Today's tasks</p>
            {due.length === 0 ? <p className="text-sm text-slate-500">Nothing due. Good work.</p> : (
              <ul className="space-y-2">
                {due.map((t) => (
                  <li key={t.id} className="flex items-start gap-2.5">
                    <button className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border border-slate-300 hover:bg-brand-50"
                      onClick={() => tasks.update.mutate({ id: t.id, done: true, done_at: new Date().toISOString() })}>
                      <Check className="h-3.5 w-3.5 text-transparent hover:text-brand-600" />
                    </button>
                    <div><p className="text-sm font-semibold text-slate-800">{t.title}</p>{t.due_on < today && <p className="text-xs text-red-500">Overdue</p>}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="flex flex-col justify-between gap-4 lg:col-span-2">
            <p className="text-sm text-slate-700"><span className="font-semibold">Do this:</span> Keep your normal routine and log water daily.</p>
            <div className="flex justify-end">
              <Link to="/ponds"><Button>Manage ponds</Button></Link>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
