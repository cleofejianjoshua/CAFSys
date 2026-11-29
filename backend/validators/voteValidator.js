function validateVote(body = {}) {
  if (body.vote !== 'upvote' && body.vote !== 'downvote') {
    return { valid: false, error: 'vote must be upvote or downvote' };
  }
  return { valid: true, value: body.vote };
}

function validateId(params = {}) {
  const id = Number(params.id);
  return /^\d+$/.test(String(params.id)) && Number.isSafeInteger(id) && id > 0
    ? { valid: true, value: id }
    : { valid: false, error: 'Concern id must be a positive integer' };
}

module.exports = { validateVote, validateId };
