const MAX_SEARCH_LENGTH = 100;
const MAX_DEPARTMENT_LENGTH = 100;
const MAX_TEACHER_NAME_LENGTH = 200;
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;
const MAX_COMMENT_LENGTH = 1000;
const MAX_RATINGS = 50;

function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) return { valid: true, value: fallback };
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return { valid: false };
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) return { valid: false };
  return { valid: true, value: parsed };
}

function normalizeId(raw) {
  const text = typeof raw === 'number' ? String(raw) : raw;
  if (typeof text !== 'string' || (!/^\d+$/.test(text) && !/^T-\d{5,}$/i.test(text))) return null;
  if (/^T-/i.test(text)) return text.toUpperCase();
  const number = Number(text);
  return Number.isSafeInteger(number) && number >= 1 ? String(number) : null;
}

function validateTeacherQuery(query = {}) {
  if (['search', 'q', 'department', 'page', 'limit'].some((key) => query[key] !== undefined && typeof query[key] !== 'string')) {
    return { valid: false, error: 'Each query parameter must be supplied once as a single value' };
  }

  const search = (query.search ?? query.q ?? '').trim();
  if (search.length > MAX_SEARCH_LENGTH) {
    return { valid: false, error: `search must be at most ${MAX_SEARCH_LENGTH} characters` };
  }
  const department = (query.department ?? '').trim();
  if (department.length > MAX_DEPARTMENT_LENGTH) {
    return { valid: false, error: `department must be at most ${MAX_DEPARTMENT_LENGTH} characters` };
  }

  const page = parsePositiveInteger(query.page, 1);
  if (!page.valid) return { valid: false, error: 'page must be a positive integer' };
  const limit = parsePositiveInteger(query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  if (!limit.valid) return { valid: false, error: `limit must be an integer between 1 and ${MAX_PAGE_SIZE}` };

  return {
    valid: true,
    value: {
      search,
      department: department || undefined,
      page: page.value,
      limit: limit.value,
    },
  };
}

function validateEvaluationPayload(body = {}) {
  const teacherId = normalizeId(body.teacherId);
  if (!teacherId) {
    return { valid: false, error: 'teacherId must be a positive integer' };
  }

  if (!Array.isArray(body.ratings) || body.ratings.length === 0 || body.ratings.length > MAX_RATINGS) {
    return { valid: false, error: 'ratings must be a non-empty array of { criterionId, rating }' };
  }

  const seen = new Set();
  const ratings = [];
  for (const entry of body.ratings) {
    const criterionId = entry && typeof entry === 'object' ? normalizeId(entry.criterionId) : null;
    if (!criterionId) {
      return { valid: false, error: 'Each rating needs a valid criterionId' };
    }
    if (seen.has(criterionId)) {
      return { valid: false, error: 'Each criterion can only be rated once' };
    }
    if (!Number.isInteger(entry.rating) || entry.rating < 1 || entry.rating > 5) {
      return { valid: false, error: 'Each rating must be a whole number from 1 to 5' };
    }
    seen.add(criterionId);
    ratings.push({ criterionId, rating: entry.rating });
  }

  let comment = null;
  if (body.comment !== undefined && body.comment !== null) {
    if (typeof body.comment !== 'string') {
      return { valid: false, error: 'comment must be text' };
    }
    const trimmed = body.comment.trim();
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      return { valid: false, error: `comment must be at most ${MAX_COMMENT_LENGTH} characters` };
    }
    comment = trimmed || null;
  }

  return { valid: true, value: { teacherId, ratings, comment } };
}

function validateTeacherPayload(body = {}) {
  if (typeof body.name !== 'string' || typeof body.department !== 'string') {
    return { valid: false, error: 'name and department must be text' };
  }

  const name = body.name.trim();
  const department = body.department.trim();
  if (!name || !department) {
    return { valid: false, error: 'name and department are required' };
  }
  if (name.length > MAX_TEACHER_NAME_LENGTH) {
    return { valid: false, error: `name must be at most ${MAX_TEACHER_NAME_LENGTH} characters` };
  }
  if (department.length > MAX_DEPARTMENT_LENGTH) {
    return { valid: false, error: `department must be at most ${MAX_DEPARTMENT_LENGTH} characters` };
  }

  return { valid: true, value: { name, department } };
}

module.exports = { validateTeacherQuery, validateTeacherPayload, validateEvaluationPayload };
