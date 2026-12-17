// Formulaire de contact Netedia. Variables Cloudflare (secrets) :
//   RESEND_API_KEY, CONTACT_FROM_EMAIL (ex. "Netedia <contact@netedia.be>"), CONTACT_TO_EMAIL (défaut hello@netedia.be)
const TYPES = ['production-audiovisuelle', 'reseaux-sociaux', 'graphisme', 'web', 'discord', 'global', 'autre'];
const ok = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const valid = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
const clean = (v, n = 2000) => String(v || '').replace(/<[^>]*>/g, '').trim().slice(0, n);
export async function onRequestPost({ request, env }) {
  let d; try { d = await request.json(); } catch { return ok({ ok: false, error: 'invalid_json' }, 400); }
  if (d.site_web && String(d.site_web).trim() !== '') return ok({ ok: true });
  const errors = [];
  if (!d.prenom || String(d.prenom).trim().length < 2) errors.push('prenom');
  if (!d.nom || String(d.nom).trim().length < 2) errors.push('nom');
  if (!valid(d.email)) errors.push('email');
  if (!d.type_projet || !TYPES.includes(d.type_projet)) errors.push('type_projet');
  if (!d.message || String(d.message).trim().length < 10) errors.push('message');
  if (errors.length) return ok({ ok: false, error: 'validation', fields: errors }, 422);
  if (!env.RESEND_API_KEY || !env.CONTACT_FROM_EMAIL) { console.error('Contact: RESEND_API_KEY ou CONTACT_FROM_EMAIL manquant'); return ok({ ok: false, error: 'not_configured' }, 503); }
  const f = { prenom: clean(d.prenom, 100), nom: clean(d.nom, 100), email: clean(d.email, 200), tel: clean(d.telephone, 40), ent: clean(d.entreprise, 150), type: clean(d.type_projet, 60), msg: clean(d.message, 3000) };
  const text = ['Nouvelle demande de contact — Netedia', '', 'Prénom : ' + f.prenom, 'Nom : ' + f.nom, 'Email : ' + f.email, f.tel ? 'Téléphone : ' + f.tel : null, f.ent ? 'Entreprise : ' + f.ent : null, 'Type de projet : ' + f.type, '', 'Message :', f.msg].filter(x => x !== null).join('\n');
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.CONTACT_FROM_EMAIL, to: [env.CONTACT_TO_EMAIL || 'hello@netedia.be'], reply_to: f.email, subject: 'Nouvelle demande — ' + f.type, text }) });
    if (!r.ok) { console.error('Resend', r.status, await r.text().catch(() => '')); return ok({ ok: false, error: 'send_failed' }, 502); }
    return ok({ ok: true });
  } catch (e) { console.error(e); return ok({ ok: false, error: 'send_failed' }, 502); }
}
