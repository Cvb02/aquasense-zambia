import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ArrowLeft, Bot, Clock } from 'lucide-react';
import { useRows } from '../hooks/data';
import { Button, Card, Empty, Input, PageHeader, Spinner } from '../components/ui';
import { cn } from '../lib/utils';
import type { Article } from '../types';

export default function Learn() {
  const { slug } = useParams(); const nav = useNavigate();
  const q = useRows<Article>('articles', ['all'], (x) => x.order('sort_order'));
  const [cat, setCat] = useState(''); const [s, setS] = useState('');
  if (q.isLoading) return <div className="grid place-items-center py-20"><Spinner /></div>;
  const list = q.data ?? [];

  if (slug) {
    const a = list.find((x) => x.slug === slug);
    if (!a) return <Empty title="Lesson not found" action={<Link to="/learn" className="font-semibold text-brand-700">Back to lessons</Link>} />;
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/learn" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"><ArrowLeft className="h-4 w-4" />All lessons</Link>
        <Card className="!p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-600">{a.category}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">{a.title}</h1>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Clock className="h-3.5 w-3.5" />{a.read_minutes} min read</p>
          <div className="prose-aqua mt-4 text-slate-700"><ReactMarkdown>{a.body}</ReactMarkdown></div>
        </Card>
        <Button variant="secondary" onClick={() => nav('/advisor', { state: { prompt: `Explain "${a.title}" and tell me what I should do on my farm this week.` } })}><Bot className="h-4 w-4" />Ask the AI advisor about this</Button>
      </div>
    );
  }
  const cats = [...new Set(list.map((a) => a.category))];
  const shown = list.filter((a) => (!cat || a.category === cat) && (!s || `${a.title} ${a.summary} ${a.body}`.toLowerCase().includes(s.toLowerCase())));
  return (
    <div className="space-y-5">
      <PageHeader title="Learn" subtitle="Practical tilapia farming lessons for Zambian conditions." />
      <Input placeholder="Search lessons (e.g. oxygen, liner, feed)" value={s} onChange={(e) => setS(e.target.value)} />
      <div className="flex flex-wrap gap-2">{['', ...cats].map((c) => <button key={c} onClick={() => setCat(c)} className={cn('rounded-full border px-3.5 py-1.5 text-sm font-semibold', cat === c ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-500')}>{c || 'All'}</button>)}</div>
      {shown.length === 0 ? <Empty title="No lessons found" /> : (
        <div className="grid gap-3 sm:grid-cols-2">{shown.map((a) => (
          <Link key={a.id} to={`/learn/${a.slug}`}><Card className="h-full transition hover:shadow-md"><p className="text-xs font-bold uppercase tracking-wide text-brand-600">{a.category}</p><p className="mt-1 text-lg font-bold text-slate-900">{a.title}</p><p className="mt-1 text-sm text-slate-500">{a.summary}</p><p className="mt-2 text-xs text-slate-400">{a.read_minutes} min read</p></Card></Link>))}</div>
      )}
    </div>
  );
}
