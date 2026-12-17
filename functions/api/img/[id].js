import { getDb } from '../../../lib/util.js';
export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!/^[a-z0-9]{6,40}$/.test(id)) return new Response('Not found', { status: 404 });
  let row; try { row = await (await getDb(env)).prepare('SELECT type, data FROM images WHERE id = ?').bind(id).first(); } catch { return new Response('Unavailable', { status: 503 }); }
  if (!row) return new Response('Not found', { status: 404 });
  const bin = atob(row.data), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Response(u8, { headers: { 'Content-Type': row.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
}
