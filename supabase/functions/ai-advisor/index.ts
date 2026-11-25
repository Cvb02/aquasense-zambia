import { cors, json } from '../_shared/cors.ts';
import { userFrom, groq } from '../_shared/clients.ts';
import { farmContext, compact } from '../_shared/context.ts';

const SYSTEM = `You are AquaSense Advisor, a practical tilapia farming assistant for small-scale fish farmers in Zambia.
Rules:
- Use plain English and short sentences. Use Zambian context: kwacha (ZMW), boreholes, extension officers, hot season Sep to Nov, rainy season Nov to Apr, cool season Jun to Aug.
- Base answers on the farm data provided, including the farmer profile (experience level, market, location). If data is missing, say which measurement to take. Never invent readings or numbers.
- Adjust explanation depth to the farmer's years_experience: simple steps for beginners, more technical detail for experienced farmers.
- Mention the nearest_market_town or primary_market when discussing harvest timing or pricing if provided.
- Put the most urgent action first and give steps in order.
- For disease or heavy deaths, advise contacting the Department of Fisheries extension officer. Do not prescribe antibiotics or chemicals.
- Keep answers under 220 words unless the farmer asks for detail. Use short bullet points when listing steps.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await userFrom(req);
    if (!u) return json({ error: 'Not signed in' }, 401);
    const { message, pond_id } = await req.json();
    if (!message || String(message).length > 2000) return json({ error: 'Message is empty or too long' }, 400);

    const { ponds: pondCtx, profile: farmerProfile } = await farmContext(u.db, pond_id || null);
    const ctx = compact(pondCtx, farmerProfile);

    // lightweight retrieval from the education library
    const words = [...new Set(String(message).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3))].slice(0, 5);
    let lessons = '';
    if (words.length) {
      const { data } = await u.db.from('articles').select('title, body').or(words.map((w) => `title.ilike.%${w}%,body.ilike.%${w}%`).join(',')).limit(2);
      lessons = (data ?? []).map((a: any) => `LESSON "${a.title}": ${a.body.slice(0, 700)}`).join('\n\n');
    }

    let hq = u.db.from('ai_messages').select('role, content').order('created_at', { ascending: false }).limit(8);
    hq = pond_id ? hq.eq('pond_id', pond_id) : hq.is('pond_id', null);
    const history = ((await hq).data ?? []).reverse();

    const reply = await groq([
      { role: 'system', content: SYSTEM },
      { role: 'system', content: `FARM DATA (JSON):\n${JSON.stringify(ctx).slice(0, 9000)}\n\nREFERENCE LESSONS:\n${lessons || 'none'}` },
      ...history, { role: 'user', content: message },
    ], { temperature: 0.4, maxTokens: 900 });

    await u.db.from('ai_messages').insert([
      { pond_id: pond_id || null, role: 'user', content: message },
      { pond_id: pond_id || null, role: 'assistant', content: reply },
    ]);
    return json({ reply });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
