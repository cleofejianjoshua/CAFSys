const { validateCreateConcernPayload } = require('../validators/reportValidator');
const {
  ReportPromotionError,
  createConcernFromReports,
} = require('../services/reportPromotionService');

async function createConcern(request, response) {
  const validation = validateCreateConcernPayload(request.body);
  if (!validation.valid) return response.status(400).json({ error: validation.error });

  try {
    return response.status(201).json(await createConcernFromReports(validation.value));
  } catch (error) {
    if (error instanceof ReportPromotionError) {
      return response.status(error.status).json({ error: error.message });
    }
    console.error('Concern creation failed:', error);
    return response.status(500).json({ error: 'Unable to create concern' });
  }
}

module.exports = { createConcern };
