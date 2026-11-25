import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Camera, Droplets, Fish, ListPlus, MapPin, Ruler, Upload } from 'lucide-react';
import { callFn, supabase } from '../lib/supabase';
import { resizeImage } from '../lib/image';
import { useAuth } from '../context/AuthContext';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Card, Fld, LevelBadge, Notice, PageHeader, Select, Spinner, Textarea } from '../components/ui';
import { ago, cn, todayISO } from '../lib/utils';
import type { ImageAnalysis } from '../types';

const TYPES = [
  { id: 'fish_health', label: 'Fish health', hint: 'A sick or dead fish. Show skin, fins and gills clearly.', icon: Fish },
  { id: 'water', label: 'Pond water', hint: 'The pond surface, or pond water in a clear glass.', icon: Droplets },
  { id: 'fish_size', label: 'Fish size', hint: 'A fish next to a ruler or your hand.', icon: Ruler },
  { id: 'site', label: 'Pond site', hint: 'A wide photo of the planned pond area.', icon: MapPin },
] as const;
const SEV = { none: 'good', mild: 'caution', moderate: 'caution', severe: 'danger' } as const;

function ResultView({ row, pondId }: { row: ImageAnalysis; pondId: string | null }) {
  const r = row.result ?? {};
  const tasks = useSave('tasks');
  const sev = (SEV as any)[r.severity] ?? 'caution';
  const addTasks = () => tasks.insertMany.mutate((r.actions ?? []).slice(0, 5).map((a: string) => ({ title: String(a).slice(0, 110), detail: a, pond_id: pondId, due_on: todayISO(), source: 'ai', priority: r.severity === 'severe' ? 'high' : 'normal' })), { onSuccess: () => toast.success('Added to tasks') });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><LevelBadge level={sev}>{(r.severity ?? 'unknown').toUpperCase()}</LevelBadge><span className="text-xs text-slate-500">confidence: {r.confidence ?? 'n/a'}</span></div>
      <p className="font-semibold text-slate-900">{r.summary}</p>
      {r.estimates && <Notice level="good">{r.estimates.length_cm && <>Length about <b>{r.estimates.length_cm[0]} to {r.estimates.length_cm[1]} cm</b>. </>}{r.estimates.weight_g && <>Weight about <b>{r.estimates.weight_g[0]} to {r.estimates.weight_g[1]} g</b>.</>}</Notice>}
      {r.findings?.length > 0 && <div><p className="mb-1 text-sm font-bold">What the AI sees</p><ul className="space-y-1.5 text-sm text-slate-600">{r.findings.map((f: any, i: number) => <li key={i}><b>{f.observation}</b>: {f.meaning}</li>)}</ul></div>}
      {r.possible_causes?.length > 0 && <div><p className="mb-1 text-sm font-bold">Possible causes</p><ul className="list-disc pl-5 text-sm text-slate-600">{r.possible_causes.map((c: string, i: number) => <li key={i}>{c}</li>)}</ul></div>}
      {r.actions?.length > 0 && <div><p className="mb-1 text-sm font-bold">What to do</p><ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">{r.actions.map((a: string, i: number) => <li key={i}>{a}</li>)}</ol>
        <Button variant="secondary" className="mt-2" onClick={addTasks}><ListPlus className="h-4 w-4" />Add to my tasks</Button></div>}
      {r.see_expert && <Notice level="danger">Contact your Department of Fisheries extension officer about this.</Notice>}
      <p className="text-xs text-slate-400">AI photo analysis is a first guide, not a diagnosis.</p>
    </div>
  );
}

