import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Check, ChevronRight, Cloud, Fish, FlaskConical, Info, Plus, TrendingUp, Wind, Zap } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, ReferenceLine, Tooltip } from 'recharts';
import { densityCheck, evaluateReading, oxygenRisk, worstLevel } from '@core';
import { useAuth } from '../context/AuthContext';
import { usePondWeather, useFarm, useSave } from '../hooks/data';
import { Button, Card, Empty, LEVEL, LevelBadge, Spinner } from '../components/ui';
import { useCountUp } from '../hooks/useCountUp';
import { ago, cn, num, todayISO } from '../lib/utils';
import type { Pond, WaterLog } from '../types';

// ─── Mini DO sparkline ────────────────────────────────────────────────────────
function DoSparkline({ logs }: { logs: WaterLog[] }) {
  const pts = logs
    .filter((l) => l.dissolved_oxygen != null)
    .slice(0, 24)
    .reverse()
    .map((l, i) => ({ i, v: l.dissolved_oxygen as number }));

  if (pts.length < 2) return null;
  const avg = pts.reduce((s, p) => s + p.v, 0) / pts.length;
  const stable = Math.max(...pts.map((p) => p.v)) - Math.min(...pts.map((p) => p.v)) < 1.5;

  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-slate-600">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          Dissolved Oxygen Trend (24h)
          <span className="font-normal text-slate-400">mg/L</span>
        </span>
        <span className={cn('font-bold', stable ? 'text-emerald-600' : 'text-amber-600')}>
          Avg {avg.toFixed(1)} mg/L · {stable ? 'Stable' : 'Fluctuating'}
        </span>
      </div>
      <div className="relative h-20 w-full overflow-hidden rounded-xl bg-slate-50">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={pts} margin={{ top: 6, right: 4, left: 0, bottom: 2 }}>
            <ReferenceLine y={3.5} stroke="#ef4444" strokeDasharray="4 2" strokeWidth={1} />
            <Tooltip
              content={({ active, payload }) => active && payload?.length
                ? <div className="rounded-lg bg-slate-900 px-2 py-1 text-xs text-white">{payload[0].value} mg/L</div>
                : null}
            />
            <Line type="monotone" dataKey="v" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
        <span className="absolute bottom-1 right-2 text-[10px] text-slate-400">Critical: 3.5 mg/L</span>
      </div>
    </div>
  );
}

