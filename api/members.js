/**
 * Vercel Serverless API endpoint backed by Neon Lakebase Postgres.
 * Uses pooled DATABASE_URL via @neondatabase/serverless HTTP transport.
 *
 * When DATABASE_URL is not set (e.g. pure static preview), returns
 * { configured: false, mode: 'indexeddb' } so the React app falls back
 * seamlessly to its built-in IndexedDB store.
 */

import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const connStr = process.env.DATABASE_URL;
  if (!connStr) {
    return res.status(200).json({ configured: false, mode: 'indexeddb' });
  }

  const sql = neon(connStr);

  try {
    if (req.method === 'GET') {
      const scope = req.query?.scope || 'local';
      if (scope === 'local') {
        const rows = await sql`
          SELECT
            id,
            sl_no AS "slNo",
            company_name AS "companyName",
            proprietor,
            address,
            cluster,
            mobile,
            district,
            state
          FROM local_members
          ORDER BY sl_no ASC
        `;
        return res.status(200).json({ configured: true, mode: 'neon', records: rows });
      }

      if (scope === 'national') {
        const rows = await sql`
          SELECT
            id,
            company_name AS "companyName",
            proprietor,
            address,
            city,
            state,
            pin,
            mobile,
            email,
            website,
            activity,
            association,
            association_name AS "associationName",
            page
          FROM national_members
          ORDER BY company_name ASC
        `;
        return res.status(200).json({ configured: true, mode: 'neon', records: rows });
      }

      return res.status(400).json({ error: 'Invalid scope' });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const { companyName, proprietor, address, cluster, mobile } = body;
      if (!companyName || !proprietor) {
        return res.status(400).json({ error: 'companyName and proprietor are required' });
      }

      const maxRows = await sql`SELECT COALESCE(MAX(sl_no), 0) AS "maxSl" FROM local_members`;
      const nextSl = Number(maxRows[0]?.maxSl || 0) + 1;
      const id = `jcma-${Date.now()}`;

      const inserted = await sql`
        INSERT INTO local_members (
          id, sl_no, company_name, proprietor, address, cluster, mobile, district, state
        )
        VALUES (
          ${id},
          ${nextSl},
          ${String(companyName).trim()},
          ${String(proprietor).trim()},
          ${String(address || '').trim()},
          ${String(cluster || 'Jeypore').trim()},
          ${String(mobile || '').trim()},
          'Koraput',
          'Odisha'
        )
        RETURNING
          id,
          sl_no AS "slNo",
          company_name AS "companyName",
          proprietor,
          address,
          cluster,
          mobile,
          district,
          state
      `;

      return res.status(201).json({
        configured: true,
        mode: 'neon',
        record: inserted[0],
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    if (req.method === 'GET') {
      return res.status(200).json({
        configured: false,
        mode: 'indexeddb',
        fallbackReason: err?.message || 'Neon unavailable',
      });
    }
    return res.status(500).json({ error: err.message || 'Neon database error' });
  }
}
