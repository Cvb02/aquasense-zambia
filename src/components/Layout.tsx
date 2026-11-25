import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Bell, BookOpen, Bot, Calculator, Camera, Fish, LayoutDashboard, ListChecks, LogOut, MapPin, Menu, Settings, Sparkles, Store, Waves, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useRows } from '../hooks/data';
import type { Alert } from '../types';
import { cn } from '../lib/utils';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/ponds', label: 'My ponds', icon: Waves },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/advisor', label: 'AI advisor', icon: Bot },
  { to: '/image-lab', label: 'Photo analysis', icon: Camera },
  { to: '/insights', label: 'AI insights', icon: Sparkles },
  { to: '/site-advisor', label: 'Site advisor', icon: MapPin },
  { to: '/market', label: 'Market', icon: Store },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/tools', label: 'Tools', icon: Calculator },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const alerts = useRows<Alert>('alerts', ['open'], (q) => q.eq('resolved', false));
  const count = alerts.data?.length ?? 0;

  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel('alerts-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, (p: any) => {
        toast.error(`${p.new.severity === 'danger' ? 'DANGER' : 'Caution'}: ${p.new.message}`, { duration: 9000 });
        qc.invalidateQueries();
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id]);

  const links = (
    <nav className="space-y-1">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-300 hover:bg-white/10')}>
          <Icon className="h-[18px] w-[18px]" />{label}
          {to === '/alerts' && count > 0 && <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{count}</span>}
        </NavLink>
      ))}
    </nav>
  );
  const brand = (
    <Link to="/" className="flex items-center gap-2.5 px-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Fish className="h-5 w-5" /></span>
      <span className="text-lg font-extrabold tracking-tight text-white">AquaSense</span>
    </Link>
  );
  const brandLight = (
    <Link to="/" className="flex items-center gap-2.5 px-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Fish className="h-5 w-5" /></span>
      <span className="text-lg font-extrabold tracking-tight text-slate-900">AquaSense</span>
    </Link>
  );
  const foot = (
    <div className="border-t border-white/10 pt-3">
      <p className="truncate px-3 text-sm font-semibold text-slate-300">{profile?.full_name || user?.email}</p>
      <button onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-400 hover:bg-white/10"><LogOut className="h-[18px] w-[18px]" />Sign out</button>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-5 border-r border-white/5 bg-[#1e1e2e] p-4 lg:flex">
        {brand}<div className="flex-1 overflow-y-auto">{links}</div>{foot}
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        {brandLight}
        <div className="flex items-center gap-2">
          <Link to="/alerts" className="relative rounded-xl p-2 text-slate-600"><Bell className="h-5 w-5" />{count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{count}</span>}</Link>
          <button onClick={() => setOpen(true)} className="rounded-xl p-2 text-slate-600"><Menu className="h-5 w-5" /></button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="ml-auto flex h-full w-72 flex-col gap-4 bg-[#1e1e2e] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">{brand}<button onClick={() => setOpen(false)} className="p-2 text-white"><X className="h-5 w-5" /></button></div>
            <div className="flex-1 overflow-y-auto">{links}</div>{foot}
          </div>
        </div>
      )}
      <main className="mx-auto max-w-6xl p-4 sm:p-6"><Outlet /></main>
    </div>
  );
}
