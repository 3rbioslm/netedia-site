// Téléversement d'images depuis l'admin (stockées dans D1, servies via /api/img/<id>).
import { checkToken, tokenFrom } from '../../lib/auth.js';
import { json, getDb, noDb, rid } from '../../lib/util.js';
const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
export async function onRequestPost({ request, env }) {
  if (!(await checkToken(env, tokenFrom(request)))) return json({ error: 'Session expirée, reconnectez-vous' }, 401);
  let db; try { db = await getDb(env); } catch { return noDb(); }
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length || buf.length > 1_200_000) return json({ error: 'Image trop lourde (1,2 Mo max après compression)' }, 413);
  let type = null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) type = 'image/jpeg';
  else if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) type = 'image/png';
  else if (String.fromCharCode(...buf.slice(0, 4)) === 'RIFF' && String.fromCharCode(...buf.slice(8, 12)) === 'WEBP') type = 'image/webp';
  if (!type) return json({ error: 'Format non pris en charge (JPEG, PNG ou WebP)' }, 415);
  const id = rid(16);
  await db.prepare('INSERT INTO images (id, type, data) VALUES (?, ?, ?)').bind(id, type, toB64(buf)).run();
  return json({ ok: true, url: '/api/img/' + id });
}
