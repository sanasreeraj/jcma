import crypto from 'node:crypto';
import { HttpError } from './http.js';

const SESSION_COOKIE = 'jcma_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days
const ADMIN_ID_REGEX = /^[a-zA-Z0-9._@+-]{3,100}$/;

export const PERMISSION_KEYS = ['local', 'national', 'aocpa', 'requests', 'export', 'admins'];

export const FULL_PERMISSIONS = {
  local: true,
  national: true,
  aocpa: true,
  requests: true,
  export: true,
  admins: true,
};

export const DEFAULT_ADMIN_PERMISSIONS = {
  local: true,
  national: true,
  aocpa: true,
  requests: true,
  export: true,
  admins: false,
};

export function normalizePermissions(raw, role = 'admin') {
  if (role === 'superadmin') return { ...FULL_PERMISSIONS };
  const source = raw && typeof raw === 'object' ? raw : {};
  const result = {};
  for (const key of PERMISSION_KEYS) {
    result[key] =
      source[key] !== undefined ? Boolean(source[key]) : DEFAULT_ADMIN_PERMISSIONS[key];
  }
  return result;
}

export function hasPermission(admin, permissionKey) {
  if (!admin) return false;
  if (admin.role === 'superadmin') return true;
  if (!permissionKey) return true;
  const perms = normalizePermissions(admin.permissions, admin.role);
  return Boolean(perms[permissionKey]);
}

export function assertValidAdminCredentials(adminId, password) {
  if (!ADMIN_ID_REGEX.test(adminId)) {
    throw new HttpError(
      400,
      'Admin ID / Email must be 3-100 characters (letters, numbers, ., _, @, +, -).'
    );
  }
  if (String(password || '').length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters.');
  }
}

function getSigningSecret() {
  if (process.env.ADMIN_SESSION_SECRET) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  const seed = process.env.DATABASE_URL || 'jcma-local-dev-secret';
  return crypto.createHash('sha256').update(`${seed}:jcma-admin-session-v1`).digest('hex');
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function createSessionToken(admin) {
  const payload = {
    id: admin.id,
    adminId: admin.adminId,
    role: admin.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload?.id || !payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function isHttpsRequest(req) {
  const proto = req.headers?.['x-forwarded-proto'] || '';
  return proto === 'https' || process.env.VERCEL === '1';
}

export function setSessionCookie(req, res, token) {
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SEC}`,
  ];
  if (isHttpsRequest(req)) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req, res) {
  const attrs = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export async function getAuthenticatedAdmin(req, sql) {
  const cookies = parseCookies(req);
  const payload = verifySessionToken(cookies[SESSION_COOKIE]);
  if (!payload) return null;

  const rows = await sql`
    SELECT
      id,
      admin_id AS "adminId",
      display_name AS "displayName",
      role,
      permissions,
      created_at AS "createdAt",
      last_login_at AS "lastLoginAt"
    FROM admins
    WHERE id = ${payload.id}
    LIMIT 1
  `;
  if (!rows[0]) return null;
  return {
    ...rows[0],
    permissions: normalizePermissions(rows[0].permissions, rows[0].role),
  };
}

export async function requireAdmin(req, res, sql, requiredPermission = null) {
  const admin = await getAuthenticatedAdmin(req, sql);
  if (!admin) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return null;
  }
  if (requiredPermission && !hasPermission(admin, requiredPermission)) {
    res.status(403).json({ error: `Permission denied: "${requiredPermission}" access required.` });
    return null;
  }
  return admin;
}
