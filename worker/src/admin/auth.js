/* تسجيل الدخول وإدارة الجلسات للوحة التحكم */

/* Cloudflare Workers لا يسمح بأكثر من 100000 تكرار لـ PBKDF2 */
const ITERATIONS = 100000;
const SESSION_DAYS = 14;
const COOKIE = 'eltaher_sid';

const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/* ---------- تشفير كلمة المرور ---------- */
export async function hashPassword(password, saltBytes) {
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(bits)}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [scheme, iter, saltB64, hashB64] = String(stored).split('$');
    if (scheme !== 'pbkdf2') return false;
    const salt = unb64(saltB64);
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: Number(iter), hash: 'SHA-256' },
      key,
      256
    );
    const a = new Uint8Array(bits);
    const b = unb64(hashB64);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
  } catch {
    return false;
  }
}

/* ---------- الجلسات ---------- */
export function readCookie(request, name = COOKIE) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function sessionCookie(token, maxAgeSeconds) {
  const bits = [
    `${COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  return bits.join('; ');
}

export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export async function createSession(env, userId) {
  const token = b64(crypto.getRandomValues(new Uint8Array(32)))
    .replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c]));
  const expires = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  await env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(token, userId, expires)
    .run();
  return { token, maxAge: SESSION_DAYS * 86400 };
}

export async function getUser(env, request) {
  const token = readCookie(request);
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.username, s.expires_at
       FROM sessions s JOIN admin_users u ON u.id = s.user_id
      WHERE s.token = ?`
  )
    .bind(token)
    .first();
  if (!row) return null;
  if (row.expires_at < Math.floor(Date.now() / 1000)) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    return null;
  }
  return { id: row.id, username: row.username };
}

export async function destroySession(env, request) {
  const token = readCookie(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
}

/* هل أُنشئ حساب المدير بعد؟ */
export async function hasAdmin(env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM admin_users').first();
  return (row?.n || 0) > 0;
}

export async function createAdmin(env, username, password) {
  const hash = await hashPassword(password);
  await env.DB.prepare(
    'INSERT INTO admin_users (username, password_hash, created_at) VALUES (?, ?, ?)'
  )
    .bind(username, hash, new Date().toISOString())
    .run();
  const row = await env.DB.prepare('SELECT id FROM admin_users WHERE username = ?').bind(username).first();
  return row.id;
}

export async function changePassword(env, userId, newPassword) {
  const hash = await hashPassword(newPassword);
  await env.DB.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').bind(hash, userId).run();
  /* إنهاء كل الجلسات الأخرى بعد تغيير كلمة المرور */
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
}

/* حماية من الطلبات القادمة من مواقع أخرى */
export function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true; // المتصفحات لا ترسلها مع تنقلات GET
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
