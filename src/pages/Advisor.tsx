import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { Bot, Send, Trash2 } from 'lucide-react';
import { callFn, supabase } from '../lib/supabase';
import { useFarm, useRows } from '../hooks/data';
import { Button, Card, Input, PageHeader, Select, Spinner } from '../components/ui';
import { cn } from '../lib/utils';
import type { AiMessage } from '../types';

const PROMPTS = ['Is my pond safe today?', 'How much should I feed today?', 'Why are my fish gulping at the surface?', 'When should I harvest?', 'How can I lower my cost per kg?'];

export default function Advisor() {
  const farm = useFarm(); const loc = useLocation(); const qc = useQueryClient();
  const [pondId, setPondId] = useState('');
  const [text, setText] = useState((loc.state as any)?.prompt ?? '');
  const [pending, setPending] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const msgs = useRows<AiMessage>('ai_messages', [pondId || 'all'], (q) => { q = q.order('created_at', { ascending: true }).limit(60); return pondId ? q.eq('pond_id', pondId) : q.is('pond_id', null); });
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.data, pending]);

  const send = async (message: string) => {
    if (!message.trim() || pending) return;
    setPending(message); setText('');
    try { await callFn('ai-advisor', { message, pond_id: pondId || null }); await qc.invalidateQueries({ queryKey: ['ai_messages'] }); }
    catch (e: any) { toast.error(e.message); setText(message); }
    finally { setPending(null); }
  };
  const clear = async () => {
    if (!confirm('Clear this conversation?')) return;
    let q = supabase.from('ai_messages').delete(); q = pondId ? q.eq('pond_id', pondId) : q.is('pond_id', null);
    await q; qc.invalidateQueries({ queryKey: ['ai_messages'] });
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col lg:h-[calc(100vh-4rem)]">
      <PageHeader title="AI advisor" subtitle="Ask anything. Answers use your real pond readings, batch and costs."
        actions={<div className="flex gap-2"><Select value={pondId} onChange={(e) => setPondId(e.target.value)}><option value="">Whole farm</option>{farm.ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select><Button variant="secondary" onClick={clear}><Trash2 className="h-4 w-4" /></Button></div>} />
      <Card className="flex min-h-0 flex-1 flex-col !p-0">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {msgs.isLoading && <div className="grid place-items-center py-10"><Spinner /></div>}
          {!msgs.isLoading && !msgs.data?.length && !pending && (
            <div className="py-8 text-center"><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Bot className="h-6 w-6" /></div>
              <p className="font-semibold">How can I help with your tilapia today?</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">{PROMPTS.map((p) => <button key={p} onClick={() => send(p)} className="rounded-full border border-slate-200 px-3.5 py-1.5 text-sm text-slate-600 hover:bg-brand-50">{p}</button>)}</div></div>
          )}
          {[...(msgs.data ?? []), ...(pending ? [{ id: 'p', role: 'user', content: pending } as AiMessage] : [])].map((m) => (
            <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[88%] rounded-2xl px-4 py-2.5 text-sm', m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-800')}>
                {m.role === 'user' ? m.content : <div className="prose-aqua"><ReactMarkdown>{m.content}</ReactMarkdown></div>}
              </div>
            </div>
          ))}
          {pending && <div className="flex"><div className="rounded-2xl bg-slate-100 px-4 py-3"><Spinner className="h-4 w-4" /></div></div>}
          <div ref={bottom} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-slate-200 p-3">
          <Input placeholder="Ask about water, feed, fish health, harvest, money..." value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" disabled={!text.trim() || !!pending}><Send className="h-4 w-4" /></Button>
        </form>
      </Card>
      <p className="mt-2 text-center text-xs text-slate-400">AI guidance is not a substitute for your Department of Fisheries extension officer.</p>
    </div>
  );
}
