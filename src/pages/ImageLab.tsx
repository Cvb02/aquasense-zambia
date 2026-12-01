import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertTriangle, Camera, Droplets, Fish, ListPlus, MapPin, Ruler, Upload, Zap } from 'lucide-react';
import { callFn, supabase } from '../lib/supabase';
import { resizeImage } from '../lib/image';
import { useAuth } from '../context/AuthContext';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Fld, LevelBadge, Notice, Select, Spinner, Textarea } from '../components/ui';
import { ago, cn, todayISO } from '../lib/utils';
import type { ImageAnalysis } from '../types';

const TYPES = [
  { id: 'fish_health', label: 'Fish health', hint: 'Sick or dead fish — show skin, fins and gills.', icon: Fish, color: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', active: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20' },
  { id: 'water', label: 'Pond water', hint: 'Pond surface or water in a clear glass.', icon: Droplets, color: 'from-blue-500 to-cyan-500', bg: 'bg-blue-50 border-blue-200 text-blue-700', active: 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20' },
  { id: 'fish_size', label: 'Fish size', hint: 'Fish next to a ruler or your hand.', icon: Ruler, color: 'from-amber-500 to-orange-500', bg: 'bg-amber-50 border-amber-200 text-amber-700', active: 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/20' },
  { id: 'site', label: 'Pond site', hint: 'Wide photo of the planned pond area.', icon: MapPin, color: 'from-purple-500 to-indigo-500', bg: 'bg-purple-50 border-purple-200 text-purple-700', active: 'border-purple-500 bg-purple-50 ring-2 ring-purple-500/20' },
] as const;
const SEV = { none: 'good', mild: 'caution', moderate: 'caution', severe: 'danger' } as const;

function ResultView({ row, pondId }: { row: ImageAnalysis; pondId: string | null }) {
  const r = row.result ?? {};
  const tasks = useSave('tasks');
  const sev = (SEV as any)[r.severity] ?? 'caution';
  const addTasks = () =>
    tasks.insertMany.mutate(
      (r.actions ?? []).slice(0, 5).map((a: string) => ({
        title: String(a).slice(0, 110), detail: a, pond_id: pondId,
        due_on: todayISO(), source: 'ai',
        priority: r.severity === 'severe' ? 'high' : 'normal',
      })),
      { onSuccess: () => toast.success('Added to tasks') },
    );

  return (
    <div className="space-y-4">
      {/* Severity banner */}
      <div className={cn(
        'rounded-xl border p-3 flex items-center gap-3',
        sev === 'danger' ? 'border-red-200 bg-red-50' : sev === 'caution' ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50',
      )}>
        <LevelBadge level={sev}>{(r.severity ?? 'unknown').toUpperCase()}</LevelBadge>
        <span className="text-xs text-slate-500">confidence: {r.confidence ?? 'n/a'}</span>
      </div>

      <p className="font-semibold text-slate-900">{r.summary}</p>

      {r.estimates && (
        <Notice level="good">
          {r.estimates.length_cm && <>Length about <b>{r.estimates.length_cm[0]}–{r.estimates.length_cm[1]} cm</b>. </>}
          {r.estimates.weight_g && <>Weight about <b>{r.estimates.weight_g[0]}–{r.estimates.weight_g[1]} g</b>.</>}
        </Notice>
      )}

      {r.findings?.length > 0 && (
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
          <p className="mb-2 text-sm font-bold text-slate-800">What the AI sees</p>
          <ul className="space-y-2 text-sm text-slate-600">
            {r.findings.map((f: any, i: number) => (
              <li key={i} className="flex gap-2"><span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 mt-2" /><span><b>{f.observation}</b>: {f.meaning}</span></li>
            ))}
          </ul>
        </div>
      )}

      {r.possible_causes?.length > 0 && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-3">
          <p className="mb-2 text-sm font-bold text-amber-800">Possible causes</p>
          <ul className="list-disc pl-5 text-sm text-amber-700">
            {r.possible_causes.map((c: string, i: number) => <li key={i}>{c}</li>)}
          </ul>
        </div>
      )}

      {r.actions?.length > 0 && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
          <p className="mb-2 text-sm font-bold text-blue-800">What to do</p>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-blue-700">
            {r.actions.map((a: string, i: number) => <li key={i}>{a}</li>)}
          </ol>
          <Button variant="secondary" className="mt-3 !text-blue-700 !border-blue-200" onClick={addTasks}>
            <ListPlus className="h-4 w-4" />Add to my tasks
          </Button>
        </div>
      )}

      {r.see_expert && (
        <Notice level="danger">Contact your Department of Fisheries extension officer about this.</Notice>
      )}

      <p className="text-xs text-slate-400">AI photo analysis is a first guide, not a veterinary diagnosis.</p>
    </div>
  );
}

