import { Cloud, Droplets, Thermometer, Wind } from 'lucide-react';
import { evaluateReading, PARAMS, type ParamKey } from '@core';
import type { WaterLog } from '../types';
import { ago, cn } from '../lib/utils';
import { Card, LEVEL, LevelBadge, Notice } from './ui';

export function ParamTiles({ log }: { log?: WaterLog | null }) {
  if (!log) return <Notice level="caution">No water readings yet. Log your first reading in the Water tab.</Notice>;
  const findings = evaluateReading(log);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {(Object.keys(PARAMS) as ParamKey[]).map((k) => {
          const v = log[k]; const f = findings.find((x) => x.key === k && x.value != null);
          return (
            <div key={k} className={cn('rounded-2xl border p-3.5', f ? LEVEL[f.level].box : 'border-slate-200 bg-white text-slate-500')}>
              <p className="text-xs font-semibold opacity-80">{PARAMS[k].label}</p>
              <p className="mt-1 text-2xl font-extrabold">{v != null ? v : '-'}<span className="ml-1 text-xs font-semibold opacity-70">{PARAMS[k].unit}</span></p>
              <p className="mt-0.5 text-[11px] opacity-70">Safe: {PARAMS[k].safe}</p>
              <div className="mt-1.5">{f ? <LevelBadge level={f.level} /> : <span className="text-[11px]">Not measured</span>}</div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-400">Last reading {ago(log.recorded_at)}{log.fish_surfacing ? ' · fish seen gulping at the surface' : ''}</p>
    </div>
  );
}

export function OxygenRiskCard({ risk, wx }: { risk: { score: number; level: string; reasons: string[]; actions: string[] }; wx?: { current: { temperature_2m: number; cloud_cover: number; wind_speed_10m: number } } }) {
  const lvl = risk.level === 'low' ? 'good' : risk.level === 'moderate' ? 'caution' : 'danger';
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Oxygen crash risk, next 24 h</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{risk.score}<span className="text-base font-semibold text-slate-400">/100</span></p>
        </div>
        <LevelBadge level={lvl}>{risk.level.toUpperCase()}</LevelBadge>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={cn('h-full rounded-full', LEVEL[lvl].dot)} style={{ width: `${risk.score}%` }} /></div>
      {wx && (
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><Thermometer className="h-3.5 w-3.5" />{Math.round(wx.current.temperature_2m)} °C air</span>
          <span className="flex items-center gap-1"><Cloud className="h-3.5 w-3.5" />{Math.round(wx.current.cloud_cover)}% cloud</span>
          <span className="flex items-center gap-1"><Wind className="h-3.5 w-3.5" />{Math.round(wx.current.wind_speed_10m)} km/h</span>
        </div>
      )}
      {risk.reasons.length > 0 && <ul className="mt-3 space-y-1 text-sm text-slate-600">{risk.reasons.map((r, i) => <li key={i} className="flex gap-2"><Droplets className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />{r}</li>)}</ul>}
      <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700"><b>Do this:</b> {risk.actions.join(' ')}</div>
    </Card>
  );
}