export default function ImageLab() {
  const { user } = useAuth(); const farm = useFarm(); const qc = useQueryClient();
  const [type, setType] = useState<(typeof TYPES)[number]['id']>('fish_health');
  const [pondId, setPondId] = useState(''); const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null); const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false); const [result, setResult] = useState<ImageAnalysis | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const hist = useRows<ImageAnalysis>('image_analyses', ['recent'], (q) => q.order('created_at', { ascending: false }).limit(8));
  const urls = useQuery({
    queryKey: ['signed', (hist.data ?? []).map((h) => h.id).join()], enabled: !!hist.data?.length,
    queryFn: async () => { const { data } = await supabase.storage.from('pond-images').createSignedUrls((hist.data ?? []).map((h) => h.storage_path), 3600); return Object.fromEntries((data ?? []).map((d) => [d.path, d.signedUrl])); },
  });

  const pick = (f?: File | null) => { if (!f) return; setFile(f); setPreview(URL.createObjectURL(f)); setResult(null); };
  const analyse = async () => {
    if (!file || !user) return;
    setBusy(true);
    try {
      const blob = await resizeImage(file);
      const path = `${user.id}/${crypto.randomUUID()}.jpg`;
      const up = await supabase.storage.from('pond-images').upload(path, blob, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      const row = await callFn<ImageAnalysis>('ai-image', { storage_path: path, analysis_type: type, pond_id: pondId || null, note });
      setResult(row); qc.invalidateQueries({ queryKey: ['image_analyses'] });
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Photo analysis" subtitle="Take a photo and get an AI assessment with clear next steps." />
      <div className="grid gap-3 sm:grid-cols-4">
        {TYPES.map((t) => (
          <button key={t.id} onClick={() => setType(t.id)} className={cn('rounded-2xl border p-4 text-left transition', type === t.id ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20' : 'border-slate-200 bg-white hover:bg-slate-50')}>
            <t.icon className="mb-2 h-5 w-5 text-brand-600" /><p className="font-bold">{t.label}</p><p className="text-xs text-slate-500">{t.hint}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          {preview ? <img src={preview} alt="preview" className="max-h-80 w-full rounded-xl object-contain bg-slate-100" /> : (
            <button onClick={() => input.current?.click()} className="grid h-56 w-full place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 hover:bg-slate-50"><div className="text-center"><Camera className="mx-auto mb-2 h-8 w-8" /><p className="text-sm font-semibold">Take or upload a photo</p></div></button>
          )}
          <div className="flex gap-2"><Button variant="secondary" onClick={() => input.current?.click()}><Upload className="h-4 w-4" />{preview ? 'Change photo' : 'Choose photo'}</Button></div>
          <Fld label="Pond (optional, gives the AI your water data)"><Select value={pondId} onChange={(e) => setPondId(e.target.value)}><option value="">No pond</option>{farm.ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Fld>
          <Fld label="What did you notice? (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 5 fish died overnight, rubbing against the walls" /></Fld>
          <Button onClick={analyse} loading={busy} disabled={!file} className="w-full">Analyse photo</Button>
        </Card>
        <Card>{busy ? <div className="grid h-full place-items-center py-16"><div className="text-center"><Spinner className="mx-auto mb-3" /><p className="text-sm text-slate-500">Analysing your photo...</p></div></div>
          : result ? <ResultView row={result} pondId={pondId || null} /> : <div className="grid h-full place-items-center py-16 text-center text-sm text-slate-400">Your analysis will appear here.</div>}</Card>
      </div>
      {!!hist.data?.length && (
        <Card><p className="mb-3 font-bold">Recent analyses</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{hist.data.map((h) => (
            <button key={h.id} onClick={() => { setResult(h); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="overflow-hidden rounded-xl border border-slate-200 text-left hover:shadow-md">
              {urls.data?.[h.storage_path] ? <img src={urls.data[h.storage_path]} className="h-28 w-full object-cover" /> : <div className="h-28 bg-slate-100" />}
              <div className="p-2.5"><p className="text-xs font-bold capitalize">{h.analysis_type.replace('_', ' ')}</p><p className="line-clamp-2 text-xs text-slate-500">{h.result?.summary}</p><p className="mt-1 text-[11px] text-slate-400">{ago(h.created_at)}</p></div>
            </button>))}</div></Card>
      )}
    </div>
  );
}
