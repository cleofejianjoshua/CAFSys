const { validateVote, validateId } = require('../validators/voteValidator');
const { getVoteSummary, setVote, removeVote } = require('../services/voteService');

async function getVote(request, response) {
  const id = validateId(request.params);
  if (!id.valid) return response.status(400).json({ error: id.error });
  const result = await getVoteSummary(id.value, Number(request.user.id));
  return result ? response.status(200).json({ vote: result }) : response.status(404).json({ error: 'Concern not found' });
}

async function putVote(request, response) {
  const id = validateId(request.params);
  const vote = validateVote(request.body || {});
  if (!id.valid) return response.status(400).json({ error: id.error });
  if (!vote.valid) return response.status(400).json({ error: vote.error });
  const result = await setVote(id.value, Number(request.user.id), vote.value);
  return result ? response.status(200).json({ vote: result }) : response.status(404).json({ error: 'Concern not found' });
}

async function deleteVote(request, response) {
  const id = validateId(request.params);
  if (!id.valid) return response.status(400).json({ error: id.error });
  const result = await removeVote(id.value, Number(request.user.id));
  return result ? response.status(200).json({ vote: result }) : response.status(404).json({ error: 'Concern not found' });
}

module.exports = { getVote, putVote, deleteVote };
