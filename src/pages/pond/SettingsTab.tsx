import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Copy } from 'lucide-react';
import { useSave } from '../../hooks/data';
import { Button, Card, Notice } from '../../components/ui';
import { PondForm } from '../Ponds';
import type { Pond } from '../../types';

export default function SettingsTab({ pond }: { pond: Pond }) {
  const nav = useNavigate();
  const save = useSave('ponds');
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ingest-reading`;
  const curl = `curl -X POST "${url}" \\\n  -H "x-device-key: ${pond.device_key}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"temperature_c":28.4,"dissolved_oxygen":5.2,"ph":7.6}'`;
  return (
    <div className="space-y-4">
      <Card><p className="mb-3 font-bold">Pond details</p><PondForm initial={pond} onDone={() => toast.success('Updated')} /></Card>
      <Card>
        <p className="font-bold">Sensor connection (optional)</p>
        <p className="mb-3 text-sm text-slate-500">When you buy a sensor or build a node (ESP32, Arduino), it can send readings to this pond with the key below. Alerts, emails and charts work exactly like manual readings.</p>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs leading-relaxed text-emerald-200">{curl}</pre>
        <Button variant="secondary" className="mt-2" onClick={() => { navigator.clipboard.writeText(curl); toast.success('Copied'); }}><Copy className="h-4 w-4" />Copy</Button>
        <Notice level="caution" className="mt-3">Keep this key private. Anyone with it can add readings to this pond.</Notice>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-bold">Archive pond</p><p className="text-sm text-slate-500">Hides it from your dashboard. Data is kept.</p></div>
        <Button variant="secondary" onClick={() => confirm('Archive this pond?') && save.update.mutate({ id: pond.id, archived: true }, { onSuccess: () => nav('/ponds') })}>Archive</Button>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-bold text-red-700">Delete pond</p><p className="text-sm text-slate-500">Permanently deletes this pond and all its readings, batches and records.</p></div>
        <Button variant="danger" onClick={() => confirm('Delete this pond and everything in it? This cannot be undone.') && save.remove.mutate(pond.id, { onSuccess: () => nav('/ponds') })}>Delete</Button>
      </Card>
    </div>
  );
}
