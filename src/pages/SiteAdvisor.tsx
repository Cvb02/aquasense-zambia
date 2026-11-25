import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapPin } from 'lucide-react';
import { analyseSite, type SiteCheck } from '../lib/geo';
import { MapPicker, type LatLng } from '../components/MapPicker';
import { Button, Card, Notice, PageHeader } from '../components/ui';
import { num } from '../lib/utils';

export default function SiteAdvisor() {
  const [pos, setPos] = useState<LatLng | null>(null);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ score: number; checks: SiteCheck[]; elevation: { site: number; ringMean: number; diff: number } | null } | null>(null);

  const run = async () => {
    if (!pos) return;
    setBusy(true); setRes(null);
    try { setRes(await analyseSite(pos.lat, pos.lng)); } catch (e: any) { toast.error(e.message ?? 'Analysis failed'); } finally { setBusy(false); }
  };
  const lvl = !res ? 'good' : res.score >= 75 ? 'good' : res.score >= 50 ? 'caution' : 'danger';

  return (
    <div className="space-y-5">
      <PageHeader title="Site advisor" subtitle="Pick a spot on the OpenStreetMap map. We check shade, elevation, flood path, water and road access." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <MapPicker value={pos} onChange={(p) => { setPos(p); setRes(null); }} height={380} />
          <Button onClick={run} loading={busy} disabled={!pos} className="w-full"><MapPin className="h-4 w-4" />Analyse this site</Button>
        </Card>
        <div className="space-y-3">
          {!res && !busy && <Card><p className="font-bold">What makes a good pond site</p><ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600"><li>Open area away from trees: no shade, no leaves, fewer birds of prey.</li><li>Elevated ground: runoff will not wash fish away and the pond drains easily or can be pumped.</li><li>Fresh, chemical-free, non-chlorinated water. Borehole water is best.</li><li>Not in a stream path or low spot that floods.</li><li>Road access for feed and harvest.</li></ul></Card>}
          {busy && <Card className="py-12 text-center text-sm text-slate-500">Reading OpenStreetMap and elevation data...</Card>}
          {res && (<>
            <Card><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Site score</p>
              <p className="text-4xl font-extrabold">{res.score}<span className="text-lg text-slate-400">/100</span></p>
              <Notice level={lvl} className="mt-2">{res.score >= 75 ? 'Good site. Confirm on foot before digging.' : res.score >= 50 ? 'Workable with fixes. Read the cautions below.' : 'Poor site. Consider a different location.'}</Notice>
              {res.elevation && <p className="mt-2 text-xs text-slate-400">Elevation {num(res.elevation.site, 0)} m, surroundings average {num(res.elevation.ringMean, 0)} m</p>}</Card>
            {res.checks.map((c) => <Notice key={c.id} level={c.level}><div className="flex justify-between gap-2"><p className="font-bold">{c.label}</p><span className="text-xs font-semibold">{c.points}/{c.max}</span></div><p className="mt-0.5">{c.detail}</p></Notice>)}
            <Link to={`/ponds?lat=${pos!.lat}&lng=${pos!.lng}`}><Button className="w-full">Create a pond here</Button></Link>
            <p className="text-xs text-slate-400">Based on OpenStreetMap contributors and Open-Meteo elevation data. Map data can be incomplete. Always inspect the site in person.</p>
          </>)}
        </div>
      </div>
    </div>
  );
}
