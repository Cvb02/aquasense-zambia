import { cors, json } from '../_shared/cors.ts';
import { userFrom, groq, parseAiJson, fetchWeather } from '../_shared/clients.ts';
import { farmContext, compact } from '../_shared/context.ts';
import { oxygenRisk, farmScore, median } from '../_shared/core.ts';

const SYSTEM = `You are the analytics engine of AquaSense, a tilapia farm management system in Zambia. You receive computed statistics (not raw guesses). Explain them for a small-scale farmer in plain English, and produce a practical 7-day plan. Never invent numbers that are not in the data. If data is thin, say what to record. Reply with JSON only — no markdown, no explanation outside the JSON:
{"headline":string,"narrative":string (max 90 words),"priorities":[{"title":string,"why":string,"action":string,"urgency":"today"|"this_week"|"this_month"}] (max 4),"plan":[{"day_offset":number 0-6,"title":string,"detail":string,"priority":"low"|"normal"|"high"}] (max 7),"market_tip":string}`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await userFrom(req);
    if (!u) return json({ error: 'Not signed in' }, 401);
    const { pond_id } = await req.json();
    const { ponds: pondCtx, profile: farmerProfile } = await farmContext(u.db, pond_id);
    const [c] = pondCtx;
    if (!c) return json({ error: 'Pond not found' }, 404);
    const p = c.pond;

    let weather = null;
    try { weather = await fetchWeather(p.latitude ?? -15.3875, p.longitude ?? 28.3228); } catch { /* optional */ }
    const hours = c.latest ? (Date.now() - Date.parse(c.latest.recorded_at)) / 36e5 : null;
    const risk = oxygenRisk({ weather, latest: hours != null && hours < 48 ? c.latest : null, loadPct: c.density?.loadPct ?? 0, aeration: p.aeration });
    const sc = farmScore({ findings: c.findings, risk: risk.score, fcr: c.metrics?.fcr ?? null, survivalPct: c.metrics?.survivalPct ?? null, hoursSinceLog: hours });

    const { data: ls } = await u.db.from('listings').select('price').eq('category', 'fish').eq('kind', 'offer').eq('status', 'active').eq('unit', 'kg').not('price', 'is', null);
    const market = { median_price_per_kg_zmw: median((ls ?? []).map((l: any) => Number(l.price))), live_fish_listings: ls?.length ?? 0 };

    const ai = parseAiJson(await groq([
      { role: 'system', content: SYSTEM },
      { role: 'user', content: JSON.stringify({ farm: compact([c], farmerProfile)[0], oxygen_risk: risk, health_score: sc, weather_next_24h: weather, market, liner: c.liner?.text ?? null }) },
    ], { json: true, temperature: 0.3, maxTokens: 1500 }));

    const content = { score: sc.score, parts: sc.parts, risk, weather, market, ai };
    const { data: row, error } = await u.db.from('ai_insights').insert({ pond_id, summary: ai.headline ?? '', content, stats: c.stats }).select().single();
    if (error) throw error;
    return json(row);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
