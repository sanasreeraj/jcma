/**
 * Shared directory constants, search matching, phone parsing, and URL helpers.
 */

export const ASSOCIATION_DETAILS = {
  AOCPA: { name: 'All Odisha Cashew Processors Association', state: 'Odisha' },
  MCMA: { name: 'Maharashtra Cashew Manufacturers Association', state: 'Maharashtra' },
  TNCPEA: { name: 'Tamil Nadu Cashew Processors & Exporters Association', state: 'Tamil Nadu' },
  APCMA: { name: 'Andhra Pradesh Cashew Manufacturers Association', state: 'Andhra Pradesh' },
  KCMA: { name: 'Karnataka Cashew Manufacturers Association', state: 'Karnataka' },
  GCPA: { name: 'Gujarat Cashew Processors Association', state: 'Gujarat' },
  BCMA: { name: 'Bengal Cashew Association Central Committee', state: 'West Bengal' },
  AICA: { name: 'AICA Direct Members', state: 'Pan-India' },
  GCMA: { name: 'Goa Cashew Manufacturers Association', state: 'Goa' },
  SICMA: { name: 'South India Cashewnut Manufacturers Association', state: 'Kerala' },
};

export const LOCAL_CLUSTERS = [
  'Jeypore',
  'Borigumma',
  'Ambaguda',
  'Rondapalli',
  'Kotpad',
  'Boipariguda',
  'Kundra',
  'Koraput',
];

export const AOCPA_CATEGORIES = [
  'Processors',
  'Farmers',
  'Govt. Officials',
  'Sponsors',
];

export function normalizeDigits(str) {
  return String(str || '').replace(/\D+/g, '');
}

/**
 * Multi-token search across all fields of a directory record.
 * Every whitespace-separated token must match at least one field or phone digit run.
 */
export function matchesQuery(record, rawQuery) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!q) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = [
    record.companyName,
    record.name,
    record.passId,
    record.proprietor,
    record.category,
    record.zone,
    record.address,
    record.cluster,
    record.city,
    record.district,
    record.state,
    record.pin,
    record.mobile,
    record.email,
    record.website,
    record.activity,
    record.association,
    record.associationName,
    record.supportingBanker,
    record.registeredAt,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const mobileDigits = normalizeDigits(record.mobile);

  return tokens.every((tok) => {
    if (haystack.includes(tok)) return true;
    const tokDigits = normalizeDigits(tok);
    return tokDigits.length >= 3 && mobileDigits.includes(tokDigits);
  });
}

/**
 * Extract dialable Indian phone numbers from raw directory strings.
 */
export function extractPhoneNumbers(rawMobile) {
  if (!rawMobile) return [];
  const parts = String(rawMobile)
    .split(/[/,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const phones = [];
  for (const part of parts) {
    const digits = part.replace(/\D+/g, '');
    if (digits.length === 10) {
      phones.push({ display: part, digits10: digits, tel: `+91${digits}` });
    } else if (digits.length === 12 && digits.startsWith('91')) {
      const d10 = digits.slice(2);
      phones.push({ display: part, digits10: d10, tel: `+91${d10}` });
    } else if (digits.length >= 7) {
      phones.push({ display: part, digits10: '', tel: digits });
    }
  }
  return phones;
}

export function normalizeUrl(url) {
  if (!url) return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function formatNationalLocation(member) {
  const parts = [member.address, member.city, member.state].filter(Boolean);
  const base = parts.join(', ');
  return member.pin ? `${base}${base ? ' - ' : ''}${member.pin}` : base;
}
