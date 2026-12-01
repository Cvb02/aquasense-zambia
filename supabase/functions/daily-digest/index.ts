// Deploy with --no-verify-jwt. Called by pg_cron with x-cron-secret.
import { cors, json } from '../_shared/cors.ts';
import { admin, sendEmail, digestEmail } from '../_shared/clients.ts';
import { linerStatus } from '../_shared/core.ts';

async function ensureTask(sb: any, userId: string, pondId: string, title: string, detail: string, due: string) {
  const { data } = await sb.from('tasks').select('id').eq('user_id', userId).eq('pond_id', pondId).eq('title', title).eq('done', false).maybeSingle();
  if (!data) await sb.from('tasks').insert({ user_id: userId, pond_id: pondId, title, detail, due_on: due, source: 'system', priority: 'normal' });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return json({ error: 'forbidden' }, 403);
  const sb = admin();
  const today = new Date().toISOString().slice(0, 10);
  const { data: profiles } = await sb.from('profiles').select('*');
  let sent = 0;
  for (const pr of profiles ?? []) {
    const { data: ponds } = await sb.from('ponds').select('*').eq('user_id', pr.id).eq('archived', false);
    if (!ponds?.length) continue;
    const lines: string[] = [];
    for (const p of ponds) {
      const { data: last } = await sb.from('water_logs').select('recorded_at').eq('pond_id', p.id).order('recorded_at', { ascending: false }).limit(1).maybeSingle();
      if (!last || Date.now() - Date.parse(last.recorded_at) > 36 * 3600e3) lines.push(`${p.name}: no water check in the last 36 hours`);
      const ln = linerStatus(p.lining, p.liner_installed_on, p.liner_guarantee_months);
      if (ln && ln.daysLeft <= 30) {
        lines.push(`${p.name}: ${ln.text}`);
        await ensureTask(sb, pr.id, p.id, `Inspect liner in ${p.name}`, ln.text, today);
      }
      const { data: b } = await sb.from('batches').select('*').eq('pond_id', p.id).eq('status', 'active').maybeSingle();
      if (b) {
        const { data: s } = await sb.from('samplings').select('sampled_on').eq('batch_id', b.id).order('sampled_on', { ascending: false }).limit(1).maybeSingle();
        if (Date.now() - Date.parse(s?.sampled_on ?? b.stocked_on) > 14 * 864e5) {
          lines.push(`${p.name}: weigh 10 fish (sampling is due)`);
          await ensureTask(sb, pr.id, p.id, `Weigh 10 fish in ${p.name}`, 'Catch 10 random fish, weigh each one in grams, and record them in the Growth tab.', today);
        }
      }
    }
    const [{ count: alerts }, { count: tasks }] = await Promise.all([
      sb.from('alerts').select('id', { count: 'exact', head: true }).eq('user_id', pr.id).eq('resolved', false),
      sb.from('tasks').select('id', { count: 'exact', head: true }).eq('user_id', pr.id).eq('done', false).lte('due_on', today),
    ]);
    if (alerts) lines.unshift(`${alerts} open alert(s) need attention`);
    if (tasks) lines.push(`${tasks} task(s) due or overdue`);
    if (lines.length && pr.notify_digest && pr.email) {
      const html = digestEmail(pr.full_name || '', lines, Number(alerts ?? 0), Number(tasks ?? 0));
      const ok = await sendEmail(pr.email, '🌅 Your AquaSense morning checklist', html, pr.full_name);
      if (ok) sent++;
    }
  }
  return json({ ok: true, sent });
});
