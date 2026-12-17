// Compteur de visites anonyme : ni cookie, ni IP, ni identifiant stockés. Uniquement des totaux par jour.
import { getDb } from '../../lib/util.js';
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|curl|wget|python|axios|lighthouse/i;
const empty = () => new Response(null, { status: 204 });
export async function onRequestPost({ request, env }) {
  try {
    if (request.headers.get('dnt') === '1' || request.headers.get('sec-gpc') === '1') return empty();
    if (BOT.test(request.headers.get('user-agent') || '')) return empty();
    const b = JSON.parse(await request.text());
    const p = String(b.p || '').split(/[?#]/)[0].slice(0, 150);
    if (!p.startsWith('/') || p.startsWith('/admin') || p.startsWith('/api')) return empty();
    const ref = /^[a-z0-9.-]{3,80}$/i.test(b.r || '') ? b.r.toLowerCase() : '';
    const lang = ['fr', 'nl', 'en'].includes(b.l) ? b.l : 'fr';
    const day = new Date().toISOString().slice(0, 10), db = await getDb(env);
    const up = (kind, k) => db.prepare('INSERT INTO hits (day, kind, k, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, kind, k) DO UPDATE SET n = n + 1').bind(day, kind, k);
    const count = async kind => (await db.prepare('SELECT COUNT(*) AS c FROM hits WHERE day = ? AND kind = ?').bind(day, kind).first()).c;
    const stmts = [up('v', ''), up('l', lang)];
    if ((await count('p')) < 300) stmts.push(up('p', p));
    if (ref && (await count('r')) < 100) stmts.push(up('r', ref));
    await db.batch(stmts);
  } catch (e) { /* silencieux */ }
  return empty();
}
