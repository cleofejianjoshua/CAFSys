const {
  validateConcernPayload,
  validateConcernQuery,
} = require('../validators/concernValidator');

const {
  createConcernSubmission,
  getConcerns,
  removeUploadedFiles,
} = require('../services/concernService');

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

module.exports = { createConcern, listConcerns };
