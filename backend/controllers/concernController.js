const {
  validateConcernId,
  validateConcernPayload,
  validateConcernQuery,
  validateVotePayload,
} = require('../validators/concernValidator');

const {
  createConcernSubmission,
  getConcernDetailsById,
  getConcerns,
  removeUploadedFiles,
  saveConcernVote,
} = require('../services/concernService');
async function getConcernDetails(request, response) {
  const idValidation = validateConcernId(request.params.id);
  if (!idValidation.valid) {
    return response.status(400).json({ error: idValidation.error });
  }

  try {
    const concern = await getConcernDetailsById(idValidation.value);
    if (!concern) return response.status(404).json({ error: 'Concern not found' });
    return response.status(200).json({ concern });
  } catch (error) {
    console.error('Concern detail retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve concern' });
  }
}

async function voteOnConcern(request, response) {
  const idValidation = validateConcernId(request.params.id);
  if (!idValidation.valid) {
    return response.status(400).json({ error: idValidation.error });
  }
  const voteValidation = validateVotePayload(request.body);
  if (!voteValidation.valid) {
    return response.status(400).json({ error: voteValidation.error });
  }

  try {
    const result = await saveConcernVote({
      concernId: idValidation.value,
      userId: Number(request.user.id),
      voteType: voteValidation.value,
    });
    if (!result) return response.status(404).json({ error: 'Concern not found' });
    return response.status(200).json(result);
  } catch (error) {
    console.error('Concern vote failed:', error);
    return response.status(500).json({ error: 'Unable to record vote' });
  }
}

async function listConcerns(request, response) {
  const validation = validateConcernQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await getConcerns(validation.value);
    return response.status(200).json(result);
  } catch (error) {
    console.error('Concern listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve concerns' });
  }
}

async function createConcern(request, response) {
  const validation = validateConcernPayload(request.body);
  if (!validation.valid) {
    await removeUploadedFiles(request.files);
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await createConcernSubmission({
      ...validation.value,
      userId: Number(request.user.id),
      files: request.files || [],
    });
    return response.status(201).json(result);
  } catch (error) {
    console.error('Concern submission failed:', error);
    return response.status(500).json({ error: 'Unable to submit concern' });
  }
}

module.exports = {
  createConcern,
  getConcernDetails,
  listConcerns,
  voteOnConcern,
};
