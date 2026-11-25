const MAX_RESPONSE_LENGTH = 5000;
const VALID_STATUSES = new Set(['Pending', 'Ongoing', 'Resolved', 'Overdue']);

function validateConcernId(params = {}) {
  const text = typeof params.id === 'string' ? params.id : '';
  const id = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(id) || id < 1) {
    return { valid: false, error: 'Concern id must be a positive integer' };
  }
  return { valid: true, value: { concernId: String(id) } };
}

function validateResponsePayload(body = {}) {
  const text = typeof body.response === 'string' ? body.response.trim() : '';
  if (!text || text.length > MAX_RESPONSE_LENGTH) {
    return {
      valid: false,
      error: `response is required and must be at most ${MAX_RESPONSE_LENGTH} characters`,
    };
  }

  let status;
  if (body.status !== undefined && body.status !== null) {
    if (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status)) {
      return { valid: false, error: 'status must be one of: Pending, Ongoing, Resolved, Overdue' };
    }
    status = body.status;
  }

  return { valid: true, value: { responseText: text, status } };
}

module.exports = { validateConcernId, validateResponsePayload };
