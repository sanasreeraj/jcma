import crypto from 'node:crypto';
import { parseBody, cleanText } from './_lib/db.js';
import {
  assertValidAdminCredentials,
  FULL_PERMISSIONS,
  hashPassword,
  normalizePermissions,
  verifyPassword,
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  getAuthenticatedAdmin,
  requireAdmin,
} from './_lib/auth.js';
import { HttpError, withApiHandler } from './_lib/http.js';

export default withApiHandler(async (req, res, sql) => {
  if (req.method === 'GET') {
    const [countRow] = await sql`SELECT COUNT(*)::int AS count FROM admins`;
    const needsBootstrap = Number(countRow?.count || 0) === 0;
    const admin = needsBootstrap ? null : await getAuthenticatedAdmin(req, sql);

    return res.status(200).json({
      authenticated: Boolean(admin),
      needsBootstrap,
      requiresSetupKey: Boolean(process.env.ADMIN_SETUP_KEY),
      admin: admin || null,
    });
  }

  if (req.method !== 'POST') {
    throw new HttpError(405, 'Method not allowed');
  }

  const body = parseBody(req);
  const action = cleanText(body.action || req.query?.action || 'login', 40);

  if (action === 'logout') {
    clearSessionCookie(req, res);
    return res.status(200).json({ authenticated: false });
  }

  if (action === 'bootstrap') {
    const [countRow] = await sql`SELECT COUNT(*)::int AS count FROM admins`;
    if (Number(countRow?.count || 0) > 0) {
      throw new HttpError(403, 'Initial admin is already configured. Please log in.');
    }
    if (process.env.ADMIN_SETUP_KEY && body.setupKey !== process.env.ADMIN_SETUP_KEY) {
      throw new HttpError(403, 'Invalid setup key.');
    }

    const adminId = cleanText(body.adminId, 100);
    const displayName = cleanText(body.displayName || adminId, 100);
    const password = String(body.password || '');

    assertValidAdminCredentials(adminId, password);

    const id = `adm-${crypto.randomUUID()}`;
    const [admin] = await sql`
      INSERT INTO admins (id, admin_id, display_name, password_hash, role, permissions, created_by, last_login_at)
      VALUES (
        ${id},
        ${adminId},
        ${displayName},
        ${hashPassword(password)},
        'superadmin',
        ${JSON.stringify(FULL_PERMISSIONS)}::jsonb,
        'system',
        NOW()
      )
      RETURNING
        id, admin_id AS "adminId", display_name AS "displayName", role, permissions,
        created_at AS "createdAt", last_login_at AS "lastLoginAt"
    `;
    const normalized = {
      ...admin,
      permissions: normalizePermissions(admin.permissions, admin.role),
    };
    setSessionCookie(req, res, createSessionToken(normalized));
    return res.status(201).json({ authenticated: true, needsBootstrap: false, admin: normalized });
  }

  if (action === 'login') {
    const adminId = cleanText(body.adminId, 100);
    const password = String(body.password || '');
    if (!adminId || !password) {
      throw new HttpError(400, 'Admin ID and password are required.');
    }

    const [found] = await sql`
      SELECT id, password_hash AS "passwordHash"
      FROM admins
      WHERE LOWER(admin_id) = LOWER(${adminId})
      LIMIT 1
    `;
    if (!found || !verifyPassword(password, found.passwordHash)) {
      throw new HttpError(401, 'Invalid Admin ID or password.');
    }

    const [admin] = await sql`
      UPDATE admins
      SET last_login_at = NOW()
      WHERE id = ${found.id}
      RETURNING
        id, admin_id AS "adminId", display_name AS "displayName", role, permissions,
        created_at AS "createdAt", last_login_at AS "lastLoginAt"
    `;
    const normalized = {
      ...admin,
      permissions: normalizePermissions(admin.permissions, admin.role),
    };
    setSessionCookie(req, res, createSessionToken(normalized));
    return res.status(200).json({ authenticated: true, admin: normalized });
  }

  if (action === 'change-password') {
    const currentAdmin = await requireAdmin(req, res, sql);
    if (!currentAdmin) return;

    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 8) {
      throw new HttpError(400, 'New password must be at least 8 characters.');
    }

    const [row] = await sql`
      SELECT password_hash AS "passwordHash" FROM admins WHERE id = ${currentAdmin.id} LIMIT 1
    `;
    if (!row || !verifyPassword(currentPassword, row.passwordHash)) {
      throw new HttpError(401, 'Current password is incorrect.');
    }

    await sql`
      UPDATE admins SET password_hash = ${hashPassword(newPassword)} WHERE id = ${currentAdmin.id}
    `;
    return res.status(200).json({ ok: true });
  }

  throw new HttpError(400, 'Unsupported auth action.');
});
