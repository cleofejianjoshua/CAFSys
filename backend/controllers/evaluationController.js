const {
  validateTeacherQuery,
  validateTeacherPayload,
  validateEvaluationPayload,
} = require('../validators/evaluationValidator');
const {
  EvaluationError,
  getCriteria,
  getTeachers,
  getAdminTeacherEvaluations,
  createTeacher,
  submitEvaluation,
} = require('../services/evaluationService');

async function listTeachers(request, response) {
  const validation = validateTeacherQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await getTeachers({ ...validation.value, userId: Number(request.user.id) });
    return response.status(200).json(result);
  } catch (error) {
    console.error('Teacher listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve teachers' });
  }
}

async function listCriteria(_request, response) {
  try {
    return response.status(200).json(await getCriteria());
  } catch (error) {
    console.error('Criteria listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve evaluation criteria' });
  }
}

async function listAdminTeacherEvaluations(request, response) {
  const validation = validateTeacherQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await getAdminTeacherEvaluations(validation.value);
    return response.status(200).json(result);
  } catch (error) {
    console.error('Admin teacher evaluation listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve teacher evaluations' });
  }
}

async function addTeacher(request, response) {
  const validation = validateTeacherPayload(request.body || {});
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    return response.status(201).json(await createTeacher(validation.value));
  } catch (error) {
    if (error instanceof EvaluationError) {
      return response.status(error.status).json({ error: error.message });
    }
    console.error('Teacher creation failed:', error);
    return response.status(500).json({ error: 'Unable to add teacher' });
  }
}

async function submit(request, response) {
  const validation = validateEvaluationPayload(request.body || {});
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await submitEvaluation({ ...validation.value, userId: Number(request.user.id) });
    return response.status(201).json(result);
  } catch (error) {
    if (error instanceof EvaluationError) {
      return response.status(error.status).json({ error: error.message });
    }
    console.error('Evaluation submission failed:', error);
    return response.status(500).json({ error: 'Unable to submit evaluation' });
  }
}

module.exports = { listTeachers, listCriteria, listAdminTeacherEvaluations, addTeacher, submit };
