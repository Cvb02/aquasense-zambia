import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Camera, Mail, MapPin, User, Bell, Sprout, Store } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Fld, Input, Notice, PageHeader, Select, Tabs, Textarea, useFields } from '../components/ui';
import { MapPicker, type LatLng } from '../components/MapPicker';
import { PROVINCES } from '@core';

const SECTION_TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'farm', label: 'My farm' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'account', label: 'Account' },
] as const;
type SectionTab = (typeof SECTION_TABS)[number]['id'];

export default function SettingsPage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [tab, setTab] = useState<SectionTab>('profile');
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { v, bind, set, setAll } = useFields({
    // identity
    full_name: '', phone: '', province: '', district: '',
    bio: '', avatar_url: '',
    // farm context
    farmer_type: 'smallholder', years_experience: '0',
    primary_market: 'local_market', preferred_feed_brand: '',
    nearest_market_town: '', language: 'en',
    // farm GPS
    farm_lat: '', farm_lng: '',
    // notifications
    notify_email: true, notify_digest: true, digest_hour: '7',
  });

  const [farmPos, setFarmPos] = useState<LatLng | null>(null);

  useEffect(() => {
    if (!profile) return;
    setAll({
      full_name: profile.full_name ?? '',
      phone: profile.phone ?? '',
      province: profile.province ?? '',
      district: profile.district ?? '',
      bio: profile.bio ?? '',
      avatar_url: profile.avatar_url ?? '',
      farmer_type: profile.farmer_type ?? 'smallholder',
      years_experience: String(profile.years_experience ?? 0),
      primary_market: profile.primary_market ?? 'local_market',
      preferred_feed_brand: profile.preferred_feed_brand ?? '',
      nearest_market_town: profile.nearest_market_town ?? '',
      language: profile.language ?? 'en',
      farm_lat: String(profile.farm_latitude ?? ''),
      farm_lng: String(profile.farm_longitude ?? ''),
      notify_email: profile.notify_email,
      notify_digest: profile.notify_digest,
      digest_hour: String(profile.digest_hour ?? 7),
    });
    if (profile.farm_latitude && profile.farm_longitude) {
      setFarmPos({ lat: profile.farm_latitude, lng: profile.farm_longitude });
    }
  }, [profile?.id]);

  const save = async (patch: Record<string, any>) => {
    setBusy(true);
    const { error } = await supabase.from('profiles').update(patch).eq('id', user!.id);
    setBusy(false);
    if (error) { toast.error(error.message); return false; }
    await refreshProfile();
    toast.success('Saved');
    return true;
  };

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    save({
      full_name: v.full_name.trim(),
      phone: v.phone || null,
      province: v.province || null,
      district: v.district || null,
      bio: v.bio || null,
      avatar_url: v.avatar_url || null,
    });
  };

  const saveFarm = (e: React.FormEvent) => {
    e.preventDefault();
    save({
      farmer_type: v.farmer_type,
      years_experience: Number(v.years_experience) || 0,
      primary_market: v.primary_market,
      preferred_feed_brand: v.preferred_feed_brand || null,
      nearest_market_town: v.nearest_market_town || null,
      language: v.language,
      farm_latitude: farmPos?.lat ?? null,
      farm_longitude: farmPos?.lng ?? null,
    });
  };

  const saveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    save({
      notify_email: v.notify_email,
      notify_digest: v.notify_digest,
      digest_hour: Number(v.digest_hour) || 7,
    });
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    setAvatarBusy(true);
    try {
      const { createObjectURL } = URL;
      const path = `${user.id}/avatar.jpg`;
      const { createImageBitmap } = globalThis as any;
      // Resize to 256×256
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const size = 256;
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const s = Math.min(bmp.width, bmp.height);
      const ox = (bmp.width - s) / 2, oy = (bmp.height - s) / 2;
      ctx.drawImage(bmp, ox, oy, s, s, 0, 0, size, size);
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.88));
      const { error } = await supabase.storage.from('pond-images').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (error) throw error;
      const { data } = await supabase.storage.from('pond-images').createSignedUrl(path, 60 * 60 * 24 * 365);
      if (data?.signedUrl) {
        set('avatar_url', data.signedUrl);
        await save({ avatar_url: data.signedUrl });
      }
    } catch (e: any) {
      toast.error(e.message ?? 'Upload failed');
    } finally {
      setAvatarBusy(false);
    }
  };

  const initials = (v.full_name || user?.email || '?').slice(0, 2).toUpperCase();

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader title="Settings" subtitle={user?.email ?? ''} />
      <Tabs tabs={SECTION_TABS as any} value={tab} onChange={setTab} />

      {/* ── PROFILE ─────────────────────────────────────────────── */}
      {tab === 'profile' && (
        <Card>
          <div className="mb-5 flex items-center gap-4">
            <div className="relative">
              {v.avatar_url ? (
                <img src={v.avatar_url} className="h-20 w-20 rounded-2xl object-cover ring-2 ring-brand-200" />
              ) : (
                <div className="grid h-20 w-20 place-items-center rounded-2xl bg-brand-100 text-2xl font-extrabold text-brand-700">{initials}</div>
              )}
              <button onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-white shadow ring-1 ring-slate-200 text-slate-600 hover:bg-brand-50">
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); }} />
            </div>
            <div>
              <p className="font-bold text-slate-900">{v.full_name || 'Your name'}</p>
              <p className="text-sm text-slate-500">{user?.email}</p>
              {avatarBusy && <p className="text-xs text-brand-600">Uploading…</p>}
            </div>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <Fld label="Full name"><Input required {...bind('full_name')} /></Fld>
            <Fld label="Phone (WhatsApp)" hint="Used for marketplace contact and optional future SMS alerts">
              <Input type="tel" placeholder="097XXXXXXX" {...bind('phone')} />
            </Fld>
            <div className="grid grid-cols-2 gap-3">
              <Fld label="Province">
                <Select {...bind('province')}>
                  <option value="">Select</option>
                  {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                </Select>
              </Fld>
              <Fld label="District or town"><Input {...bind('district')} /></Fld>
            </div>
            <Fld label="Short bio" hint="Shown on your marketplace listings (optional)">
              <Textarea rows={2} placeholder="e.g. Small-scale tilapia farmer in Chilenje with 2 ponds since 2024." {...bind('bio')} />
            </Fld>
            <Button type="submit" loading={busy}><User className="h-4 w-4" />Save profile</Button>
          </form>
        </Card>
      )}

      {/* ── MY FARM ─────────────────────────────────────────────── */}
      {tab === 'farm' && (
        <Card>
          <p className="mb-4 text-sm text-slate-500">This information personalises your AI advisor, feed plans and financial benchmarks.</p>
          <form onSubmit={saveFarm} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Fld label="Farmer type" hint="Changes financial benchmarks and AI advice tone">
                <Select {...bind('farmer_type')}>
                  <option value="smallholder">Smallholder (1–5 ponds)</option>
                  <option value="commercial">Commercial (6+ ponds)</option>
                  <option value="cooperative">Cooperative / group</option>
                  <option value="hobbyist">Hobbyist / backyard</option>
                </Select>
              </Fld>
              <Fld label="Years farming fish" hint="Helps the AI calibrate how much detail to give">
                <Input type="number" min="0" max="50" {...bind('years_experience')} />
              </Fld>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Fld label="Primary market" hint="The AI uses this for harvest timing and pricing advice">
                <Select {...bind('primary_market')}>
                  <option value="local_market">Local market / roadside</option>
                  <option value="restaurant">Restaurant or hotel</option>
                  <option value="contract">Contract buyer</option>
                  <option value="self_consumption">Mostly for home use</option>
                  <option value="export">Export</option>
                </Select>
              </Fld>
              <Fld label="Preferred feed brand" hint="Pre-fills the feed log form">
                <Input placeholder="e.g. Novatek, Skretting, Local mill" {...bind('preferred_feed_brand')} />
              </Fld>
            </div>
            <Fld label="Nearest market town" hint="Helps the AI estimate transport costs">
              <Input placeholder="e.g. Soweto Market, Kitwe Town Centre" {...bind('nearest_market_town')} />
            </Fld>
            <Fld label="App language" hint="English is currently the only full translation">
              <Select {...bind('language')}>
                <option value="en">English</option>
                <option value="bem">Bemba (coming soon)</option>
                <option value="nya">Nyanja (coming soon)</option>
              </Select>
            </Fld>
            <Fld label="Farm location on map" hint="Used by the AI for local weather forecasts and site comparisons">
              <MapPicker value={farmPos} onChange={(p) => setFarmPos(p)} height={260} />
            </Fld>
            <Button type="submit" loading={busy}><Sprout className="h-4 w-4" />Save farm details</Button>
          </form>
        </Card>
      )}

      {/* ── NOTIFICATIONS ───────────────────────────────────────── */}
      {tab === 'notifications' && (
        <Card>
          <form onSubmit={saveNotifications} className="space-y-4">
            <p className="text-sm text-slate-500">Emails are sent through Brevo. Check spam if you don't see them.</p>
            <div className="space-y-3 rounded-xl bg-slate-50 p-4">
              <label className="flex items-start gap-3 text-sm">
                <input className="mt-1 h-4 w-4" type="checkbox" checked={v.notify_email} onChange={(e) => set('notify_email', e.target.checked)} />
                <span>
                  <b className="text-slate-900">Urgent alert emails.</b>
                  <span className="ml-1 text-slate-600">Sent immediately when a pond reading reaches danger — low oxygen, dangerous ammonia, or extreme temperature.</span>
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input className="mt-1 h-4 w-4" type="checkbox" checked={v.notify_digest} onChange={(e) => set('notify_digest', e.target.checked)} />
                <span>
                  <b className="text-slate-900">Morning checklist email.</b>
                  <span className="ml-1 text-slate-600">A daily summary of missed water checks, overdue sampling, liner warnings and open tasks.</span>
                </span>
              </label>
            </div>
            {v.notify_digest && (
              <Fld label="Preferred checklist time" hint="Zambia is UTC+2. 7 = 07:00, 8 = 08:00, etc.">
                <Select {...bind('digest_hour')}>
                  {[5, 6, 7, 8, 9, 10].map((h) => (
                    <option key={h} value={h}>{String(h).padStart(2, '0')}:00 Zambia time</option>
                  ))}
                </Select>
              </Fld>
            )}
            <Notice level="good">
              <span className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0" />Sending to <b>{user?.email}</b>. To change your email address, contact support.</span>
            </Notice>
            <Button type="submit" loading={busy}><Bell className="h-4 w-4" />Save notification settings</Button>
          </form>
        </Card>
      )}

      {/* ── ACCOUNT ─────────────────────────────────────────────── */}
      {tab === 'account' && (
        <div className="space-y-4">
          <Card>
            <p className="mb-1 font-bold text-slate-900">Account details</p>
            <p className="text-sm text-slate-500">Email: <b>{user?.email}</b></p>
            <p className="mt-1 text-sm text-slate-500">Member since: <b>{profile?.created_at ? new Date((profile as any).created_at).toLocaleDateString('en-ZM', { year: 'numeric', month: 'long' }) : '—'}</b></p>
            <p className="mt-1 text-sm text-slate-500">User ID: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{user?.id}</code></p>
          </Card>
          <Card>
            <p className="mb-1 font-bold text-slate-900">Change password</p>
            <p className="mb-3 text-sm text-slate-500">We will send a password reset link to your email address.</p>
            <Button variant="secondary" onClick={async () => {
              const { error } = await supabase.auth.resetPasswordForEmail(user?.email ?? '', { redirectTo: `${window.location.origin}/settings` });
              error ? toast.error(error.message) : toast.success('Reset link sent — check your email');
            }}>Send reset link</Button>
          </Card>
          <Card>
            <p className="mb-1 font-bold text-slate-900">Your farm data</p>
            <p className="text-sm text-slate-500">All ponds, water logs, batches and AI conversations are stored securely in your account. Only you can see them.</p>
          </Card>
          <Card className="border-red-100">
            <p className="mb-1 font-bold text-red-700">Sign out</p>
            <p className="mb-3 text-sm text-slate-500">You will be returned to the login screen.</p>
            <Button variant="secondary" onClick={signOut}>Sign out</Button>
          </Card>
        </div>
      )}
    </div>
  );
}
