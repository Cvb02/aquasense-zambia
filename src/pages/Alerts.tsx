import { useState } from 'react';
import toast from 'react-hot-toast';
import { Bell } from 'lucide-react';
import { useFarm, useRows, useSave } from '../hooks/data';
import { Button, Empty, Notice, PageHeader, Spinner, Tabs } from '../components/ui';
import { ago } from '../lib/utils';
import type { Alert } from '../types';

export default function Alerts() {
  const farm = useFarm(); const save = useSave('alerts');
  const [tab, setTab] = useState<'open' | 'all'>('open');
  const rows = useRows<Alert>('alerts', ['30d'], (q) => q.gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('created_at', { ascending: false }).limit(200));
  const list = (rows.data ?? []).filter((a) => tab === 'all' || !a.resolved);
  if (rows.isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  return (
    <div className="space-y-5">
      <PageHeader title="Alerts" subtitle="Raised automatically when a reading is outside the safe range. Danger alerts are also emailed." />
      <Tabs tabs={[{ id: 'open', label: 'Open' }, { id: 'all', label: 'Last 30 days' }]} value={tab} onChange={setTab} />
      {list.length === 0 ? <Empty icon={<Bell className="h-7 w-7" />} title="No alerts" text="Your ponds are in the safe range." /> : (
        <div className="space-y-2">{list.map((a) => (
          <Notice key={a.id} level={a.resolved ? 'good' : a.severity}>
            <div className="flex items-start gap-3"><div className="flex-1"><p className="font-semibold">{farm.ponds.find((p) => p.id === a.pond_id)?.name ?? 'Pond'}: {a.message}</p>{!a.resolved && a.action && <p className="mt-1">{a.action}</p>}
              <p className="mt-1 text-xs opacity-70">{ago(a.created_at)}{a.emailed_at ? ' · emailed' : ''}{a.resolved && a.resolved_at ? ` · resolved ${ago(a.resolved_at)}` : ''}</p></div>
              {!a.resolved && <Button variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={() => save.update.mutate({ id: a.id, resolved: true, resolved_at: new Date().toISOString() }, { onSuccess: () => toast.success('Resolved') })}>Resolve</Button>}</div>
          </Notice>))}</div>
      )}
    </div>
  );
}
