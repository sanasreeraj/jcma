import { getSql, ensureOperationalTables } from './db.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

/**
 * Shared serverless controller wrapper: handles Neon setup, table readiness,
 * HttpError mapping, and unexpected database failures uniformly.
 */
export function withApiHandler(handler, options = {}) {
  return async function apiController(req, res) {
    const sql = getSql();
    if (!sql) {
      if (options.unconfiguredFallback) {
        const handled = options.unconfiguredFallback(req, res);
        if (handled) return;
      }
      return res.status(503).json({ error: 'Database connection is not configured.' });
    }

    try {
      if (options.ensureTables !== false) {
        await ensureOperationalTables(sql);
      }
      await handler(req, res, sql);
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      if (options.onError) {
        const handled = options.onError(req, res, err);
        if (handled) return;
      }
      return res.status(500).json({ error: err?.message || 'Unexpected server error.' });
    }
  };
}