export default function ImageLab() {
  const { user } = useAuth();
  const farm = useFarm();
  const qc = useQueryClient();
  const [type, setType] = useState<(typeof TYPES)[number]['id']>('fish_health');
  const [pondId, setPondId] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImageAnalysis | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const hist = useRows<ImageAnalysis>('image_analyses', ['recent'], (q) =>
    q.order('created_at', { ascending: false }).limit(8),
  );
  const urls = useQuery({
    queryKey: ['signed', (hist.data ?? []).map((h) => h.id).join()],
    enabled: !!hist.data?.length,
    queryFn: async () => {
      const { data } = await supabase.storage.from('pond-images').createSignedUrls(
        (hist.data ?? []).map((h) => h.storage_path), 3600,
      );
      return Object.fromEntries((data ?? []).map((d) => [d.path, d.signedUrl]));
    },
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
      setResult(row);
      qc.invalidateQueries({ queryKey: ['image_analyses'] });
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const activeType = TYPES.find((t) => t.id === type)!;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-900 to-blue-900 px-5 py-5 shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-blue-400/20 blur-2xl" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-500/20 ring-1 ring-blue-400/30">
            <Camera className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-white">Photo Analysis</h1>
            <p className="text-xs text-white/60">Take a photo and get an AI assessment with clear next steps</p>
          </div>
        </div>
      </div>

      {/* AI disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
        <span>
          <span className="font-semibold">AI Advisory:</span> Photo analysis is a first-line guide only —
          not a veterinary diagnosis. For severe or persistent issues, consult your{' '}
          <span className="font-semibold">Department of Fisheries extension officer</span>.
        </span>
      </div>

      {/* Type selector */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TYPES.map((t) => (
          <button
            key={t.id}
            onClick={() => setType(t.id)}
            className={cn(
              'rounded-2xl border p-4 text-left transition',
              type === t.id ? t.active : 'border-slate-200 bg-white hover:bg-slate-50',
            )}
          >
            <div className={cn('mb-2 inline-flex rounded-xl p-2 bg-gradient-to-br text-white', type === t.id ? t.color : 'from-slate-400 to-slate-500')}>
              <t.icon className="h-4 w-4" />
            </div>
            <p className="font-bold text-slate-900">{t.label}</p>
            <p className="text-xs text-slate-500">{t.hint}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Upload panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <div className={cn('flex items-center gap-2 rounded-xl p-2.5 bg-gradient-to-r text-white text-sm font-semibold', activeType.color)}>
            <activeType.icon className="h-4 w-4" />
            Analysing: {activeType.label}
          </div>

          <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

          {preview ? (
            <img src={preview} alt="preview" className="max-h-72 w-full rounded-xl object-contain bg-slate-100" />
          ) : (
            <button
              onClick={() => input.current?.click()}
              className="grid h-52 w-full place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-400 hover:border-brand-400 hover:bg-brand-50 transition"
            >
              <div className="text-center">
                <Camera className="mx-auto mb-2 h-9 w-9 text-slate-300" />
                <p className="text-sm font-semibold text-slate-500">Take or upload a photo</p>
                <p className="text-xs text-slate-400">{activeType.hint}</p>
              </div>
            </button>
          )}

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => input.current?.click()}>
              <Upload className="h-4 w-4" />{preview ? 'Change photo' : 'Choose photo'}
            </Button>
          </div>

          <Fld label="Pond (gives the AI your water data)">
            <Select value={pondId} onChange={(e) => setPondId(e.target.value)}>
              <option value="">No pond</option>
              {farm.ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Fld>

          <Fld label="What did you notice? (optional)">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 5 fish died overnight, rubbing against the walls" />
          </Fld>

          <Button onClick={analyse} loading={busy} disabled={!file} className="w-full">
            <Zap className="h-4 w-4" /> Analyse photo
          </Button>
        </div>

        {/* Result panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {busy ? (
            <div className="grid h-full place-items-center py-16">
              <div className="text-center">
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50">
                  <Spinner className="text-blue-600" />
                </div>
                <p className="font-semibold text-slate-700">Analysing your photo…</p>
                <p className="text-xs text-slate-400">Usually 10–15 seconds</p>
              </div>
            </div>
          ) : result ? (
            <ResultView row={result} pondId={pondId || null} />
          ) : (
            <div className="grid h-full place-items-center py-16 text-center">
              <div>
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                  <Camera className="h-7 w-7 text-slate-300" />
                </div>
                <p className="text-sm font-semibold text-slate-500">Your analysis will appear here</p>
                <p className="text-xs text-slate-400">Upload a photo and press Analyse</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {!!hist.data?.length && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-3 font-bold text-slate-900">Recent analyses</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {hist.data.map((h) => (
              <button
                key={h.id}
                onClick={() => { setResult(h); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="overflow-hidden rounded-xl border border-slate-200 text-left transition hover:shadow-md hover:border-brand-200"
              >
                {urls.data?.[h.storage_path]
                  ? <img src={urls.data[h.storage_path]} className="h-28 w-full object-cover" />
                  : <div className="h-28 bg-slate-100 grid place-items-center"><Camera className="h-6 w-6 text-slate-300" /></div>}
                <div className="p-2.5">
                  <p className="text-xs font-bold capitalize">{h.analysis_type.replace('_', ' ')}</p>
                  <p className="line-clamp-2 text-xs text-slate-500">{h.result?.summary}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{ago(h.created_at)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
