const VALID_TABS = new Set(['all', 'unread', 'updates']);
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;
const MAX_IDS_PER_REQUEST = 100;

function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return { valid: true, value: fallback };
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return { valid: false };

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    return { valid: false };
  }
  return { valid: true, value: parsed };
}

function validateNotificationQuery(query = {}) {
  if (['tab', 'page', 'limit'].some((key) => query[key] !== undefined && typeof query[key] !== 'string')) {
    return { valid: false, error: 'Each query parameter must be supplied once as a single value' };
  }

  const tab = (query.tab === undefined ? 'all' : query.tab.trim().toLowerCase());
  if (!VALID_TABS.has(tab)) {
    return { valid: false, error: 'tab must be one of: all, unread, updates' };
  }

  const page = parsePositiveInteger(query.page, 1);
  if (!page.valid) {
    return { valid: false, error: 'page must be a positive integer' };
  }

  const limit = parsePositiveInteger(query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  if (!limit.valid) {
    return { valid: false, error: `limit must be an integer between 1 and ${MAX_PAGE_SIZE}` };
  }

  return { valid: true, value: { tab, page: page.value, limit: limit.value } };
}

function validateMarkReadPayload(body = {}) {
  const hasAll = body.all !== undefined;
  const hasIds = body.ids !== undefined;

  if (hasAll === hasIds) {
    return { valid: false, error: 'Provide either { "all": true } or { "ids": [...] }' };
  }

  if (hasAll) {
    if (body.all !== true) {
      return { valid: false, error: '"all" must be true' };
    }
    return { valid: true, value: { all: true, ids: [] } };
  }

  if (!Array.isArray(body.ids) || body.ids.length === 0 || body.ids.length > MAX_IDS_PER_REQUEST) {
    return { valid: false, error: `"ids" must be an array of 1 to ${MAX_IDS_PER_REQUEST} notification ids` };
  }

  const ids = new Set();
  for (const raw of body.ids) {
    const text = typeof raw === 'number' ? String(raw) : raw;
    if (typeof text !== 'string' || !/^\d+$/.test(text) || !Number.isSafeInteger(Number(text)) || Number(text) < 1) {
      return { valid: false, error: '"ids" must contain only positive integer notification ids' };
    }
    ids.add(String(Number(text)));
  }

  return { valid: true, value: { all: false, ids: [...ids] } };
}

module.exports = { validateNotificationQuery, validateMarkReadPayload };
