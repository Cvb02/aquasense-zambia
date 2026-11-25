import { cors, json } from '../_shared/cors.ts';
import { admin, userFrom, sendEmail, emailShell } from '../_shared/clients.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await userFrom(req);
    if (!u) return json({ error: 'Not signed in' }, 401);
    const { listing_id, message, phone } = await req.json();
    if (!message || String(message).length > 1500) return json({ error: 'Write a short message' }, 400);
    const sb = admin();
    const { data: l } = await sb.from('listings').select('id, title, user_id').eq('id', listing_id).maybeSingle();
    if (!l) return json({ error: 'Listing not found' }, 404);
    if (l.user_id === u.user.id) return json({ error: 'This is your own listing' }, 400);
    const [{ data: owner }, { data: me }] = await Promise.all([
      sb.from('profiles').select('email, full_name').eq('id', l.user_id).maybeSingle(),
      sb.from('profiles').select('full_name, phone').eq('id', u.user.id).maybeSingle(),
    ]);
    await sb.from('inquiries').insert({ listing_id, from_user_id: u.user.id, message, contact_phone: phone || me?.phone || null });
    let emailed = false;
    if (owner?.email) {
      const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));
      emailed = await sendEmail(owner.email, `New inquiry: ${l.title}`,
        emailShell('Someone is interested in your listing', `<p><b>${esc(l.title)}</b></p><p>${esc(message)}</p><p>From: ${esc(me?.full_name || 'AquaSense farmer')}<br/>Phone: ${esc(phone || me?.phone || 'not given')}</p><p>Reply to this email or call them.</p>`),
        owner.full_name, u.user.email ?? undefined);
    }
    return json({ ok: true, emailed });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
