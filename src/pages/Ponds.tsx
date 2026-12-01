import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Droplets, Fish, MapPin, Plus, Waves } from 'lucide-react';
import { depthAdvice } from '@core';
import { useFarm, useSave } from '../hooks/data';
import { Button, Empty, Fld, Input, LevelBadge, Modal, Notice, Select, Spinner, useFields } from '../components/ui';
import { MapPicker, type LatLng } from '../components/MapPicker';
import { reverseGeocode } from '../lib/geo';
import { cn, num } from '../lib/utils';
import type { Pond } from '../types';

export function PondForm({ initial, onDone }: { initial?: Partial<Pond>; onDone: () => void }) {
  const save = useSave('ponds');
  const { v, bind, set } = useFields({
    name: initial?.name ?? '', area_m2: String(initial?.area_m2 ?? ''), depth_m: String(initial?.depth_m ?? '1.2'),
    lining: initial?.lining ?? 'earthen', liner_installed_on: initial?.liner_installed_on ?? '',
    liner_guarantee_months: String(initial?.liner_guarantee_months ?? ''),
    water_source: initial?.water_source ?? 'borehole', aeration: initial?.aeration ?? 'none',
    single_feeding_point: initial?.single_feeding_point ?? true,
  });
  const [pos, setPos] = useState<LatLng | null>(
    initial?.latitude != null && initial?.longitude != null ? { lat: initial.latitude, lng: initial.longitude } : null,
  );
  const [busy, setBusy] = useState(false);
  const depth = depthAdvice(Number(v.depth_m));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const address = pos ? await reverseGeocode(pos.lat, pos.lng) : null;
      const row = {
        name: v.name.trim(), area_m2: Number(v.area_m2), depth_m: Number(v.depth_m), lining: v.lining,
        liner_installed_on: v.lining === 'liner' && v.liner_installed_on ? v.liner_installed_on : null,
        liner_guarantee_months: v.lining === 'liner' && v.liner_guarantee_months ? Number(v.liner_guarantee_months) : null,
        water_source: v.water_source, aeration: v.aeration, single_feeding_point: v.single_feeding_point,
        latitude: pos?.lat ?? null, longitude: pos?.lng ?? null, address,
      };
      if (initial?.id) await save.update.mutateAsync({ id: initial.id, ...row });
      else await save.insert.mutateAsync(row);
      toast.success('Pond saved'); onDone();
    } catch (err: any) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Fld label="Pond name"><Input required placeholder="e.g. Pond A" {...bind('name')} /></Fld>
      <div className="grid grid-cols-2 gap-3">
        <Fld label="Surface area (m²)"><Input required type="number" min="1" step="any" {...bind('area_m2')} /></Fld>
        <Fld label="Average water depth (m)"><Input required type="number" min="0.1" step="0.1" {...bind('depth_m')} /></Fld>
      </div>
      <Notice level={depth.level}>{depth.text}</Notice>
      <div className="grid grid-cols-2 gap-3">
        <Fld label="Pond lining">
          <Select {...bind('lining')}>
            <option value="earthen">Earthen (soil)</option>
            <option value="liner">Pond liner</option>
            <option value="concrete">Concrete</option>
          </Select>
        </Fld>
        <Fld label="Water source">
          <Select {...bind('water_source')}>
            <option value="borehole">Borehole (best)</option>
            <option value="tap">Tap</option>
            <option value="stream">Stream</option>
            <option value="river">River</option>
            <option value="dam">Dam</option>
            <option value="rain">Rain</option>
          </Select>
        </Fld>
      </div>
      {v.lining === 'liner' && (
        <div className="grid grid-cols-2 gap-3">
          <Fld label="Liner installed on"><Input type="date" {...bind('liner_installed_on')} /></Fld>
          <Fld label="Guarantee (months)" hint="Cheap liners ~6, good ones 60–120">
            <Input type="number" min="1" {...bind('liner_guarantee_months')} />
          </Fld>
        </div>
      )}
      {v.water_source !== 'borehole' && (
        <Notice level="caution">Borehole water is best. Stream, river and tap water can carry silt, parasites or chlorine.</Notice>
      )}
      <Fld label="Oxygen / aeration">
        <Select {...bind('aeration')}>
          <option value="none">None</option>
          <option value="splash">Elevated pipe splash</option>
          <option value="mechanical">Paddle wheel or air pump</option>
        </Select>
      </Fld>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={v.single_feeding_point} onChange={(e) => set('single_feeding_point', e.target.checked)} />
        I feed from one single feeding point
      </label>
      <Fld label="Pond location (OpenStreetMap)"><MapPicker value={pos} onChange={setPos} height={260} /></Fld>
      <Button type="submit" loading={busy} className="w-full">Save pond</Button>
    </form>
  );
}

