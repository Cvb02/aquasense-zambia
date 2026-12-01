import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bot,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Fish,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  User,
  Waves,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, useFields } from '../components/ui';
import loginHero from '../assets/login-hero.jpg';

export default function Login() {
  const { session, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { bind, v } = useFields({ name: '', phone: '', email: '', password: '', gender: '' });

  if (session) return <Navigate to="/" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'in') {
        await signIn(v.email, v.password);
        toast.success('Welcome back to AquaSense!');
      } else {
        const r = await signUp(v.email, v.password, v.name, v.phone, v.gender);
        if (r.needsConfirm) {
          toast.success('Account created! Please check your email to confirm, then sign in.', {
            duration: 8000,
          });
        } else {
          toast.success('Account registered successfully!');
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-12 bg-slate-900">
      {/* ─────────────────────────────────────────────────────────────
          HERO SIDE (Visual Brand Showcase utilizing user's photo)
          ───────────────────────────────────────────────────────────── */}
      <div className="relative hidden lg:col-span-7 xl:col-span-7 lg:flex flex-col justify-between overflow-hidden p-10 xl:p-14 text-white">
        {/* Real Farm Photograph */}
        <img
          src={loginHero}
          alt="Fish farmer inspecting aquaculture pond in Zambia"
          className="absolute inset-0 h-full w-full object-cover object-[55%_35%] scale-105 transform transition duration-1000 ease-out"
        />

        {/* Ambient Dark & Teal Scrim for high-contrast readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-900/50" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/40 to-transparent" />
        <div className="absolute inset-0 bg-emerald-950/30 mix-blend-multiply" />

        {/* Radial ambient glow accents */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-1/4 right-0 h-80 w-80 rounded-full bg-teal-500/15 blur-3xl" />

        {/* Top bar: Brand identity & status badge */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-400 shadow-lg shadow-brand-500/25 ring-1 ring-white/25">
              <Fish className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                AquaSense <span className="text-brand-300 font-bold text-sm tracking-normal">Zambia</span>
              </div>
              <p className="text-xs text-brand-100/75">Smart Aquaculture Intelligence</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-md shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Active across Zambian Ponds
          </div>
        </div>

        {/* Center narrative: Target audience value proposition */}
        <div className="relative z-10 my-auto py-12 max-w-xl">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500/20 px-3 py-1 text-xs font-semibold text-brand-200 ring-1 ring-brand-400/30 mb-4 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-brand-300" />
            Purpose-built for Tilapia & Catfish Producers
          </div>

          <h2 className="text-4xl xl:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
            Healthier tilapia.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-300 via-teal-200 to-emerald-400">
              Fewer losses.
            </span><br />
            Higher harvest profit.
          </h2>

          <p className="mt-4 text-base text-slate-200 leading-relaxed font-normal">
            Take full command of your ponds from excavation and water quality to feeding schedules,
            disease diagnostics, and direct harvest sales.
          </p>

          {/* Feature Pillars with visual micro-cards */}
          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-900/40 p-3.5 backdrop-blur-md transition hover:bg-slate-900/60">
              <div className="rounded-lg bg-brand-500/20 p-2 text-brand-300 ring-1 ring-brand-400/20">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">AI Pond Advisor</p>
                <p className="text-xs text-slate-300 mt-0.5">24/7 localized advice on water, feed & stocking</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-900/40 p-3.5 backdrop-blur-md transition hover:bg-slate-900/60">
              <div className="rounded-lg bg-teal-500/20 p-2 text-teal-300 ring-1 ring-teal-400/20">
                <Camera className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Vision Diagnostics</p>
                <p className="text-xs text-slate-300 mt-0.5">Instant photo analysis for fish health & water color</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-900/40 p-3.5 backdrop-blur-md transition hover:bg-slate-900/60">
              <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-300 ring-1 ring-emerald-400/20">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Site Advisor</p>
                <p className="text-xs text-slate-300 mt-0.5">Satellite water proximity, soil & terrain analysis</p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-900/40 p-3.5 backdrop-blur-md transition hover:bg-slate-900/60">
              <div className="rounded-lg bg-cyan-500/20 p-2 text-cyan-300 ring-1 ring-cyan-400/20">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Farm Market</p>
                <p className="text-xs text-slate-300 mt-0.5">Fingerling orders, high-protein feed & live sales</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Social Proof / Real-field Telemetry Card */}
        <div className="relative z-10 rounded-2xl border border-white/15 bg-slate-950/60 p-4 backdrop-blur-xl shadow-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300 ring-1 ring-brand-400/30">
              <Waves className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                Precision Aquaculture in the Field
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              </p>
              <p className="text-xs text-slate-300">
                Calibrated for Zambian water temperatures, seasonal rains & solar irradiance.
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4 border-l border-white/15 pl-4 text-right">
            <div>
              <div className="text-sm font-extrabold text-brand-300 flex items-center justify-end gap-1">
                <TrendingUp className="h-3.5 w-3.5" /> +35%
              </div>
              <div className="text-[11px] text-slate-400">Feed Efficiency</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          FORM SIDE (Responsive, clean, accessible authentication)
          ───────────────────────────────────────────────────────────── */}
      <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-between bg-white px-6 py-8 sm:px-10 lg:px-12 xl:px-14 min-h-screen">
        {/* Mobile Header with Photo Card */}
        <div className="lg:hidden mb-6">
          <div className="relative overflow-hidden rounded-2xl shadow-lg border border-slate-200">
            <img
              src={loginHero}
              alt="Fish farmer inspecting pond in Zambia"
              className="h-44 w-full object-cover object-[50%_35%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white shadow">
                  <Fish className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-base leading-none">AquaSense Zambia</h2>
                  <p className="text-[11px] text-brand-200 mt-0.5">Smart Pond Management</p>
                </div>
              </div>
              <span className="text-[10px] font-semibold bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/20">
                Tilapia & Catfish
              </span>
            </div>
          </div>
        </div>

        {/* Top spacer for desktop balance */}
        <div className="hidden lg:flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-600">AquaSense Farm Portal</span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Secure SSL Encryption
          </span>
        </div>

        {/* Center Auth Form */}
        <div className="mx-auto w-full max-w-sm my-auto py-4">
          {/* Segmented Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setMode('in')}
              className={`rounded-lg py-2 transition-all ${
                mode === 'in'
                  ? 'bg-white text-slate-900 shadow-sm font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('up')}
              className={`rounded-lg py-2 transition-all ${
                mode === 'up'
                  ? 'bg-white text-slate-900 shadow-sm font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {mode === 'in' ? 'Welcome back' : 'Start with AquaSense'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {mode === 'in'
                ? 'Sign in to access your ponds, sensor logs, and AI advisor.'
                : 'Create your farm account to start tracking pond health today.'}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'up' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      required
                      type="text"
                      placeholder="e.g. Mwamba Banda"
                      {...bind('name')}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number (WhatsApp)
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      placeholder="097XXXXXXX or +260..."
                      {...bind('phone')}
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition"
                    />
                  </div>
                  <span className="mt-1 block text-[11px] text-slate-400">
                    Used for critical low-oxygen and water quality SMS/WhatsApp alerts.
                  </span>
                </div>
              </>
            )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    required
                    {...bind('gender')}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition"
                  >
                    <option value="" disabled>Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>


            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  required
                  type="email"
                  placeholder="farmer@example.com"
                  {...bind('email')}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                {mode === 'up' && (
                  <span className="text-[11px] text-slate-400">At least 6 characters</span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  minLength={6}
                  placeholder="••••••••"
                  {...bind('password')}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              loading={busy}
              className="w-full mt-2 py-3 bg-gradient-to-r from-brand-600 to-teal-600 hover:from-brand-700 hover:to-teal-700 text-white font-bold rounded-xl shadow-md shadow-brand-600/20 transition transform active:scale-[0.99]"
            >
              {mode === 'in' ? 'Sign in to Farm Dashboard' : 'Create Farm Account'}
            </Button>
          </form>

          {/* Quick Switch Link */}
          <div className="mt-6 text-center text-sm text-slate-500">
            {mode === 'in' ? 'Need an AquaSense account?' : 'Already have an account?'}{' '}
            <button
              type="button"
              className="font-bold text-brand-700 hover:text-brand-800 hover:underline transition"
              onClick={() => setMode(mode === 'in' ? 'up' : 'in')}
            >
              {mode === 'in' ? 'Sign up free' : 'Sign in here'}
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <span>© {new Date().getFullYear()} AquaSense Zambia</span>
          <span className="flex items-center gap-1 text-slate-400">
            Built for smallholder & commercial aquaculture
          </span>
        </div>
      </div>
    </div>
  );
}
