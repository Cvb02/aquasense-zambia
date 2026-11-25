import { cors, json } from '../_shared/cors.ts';
import { admin, userFrom, groq, parseAiJson } from '../_shared/clients.ts';
import { farmContext, compact } from '../_shared/context.ts';

const FOCUS: Record<string, string> = {
  fish_health: 'Inspect the fish for disease or stress: skin lesions, red patches, white spots, fin rot, swollen belly, pop-eye, pale or damaged gills, fungus, parasites, thin body, or dead fish. Separate water-quality stress from infection where possible.',
  water: 'Judge the pond water: colour (clear, light green, dark green bloom, brown, milky, black), turbidity, scum, foam, floating weeds. Explain what it implies for oxygen, algae and whether the water should be changed. Estimate visibility if a Secchi disk is visible.',
  fish_size: 'Estimate fish length in cm and weight in g using any reference object visible (hand, ruler, scale). For tilapia, weight in g is roughly 0.02 x length_cm^3. Give a range and state your assumptions. If no reference object is visible, say the estimate is rough.',
  site: 'Assess this place as a tilapia pond site: tree shade, slope and drainage, flood or runoff signs, nearby water, soil type, access, and perches for fish-eating birds.',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await userFrom(req);
    if (!u) return json({ error: 'Not signed in' }, 401);
    const { storage_path, analysis_type, pond_id, note } = await req.json();
    if (!FOCUS[analysis_type]) return json({ error: 'Unknown analysis type' }, 400);
    if (!String(storage_path).startsWith(`${u.user.id}/`)) return json({ error: 'Forbidden' }, 403);

    const { data: signed, error: se } = await admin().storage.from('pond-images').createSignedUrl(storage_path, 600);
    if (se || !signed) throw new Error('Could not read the uploaded photo');

    let ctx = '';
    if (pond_id) {
      const { ponds, profile } = await farmContext(u.db, pond_id);
      ctx = JSON.stringify(compact(ponds, profile)).slice(0, 3500);
    }

    const prompt = `You are an aquaculture assistant for small-scale tilapia farmers in Zambia. ${FOCUS[analysis_type]}
Be honest about uncertainty. You cannot diagnose from a photo with certainty, so give likely explanations and safe next steps. Never recommend antibiotics or chemicals.
Farmer note: ${note || 'none'}
Pond data (may be empty): ${ctx || 'none'}
Reply with JSON only, in this shape:
{"summary":string,"severity":"none"|"mild"|"moderate"|"severe","confidence":"low"|"medium"|"high","findings":[{"observation":string,"meaning":string}],"possible_causes":[string],"actions":[string],"estimates":{"length_cm":[number,number],"weight_g":[number,number]}|null,"see_expert":boolean}
Actions must be ordered by urgency, short, and practical for a small farm. If the image is not relevant (not a fish, pond or site), say so in summary and set severity "none".`;

    const raw = await groq([{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: signed.signedUrl } }] }], { vision: true, json: true, temperature: 0.2, maxTokens: 1200 });
    const result = parseAiJson(raw);
    const { data: row, error } = await u.db.from('image_analyses').insert({ pond_id: pond_id || null, analysis_type, storage_path, note: note || null, result }).select().single();
    if (error) throw error;
    return json(row);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
