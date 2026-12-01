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
      to: [{ email: to, name: toName }], subject, htmlContent: html,
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
    }),
  });
  return r.ok;
}

// ─── Shared email shell ───────────────────────────────────────────────────────
export const emailShell = (title: string, body: string) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes pulse  { 0%,100% { opacity: 1; } 50% { opacity: 0.6; } }
  @keyframes shimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
  body { margin: 0; padding: 0; background: #f0fdf4; font-family: Arial, Helvetica, sans-serif; }
  .wrap { max-width: 580px; margin: 32px auto; animation: fadeIn 0.6s ease both; }
  .header { background: linear-gradient(135deg, #064e3b 0%, #0d9470 60%, #0891b2 100%);
            padding: 28px 28px 24px; border-radius: 16px 16px 0 0; }
  .header-brand { display: flex; align-items: center; gap: 12px; }
  .logo-circle { width: 44px; height: 44px; background: rgba(255,255,255,0.15);
                 border-radius: 12px; display: flex; align-items: center; justify-content: center;
                 border: 1.5px solid rgba(255,255,255,0.3); font-size: 22px; }
  .brand-name { color: #fff; font-size: 20px; font-weight: 800; letter-spacing: -0.3px; }
  .brand-sub  { color: rgba(255,255,255,0.65); font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 1px; }
  .live-badge { margin-left: auto; display: flex; align-items: center; gap: 6px;
                background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2);
                border-radius: 20px; padding: 4px 10px; color: #6ee7b7; font-size: 11px; font-weight: 600; }
  .dot        { width: 7px; height: 7px; background: #34d399; border-radius: 50%; animation: pulse 1.6s ease-in-out infinite; }
  .content    { background: #fff; padding: 28px; border-radius: 0 0 16px 16px;
                box-shadow: 0 4px 24px rgba(0,0,0,0.07); }
  h2          { font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 16px; }
  p           { color: #334155; font-size: 14px; line-height: 1.65; margin: 0 0 14px; }
  .cta        { display: inline-block; background: linear-gradient(135deg, #0d9470, #0891b2);
                color: #fff !important; padding: 13px 24px; border-radius: 10px;
                text-decoration: none; font-weight: 700; font-size: 14px;
                box-shadow: 0 4px 14px rgba(13,148,112,0.35); margin-top: 8px; }
  .footer     { text-align: center; padding: 20px 28px 8px; color: #94a3b8; font-size: 11px; line-height: 1.6; }
  .divider    { height: 1px; background: #f1f5f9; margin: 20px 0; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="header-brand">
      <div class="logo-circle">🐟</div>
      <div>
        <div class="brand-name">AquaSense Zambia</div>
        <div class="brand-sub">Pond Intelligence</div>
      </div>
      <div class="live-badge"><div class="dot"></div>Live</div>
    </div>
  </div>
  <div class="content">
    <h2>${title}</h2>
    ${body}
    <div class="divider"></div>
    <p style="margin:0"><a href="${Deno.env.get('APP_URL') ?? '#'}" class="cta">Open AquaSense →</a></p>
  </div>
  <div class="footer">
    AquaSense Zambia · Smart Aquaculture Intelligence<br/>
    You are receiving this because you have alerts or digest notifications enabled.<br/>
    <a href="${Deno.env.get('APP_URL') ?? '#'}/settings" style="color:#0d9470">Manage notifications</a>
  </div>
</div>
</body>
</html>`;

// ─── Danger alert email (rich, animated) ─────────────────────────────────────
export function alertEmail(farmerName: string, pondName: string, alerts: { message: string; action: string }[]) {
  const appUrl = Deno.env.get('APP_URL') ?? '#';
  const items = alerts.map((a, i) => `
    <div style="animation: fadeIn 0.5s ease ${0.1 + i * 0.1}s both;
                margin-bottom: 14px; border-radius: 12px; overflow: hidden;
                border: 1px solid #fecaca; box-shadow: 0 2px 8px rgba(239,68,68,0.1);">
      <div style="background: linear-gradient(90deg, #dc2626, #ef4444);
                  padding: 10px 16px; display: flex; align-items: center; gap: 10px;">
        <span style="font-size: 18px;">⚠️</span>
        <span style="color: #fff; font-weight: 700; font-size: 13px;">${a.message}</span>
      </div>
      <div style="background: #fff7f7; padding: 12px 16px;">
        <div style="font-size: 11px; font-weight: 700; color: #991b1b;
                    text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px;">Action required</div>
        <div style="color: #374151; font-size: 13px; line-height: 1.55;">${a.action}</div>
      </div>
    </div>`).join('');

  const body = `
    <div style="animation: fadeIn 0.4s ease both;
                background: linear-gradient(135deg, #fef2f2, #fff7ed);
                border: 1.5px solid #fca5a5; border-radius: 12px;
                padding: 14px 18px; margin-bottom: 20px; display: flex; align-items: center; gap: 12px;">
      <div style="font-size: 32px; animation: pulse 1.4s ease-in-out infinite;">🚨</div>
      <div>
        <div style="font-weight: 800; color: #991b1b; font-size: 15px;">Danger alert detected</div>
        <div style="color: #c2410c; font-size: 13px; margin-top: 2px;">
          Pond <strong>${pondName}</strong> needs your attention now.
        </div>
      </div>
    </div>
    <p style="color:#374151; font-size:14px; margin-bottom:18px;">
      Hello <strong>${farmerName || 'farmer'}</strong>, a new water reading has triggered the following danger alerts:
    </p>
    ${items}
    <div style="animation: fadeIn 0.5s ease 0.4s both;
                background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px;
                padding: 14px 18px; margin-top: 20px;">
      <div style="font-size: 11px; font-weight: 700; color: #166534;
                  text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">💡 General guidance</div>
      <ul style="margin: 0; padding-left: 18px; color: #374151; font-size: 13px; line-height: 1.7;">
        <li>Act on these alerts immediately — oxygen issues can kill fish within hours.</li>
        <li>Contact your Department of Fisheries extension officer for severe cases.</li>
        <li>Log a new reading after taking action to clear the alert.</li>
      </ul>
    </div>`;

  return emailShell(`🚨 Urgent alert — ${pondName}`, body);
}

// ─── Morning digest email ─────────────────────────────────────────────────────
export function digestEmail(farmerName: string, lines: string[], alertCount: number, taskCount: number) {
  const greeting = new Date().getHours() < 12 ? 'Good morning' : 'Good afternoon';
  const statusColor = alertCount > 0 ? '#dc2626' : '#0d9470';
  const statusBg    = alertCount > 0 ? '#fef2f2' : '#f0fdf4';
  const statusBorder= alertCount > 0 ? '#fca5a5' : '#bbf7d0';
  const statusIcon  = alertCount > 0 ? '⚠️' : '✅';
  const statusText  = alertCount > 0
    ? `${alertCount} alert${alertCount > 1 ? 's' : ''} need attention`
    : 'All ponds are in the clear';

  const items = lines.map((l, i) => `
    <li style="animation: fadeIn 0.4s ease ${0.05 + i * 0.07}s both;
               padding: 10px 14px; margin-bottom: 8px; border-radius: 10px;
               background: #f8fafc; border-left: 3px solid #0d9470;
               color: #334155; font-size: 13px; line-height: 1.5; list-style: none;">
      ${l}
    </li>`).join('');

  const body = `
    <p style="font-size:15px; font-weight:700; color:#0f172a; margin-bottom:6px;">
      ${greeting}, ${farmerName || 'farmer'}! 👋
    </p>
    <p style="color:#64748b; font-size:13px; margin-bottom:18px;">
      Here is your pond checklist for today.
    </p>

    <div style="animation: fadeIn 0.4s ease both;
                background: ${statusBg}; border: 1.5px solid ${statusBorder};
                border-radius: 12px; padding: 12px 16px; margin-bottom: 20px;
                display: flex; align-items: center; gap: 10px;">
      <span style="font-size: 20px;">${statusIcon}</span>
      <span style="font-weight: 700; color: ${statusColor}; font-size: 14px;">${statusText}</span>
      ${taskCount > 0 ? `<span style="margin-left:auto; background:#fef3c7; color:#92400e;
        font-size:11px; font-weight:700; padding:3px 8px; border-radius:20px;">
        ${taskCount} task${taskCount > 1 ? 's' : ''} due</span>` : ''}
    </div>

    <ul style="padding: 0; margin: 0;">
      ${items}
    </ul>

    <div style="animation: fadeIn 0.5s ease 0.5s both;
                margin-top: 20px; padding: 14px 18px;
                background: linear-gradient(135deg, #f0fdf4, #ecfeff);
                border-radius: 12px; border: 1px solid #a7f3d0;">
      <div style="font-size: 11px; font-weight: 700; color: #065f46;
                  text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">🤖 AI Advisor tip</div>
      <div style="color: #374151; font-size: 13px;">
        Log your water readings early in the morning for the most accurate dissolved oxygen levels.
        Open your AI Advisor for personalised advice based on today's readings.
      </div>
    </div>`;

  return emailShell(`${greeting} — your pond checklist`, body);
}

export async function fetchWeather(lat: number, lng: number) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,cloud_cover,wind_speed_10m,precipitation&forecast_days=2&timezone=Africa%2FLusaka`);
  if (!r.ok) throw new Error('weather unavailable');
  return summariseForecast((await r.json()).hourly);
}
