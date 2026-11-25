import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Fish, MapPin, Plus } from 'lucide-react';
import { depthAdvice } from '@core';
import { useFarm, useSave } from '../hooks/data';
import { Button, Card, Empty, Fld, Input, LevelBadge, Modal, Notice, PageHeader, Select, Spinner, useFields } from '../components/ui';
import { MapPicker, type LatLng } from '../components/MapPicker';
import { reverseGeocode } from '../lib/geo';
import { num } from '../lib/utils';
import type { Pond } from '../types';

export function PondForm({ initial, onDone }: { initial?: Partial<Pond>; onDone: () => void }) {
  const save = useSave('ponds');
  const { v, bind, set } = useFields({
    name: initial?.name ?? '', area_m2: String(initial?.area_m2 ?? ''), depth_m: String(initial?.depth_m ?? '1.2'),
    lining: initial?.lining ?? 'earthen', liner_installed_on: initial?.liner_installed_on ?? '', liner_guarantee_months: String(initial?.liner_guarantee_months ?? ''),
    water_source: initial?.water_source ?? 'borehole', aeration: initial?.aeration ?? 'none', single_feeding_point: initial?.single_feeding_point ?? true,
  });
  const [pos, setPos] = useState<LatLng | null>(initial?.latitude != null && initial?.longitude != null ? { lat: initial.latitude, lng: initial.longitude } : null);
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
      if (initial?.id) await save.update.mutateAsync({ id: initial.id, ...row }); else await save.insert.mutateAsync(row);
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
        <Fld label="Pond lining"><Select {...bind('lining')}><option value="earthen">Earthen (soil)</option><option value="liner">Pond liner</option><option value="concrete">Concrete</option></Select></Fld>
        <Fld label="Water source"><Select {...bind('water_source')}><option value="borehole">Borehole (best)</option><option value="tap">Tap</option><option value="stream">Stream</option><option value="river">River</option><option value="dam">Dam</option><option value="rain">Rain</option></Select></Fld>
      </div>
      {v.lining === 'liner' && (
        <div className="grid grid-cols-2 gap-3">
          <Fld label="Liner installed on"><Input type="date" {...bind('liner_installed_on')} /></Fld>
          <Fld label="Guarantee (months)" hint="Cheap liners ~6, good ones 60 to 120"><Input type="number" min="1" {...bind('liner_guarantee_months')} /></Fld>
        </div>
      )}
      {v.water_source !== 'borehole' && <Notice level="caution">Borehole water is best. Stream, river and tap water can carry silt, parasites or chlorine. Filter the inlet and check for chlorine.</Notice>}
      <Fld label="Oxygen / aeration"><Select {...bind('aeration')}><option value="none">None</option><option value="splash">Elevated pipe splash</option><option value="mechanical">Paddle wheel or air pump</option></Select></Fld>
      <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={v.single_feeding_point} onChange={(e) => set('single_feeding_point', e.target.checked)} />I feed from one single feeding point</label>
      <Fld label="Pond location (OpenStreetMap)"><MapPicker value={pos} onChange={setPos} height={260} /></Fld>
      <Button type="submit" loading={busy} className="w-full">Save pond</Button>
    </form>
  );
}

export default function Ponds() {
  const farm = useFarm();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(false);
  const lat = sp.get('lat'), lng = sp.get('lng');
  useEffect(() => { if (sp.get('new') || lat) setOpen(true); }, []);
  const close = () => { setOpen(false); setSp({}); };

  return (
    <div>
      <PageHeader title="My ponds" subtitle="Every pond, batch and reading in one place." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add pond</Button>} />
      {farm.loading ? <div className="grid place-items-center py-16"><Spinner /></div> : farm.ponds.length === 0 ? (
        <Empty icon={<Fish className="h-7 w-7" />} title="No ponds yet" text="Add your first pond to start tracking water, feed, growth and money." action={<Button onClick={() => setOpen(true)}>Add pond</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {farm.ponds.map((p) => {
            const mb = farm.metricsFor(p.id);
            return (
              <Link key={p.id} to={`/ponds/${p.id}`}>
                <Card className="h-full transition hover:shadow-md">
                  <div className="flex items-start justify-between"><p className="text-lg font-bold">{p.name}</p><LevelBadge level={depthAdvice(p.depth_m).level}>{p.depth_m} m</LevelBadge></div>
                  <p className="mt-1 text-sm text-slate-500">{num(p.area_m2, 0)} m² · {p.lining} · {p.water_source} water</p>
                  {p.address && <p className="mt-2 flex items-start gap-1 text-xs text-slate-400"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span className="line-clamp-2">{p.address}</span></p>}
                  <p className="mt-3 text-sm font-semibold text-brand-700">{mb ? `${mb.batch.name}: ${num(mb.m.alive, 0)} fish, day ${mb.m.ageDays}` : 'No active batch'}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <Modal open={open} onClose={close} title="Add a pond" wide>
        <PondForm initial={lat && lng ? { latitude: Number(lat), longitude: Number(lng) } : undefined} onDone={close} />
      </Modal>
    </div>
  );
}
