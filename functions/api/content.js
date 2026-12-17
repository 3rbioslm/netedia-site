// API du contenu éditable (réalisations / actualités) + connexion admin + statistiques.
// Variables Cloudflare : ADMIN_PASSWORD (obligatoire), TOTP_SECRET (2FA, recommandé). Binding D1 : DB.
import { checkToken, makeToken, safeEq, totpOk, totpEnabled, tokenFrom } from '../../lib/auth.js';
import { json, clean, slug, rid, getDb, getItems, noDb } from '../../lib/util.js';

const TYPES = ['realisations', 'actualites'];
const CATS = ['video', 'social', 'web', 'graphisme', 'discord'];
const LANGS = ['nl', 'en'];
const fields = i => ({ title: clean(i?.title, 140), client: clean(i?.client, 140), summary: clean(i?.summary, 300), body: clean(i?.body, 20000) });

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  let db; try { db = await getDb(env); } catch (e) { if (request.method === 'GET' && url.searchParams.get('config')) return json({ totp: totpEnabled(env) }); return noDb(); }

  if (request.method === 'GET') {
    if (url.searchParams.get('config')) return json({ totp: totpEnabled(env) });
    const type = url.searchParams.get('type');
    if (!TYPES.includes(type)) return json({ error: 'type invalide' }, 400);
    const items = await getItems(db, type), id = url.searchParams.get('id');
    if (id) { const it = items.find(x => x.id === id); return it ? json(it) : json({ error: 'introuvable' }, 404); }
    return json(items);
  }
  if (request.method !== 'POST') return json({ error: 'méthode non autorisée' }, 405);
  if (!env.ADMIN_PASSWORD) return json({ error: 'ADMIN_PASSWORD non configuré sur Cloudflare' }, 503);
  let body; try { body = await request.json(); } catch { return json({ error: 'JSON invalide' }, 400); }

  if (body.action === 'login') {
    const now = Date.now();
    const row = await db.prepare("SELECT v FROM kv WHERE k = 'fails'").first();
    const st = row ? JSON.parse(row.v) : { n: 0, t: 0 };
    if (st.n >= 8 && now - st.t < 15 * 60e3) return json({ error: 'Trop de tentatives. Réessayez dans 15 minutes.' }, 429);
    const ok = (await safeEq(body.password || '', env.ADMIN_PASSWORD)) && (await totpOk(env, body.code));
    const save = v => db.prepare("INSERT INTO kv (k, v) VALUES ('fails', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(v)).run();
    if (!ok) {
      await save({ n: now - st.t > 15 * 60e3 ? 1 : st.n + 1, t: now });
      await new Promise(r => setTimeout(r, 800));
      return json({ error: 'Identifiants incorrects' }, 401);
    }
    await save({ n: 0, t: 0 });
    return json({ ok: true, token: await makeToken(env, 8) });
  }

  if (!(await checkToken(env, tokenFrom(request)))) return json({ error: 'Session expirée, reconnectez-vous' }, 401);

  if (body.action === 'stats') {
    const days = [], pages = {}, refs = {}, langs = {}, now = Date.now();
    for (let k = 29; k >= 0; k--) days.push(new Date(now - k * 864e5).toISOString().slice(0, 10));
    const rows = (await db.prepare('SELECT day, kind, k, n FROM hits WHERE day >= ?').bind(days[0]).all()).results || [];
    const views = {};
    for (const r of rows) {
      if (r.kind === 'v') views[r.day] = r.n;
      else if (r.kind === 'p') pages[r.k] = (pages[r.k] || 0) + r.n;
      else if (r.kind === 'r') refs[r.k] = (refs[r.k] || 0) + r.n;
      else if (r.kind === 'l') langs[r.k] = (langs[r.k] || 0) + r.n;
    }
    const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return json({ days: days.map(d => ({ d, v: views[d] || 0 })), pages: top(pages), refs: top(refs), langs: top(langs) });
  }

  if (!TYPES.includes(body.type)) return json({ error: 'type invalide' }, 400);

  if (body.action === 'delete') {
    await db.prepare('DELETE FROM items WHERE type = ? AND id = ?').bind(body.type, String(body.id || '')).run();
    return json({ ok: true });
  }
  if (body.action === 'save') {
    const i = body.item || {};
    const image = clean(i.image, 500);
    if (image && !/^(https:\/\/|\/api\/img\/[a-z0-9]{6,40}$)/.test(image)) return json({ error: 'Image : URL https:// ou image téléversée uniquement' }, 400);
    const base = fields(i);
    if (!base.title) return json({ error: 'Le titre (français) est obligatoire' }, 400);
    const i18n = {};
    for (const l of LANGS) { const f = fields(i.i18n?.[l]); if (f.title || f.body || f.summary || f.client) i18n[l] = f; }
    const existing = i.id ? await db.prepare('SELECT id FROM items WHERE type = ? AND id = ?').bind(body.type, clean(i.id, 80)).first() : null;
    const item = {
      id: existing ? existing.id : slug(base.title) + '-' + rid(4),
      ...base, i18n, image,
      category: body.type === 'realisations' ? (CATS.includes(i.category) ? i.category : 'web') : clean(i.category, 40),
      date: clean(i.date, 10) || new Date().toISOString().slice(0, 10)
    };
    await db.prepare('INSERT INTO items (type, id, data, date) VALUES (?, ?, ?, ?) ON CONFLICT(type, id) DO UPDATE SET data = excluded.data, date = excluded.date')
      .bind(body.type, item.id, JSON.stringify(item), item.date).run();
    return json({ ok: true, item });
  }
  return json({ error: 'action inconnue' }, 400);
}
