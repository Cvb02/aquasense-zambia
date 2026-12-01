import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ArrowLeft, BookOpen, Bot, Clock, Search } from 'lucide-react';
import { useRows } from '../hooks/data';
import { Button, Empty, Spinner } from '../components/ui';
import { cn } from '../lib/utils';
import type { Article } from '../types';

const CAT_COLOR: Record<string, { bg: string; text: string; border: string; pill: string }> = {
  'Water quality': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', pill: 'bg-blue-100 text-blue-700' },
  'Fish health': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', pill: 'bg-emerald-100 text-emerald-700' },
  'Feeding': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', pill: 'bg-amber-100 text-amber-700' },
  'Business': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', pill: 'bg-purple-100 text-purple-700' },
  'Pond setup': { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', pill: 'bg-teal-100 text-teal-700' },
};
const catStyle = (cat: string) =>
  CAT_COLOR[cat] ?? { bg: 'bg-slate-50', text: 'text-brand-700', border: 'border-slate-200', pill: 'bg-slate-100 text-slate-600' };

export default function Learn() {
  const { slug } = useParams();
  const nav = useNavigate();
  const q = useRows<Article>('articles', ['all'], (x) => x.order('sort_order'));
  const [cat, setCat] = useState('');
  const [s, setS] = useState('');

  if (q.isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  const list = q.data ?? [];

  if (slug) {
    const a = list.find((x) => x.slug === slug);
    if (!a) return <Empty title="Lesson not found" action={<Link to="/learn" className="font-semibold text-brand-700">Back to lessons</Link>} />;
    const cs = catStyle(a.category);
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/learn" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50 transition">
          <ArrowLeft className="h-4 w-4" />All lessons
        </Link>

        {/* Article hero */}
        <div className={cn('rounded-2xl border p-5 shadow-sm', cs.bg, cs.border)}>
          <span className={cn('rounded-full px-3 py-1 text-xs font-bold', cs.pill)}>{a.category}</span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">{a.title}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5" />{a.read_minutes} min read
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="prose-aqua text-slate-700"><ReactMarkdown>{a.body}</ReactMarkdown></div>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50 p-4">
          <p className="mb-2 text-sm font-semibold text-purple-800">Want personalised advice for your farm?</p>
          <Button
            variant="secondary"
            className="!border-purple-200 !text-purple-700 hover:!bg-purple-100"
            onClick={() => nav('/advisor', { state: { prompt: `Explain "${a.title}" and tell me what I should do on my farm this week.` } })}
          >
            <Bot className="h-4 w-4" />Ask the AI advisor about this
          </Button>
        </div>
      </div>
    );
  }

  const cats = [...new Set(list.map((a) => a.category))];
  const shown = list.filter(
    (a) => (!cat || a.category === cat) &&
      (!s || `${a.title} ${a.summary} ${a.body}`.toLowerCase().includes(s.toLowerCase())),
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-900 via-emerald-800 to-cyan-900 px-5 py-5 shadow-md">
        <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-teal-400/20 blur-2xl" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal-500/20 ring-1 ring-teal-400/30">
            <BookOpen className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-white">Learn</h1>
            <p className="text-xs text-white/60">Practical tilapia farming lessons for Zambian conditions</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          placeholder="Search lessons (e.g. oxygen, liner, feed)…"
          value={s}
          onChange={(e) => setS(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 shadow-sm transition"
        />
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        {['', ...cats].map((c) => {
          const cs = c ? catStyle(c) : null;
          return (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-sm font-semibold transition',
                cat === c
                  ? cs ? cn(cs.pill, cs.border) : 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
              )}
            >
              {c || 'All'}
            </button>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <Empty title="No lessons found" text="Try different search terms or clear the filter." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((a) => {
            const cs = catStyle(a.category);
            return (
              <Link key={a.id} to={`/learn/${a.slug}`}>
                <div className={cn(
                  'h-full rounded-2xl border p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5',
                  cs.bg, cs.border,
                )}>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide', cs.pill)}>
                    {a.category}
                  </span>
                  <p className="mt-2 text-base font-bold text-slate-900">{a.title}</p>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2">{a.summary}</p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3 w-3" />{a.read_minutes} min read
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
