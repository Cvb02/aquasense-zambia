import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { summariseForecast } from './core.ts';

export const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

export async function userFrom(req: Request) {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data } = await db.auth.getUser();
  return data.user ? { user: data.user, db } : null;
}

export async function groq(messages: unknown[], opts: { vision?: boolean; json?: boolean; temperature?: number; maxTokens?: number } = {}) {
  const model = opts.vision
    ? Deno.env.get('GROQ_VISION_MODEL') ?? 'qwen/qwen3.8-27b'
    : Deno.env.get('GROQ_TEXT_MODEL') ?? 'qwen/qwen3.8-27b';
  const body: Record<string, unknown> = { model, messages, temperature: opts.temperature ?? 0.3, max_tokens: opts.maxTokens ?? 1400 };
  if (opts.json) {
    body.response_format = { type: 'json_object' };
    // Prepend /no_think for qwen3 to disable chain-of-thought and get clean JSON
    if (model.includes('qwen') && Array.isArray(messages) && messages.length > 0) {
      const first = messages[0] as any;
      if (first.role === 'system' && typeof first.content === 'string' && !first.content.startsWith('/no_think')) {
        (messages as any[])[0] = { ...first, content: '/no_think\n' + first.content };
      }
    }
  }
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('GROQ_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`AI service error ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).choices[0].message.content as string;
}
export const parseAiJson = (s: string) => { const m = s.match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : s); };

export async function sendEmail(to: string, subject: string, html: string, toName?: string, replyTo?: string) {
  const key = Deno.env.get('BREVO_API_KEY');
  if (!key) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: Deno.env.get('BREVO_SENDER_EMAIL'), name: Deno.env.get('BREVO_SENDER_NAME') ?? 'AquaSense Zambia' },
      to: [{ email: to, name: toName }], subject, htmlContent: html, ...(replyTo ? { replyTo: { email: replyTo } } : {}),
    }),
  });
  return r.ok;
}
export const emailShell = (title: string, body: string) => `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
  <div style="background:#0d9470;color:#fff;padding:16px 20px;font-size:18px;font-weight:bold">AquaSense Zambia</div>
  <div style="padding:20px;color:#1e293b;line-height:1.5"><h2 style="margin:0 0 12px">${title}</h2>${body}
  <p style="margin-top:20px"><a href="${Deno.env.get('APP_URL') ?? '#'}" style="background:#0d9470;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open AquaSense</a></p></div>
</div>`;

export async function fetchWeather(lat: number, lng: number) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,cloud_cover,wind_speed_10m,precipitation&forecast_days=2&timezone=Africa%2FLusaka`);
  if (!r.ok) throw new Error('weather unavailable');
  return summariseForecast((await r.json()).hourly);
}
