import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Bell, BookOpen, Bot, Calculator, Camera, Fish,
  LayoutDashboard, ListChecks, LogOut, MapPin, Menu,
  Settings, Sparkles, Store, Waves, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWebTheme, type WebTheme } from '../context/ThemeContext';
import { FadeRoute } from './FadeRoute';
import { supabase } from '../lib/supabase';
import { useRows } from '../hooks/data';
import type { Alert } from '../types';
import { cn } from '../lib/utils';

const NAV_TOP = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/ponds', label: 'My ponds', icon: Waves },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/advisor', label: 'AI advisor', icon: Bot },
  { to: '/image-lab', label: 'Photo analysis', icon: Camera },
  { to: '/insights', label: 'AI insights', icon: Sparkles },
  { to: '/site-advisor', label: 'Site advisor', icon: MapPin },
  { to: '/market', label: 'Market', icon: Store },
];

const NAV_BOTTOM = [
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/tools', label: 'Tools', icon: Calculator },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const { theme, setTheme } = useWebTheme();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const alerts = useRows<Alert>('alerts', ['open'], (q) => q.eq('resolved', false));
  const count = alerts.data?.length ?? 0;
  const location = useLocation();

  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel('alerts-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, (p: any) => {
        toast.error(`${p.new.severity === 'danger' ? 'DANGER' : 'Caution'}: ${p.new.message}`, { duration: 9000 });
        qc.invalidateQueries();
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id]);

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()
    : (user?.email?.[0] ?? '?').toUpperCase();

  const navLink = (item: typeof NAV_TOP[number]) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onClick={() => setOpen(false)}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
          isActive
            ? 'bg-brand-600 text-white shadow-sm'
            : 'text-slate-400 hover:bg-white/10 hover:text-white',
        )
      }
    >
      <item.icon className="h-[18px] w-[18px] shrink-0" />
      {item.label}
      {item.to === '/alerts' && count > 0 && (
        <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{count}</span>
      )}
      {item.to === '/tasks' && (
        <span className="ml-auto rounded-full bg-brand-500/60 px-2 py-0.5 text-xs font-bold text-white">2</span>
      )}
    </NavLink>
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <Link to="/" className="flex items-center gap-3 px-2 pb-5 pt-1">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow">
          <Fish className="h-5 w-5" />
        </span>
        <div className="leading-tight">
          <p className="text-base font-extrabold tracking-tight text-white">AquaSense</p>
          <p className="text-[9px] font-semibold uppercase tracking-widest text-slate-400">Pond Intelligence</p>
        </div>
      </Link>

      {/* Top nav */}
      <nav className="space-y-0.5">
        {NAV_TOP.map(navLink)}
      </nav>

      <div className="my-3 border-t border-white/10" />

      {/* Bottom nav */}
      <nav className="space-y-0.5">
        {NAV_BOTTOM.map(navLink)}
      </nav>

      <div className="flex-1" />

      {/* User footer */}
      <div className="border-t border-white/10 pt-3">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{profile?.full_name || user?.email}</p>
            <p className="truncate text-[11px] text-slate-400 capitalize">
              {profile?.farmer_type?.replace('_', ' ') ?? 'Aquafarmer'}
            </p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-400 hover:bg-white/10 hover:text-white transition"
        >
          <LogOut className="h-[18px] w-[18px]" />Sign out
        </button>
        {/* Theme toggle */}
        <div className="mt-2 flex gap-1 rounded-xl bg-white/5 p-1">
          {(['light', 'dark', 'sun'] as WebTheme[]).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              aria-label={`Switch to ${t} theme`}
              title={`${t} mode`}
              className={cn(
                'flex-1 rounded-lg py-1 text-[10px] font-semibold capitalize transition-all duration-150',
                theme === t ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white',
              )}
            >
              {t === 'sun' ? '☀' : t === 'dark' ? '🌙' : '○'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f0eb] dark:bg-[#0b1220] lg:pl-64 transition-colors duration-200">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/5 bg-[#111827] p-4 lg:block">
        {sidebar}
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 dark:border-[#243049] bg-white/90 dark:bg-[#141c2e]/90 px-4 py-3 backdrop-blur lg:hidden transition-colors duration-200">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-600 text-white">
            <Fish className="h-4 w-4" />
          </span>
          <span className="text-base font-extrabold text-slate-900 dark:text-white">AquaSense</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/alerts" className="relative rounded-xl p-2 text-slate-600 dark:text-slate-300">
            <Bell className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          <button onClick={() => setOpen(true)} className="rounded-xl p-2 text-slate-600 dark:text-slate-300">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)}>
          <div
            className="ml-auto flex h-full w-72 flex-col bg-[#111827] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white">
                  <Fish className="h-5 w-5" />
                </span>
                <div className="leading-tight">
                  <p className="text-base font-extrabold text-white">AquaSense</p>
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-slate-400">Pond Intelligence</p>
                </div>
              </Link>
              <button onClick={() => setOpen(false)} className="p-2 text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebar}</div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <FadeRoute><Outlet /></FadeRoute>
      </main>
    </div>
  );
}
