const pool = require('../config/db');

const MAX_COMMENT_LENGTH = 1000;

async function listTeachers(request, response) {
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : '';
  const department = typeof request.query.department === 'string' ? request.query.department.trim() : '';
  try {
    const result = await pool.query(
      `SELECT id, name, department
       FROM teachers
       WHERE is_active = TRUE
         AND ($1 = '' OR name ILIKE '%' || $1 || '%')
         AND ($2 = '' OR department = $2)
       ORDER BY name ASC`,
      [search, department],
    );
    return response.json({ teachers: result.rows });
  } catch (error) {
    console.error('Teacher retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve teachers' });
  }
}

function getRatings(body) {
  if (body && body.ratings && typeof body.ratings === 'object' && !Array.isArray(body.ratings)) {
    return body.ratings;
  }
  if (body && body.criteria && typeof body.criteria === 'object' && !Array.isArray(body.criteria)) {
    return body.criteria;
  }
  return null;
}

async function submitEvaluation(request, response) {
  const teacherId = Number(request.body && request.body.teacher_id);
  const ratings = getRatings(request.body);
  const comment = request.body && request.body.comment;
  if (!Number.isSafeInteger(teacherId) || teacherId <= 0 || !ratings
    || Object.keys(ratings).length === 0
    || Object.values(ratings).some((rating) => !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return response.status(400).json({ error: 'A teacher and 1–5 rating for each criterion are required' });
  }
  if (comment !== undefined && (typeof comment !== 'string' || comment.trim().length > MAX_COMMENT_LENGTH)) {
    return response.status(400).json({ error: `Comment must be at most ${MAX_COMMENT_LENGTH} characters` });
  }

  try {
    const result = await pool.query(
      `INSERT INTO evaluations (teacher_id, user_id, ratings, comment)
       VALUES ($1, $2, $3::jsonb, $4)
       RETURNING id, teacher_id, ratings, comment, created_at`,
      [teacherId, Number(request.user.id), JSON.stringify(ratings), comment ? comment.trim() : null],
    );
    return response.status(201).json({ evaluation: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return response.status(409).json({ error: 'You have already evaluated this teacher' });
    }
    if (error.code === '23503') {
      return response.status(404).json({ error: 'Teacher not found' });
    }
    console.error('Evaluation submission failed:', error);
    return response.status(500).json({ error: 'Unable to submit evaluation' });
  }
}

module.exports = { listTeachers, submitEvaluation };
