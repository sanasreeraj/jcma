import crypto from 'node:crypto';
import { parseBody, cleanText } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';
import { HttpError, withApiHandler } from './_lib/http.js';
import { MemberRepository } from './_lib/memberRepository.js';

const ALLOWED_TYPES = new Set(['add', 'modify', 'delete']);
const ALLOWED_SCOPES = new Set(['local', 'national', 'aocpa']);

const REQUEST_RETURNING = `
  id,
  request_type AS "requestType",
  scope,
  target_member_id AS "targetMemberId",
  company_name AS "companyName",
  proprietor,
  address,
  cluster,
  city,
  state,
  pin,
  mobile,
  email,
  website,
  activity,
  association,
  pass_id AS "passId",
  category,
  zone,
  district,
  supporting_banker AS "supportingBanker",
  notes,
  requester_name AS "requesterName",
  requester_contact AS "requesterContact",
  status,
  admin_note AS "adminNote",
  reviewed_by AS "reviewedBy",
  reviewed_at AS "reviewedAt",
  created_at AS "createdAt"
`;

export default withApiHandler(
  async (req, res, sql) => {
    if (req.method === 'POST') {
      const body = parseBody(req);
      const requestType = ALLOWED_TYPES.has(body.requestType) ? body.requestType : 'add';
      const scope = ALLOWED_SCOPES.has(body.scope) ? body.scope : 'local';
      const companyName = cleanText(body.companyName || body.name, 250);
      if (!companyName) throw new HttpError(400, 'Company / Member Name is required.');

      const id = `req-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const inserted = await sql.query(
        `INSERT INTO change_requests (
           id, request_type, scope, target_member_id, company_name, proprietor,
           address, cluster, city, state, pin, mobile, email, website, activity,
           association, pass_id, category, zone, district, supporting_banker,
           notes, requester_name, requester_contact
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
         RETURNING ${REQUEST_RETURNING}`,
        [
          id,
          requestType,
          scope,
          cleanText(body.targetMemberId, 120),
          companyName,
          cleanText(body.proprietor, 200),
          cleanText(body.address, 400),
          cleanText(body.cluster, 80),
          cleanText(body.city, 120),
          cleanText(body.state, 80),
          cleanText(body.pin, 20),
          cleanText(body.mobile, 120),
          cleanText(body.email, 200),
          cleanText(body.website, 200),
          cleanText(body.activity, 200),
          cleanText(body.association, 40),
          cleanText(body.passId, 60),
          cleanText(body.category, 80),
          cleanText(body.zone, 80),
          cleanText(body.district, 80),
          cleanText(body.supportingBanker, 200),
          cleanText(body.notes, 1000),
          cleanText(body.requesterName, 120),
          cleanText(body.requesterContact, 120),
        ]
      );
      return res.status(201).json({ configured: true, request: inserted[0] });
    }

    const admin = await requireAdmin(req, res, sql, 'requests');
    if (!admin) return;

    if (req.method === 'GET') {
      const requests = await sql.query(`
        SELECT ${REQUEST_RETURNING}
        FROM change_requests
        ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
      `);
      return res.status(200).json({ requests });
    }

    if (req.method === 'PATCH') {
      const body = parseBody(req);
      const id = cleanText(req.query?.id || body.id, 120);
      const action = cleanText(body.action, 20);
      const adminNote = cleanText(body.adminNote, 500);

      if (!id || (action !== 'approve' && action !== 'reject')) {
        throw new HttpError(400, 'Valid request id and action (approve/reject) are required.');
      }

      const [reqRow] = await sql.query(
        `SELECT ${REQUEST_RETURNING} FROM change_requests WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (!reqRow) throw new HttpError(404, 'Change request not found.');

      if (action === 'approve' && body.applyToDirectory !== false) {
        if (reqRow.status === 'approved') {
          throw new HttpError(400, 'Request has already been approved and applied.');
        }
        const scopedAdmin = await requireAdmin(req, res, sql, reqRow.scope);
        if (!scopedAdmin) return;
        const memberRepo = new MemberRepository(sql);
        await memberRepo.applyChangeRequest(reqRow, body.targetMemberId);
      }

      const nextStatus = action === 'approve' ? 'approved' : 'rejected';
      const updatedReq = await sql.query(
        `UPDATE change_requests
         SET status = $1, admin_note = $2, reviewed_by = $3, reviewed_at = NOW()
         WHERE id = $4
         RETURNING ${REQUEST_RETURNING}`,
        [nextStatus, adminNote, admin.adminId, id]
      );
      return res.status(200).json({ request: updatedReq[0] });
    }

    if (req.method === 'DELETE') {
      const body = parseBody(req);
      const id = cleanText(req.query?.id || body.id, 120);
      if (!id) throw new HttpError(400, 'Request id is required.');

      const deleted = await sql`DELETE FROM change_requests WHERE id = ${id} RETURNING id`;
      if (deleted.length === 0) throw new HttpError(404, 'Request not found.');
      return res.status(200).json({ ok: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  },
  {
    unconfiguredFallback(req, res) {
      if (req.method === 'POST') {
        res.status(200).json({ configured: false, mode: 'indexeddb' });
        return true;
      }
      return false;
    },
    onError(req, res, err) {
      if (req.method === 'POST') {
        res.status(200).json({
          configured: false,
          mode: 'indexeddb',
          fallbackReason: err?.message || 'Neon unavailable',
        });
        return true;
      }
      return false;
    },
  }
);