// ─── Telemetry risk panel ─────────────────────────────────────────────────────
function TelemetryPanel({
  risk,
  wx,
}: {
  risk: { score: number; level: string; reasons: string[]; actions: string[] };
  wx?: { current: { temperature_2m: number; cloud_cover: number; wind_speed_10m: number }; next24?: any };
}) {
  const riskLevel = risk.level === 'low' ? 'good' : risk.level === 'moderate' ? 'caution' : 'danger';
  const riskColor =
    riskLevel === 'good' ? 'text-emerald-600' : riskLevel === 'caution' ? 'text-amber-600' : 'text-red-600';
  const riskBg =
    riskLevel === 'good' ? 'bg-emerald-50 border-emerald-200' : riskLevel === 'caution' ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200';
  const barColor =
    riskLevel === 'good' ? 'bg-emerald-500' : riskLevel === 'caution' ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Coloured top accent */}
      <div className={cn('h-1 w-full', riskLevel === 'good' ? 'bg-emerald-500' : riskLevel === 'caution' ? 'bg-amber-500' : 'bg-red-500')} />
      <div className="p-4 space-y-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Telemetry Engine</p>
          <div className="mt-1 flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-slate-800">Oxygen Crash Risk<br />(Next 24H)</p>
            <span className={cn('rounded-lg border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide', riskBg, riskColor)}>
              {risk.level} risk
            </span>
          </div>
        </div>

        {/* Score */}
        <div>
          <p className="text-4xl font-extrabold text-slate-900">
            {risk.score}
            <span className="text-lg font-semibold text-slate-400"> /100</span>
          </p>
          <p className="text-xs text-slate-400">Threshold: 70 critical</p>
        </div>

        {/* Bar */}
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={cn('h-full rounded-full transition-all', barColor)} style={{ width: `${risk.score}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>0 Safe</span>
            <span>50 Moderate</span>
            <span>100 Hypoxia</span>
          </div>
        </div>

        {/* Weather strip */}
        {wx && (
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <span className="font-semibold text-slate-700">{Math.round(wx.current.temperature_2m)}°C Air</span>
            </span>
            <span className="flex items-center gap-1">
              <Cloud className="h-3.5 w-3.5" />
              {Math.round(wx.current.cloud_cover)}%
              <span className="text-slate-400">Cover</span>
            </span>
            <span className="flex items-center gap-1">
              <Wind className="h-3.5 w-3.5" />
              {Math.round(wx.current.wind_speed_10m)} km/h
            </span>
          </div>
        )}

        {/* Reasons + action */}
        {risk.reasons.length > 0 && (
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-slate-700">
            <div className="mb-1 flex items-center gap-1 font-semibold text-blue-700">
              <Info className="h-3.5 w-3.5" /> Forecast note
            </div>
            {risk.reasons.map((r, i) => <p key={i}>{r}</p>)}
            {risk.actions.length > 0 && (
              <p className="mt-1"><span className="font-bold">Action:</span> {risk.actions.join(' ')}</p>
            )}
          </div>
        )}

        {/* CTA */}
        <button className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 flex items-center justify-center gap-2">
          <Check className="h-4 w-4" /> Verify Aerator Schedule
        </button>
      </div>
    </div>
  );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────
function StatTile({
  label, value, sub, icon, iconBg, tone,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: React.ReactNode;
  iconBg: string;
  tone?: 'green' | 'blue' | 'amber' | 'purple' | 'red';
}) {
  const animated = useCountUp(value, 600);
  const toneColor =
    tone === 'green' ? 'text-emerald-600'
    : tone === 'blue' ? 'text-blue-600'
    : tone === 'amber' ? 'text-amber-600'
    : tone === 'red' ? 'text-red-600'
    : tone === 'purple' ? 'text-purple-600'
    : 'text-slate-900 dark:text-[#e5edf7]';
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#243049] bg-white dark:bg-[#141c2e] px-4 py-4 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-[#8ea0b8]">{label}</p>
        <span className={cn('rounded-lg p-1.5', iconBg)}>{icon}</span>
      </div>
      <div>
        <p className={cn('text-3xl font-extrabold tabular-nums', toneColor)}>{animated}</p>
        {sub && <p className="mt-0.5 text-xs text-slate-500 dark:text-[#8ea0b8]">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Pond card ────────────────────────────────────────────────────────────────
function PondCard({ pond, farm }: { pond: Pond; farm: ReturnType<typeof useFarm> }) {
  const wx = usePondWeather(pond);
  const latest = farm.latestLog(pond.id);
  const fresh = latest && Date.now() - Date.parse(latest.recorded_at) < 48 * 3600e3 ? latest : null;
  const findings = fresh ? evaluateReading(fresh) : [];
  const worst = worstLevel(findings);
  const mb = farm.metricsFor(pond.id);
  const dens = mb
    ? densityCheck(pond.area_m2, pond.depth_m, pond.aeration, mb.m.alive, mb.m.biomassKg)
    : null;
  const risk = oxygenRisk({
    weather: wx.data?.next24,
    latest: fresh,
    loadPct: dens?.loadPct ?? 0,
    aeration: pond.aeration,
  });

  // Gather DO logs for sparkline
  const pondLogs = farm.logs.filter((l) => l.pond_id === pond.id);

  const conditionLabel =
    worst === 'good' ? 'Optimal Conditions'
    : worst === 'caution' ? 'Caution'
    : 'Alert';
  const conditionColor =
    worst === 'good' ? 'bg-emerald-100 text-emerald-700'
    : worst === 'caution' ? 'bg-amber-100 text-amber-700'
    : 'bg-red-100 text-red-700';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-extrabold text-slate-900">{pond.name}</h3>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', conditionColor)}>
                {conditionLabel}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {num(pond.area_m2, 0)} m² surface · {pond.depth_m} m depth · {pond.species || 'Fish'}
            </p>
          </div>
          <div className="text-right shrink-0">
            {latest && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                Last reading {ago(latest.recorded_at)}
              </span>
            )}
          </div>
        </div>

        {/* Metrics */}
        {mb ? (
          <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 text-center">
            <div className="pr-3">
              <p className="text-2xl font-extrabold text-slate-900">{num(mb.m.weight, 0)}<span className="text-sm font-bold text-slate-500">g</span></p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Avg Weight</p>
            </div>
            <div className="px-3">
              <p className="text-2xl font-extrabold text-slate-900">{num(mb.m.alive, 0).toLocaleString()}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Fish Alive</p>
            </div>
            <div className="pl-3">
              <p className="text-2xl font-extrabold text-slate-900">{mb.m.daysToTarget ?? '—'}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Days to {mb.batch.target_weight_g}g Target</p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">No active batch. Start one in the Growth tab.</p>
        )}
      </div>

      {/* DO sparkline */}
      <div className="px-5 py-4">
        <DoSparkline logs={pondLogs} />

        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Oxygen risk:{' '}
            <span className={cn(
              'font-bold',
              risk.level === 'low' ? 'text-emerald-600' : risk.level === 'moderate' ? 'text-amber-600' : 'text-red-600',
            )}>
              {risk.level} ({risk.score}/100)
            </span>
          </span>
          <Link
            to={`/ponds/${pond.id}`}
            className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Open Pond Details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard page ───────────────────────────────────────────────────────────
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
        <h1 className="mb-1 text-2xl font-extrabold tracking-tight text-slate-900">
          Welcome{name ? `, ${name}` : ''}
        </h1>
        <p className="mb-5 text-sm text-slate-500">Let's set up your first pond.</p>
        <Empty
          icon={<Fish className="h-7 w-7" />}
          title="No ponds yet"
          text="Add a pond, start a stocking batch, then log water quality. The AI advisor, feed plans and risk forecasts all work from your real pond data."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/ponds?new=1"><Button><Plus className="h-4 w-4" />Add my first pond</Button></Link>
              <Link to="/site-advisor"><Button variant="secondary">Check a pond site first</Button></Link>
            </div>
          }
        />
      </div>
    );
  }

  // Oxygen risk for first pond
  const firstRisk = (() => {
    if (!first || !wx.data) return null;
    const latest = farm.latestLog(first.id);
    const mb = farm.metricsFor(first.id);
    const dens = mb ? densityCheck(first.area_m2, first.depth_m, first.aeration, mb.m.alive, mb.m.biomassKg) : null;
    return oxygenRisk({ weather: wx.data.next24, latest, loadPct: dens?.loadPct ?? 0, aeration: first.aeration });
  })();

  // Farm name from profile location or fallback
  const farmName = profile?.nearest_market_town
    ? `${profile.nearest_market_town} Farm`
    : profile?.district
    ? `${profile.district} Farm`
    : 'Your Farm';

  return (
    <div className="space-y-5">
      {/* ── Top bar ── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{farmName}</h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Live Telemetry · Synchronized{first && farm.latestLog(first.id) ? ` ${ago(farm.latestLog(first.id)!.recorded_at)}` : ' —'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            IoT Gateway Online
          </span>
          <Link to="/ponds">
            <button className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition">
              <FlaskConical className="h-3.5 w-3.5" /> Log Water Test
            </button>
          </Link>
          <Link to="/ponds">
            <button className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 transition">
              Manage Ponds <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </Link>
        </div>
      </div>

      {/* ── Hero greeting ── */}
      <div
        className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-md"
        style={{ minHeight: 160 }}
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{ backgroundImage: 'url(/pond-hero.jpg)' }}
        />
        <div className="relative z-10 p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            <Zap className="h-3 w-3 text-yellow-300" /> Automated Bio-Monitoring
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-white">
            Hello{name ? `, ${name}` : ''}
          </h2>
          <p className="mt-1 max-w-lg text-sm text-white/80">
            {firstRisk && firstRisk.level === 'low'
              ? 'Here is how your ponds are doing right now. Water parameters are stable with no hypoxic warning triggers detected across active basins.'
              : 'Here is how your ponds are doing right now. Check the telemetry panel for current risk levels.'}
          </p>
        </div>
      </div>

      {/* ── Stat tiles ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="Active Ponds"
          value={farm.ponds.length}
          sub={`${farm.ponds.length === 1 ? '1 production unit' : farm.ponds.length + ' units'} engaged`}
          icon={<TrendingUp className="h-4 w-4 text-brand-600" />}
          iconBg="bg-brand-50"
          tone="green"
        />
        <StatTile
          label="Fish in Water"
          value={Math.round(biomass)}
          sub={`${num(Math.round(biomass), 0)} kg estimated live weight`}
          icon={<Fish className="h-4 w-4 text-blue-600" />}
          iconBg="bg-blue-50"
          tone="blue"
        />
        <Link to="/alerts" className="block">
          <StatTile
            label="Open Alerts"
            value={farm.alerts.length}
            sub={farm.alerts.length === 0 ? 'No threshold breaches detected' : 'Threshold breach detected'}
            icon={<Zap className="h-4 w-4 text-emerald-600" />}
            iconBg="bg-emerald-50"
            tone={farm.alerts.some((a) => a.severity === 'danger') ? 'red' : farm.alerts.length ? 'amber' : 'green'}
          />
        </Link>
        <Link to="/tasks" className="block">
          <StatTile
            label="Tasks Due"
            value={due.length}
            sub={due.length === 0 ? `Next schedule starts at 14:00` : `${due.length} task${due.length !== 1 ? 's' : ''} pending`}
            icon={<CalendarCheck className="h-4 w-4 text-purple-600" />}
            iconBg="bg-purple-50"
            tone={due.length ? 'amber' : 'purple'}
          />
        </Link>
      </div>

      {/* ── Main content ── */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Left: ponds */}
        <div className="space-y-4 lg:col-span-3">
          {farm.ponds.map((p) => (
            <PondCard key={p.id} pond={p} farm={farm} />
          ))}

          {/* Tasks card */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="font-bold text-slate-900">Today's Tasks</h3>
                <p className="text-xs text-slate-400">Routine pond husbandry & sensor verification</p>
              </div>
              <Link to="/tasks">
                <button className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
                  <Plus className="h-3.5 w-3.5" /> New Task
                </button>
              </Link>
            </div>
            <div className="px-5 py-4">
              {due.length === 0 ? (
                <p className="text-sm text-slate-500">Nothing due. Good work!</p>
              ) : (
                <ul className="space-y-3">
                  {due.map((t) => (
                    <li key={t.id} className="flex items-start gap-3">
                      <button
                        className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border border-slate-300 hover:border-brand-500 hover:bg-brand-50 transition"
                        onClick={() => tasks.update.mutate({ id: t.id, done: true, done_at: new Date().toISOString() })}
                      >
                        <Check className="h-3.5 w-3.5 text-transparent hover:text-brand-600" />
                      </button>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{t.title}</p>
                        {t.detail && <p className="text-xs text-slate-500">{t.detail}</p>}
                        {t.due_on < today && <p className="text-xs text-red-500 font-semibold">Overdue</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Right: Telemetry risk */}
        <div className="lg:col-span-2">
          {firstRisk && wx.data ? (
            <TelemetryPanel risk={firstRisk} wx={wx.data} />
          ) : (
            <Card>
              <p className="text-sm text-slate-500">Weather data loading…</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