const LINING_STYLE: Record<string, string> = {
  earthen: 'bg-amber-50 border-amber-200',
  liner: 'bg-blue-50 border-blue-200',
  concrete: 'bg-slate-50 border-slate-300',
};

export default function Ponds() {
  const farm = useFarm();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(false);
  const lat = sp.get('lat'), lng = sp.get('lng');
  useEffect(() => { if (sp.get('new') || lat) setOpen(true); }, []);
  const close = () => { setOpen(false); setSp({}); };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-800 via-cyan-800 to-blue-900 px-5 py-5 shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-cyan-400/20 blur-2xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal-500/20 ring-1 ring-teal-400/30">
              <Waves className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">My Ponds</h1>
              <p className="text-xs text-white/60">Every pond, batch and reading in one place</p>
            </div>
          </div>
          <Button
            onClick={() => setOpen(true)}
            className="!bg-white !text-teal-800 hover:!bg-teal-50 !font-bold shadow"
          >
            <Plus className="h-4 w-4" />Add pond
          </Button>
        </div>
      </div>

      {farm.loading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : farm.ponds.length === 0 ? (
        <Empty
          icon={<Fish className="h-7 w-7" />}
          title="No ponds yet"
          text="Add your first pond to start tracking water, feed, growth and money."
          action={<Button onClick={() => setOpen(true)}>Add pond</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {farm.ponds.map((p) => {
            const mb = farm.metricsFor(p.id);
            const latest = farm.latestLog(p.id);
            const liningCls = LINING_STYLE[p.lining] ?? 'bg-white border-slate-200';

            return (
              <Link key={p.id} to={`/ponds/${p.id}`}>
                <div className={cn(
                  'h-full rounded-2xl border p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5',
                  liningCls,
                )}>
                  {/* Pond header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/80 shadow-sm">
                        <Waves className="h-4 w-4 text-teal-600" />
                      </div>
                      <p className="text-base font-extrabold text-slate-900">{p.name}</p>
                    </div>
                    <LevelBadge level={depthAdvice(p.depth_m).level}>{p.depth_m} m</LevelBadge>
                  </div>

                  {/* Specs */}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {num(p.area_m2, 0)} m²
                    </span>
                    <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 capitalize">
                      {p.lining}
                    </span>
                    <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {p.water_source}
                    </span>
                  </div>

                  {/* Address */}
                  {p.address && (
                    <p className="mt-2 flex items-start gap-1 text-xs text-slate-500">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-1">{p.address}</span>
                    </p>
                  )}

                  {/* Batch status */}
                  <div className="mt-3 rounded-xl bg-white/60 p-2.5">
                    {mb ? (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Fish className="h-3.5 w-3.5 text-teal-600" />
                          <span className="text-xs font-semibold text-slate-700">{mb.batch.name}</span>
                        </div>
                        <span className="text-xs text-slate-500">{num(mb.m.alive, 0)} fish · day {mb.m.ageDays}</span>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No active batch</p>
                    )}
                  </div>

                  {/* Last reading indicator */}
                  {latest && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <Droplets className="h-3 w-3 text-blue-400" />
                      <span className="text-[11px] text-slate-400">Last reading recently</span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={close} title="Add a pond" wide>
        <PondForm
          initial={lat && lng ? { latitude: Number(lat), longitude: Number(lng) } : undefined}
          onDone={close}
        />
      </Modal>
    </div>
  );
}
