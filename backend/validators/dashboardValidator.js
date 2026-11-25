const DEFAULT_RECENT_LIMIT = 10;
const MAX_RECENT_LIMIT = 50;

function validateDashboardQuery(query = {}) {
  if (query.limit !== undefined && typeof query.limit !== 'string') {
    return { valid: false, error: 'limit must be supplied once as a single value' };
  }
  if (query.limit === undefined) {
    return { valid: true, value: { recentLimit: DEFAULT_RECENT_LIMIT } };
  }

  const text = query.limit.trim();
  const parsed = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_RECENT_LIMIT) {
    return { valid: false, error: `limit must be an integer between 1 and ${MAX_RECENT_LIMIT}` };
  }
  return { valid: true, value: { recentLimit: parsed } };
}

module.exports = { validateDashboardQuery };
