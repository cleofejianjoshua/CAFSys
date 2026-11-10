const MIN_TITLE_LENGTH = 5;
const MAX_TITLE_LENGTH = 150;
const MIN_DESCRIPTION_LENGTH = 20;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_CATEGORY_LENGTH = 50;
const MAX_SEARCH_LENGTH = 100;
const MAX_PAGE_SIZE = 100;
const VALID_STATUSES = new Set(['Pending', 'Ongoing', 'Resolved', 'Overdue']);
const VALID_SORT_FIELDS = new Set(['created_at', 'total_votes']);
const VALID_SORT_DIRECTIONS = new Set(['asc', 'desc']);

function getSingleQueryValue(query, key) {
  return typeof query[key] === 'string' ? query[key].trim() : undefined;
}

function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return { valid: true, value: fallback };
  if (!/^\d+$/.test(value)) return { valid: false };

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    return { valid: false };
  }
  return { valid: true, value: parsed };
}

function validateConcernPayload(body = {}) {
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';

  if (!category || category.length > MAX_CATEGORY_LENGTH) {
    return {
      valid: false,
      error: `Category is required and must be at most ${MAX_CATEGORY_LENGTH} characters`,
    };
  }
  if (title.length < MIN_TITLE_LENGTH || title.length > MAX_TITLE_LENGTH) {
    return {
      valid: false,
      error: `Title must be between ${MIN_TITLE_LENGTH} and ${MAX_TITLE_LENGTH} characters`,
    };
  }
  if (description.length < MIN_DESCRIPTION_LENGTH || description.length > MAX_DESCRIPTION_LENGTH) {
    return {
      valid: false,
      error: `Description must be between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH} characters`,
    };
  }

  return { valid: true, value: { category, title, description } };
}

function validateConcernQuery(query = {}) {
  const supportedKeys = ['search', 'q', 'category', 'status', 'sortBy', 'sortOrder', 'page', 'limit'];
  if (supportedKeys.some((key) => query[key] !== undefined && typeof query[key] !== 'string')) {
    return { valid: false, error: 'Each query parameter must be supplied once as a single value' };
  }

  const search = getSingleQueryValue(query, 'search') ?? getSingleQueryValue(query, 'q') ?? '';
  const category = getSingleQueryValue(query, 'category');
  const status = getSingleQueryValue(query, 'status');
  const sortBy = getSingleQueryValue(query, 'sortBy') || 'created_at';
  const sortOrder = (getSingleQueryValue(query, 'sortOrder') || 'desc').toLowerCase();
  const page = parsePositiveInteger(getSingleQueryValue(query, 'page'), 1);
  const limit = parsePositiveInteger(getSingleQueryValue(query, 'limit'), 20, MAX_PAGE_SIZE);

  if (search.length > MAX_SEARCH_LENGTH) {
    return { valid: false, error: `Search must be at most ${MAX_SEARCH_LENGTH} characters` };
  }
  if (category !== undefined && (!category || category.length > MAX_CATEGORY_LENGTH)) {
    return { valid: false, error: `Category must be between 1 and ${MAX_CATEGORY_LENGTH} characters` };
  }
  if (status !== undefined && !VALID_STATUSES.has(status)) {
    return { valid: false, error: 'Status must be Pending, Ongoing, Resolved, or Overdue' };
  }
  if (!VALID_SORT_FIELDS.has(sortBy)) {
    return { valid: false, error: 'sortBy must be created_at or total_votes' };
  }
  if (!VALID_SORT_DIRECTIONS.has(sortOrder)) {
    return { valid: false, error: 'sortOrder must be asc or desc' };
  }
  if (!page.valid) return { valid: false, error: 'page must be a positive integer' };
  if (!limit.valid) {
    return { valid: false, error: `limit must be a positive integer no greater than ${MAX_PAGE_SIZE}` };
  }
  if (page.value > Math.floor(Number.MAX_SAFE_INTEGER / limit.value)) {
    return { valid: false, error: 'page and limit result in an offset that is too large' };
  }

  return {
    valid: true,
    value: {
      search,
      category,
      status,
      sortBy,
      sortOrder,
      page: page.value,
      limit: limit.value,
    },
  };
}

function validateConcernId(id) {
  if (typeof id !== 'string' || !/^\d+$/.test(id)) {
    return { valid: false, error: 'Concern ID must be a positive integer' };
  }
  try {
    const parsed = BigInt(id);
    if (parsed < 1n || parsed > 9223372036854775807n) {
      return { valid: false, error: 'Concern ID is out of range' };
    }
  } catch (_error) {
    return { valid: false, error: 'Concern ID must be a positive integer' };
  }
  return { valid: true, value: id };
}

function validateVotePayload(body = {}) {
  if (!body || !['upvote', 'downvote'].includes(body.vote_type)) {
    return { valid: false, error: 'vote_type must be upvote or downvote' };
  }
  return { valid: true, value: body.vote_type };
}

module.exports = {
  validateConcernId,
  validateConcernPayload,
  validateConcernQuery,
  validateVotePayload,
};
