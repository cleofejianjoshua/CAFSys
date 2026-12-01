function validateVote(body = {}) {
  if (body.vote !== 'upvote' && body.vote !== 'downvote') {
    return { valid: false, error: 'vote must be upvote or downvote' };
  }
  return { valid: true, value: body.vote };
}

function validateId(params = {}) {
  const text = String(params.id);
  const id = Number(text);
  return ((/^\d+$/.test(text) && Number.isSafeInteger(id) && id > 0) || /^C-\d{5,}$/i.test(text))
    ? { valid: true, value: /^C-/i.test(text) ? text.toUpperCase() : text }
    : { valid: false, error: 'Concern id must be a positive integer or formatted concern ID' };
}

module.exports = { validateVote, validateId };
