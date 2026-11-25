// Deploy with --no-verify-jwt: auth is checked here (user JWT or x-device-key).
import { cors, json } from '../_shared/cors.ts';
import { admin, userFrom, sendEmail, emailShell } from '../_shared/clients.ts';
import { evaluateReading, RANK } from '../_shared/core.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const body = await req.json();
    const sb = admin();
    const deviceKey = req.headers.get('x-device-key');
    let pond: any = null;
    if (deviceKey) {
      pond = (await sb.from('ponds').select('*').eq('device_key', deviceKey).maybeSingle()).data;
    } else {
      const u = await userFrom(req);
      if (!u) return json({ error: 'Not signed in' }, 401);
      pond = (await u.db.from('ponds').select('*').eq('id', body.pond_id).maybeSingle()).data;
    }
    if (!pond) return json({ error: 'Pond not found or key invalid' }, 404);

    const num = (v: unknown) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
    const row = {
      user_id: pond.user_id, pond_id: pond.id, recorded_at: body.recorded_at ?? new Date().toISOString(),
      temperature_c: num(body.temperature_c), dissolved_oxygen: num(body.dissolved_oxygen), ph: num(body.ph),
      ammonia_tan: num(body.ammonia_tan), secchi_cm: num(body.secchi_cm), water_colour: body.water_colour || null,
      fish_surfacing: !!body.fish_surfacing, source: deviceKey ? 'device' : 'manual', notes: body.notes || null,
    };
    if ([row.temperature_c, row.dissolved_oxygen, row.ph, row.ammonia_tan, row.secchi_cm].every((v) => v == null) && !row.fish_surfacing)
      return json({ error: 'Enter at least one measurement' }, 400);

    const { data: log, error } = await sb.from('water_logs').insert(row).select().single();
    if (error) throw error;

    const findings = evaluateReading(row);
    const { data: open } = await sb.from('alerts').select('*').eq('pond_id', pond.id).eq('resolved', false);
    const created: any[] = [];
    const today = new Date().toISOString().slice(0, 10);

    for (const f of findings) {
      const existing = (open ?? []).filter((a: any) => a.parameter === f.key);
      if (f.level === 'good') {
        for (const a of existing) await sb.from('alerts').update({ resolved: true, resolved_at: new Date().toISOString() }).eq('id', a.id);
        continue;
      }
      const dup = existing.find((a: any) => RANK[a.severity as 'caution' | 'danger'] >= RANK[f.level] && Date.now() - Date.parse(a.created_at) < 6 * 3600e3);
      if (dup) continue;
      const { data: a } = await sb.from('alerts').insert({
        user_id: pond.user_id, pond_id: pond.id, parameter: f.key, value: f.value, severity: f.level, message: f.message, action: f.action,
      }).select().single();
      if (a) created.push(a);
      if (f.level === 'danger') {
        await sb.from('tasks').insert({ user_id: pond.user_id, pond_id: pond.id, title: `${pond.name}: fix ${f.label.toLowerCase()}`, detail: f.action, due_on: today, source: 'system', priority: 'high' });
      }
    }

    const dangers = created.filter((a) => a.severity === 'danger');
    if (dangers.length) {
      const { data: prof } = await sb.from('profiles').select('email, full_name, notify_email').eq('id', pond.user_id).maybeSingle();
      if (prof?.email && prof.notify_email) {
        const items = dangers.map((a) => `<li style="margin-bottom:10px"><b>${a.message}</b><br/>What to do: ${a.action}</li>`).join('');
        const ok = await sendEmail(prof.email, `URGENT: ${pond.name} needs attention`, emailShell(`Urgent alert for ${pond.name}`, `<p>Hello ${prof.full_name || 'farmer'}, a new reading shows danger:</p><ul>${items}</ul>`), prof.full_name);
        if (ok) await sb.from('alerts').update({ emailed_at: new Date().toISOString() }).in('id', dangers.map((a) => a.id));
      }
    }
    return json({ log, findings, alerts: created });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
