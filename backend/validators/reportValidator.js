const MAX_SEARCH_LENGTH = 100;
const MAX_CATEGORY_LENGTH = 50;
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;
const VALID_STATUSES = new Set(['Pending', 'Ongoing', 'Resolved', 'Overdue']);
const VALID_SORT_FIELDS = new Set(['created_at', 'category', 'status', 'title', 'total_votes', 'matched_reports']);
const VALID_SORT_DIRECTIONS = new Set(['asc', 'desc']);
const SUPPORTED_KEYS = [
  'search', 'q', 'category', 'status', 'dateFrom', 'dateTo', 'sortBy', 'sortOrder', 'page', 'limit',
];

function single(query, key) {
  return typeof query[key] === 'string' ? query[key].trim() : undefined;
}

function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return { valid: true, value: fallback };
  if (!/^\d+$/.test(value)) return { valid: false };
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) return { valid: false };
  return { valid: true, value: parsed };
}

function parseDate(value) {
  if (value === undefined || value === '') return { valid: true, value: undefined };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return { valid: false };
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return { valid: false };
  return { valid: true, value };
}

function validateReportQuery(query = {}) {
  if (SUPPORTED_KEYS.some((key) => query[key] !== undefined && typeof query[key] !== 'string')) {
    return { valid: false, error: 'Each query parameter must be supplied once as a single value' };
  }

  const search = single(query, 'search') ?? single(query, 'q') ?? '';
  if (search.length > MAX_SEARCH_LENGTH) {
    return { valid: false, error: `search must be at most ${MAX_SEARCH_LENGTH} characters` };
  }

  const category = single(query, 'category');
  if (category !== undefined && category !== '' && category.length > MAX_CATEGORY_LENGTH) {
    return { valid: false, error: `category must be at most ${MAX_CATEGORY_LENGTH} characters` };
  }

  const status = single(query, 'status');
  if (status !== undefined && status !== '' && !VALID_STATUSES.has(status)) {
    return { valid: false, error: 'status must be one of: Pending, Ongoing, Resolved, Overdue' };
  }

  const dateFrom = parseDate(single(query, 'dateFrom'));
  const dateTo = parseDate(single(query, 'dateTo'));
  if (!dateFrom.valid || !dateTo.valid) {
    return { valid: false, error: 'dateFrom and dateTo must be real dates written as YYYY-MM-DD' };
  }
  if (dateFrom.value && dateTo.value && dateFrom.value > dateTo.value) {
    return { valid: false, error: 'dateFrom must not be after dateTo' };
  }

  const sortBy = single(query, 'sortBy') ?? 'created_at';
  if (!VALID_SORT_FIELDS.has(sortBy)) {
    return { valid: false, error: `sortBy must be one of: ${[...VALID_SORT_FIELDS].join(', ')}` };
  }
  const sortOrder = (single(query, 'sortOrder') ?? 'desc').toLowerCase();
  if (!VALID_SORT_DIRECTIONS.has(sortOrder)) {
    return { valid: false, error: 'sortOrder must be asc or desc' };
  }

  const page = parsePositiveInteger(single(query, 'page'), 1);
  if (!page.valid) return { valid: false, error: 'page must be a positive integer' };
  const limit = parsePositiveInteger(single(query, 'limit'), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  if (!limit.valid) return { valid: false, error: `limit must be an integer between 1 and ${MAX_PAGE_SIZE}` };

  return {
    valid: true,
    value: {
      search,
      category: category || undefined,
      status: status || undefined,
      dateFrom: dateFrom.value,
      dateTo: dateTo.value,
      sortBy,
      sortOrder,
      page: page.value,
      limit: limit.value,
    },
  };
}

module.exports = { validateReportQuery };
