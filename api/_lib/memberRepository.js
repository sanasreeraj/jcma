import crypto from 'node:crypto';
import { cleanText } from './db.js';
import { HttpError } from './http.js';

const LOCAL_SELECT = `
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

const NATIONAL_SELECT = `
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
`;

const AOCPA_SELECT = `
  id,
  pass_id AS "passId",
  name,
  mobile,
  email,
  category,
  zone,
  district,
  supporting_banker AS "supportingBanker",
  registered_at AS "registeredAt"
`;

export function assertValidScope(scope) {
  if (scope !== 'local' && scope !== 'national' && scope !== 'aocpa') {
    throw new HttpError(400, 'Scope must be "local", "national", or "aocpa".');
  }
  return scope;
}

/**
 * Encapsulates persistence for Local (JCMA), All India (AICA), and AOCPA directories.
 */
export class MemberRepository {
  constructor(sql) {
    this.sql = sql;
  }

  async list(scope) {
    assertValidScope(scope);
    if (scope === 'local') {
      return this.sql.query(`SELECT ${LOCAL_SELECT} FROM local_members ORDER BY sl_no ASC`);
    }
    if (scope === 'national') {
      return this.sql.query(`SELECT ${NATIONAL_SELECT} FROM national_members ORDER BY company_name ASC`);
    }
    return this.sql.query(`SELECT ${AOCPA_SELECT} FROM aocpa_members ORDER BY pass_id ASC, name ASC`);
  }

  async create(scope, data) {
    assertValidScope(scope);

    if (scope === 'aocpa') {
      const name = cleanText(data.name || data.companyName, 250);
      if (!name) throw new HttpError(400, 'Member / Unit Name is required.');
      const passId =
        cleanText(data.passId, 60) ||
        `AOCPA-${Date.now().toString().slice(-6)}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
      const id = `aocpa-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const existing = await this.sql`SELECT id FROM aocpa_members WHERE pass_id = ${passId} LIMIT 1`;
      if (existing.length > 0) {
        throw new HttpError(409, `Pass ID "${passId}" already exists.`);
      }
      const [record] = await this.sql`
        INSERT INTO aocpa_members (
          id, pass_id, name, mobile, email, category, zone, district, supporting_banker, registered_at
        )
        VALUES (
          ${id},
          ${passId},
          ${name},
          ${cleanText(data.mobile, 120)},
          ${cleanText(data.email, 200)},
          ${cleanText(data.category || 'Processors', 80)},
          ${cleanText(data.zone, 80)},
          ${cleanText(data.district, 80)},
          ${cleanText(data.supportingBanker, 200)},
          ${cleanText(data.registeredAt || new Date().toLocaleString('en-IN'), 80)}
        )
        RETURNING
          id, pass_id AS "passId", name, mobile, email, category, zone, district,
          supporting_banker AS "supportingBanker", registered_at AS "registeredAt"
      `;
      return record;
    }

    const companyName = cleanText(data.companyName, 250);
    if (!companyName) {
      throw new HttpError(400, 'Company / Industry Name is required.');
    }

    if (scope === 'local') {
      const maxRows = await this.sql`SELECT COALESCE(MAX(sl_no), 0) AS "maxSl" FROM local_members`;
      const nextSl = Number(maxRows[0]?.maxSl || 0) + 1;
      const id = `jcma-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const [record] = await this.sql`
        INSERT INTO local_members (
          id, sl_no, company_name, proprietor, address, cluster, mobile, district, state
        )
        VALUES (
          ${id},
          ${nextSl},
          ${companyName},
          ${cleanText(data.proprietor, 200)},
          ${cleanText(data.address, 400)},
          ${cleanText(data.cluster || 'Jeypore', 80)},
          ${cleanText(data.mobile, 120)},
          ${cleanText(data.district || 'Koraput', 80)},
          ${cleanText(data.state || 'Odisha', 80)}
        )
        RETURNING
          id, sl_no AS "slNo", company_name AS "companyName", proprietor,
          address, cluster, mobile, district, state
      `;
      return record;
    }

    const id = `aica-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const assoc = cleanText(data.association || 'AICA', 40);
    const [record] = await this.sql`
      INSERT INTO national_members (
        id, company_name, proprietor, address, city, state, pin,
        mobile, email, website, activity, association, association_name, page
      )
      VALUES (
        ${id},
        ${companyName},
        ${cleanText(data.proprietor, 200)},
        ${cleanText(data.address, 400)},
        ${cleanText(data.city, 120)},
        ${cleanText(data.state, 80)},
        ${cleanText(data.pin, 20)},
        ${cleanText(data.mobile, 120)},
        ${cleanText(data.email, 200)},
        ${cleanText(data.website, 200)},
        ${cleanText(data.activity, 200)},
        ${assoc},
        ${cleanText(data.associationName || assoc || 'AICA Direct Members', 200)},
        0
      )
      RETURNING
        id, company_name AS "companyName", proprietor, address, city, state, pin,
        mobile, email, website, activity, association, association_name AS "associationName", page
    `;
    return record;
  }

  async update(scope, id, data, { preserveEmpty = false } = {}) {
    assertValidScope(scope);
    const cleanId = cleanText(id, 120);

    if (scope === 'aocpa') {
      const name = cleanText(data.name || data.companyName, 250);
      if (!cleanId || !name) {
        throw new HttpError(400, 'Member id and Name are required.');
      }

      const rows = preserveEmpty
        ? await this.sql`
            UPDATE aocpa_members
            SET
              name = ${name},
              pass_id = COALESCE(NULLIF(${cleanText(data.passId, 60)}, ''), pass_id),
              mobile = COALESCE(NULLIF(${cleanText(data.mobile, 120)}, ''), mobile),
              email = COALESCE(NULLIF(${cleanText(data.email, 200)}, ''), email),
              category = COALESCE(NULLIF(${cleanText(data.category, 80)}, ''), category),
              zone = COALESCE(NULLIF(${cleanText(data.zone, 80)}, ''), zone),
              district = COALESCE(NULLIF(${cleanText(data.district, 80)}, ''), district),
              supporting_banker = COALESCE(NULLIF(${cleanText(data.supportingBanker, 200)}, ''), supporting_banker)
            WHERE id = ${cleanId}
            RETURNING
              id, pass_id AS "passId", name, mobile, email, category, zone, district,
              supporting_banker AS "supportingBanker", registered_at AS "registeredAt"
          `
        : await this.sql`
            UPDATE aocpa_members
            SET
              name = ${name},
              pass_id = COALESCE(NULLIF(${cleanText(data.passId, 60)}, ''), pass_id),
              mobile = ${cleanText(data.mobile, 120)},
              email = ${cleanText(data.email, 200)},
              category = ${cleanText(data.category || 'Processors', 80)},
              zone = ${cleanText(data.zone, 80)},
              district = ${cleanText(data.district, 80)},
              supporting_banker = ${cleanText(data.supportingBanker, 200)}
            WHERE id = ${cleanId}
            RETURNING
              id, pass_id AS "passId", name, mobile, email, category, zone, district,
              supporting_banker AS "supportingBanker", registered_at AS "registeredAt"
          `;
      if (rows.length === 0) throw new HttpError(404, 'AOCPA member not found.');
      return rows[0];
    }

    const companyName = cleanText(data.companyName, 250);
    if (!cleanId || !companyName) {
      throw new HttpError(400, 'Member id and Company Name are required.');
    }

    if (scope === 'local') {
      const rows = preserveEmpty
        ? await this.sql`
            UPDATE local_members
            SET
              company_name = ${companyName},
              proprietor = COALESCE(NULLIF(${cleanText(data.proprietor, 200)}, ''), proprietor),
              address = COALESCE(NULLIF(${cleanText(data.address, 400)}, ''), address),
              cluster = COALESCE(NULLIF(${cleanText(data.cluster, 80)}, ''), cluster),
              mobile = COALESCE(NULLIF(${cleanText(data.mobile, 120)}, ''), mobile)
            WHERE id = ${cleanId}
            RETURNING
              id, sl_no AS "slNo", company_name AS "companyName", proprietor,
              address, cluster, mobile, district, state
          `
        : await this.sql`
            UPDATE local_members
            SET
              company_name = ${companyName},
              proprietor = ${cleanText(data.proprietor, 200)},
              address = ${cleanText(data.address, 400)},
              cluster = ${cleanText(data.cluster || 'Jeypore', 80)},
              mobile = ${cleanText(data.mobile, 120)},
              district = ${cleanText(data.district || 'Koraput', 80)},
              state = ${cleanText(data.state || 'Odisha', 80)}
            WHERE id = ${cleanId}
            RETURNING
              id, sl_no AS "slNo", company_name AS "companyName", proprietor,
              address, cluster, mobile, district, state
          `;

      if (rows.length === 0) throw new HttpError(404, 'Local member not found.');
      return rows[0];
    }

    const rows = preserveEmpty
      ? await this.sql`
          UPDATE national_members
          SET
            company_name = ${companyName},
            proprietor = COALESCE(NULLIF(${cleanText(data.proprietor, 200)}, ''), proprietor),
            address = COALESCE(NULLIF(${cleanText(data.address, 400)}, ''), address),
            city = COALESCE(NULLIF(${cleanText(data.city, 120)}, ''), city),
            state = COALESCE(NULLIF(${cleanText(data.state, 80)}, ''), state),
            pin = COALESCE(NULLIF(${cleanText(data.pin, 20)}, ''), pin),
            mobile = COALESCE(NULLIF(${cleanText(data.mobile, 120)}, ''), mobile),
            email = COALESCE(NULLIF(${cleanText(data.email, 200)}, ''), email),
            website = COALESCE(NULLIF(${cleanText(data.website, 200)}, ''), website),
            activity = COALESCE(NULLIF(${cleanText(data.activity, 200)}, ''), activity),
            association = COALESCE(NULLIF(${cleanText(data.association, 40)}, ''), association)
          WHERE id = ${cleanId}
          RETURNING
            id, company_name AS "companyName", proprietor, address, city, state, pin,
            mobile, email, website, activity, association, association_name AS "associationName", page
        `
      : await this.sql`
          UPDATE national_members
          SET
            company_name = ${companyName},
            proprietor = ${cleanText(data.proprietor, 200)},
            address = ${cleanText(data.address, 400)},
            city = ${cleanText(data.city, 120)},
            state = ${cleanText(data.state, 80)},
            pin = ${cleanText(data.pin, 20)},
            mobile = ${cleanText(data.mobile, 120)},
            email = ${cleanText(data.email, 200)},
            website = ${cleanText(data.website, 200)},
            activity = ${cleanText(data.activity, 200)},
            association = ${cleanText(data.association || 'AICA', 40)},
            association_name = ${cleanText(data.associationName || data.association || '', 200)}
          WHERE id = ${cleanId}
          RETURNING
            id, company_name AS "companyName", proprietor, address, city, state, pin,
            mobile, email, website, activity, association, association_name AS "associationName", page
        `;

    if (rows.length === 0) throw new HttpError(404, 'National member not found.');
    return rows[0];
  }

  async remove(scope, id) {
    assertValidScope(scope);
    const cleanId = cleanText(id, 120);
    if (!cleanId) throw new HttpError(400, 'Member id is required.');

    let deleted = [];
    if (scope === 'local') {
      deleted = await this.sql`DELETE FROM local_members WHERE id = ${cleanId} RETURNING id`;
    } else if (scope === 'national') {
      deleted = await this.sql`DELETE FROM national_members WHERE id = ${cleanId} RETURNING id`;
    } else {
      deleted = await this.sql`DELETE FROM aocpa_members WHERE id = ${cleanId} RETURNING id`;
    }

    if (deleted.length === 0) throw new HttpError(404, 'Member not found.');
    return deleted[0];
  }

  async applyChangeRequest(reqRow, targetMemberId) {
    if (reqRow.requestType === 'add') {
      return this.create(reqRow.scope, reqRow);
    }

    const effectiveTargetId = cleanText(targetMemberId || reqRow.targetMemberId, 120);
    if (!effectiveTargetId) {
      throw new HttpError(400, 'Select the matching existing member to apply this request.');
    }

    if (reqRow.requestType === 'modify') {
      return this.update(reqRow.scope, effectiveTargetId, reqRow, { preserveEmpty: true });
    }
    if (reqRow.requestType === 'delete') {
      return this.remove(reqRow.scope, effectiveTargetId);
    }
    throw new HttpError(400, 'Unsupported request type.');
  }
}
