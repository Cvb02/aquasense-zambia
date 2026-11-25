import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useFarm } from '../hooks/data';
import { Empty, PageHeader, Spinner, Tabs } from '../components/ui';
import OverviewTab from './pond/OverviewTab';
import WaterTab from './pond/WaterTab';
import FeedTab from './pond/FeedTab';
import GrowthTab from './pond/GrowthTab';
import FinanceTab from './pond/FinanceTab';
import SettingsTab from './pond/SettingsTab';

const TABS = [
  { id: 'overview', label: 'Overview' }, { id: 'water', label: 'Water' }, { id: 'feed', label: 'Feeding' },
  { id: 'growth', label: 'Growth' }, { id: 'money', label: 'Money' }, { id: 'settings', label: 'Settings' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function PondDetail() {
  const { id } = useParams();
  const farm = useFarm();
  const [tab, setTab] = useState<Tab>('overview');
  if (farm.loading) return <div className="grid place-items-center py-24"><Spinner /></div>;
  const pond = farm.ponds.find((p) => p.id === id);
  if (!pond) return <Empty title="Pond not found" action={<Link to="/ponds" className="font-semibold text-brand-700">Back to ponds</Link>} />;
  return (
    <div className="space-y-5">
      <Link to="/ponds" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"><ArrowLeft className="h-4 w-4" />All ponds</Link>
      <PageHeader title={pond.name} subtitle={`${pond.species === 'tilapia' ? 'Tilapia' : pond.species} pond${pond.address ? ' · ' + pond.address.split(',').slice(0, 2).join(',') : ''}`} />
      <Tabs tabs={TABS as any} value={tab} onChange={setTab} />
      {tab === 'overview' && <OverviewTab pond={pond} farm={farm} go={(t) => setTab(t as Tab)} />}
      {tab === 'water' && <WaterTab pond={pond} />}
      {tab === 'feed' && <FeedTab pond={pond} farm={farm} />}
      {tab === 'growth' && <GrowthTab pond={pond} farm={farm} />}
      {tab === 'money' && <FinanceTab pond={pond} farm={farm} />}
      {tab === 'settings' && <SettingsTab pond={pond} />}
    </div>
  );
}
