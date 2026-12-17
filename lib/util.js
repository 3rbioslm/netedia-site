// Utilitaires communs aux Functions Cloudflare Pages.
export const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Content-Security-Policy': "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; media-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'self'"
};
export const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
export const clean = (v, max) => String(v ?? '').replace(/<[^>]*>/g, '').trim().slice(0, max);
export const slug = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'item';
export const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');

let ready = false;
// Base D1 liée sous le nom « DB » ; les tables sont créées automatiquement au premier appel.
export async function getDb(env) {
  if (!env.DB) throw new Error('DB_NOT_BOUND');
  if (!ready) {
    await env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS items (type TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, date TEXT, PRIMARY KEY (type, id))'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS hits (day TEXT NOT NULL, kind TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind, k))'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)')
    ]);
    ready = true;
  }
  return env.DB;
}
export async function getItems(db, type) {
  const r = await db.prepare('SELECT data FROM items WHERE type = ? ORDER BY date DESC, id').bind(type).all();
  return (r.results || []).map(x => JSON.parse(x.data));
}
export const noDb = () => json({ error: "Base de données non liée (binding « DB » manquant sur Cloudflare)" }, 503);
