import crypto from 'node:crypto';
import { parseBody, cleanText } from './_lib/db.js';
import {
  assertValidAdminCredentials,
  FULL_PERMISSIONS,
  hashPassword,
  normalizePermissions,
  requireAdmin,
} from './_lib/auth.js';
import { HttpError, withApiHandler } from './_lib/http.js';

export default withApiHandler(async (req, res, sql) => {
  const currentAdmin = await requireAdmin(req, res, sql, 'admins');
  if (!currentAdmin) return;

  if (req.method === 'GET') {
    const rows = await sql`
      SELECT
        id, admin_id AS "adminId", display_name AS "displayName", role, permissions,
        created_by AS "createdBy", created_at AS "createdAt", last_login_at AS "lastLoginAt"
      FROM admins
      ORDER BY created_at ASC
    `;
    const admins = rows.map((a) => ({
      ...a,
      permissions: normalizePermissions(a.permissions, a.role),
    }));
    return res.status(200).json({ admins });
  }

  if (req.method === 'POST') {
    const body = parseBody(req);
    const adminId = cleanText(body.adminId, 100);
    const displayName = cleanText(body.displayName || adminId, 100);
    const password = String(body.password || '');
    const role = body.role === 'superadmin' ? 'superadmin' : 'admin';
    const permissions = normalizePermissions(body.permissions, role);

    assertValidAdminCredentials(adminId, password);

    const existing = await sql`
      SELECT id FROM admins WHERE LOWER(admin_id) = LOWER(${adminId}) LIMIT 1
    `;
    if (existing.length > 0) {
      throw new HttpError(409, `Admin ID "${adminId}" already exists.`);
    }

    const id = `adm-${crypto.randomUUID()}`;
    const [admin] = await sql`
      INSERT INTO admins (id, admin_id, display_name, password_hash, role, permissions, created_by)
      VALUES (
        ${id},
        ${adminId},
        ${displayName},
        ${hashPassword(password)},
        ${role},
        ${JSON.stringify(permissions)}::jsonb,
        ${currentAdmin.adminId}
      )
      RETURNING
        id, admin_id AS "adminId", display_name AS "displayName", role, permissions,
        created_by AS "createdBy", created_at AS "createdAt", last_login_at AS "lastLoginAt"
    `;
    return res.status(201).json({
      admin: { ...admin, permissions: normalizePermissions(admin.permissions, admin.role) },
    });
  }

  if (req.method === 'PATCH') {
    const body = parseBody(req);
    const targetId = cleanText(req.query?.id || body.id, 100);
    if (!targetId) throw new HttpError(400, 'Admin id is required.');

    const [existing] = await sql`
      SELECT id, role, permissions, display_name AS "displayName"
      FROM admins
      WHERE id = ${targetId}
      LIMIT 1
    `;
    if (!existing) throw new HttpError(404, 'Admin not found.');

    const nextRole =
      body.role === 'superadmin' || body.role === 'admin' ? body.role : existing.role;
    const nextPermissions = normalizePermissions(
      body.permissions !== undefined ? body.permissions : existing.permissions,
      nextRole
    );
    const nextName =
      body.displayName !== undefined ? cleanText(body.displayName, 100) : existing.displayName;

    if (targetId === currentAdmin.id && !nextPermissions.admins) {
      throw new HttpError(400, 'You cannot remove your own Admin Management permission.');
    }

    if (existing.role === 'superadmin' && nextRole !== 'superadmin') {
      const [superRow] = await sql`
        SELECT COUNT(*)::int AS count FROM admins WHERE role = 'superadmin'
      `;
      if (Number(superRow?.count || 0) <= 1) {
        throw new HttpError(400, 'Cannot demote the last remaining superadmin.');
      }
    }

    const [updated] = await sql`
      UPDATE admins
      SET
        display_name = ${nextName},
        role = ${nextRole},
        permissions = ${JSON.stringify(nextPermissions)}::jsonb
      WHERE id = ${targetId}
      RETURNING
        id, admin_id AS "adminId", display_name AS "displayName", role, permissions,
        created_by AS "createdBy", created_at AS "createdAt", last_login_at AS "lastLoginAt"
    `;
    return res.status(200).json({
      admin: { ...updated, permissions: normalizePermissions(updated.permissions, updated.role) },
    });
  }

  if (req.method === 'DELETE') {
    const body = parseBody(req);
    const targetId = cleanText(req.query?.id || body.id, 100);
    if (!targetId) throw new HttpError(400, 'Admin id is required.');
    if (targetId === currentAdmin.id) {
      throw new HttpError(400, 'You cannot delete your own active admin account.');
    }

    const [countRow] = await sql`SELECT COUNT(*)::int AS count FROM admins`;
    if (Number(countRow?.count || 0) <= 1) {
      throw new HttpError(400, 'Cannot delete the last remaining admin.');
    }

    const deleted = await sql`DELETE FROM admins WHERE id = ${targetId} RETURNING id`;
    if (deleted.length === 0) throw new HttpError(404, 'Admin not found.');
    return res.status(200).json({ ok: true, id: targetId });
  }

  throw new HttpError(405, 'Method not allowed');
});

export { FULL_PERMISSIONS };
