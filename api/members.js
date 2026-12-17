import { parseBody, cleanText } from './_lib/db.js';
import { requireAdmin } from './_lib/auth.js';
import { withApiHandler } from './_lib/http.js';
import { MemberRepository } from './_lib/memberRepository.js';

export default withApiHandler(
  async (req, res, sql) => {
    const repo = new MemberRepository(sql);

    if (req.method === 'GET') {
      const scope = cleanText(req.query?.scope || 'local', 20);
      const records = await repo.list(scope);
      return res.status(200).json({ configured: true, mode: 'neon', records });
    }

    const admin = await requireAdmin(req, res, sql);
    if (!admin) return;

    const body = parseBody(req);
    const scope = cleanText(req.query?.scope || body.scope || 'local', 20);

    if (req.method === 'POST') {
      const record = await repo.create(scope, body);
      return res.status(201).json({ configured: true, mode: 'neon', record });
    }

    if (req.method === 'PUT') {
      const record = await repo.update(scope, req.query?.id || body.id, body);
      return res.status(200).json({ configured: true, mode: 'neon', record });
    }

    if (req.method === 'DELETE') {
      const deleted = await repo.remove(scope, req.query?.id || body.id);
      return res.status(200).json({ ok: true, id: deleted.id, scope });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  },
  {
    ensureTables: false,
    unconfiguredFallback(req, res) {
      if (req.method === 'GET') {
        res.status(200).json({ configured: false, mode: 'indexeddb' });
        return true;
      }
      return false;
    },
    onError(req, res, err) {
      if (req.method === 'GET') {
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
