const MAX_RESPONSE_LENGTH = 5000;
const VALID_STATUSES = new Set(['Pending', 'Ongoing', 'Resolved', 'Overdue']);

function validateConcernId(params = {}) {
  const text = typeof params.id === 'string' ? params.id : '';
  const id = Number(text);
  if ((/^\d+$/.test(text) && Number.isSafeInteger(id) && id > 0)
    || /^C-\d{5,}$/i.test(text)) {
    return { valid: true, value: { concernId: /^C-/i.test(text) ? text.toUpperCase() : text } };
  }
  return { valid: false, error: 'Concern id must be a positive integer or formatted concern ID' };
}

function validateResponsePayload(body = {}) {
  const text = typeof body.response === 'string' ? body.response.trim() : '';
  if (!text || text.length > MAX_RESPONSE_LENGTH) {
    return {
      valid: false,
      error: `response is required and must be at most ${MAX_RESPONSE_LENGTH} characters`,
    };
  }

  return { valid: true, value: { responseText: text } };
}

function validateStatusPayload(body = {}) {
  if (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status)) {
    return { valid: false, error: 'status must be one of: Pending, Ongoing, Resolved, Overdue' };
  }

  let responseText;
  if (body.response !== undefined && body.response !== null) {
    if (typeof body.response !== 'string') {
      return { valid: false, error: `response must be at most ${MAX_RESPONSE_LENGTH} characters` };
    }
    const trimmed = body.response.trim();
    if (trimmed.length > MAX_RESPONSE_LENGTH) {
      return { valid: false, error: `response must be at most ${MAX_RESPONSE_LENGTH} characters` };
    }
    if (trimmed) {
      responseText = trimmed;
    }
  }

  return { valid: true, value: { status: body.status, responseText } };
}

module.exports = { validateConcernId, validateResponsePayload, validateStatusPayload };
