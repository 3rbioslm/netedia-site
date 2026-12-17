// Authentification admin : mot de passe + code 2FA (TOTP) optionnel + jeton signé de 8 h (WebCrypto).
const enc = new TextEncoder();
const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
const sha = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
async function hmac(keyBytes, data, hash = 'SHA-256') {
  const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, typeof data === 'string' ? enc.encode(data) : data));
}
export async function safeEq(a, b) {
  const x = await sha(a), y = await sha(b); let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
const secret = env => sha('netedia|' + (env.ADMIN_PASSWORD || '') + '|' + (env.TOTP_SECRET || ''));

export async function makeToken(env, hours = 8) {
  const p = b64u(enc.encode(String(Date.now() + hours * 3600e3)));
  return p + '.' + b64u(await hmac(await secret(env), p));
}
export async function checkToken(env, t) {
  if (!env.ADMIN_PASSWORD || !t) return false;
  const [p, sig] = String(t).split('.');
  if (!p || !sig) return false;
  if (!(await safeEq(sig, b64u(await hmac(await secret(env), p))))) return false;
  return Number(unb64u(p)) > Date.now();
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32dec(s) {
  let bits = '';
  for (const c of String(s).toUpperCase().replace(/[\s=]/g, '')) { const v = B32.indexOf(c); if (v >= 0) bits += v.toString(2).padStart(5, '0'); }
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(out);
}
export async function hotp(key, counter) {
  const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(counter));
  const h = await hmac(key, b, 'SHA-1'), o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1000000).padStart(6, '0');
}
export const totpEnabled = env => !!env.TOTP_SECRET;
export async function totpOk(env, code, now = Date.now()) {
  if (!totpEnabled(env)) return true;
  const key = b32dec(env.TOTP_SECRET), c = Math.floor(now / 30000), given = String(code || '').replace(/\s/g, '');
  for (const d of [-1, 0, 1]) if (await safeEq(await hotp(key, c + d), given)) return true;
  return false;
}
export const tokenFrom = req => req.headers.get('x-admin-token') || '';
