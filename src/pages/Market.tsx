import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Crosshair, List, Map as MapIcon, MessageCircle, Phone, Plus, Send, Store, Trash2, TrendingUp } from 'lucide-react';
import { haversineKm, median, PROVINCES } from '@core';
import { callFn } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useRows, useSave } from '../hooks/data';
import { Button, Card, Empty, Fld, Input, LevelBadge, Modal, Select, Spinner, Tabs, Textarea, useFields } from '../components/ui';
import { MapPicker, PointsMap, type LatLng } from '../components/MapPicker';
import { ago, cn, num, waNumber, zmw } from '../lib/utils';
import type { Listing } from '../types';

const CATS = ['fish', 'fingerlings', 'feed', 'liners', 'equipment', 'services', 'other'];
const COLOR: Record<string, string> = {
  fish: '#0d9470', fingerlings: '#2563eb', feed: '#d97706',
  liners: '#7c3aed', equipment: '#475569', services: '#db2777', other: '#64748b',
};
const CAT_BG: Record<string, string> = {
  fish: 'bg-emerald-50 border-emerald-200', fingerlings: 'bg-blue-50 border-blue-200',
  feed: 'bg-amber-50 border-amber-200', liners: 'bg-purple-50 border-purple-200',
  equipment: 'bg-slate-50 border-slate-200', services: 'bg-pink-50 border-pink-200', other: 'bg-slate-50 border-slate-200',
};
const KIND: Record<string, string> = { offer: 'For sale', wanted: 'Wanted', business: 'Business' };

function PostForm({ onDone }: { onDone: () => void }) {
  const { profile } = useAuth();
  const save = useSave('listings');
  const { v, bind } = useFields({
    kind: 'offer', category: 'fish', title: '', description: '', price: '', unit: 'kg',
    quantity: '', province: profile?.province ?? '', district: profile?.district ?? '',
    phone: profile?.phone ?? '', whatsapp: profile?.phone ?? '',
  });
  const [pos, setPos] = useState<LatLng | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.phone && !v.whatsapp) return toast.error('Add a phone or WhatsApp number so buyers can reach you.');
    try {
      await save.insert.mutateAsync({
        kind: v.kind, category: v.category, title: v.title, description: v.description || null,
        price: v.price ? Number(v.price) : null, unit: v.unit, quantity: v.quantity || null,
        province: v.province || null, district: v.district || null, phone: v.phone || null,
        whatsapp: v.whatsapp || null, latitude: pos?.lat ?? null, longitude: pos?.lng ?? null,
        contact_name: profile?.full_name || 'Farmer',
      });
      toast.success('Listing posted'); onDone();
    } catch (err: any) { toast.error(err.message); }
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Fld label="Type"><Select {...bind('kind')}><option value="offer">I am selling</option><option value="wanted">I want to buy</option><option value="business">My business</option></Select></Fld>
        <Fld label="Category"><Select {...bind('category')}>{CATS.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Fld>
      </div>
      <Fld label="Title"><Input required placeholder="e.g. Fresh tilapia 300 g average" {...bind('title')} /></Fld>
      <div className="grid grid-cols-3 gap-3">
        <Fld label="Price (K)"><Input type="number" min="0" step="0.5" {...bind('price')} /></Fld>
        <Fld label="Per"><Select {...bind('unit')}><option value="kg">kg</option><option value="piece">piece</option><option value="bag">bag</option><option value="litre">litre</option><option value="m2">m²</option><option value="job">job</option></Select></Fld>
        <Fld label="Quantity"><Input placeholder="e.g. 200 kg" {...bind('quantity')} /></Fld>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Fld label="Province"><Select {...bind('province')}><option value="">Select</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</Select></Fld>
        <Fld label="District or town"><Input {...bind('district')} /></Fld>
        <Fld label="Phone"><Input type="tel" {...bind('phone')} /></Fld>
        <Fld label="WhatsApp"><Input type="tel" {...bind('whatsapp')} /></Fld>
      </div>
      <Fld label="Details"><Textarea {...bind('description')} /></Fld>
      <Fld label="Location on map (optional)"><MapPicker value={pos} onChange={setPos} height={220} /></Fld>
      <Button type="submit" loading={save.insert.isPending} className="w-full">Post listing</Button>
    </form>
  );
}

