const {
  validateConcernId,
  validateResponsePayload,
} = require('../validators/adminConcernValidator');
const {
  ConcernResponseError,
  getAdminConcern,
  postResponse,
} = require('../services/adminConcernService');

async function showConcern(request, response) {
  const id = validateConcernId(request.params);
  if (!id.valid) {
    return response.status(400).json({ error: id.error });
  }

  try {
    const result = await getAdminConcern(id.value.concernId);
    if (!result) {
      return response.status(404).json({ error: 'Concern not found' });
    }
    return response.status(200).json(result);
  } catch (error) {
    console.error('Admin concern retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve concern' });
  }
}

async function respond(request, response) {
  const id = validateConcernId(request.params);
  if (!id.valid) {
    return response.status(400).json({ error: id.error });
  }
  const payload = validateResponsePayload(request.body || {});
  if (!payload.valid) {
    return response.status(400).json({ error: payload.error });
  }

  try {
    const result = await postResponse({
      ...payload.value,
      concernId: id.value.concernId,
      adminId: Number(request.user.id),
    });
    return response.status(201).json(result);
  } catch (error) {
    if (error instanceof ConcernResponseError) {
      return response.status(error.status).json({ error: error.message });
    }
    console.error('Posting admin response failed:', error);
    return response.status(500).json({ error: 'Unable to post response' });
  }
}

module.exports = { showConcern, respond };