function Detail({ l, d, onClose }: { l: Listing; d: number | null; onClose: () => void }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [ask, setAsk] = useState(false);
  const { user } = useAuth();
  const wa = l.whatsapp || l.phone;
  const send = async () => {
    setBusy(true);
    try {
      const r = await callFn<{ emailed: boolean }>('send-inquiry', { listing_id: l.id, message: msg });
      toast.success(r.emailed ? 'Message sent by email' : 'Inquiry saved');
      setAsk(false); setMsg('');
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={l.title}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={l.kind === 'wanted' ? 'caution' : 'good'}>{KIND[l.kind]}</LevelBadge>
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize" style={{ background: COLOR[l.category] + '22', color: COLOR[l.category] }}>{l.category}</span>
        </div>
        {l.price != null && <p className="text-2xl font-extrabold text-brand-700">{zmw(l.price)}<span className="text-sm font-semibold text-slate-400"> / {l.unit}</span></p>}
        {l.quantity && <p className="text-sm text-slate-600">Quantity: {l.quantity}</p>}
        <p className="text-sm text-slate-600">{[l.district, l.province].filter(Boolean).join(', ') || 'Location not given'}{d != null && ` · ${num(d, 0)} km from you`}</p>
        {l.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{l.description}</p>}
        <p className="text-xs text-slate-400">Posted by {l.contact_name} {ago(l.created_at)}</p>
        <div className="grid grid-cols-2 gap-2">
          {wa && <a href={`https://wa.me/${waNumber(wa)}?text=${encodeURIComponent(`Hello, I saw "${l.title}" on AquaSense. Is it still available?`)}`} target="_blank" rel="noreferrer"><Button className="w-full !bg-green-600 hover:!bg-green-700"><MessageCircle className="h-4 w-4" />WhatsApp</Button></a>}
          {l.phone && <a href={`tel:${l.phone}`}><Button variant="secondary" className="w-full"><Phone className="h-4 w-4" />Call</Button></a>}
        </div>
        {l.user_id !== user?.id && (ask ? (
          <div className="space-y-2">
            <Textarea placeholder="Write your message. The seller gets it by email." value={msg} onChange={(e) => setMsg(e.target.value)} />
            <Button onClick={send} loading={busy} disabled={!msg.trim()} className="w-full"><Send className="h-4 w-4" />Send inquiry</Button>
          </div>
        ) : <Button variant="ghost" className="w-full" onClick={() => setAsk(true)}>Send an email inquiry</Button>)}
      </div>
    </Modal>
  );
}

export default function Market() {
  const { user } = useAuth();
  const save = useSave('listings');
  const all = useRows<Listing>('listings', ['all'], (q) => q.order('created_at', { ascending: false }).limit(400));
  const [tab, setTab] = useState<'browse' | 'mine'>('browse');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [f, setF] = useState({ kind: '', category: '', province: '', q: '' });
  const [near, setNear] = useState(false);
  const [me, setMe] = useState<LatLng | null>(null);
  const [post, setPost] = useState(false);
  const [sel, setSel] = useState<string | null>(null);

  const active = (all.data ?? []).filter((l) => l.status === 'active');
  const idx = useMemo(() => {
    const fish = active.filter((l) => l.category === 'fish' && l.kind === 'offer' && l.unit === 'kg' && l.price != null);
    const prov: Record<string, number[]> = {};
    fish.forEach((l) => { const k = l.province ?? 'Other'; (prov[k] ??= []).push(Number(l.price)); });
    return {
      median: median(fish.map((l) => Number(l.price))),
      count: fish.length,
      prov: Object.entries(prov).map(([p, a]) => ({ p, m: median(a)!, n: a.length })).sort((a, b) => b.n - a.n),
    };
  }, [all.data]);

  const rows = active
    .filter((l) =>
      (!f.kind || l.kind === f.kind) &&
      (!f.category || l.category === f.category) &&
      (!f.province || l.province === f.province) &&
      (!f.q || `${l.title} ${l.description ?? ''}`.toLowerCase().includes(f.q.toLowerCase())),
    )
    .map((l) => ({ l, d: me && l.latitude != null ? haversineKm(me.lat, me.lng, l.latitude, l.longitude!) : null }));
  if (near) rows.sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => { setMe({ lat: p.coords.latitude, lng: p.coords.longitude }); setNear(true); },
      () => toast.error('Allow location access to sort by distance.'),
    );

  const mine = (all.data ?? []).filter((l) => l.user_id === user?.id);
  const selected = rows.find((r) => r.l.id === sel) ?? mine.map((l) => ({ l, d: null as number | null })).find((r) => r.l.id === sel);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-800 to-cyan-900 px-5 py-5 shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-emerald-400/20 blur-2xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/30">
              <Store className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">Market</h1>
              <p className="text-xs text-white/60">Sell fish, find fingerlings, feed, liners &amp; services across Zambia</p>
            </div>
          </div>
          <Button onClick={() => setPost(true)} className="!bg-white !text-emerald-800 hover:!bg-emerald-50 !font-bold shadow">
            <Plus className="h-4 w-4" />Post listing
          </Button>
        </div>
      </div>

      <Tabs tabs={[{ id: 'browse', label: 'Browse' }, { id: 'mine', label: `My listings (${mine.length})` }]} value={tab} onChange={setTab} />

      {all.isLoading ? <div className="grid place-items-center py-16"><Spinner /></div> : tab === 'browse' ? (
        <>
          {/* Price index */}
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Live Tilapia Price Index</p>
            </div>
            {idx.median ? (
              <>
                <p className="text-3xl font-extrabold text-emerald-800">
                  {zmw(idx.median)}
                  <span className="text-sm font-semibold text-slate-500"> / kg median · {idx.count} listings</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {idx.prov.map((x) => (
                    <span key={x.p} className="rounded-full bg-white border border-emerald-200 px-3 py-1 text-xs font-semibold text-slate-600">
                      {x.p}: {zmw(x.m)} ({x.n})
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-500">No fish price listings yet. Post yours to start the index.</p>
            )}
          </div>

          {/* Filters */}
          <div className="grid gap-2 sm:grid-cols-5">
            <Input placeholder="Search…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} className="sm:col-span-2" />
            <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              <option value="">All types</option>
              {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              <option value="">All categories</option>
              {CATS.map((c) => <option key={c}>{c}</option>)}
            </Select>
            <Select value={f.province} onChange={(e) => setF({ ...f, province: e.target.value })}>
              <option value="">All provinces</option>
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </Select>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant={near ? 'primary' : 'secondary'} onClick={() => (me ? setNear(!near) : locate())}>
              <Crosshair className="h-4 w-4" />Nearest first
            </Button>
            <Button variant={view === 'list' ? 'primary' : 'secondary'} onClick={() => setView('list')}>
              <List className="h-4 w-4" />List
            </Button>
            <Button variant={view === 'map' ? 'primary' : 'secondary'} onClick={() => setView('map')}>
              <MapIcon className="h-4 w-4" />Map
            </Button>
          </div>

          {view === 'map' ? (
            <PointsMap
              me={me}
              onSelect={setSel}
              points={rows.filter((r) => r.l.latitude != null).map((r) => ({
                id: r.l.id, lat: r.l.latitude!, lng: r.l.longitude!,
                title: r.l.title,
                subtitle: `${KIND[r.l.kind]}${r.l.price != null ? ' · ' + zmw(r.l.price) + '/' + r.l.unit : ''}`,
                color: COLOR[r.l.category],
              }))}
            />
          ) : rows.length === 0 ? (
            <Empty title="No listings match" text="Try clearing filters or post the first listing." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map(({ l, d }) => (
                <button key={l.id} onClick={() => setSel(l.id)} className="text-left">
                  <div className={cn(
                    'h-full rounded-2xl border p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5',
                    CAT_BG[l.category] ?? 'bg-white border-slate-200',
                  )}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ background: COLOR[l.category] }}>
                        {l.category}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">{KIND[l.kind]}</span>
                    </div>
                    <p className="mt-2 font-bold text-slate-900">{l.title}</p>
                    {l.price != null && (
                      <p className="text-lg font-extrabold" style={{ color: COLOR[l.category] }}>
                        {zmw(l.price)}<span className="text-xs font-semibold text-slate-400"> / {l.unit}</span>
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-500">
                      {[l.district, l.province].filter(Boolean).join(', ') || 'Zambia'}
                      {d != null && ` · ${num(d, 0)} km`}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">{ago(l.created_at)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        mine.length === 0 ? (
          <Empty title="You have no listings" action={<Button onClick={() => setPost(true)}>Post one</Button>} />
        ) : (
          <div className="space-y-3">
            {mine.map((l) => (
              <Card key={l.id} className="flex flex-wrap items-center justify-between gap-3">
                <button onClick={() => setSel(l.id)} className="text-left">
                  <p className="font-bold">{l.title}</p>
                  <p className="text-xs text-slate-500">{KIND[l.kind]} · {l.category} · {l.status} · {ago(l.created_at)}</p>
                </button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => save.update.mutate({ id: l.id, status: l.status === 'active' ? 'closed' : 'active' })}>
                    {l.status === 'active' ? 'Mark closed' : 'Reopen'}
                  </Button>
                  <Button variant="ghost" onClick={() => confirm('Delete listing?') && save.remove.mutate(l.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      <Modal open={post} onClose={() => setPost(false)} title="Post a listing" wide>
        <PostForm onDone={() => setPost(false)} />
      </Modal>
      {selected && <Detail l={selected.l} d={selected.d} onClose={() => setSel(null)} />}
    </div>
  );
}
