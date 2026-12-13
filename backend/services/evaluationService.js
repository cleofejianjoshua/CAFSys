const pool = require('../config/dbConfig');

class EvaluationError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'EvaluationError';
    this.status = status;
  }
}

function getCurrentCycle(now = new Date()) {
  if (process.env.EVALUATION_CYCLE && process.env.EVALUATION_CYCLE.trim()) {
    return process.env.EVALUATION_CYCLE.trim();
  }
  const startYear = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  return `SY ${startYear}-${startYear + 1}`;
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

async function getCriteria() {
  const result = await pool.query(
    `SELECT id, code, label
     FROM evaluation_criteria
     WHERE is_active = TRUE
     ORDER BY sort_order, id`,
  );
  return { cycle: getCurrentCycle(), criteria: result.rows };
}

async function getTeachers({ userId, search, department, page, limit }) {
  const cycle = getCurrentCycle();
  const conditions = ['t.is_active = TRUE'];
  const values = [];

  if (search) {
    values.push(`%${escapeLike(search)}%`);
    conditions.push(`t.name ILIKE $${values.length} ESCAPE '\\'`);
  }
  if (department !== undefined) {
    values.push(department);
    conditions.push(`LOWER(t.department) = LOWER($${values.length})`);
  }
  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const offset = (page - 1) * limit;

  const listValues = [...values, userId, cycle, limit, offset];
  const userIndex = values.length + 1;
  const cycleIndex = values.length + 2;

  const [list, total, departments] = await Promise.all([
    pool.query(
      `SELECT t.id, t.public_id, t.name, t.department,
              EXISTS (
                SELECT 1 FROM evaluation_submissions s
                WHERE s.teacher_id = t.id AND s.user_id = $${userIndex} AND s.cycle = $${cycleIndex}
              ) AS already_evaluated,
              (
                SELECT s.submitted_at
                FROM evaluation_submissions s
                WHERE s.teacher_id = t.id AND s.user_id = $${userIndex} AND s.cycle = $${cycleIndex}
              ) AS date_evaluated,
              (
                SELECT COUNT(*)::int
                FROM evaluation_submissions s
                WHERE s.teacher_id = t.id AND s.cycle = $${cycleIndex}
              ) AS current_evaluations
       FROM teachers t
       ${whereSql}
       ORDER BY t.name, t.id
       LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
      listValues,
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM teachers t ${whereSql}`, values),
    pool.query('SELECT DISTINCT department FROM teachers WHERE is_active = TRUE ORDER BY department'),
  ]);

  const totalCount = total.rows[0].total;
  return {
    cycle,
    teachers: list.rows,
    departments: departments.rows.map((row) => row.department),
    pagination: { page, limit, total: totalCount, totalPages: Math.ceil(totalCount / limit) },
  };
}

async function getAdminTeacherEvaluations({ search, department, page, limit }) {
  const cycle = getCurrentCycle();
  const conditions = ['t.is_active = TRUE'];
  const values = [cycle];

  if (search) {
    values.push(`%${escapeLike(search)}%`);
    conditions.push(`t.name ILIKE $${values.length} ESCAPE '\\'`);
  }
  if (department !== undefined) {
    values.push(department);
    conditions.push(`LOWER(t.department) = LOWER($${values.length})`);
  }

  const whereSql = `WHERE ${conditions.join(' AND ')}`;
  const totalWhereSql = whereSql.replace(/\$(\d+)/g, (_match, index) => `$${Number(index) - 1}`);
  const offset = (page - 1) * limit;
  const listValues = [...values, limit, offset];
  const limitIndex = listValues.length - 1;
  const offsetIndex = listValues.length;

  const [list, total, totalStudents, departments] = await Promise.all([
    pool.query(
      `SELECT t.public_id AS teacher_id,
              t.name AS teacher_name,
              COUNT(DISTINCT e.id)::int AS responses,
              MIN(e.created_at) AS date_submitted,
              MAX(e.created_at) AS latest_submission,
              ROUND(AVG(er.rating)::numeric, 2)::float AS avg_rating,
              (
                SELECT json_agg(
                         json_build_object(
                           'criterion_id', criterion_averages.criterion_id,
                           'label', criterion_averages.label,
                           'average_score', criterion_averages.average_score
                         )
                         ORDER BY criterion_averages.sort_order, criterion_averages.criterion_id
                       )
                FROM (
                  SELECT c.id AS criterion_id,
                         c.label,
                         c.sort_order,
                         ROUND(AVG(r.rating)::numeric, 2)::float AS average_score
                  FROM evaluation_criteria c
                  LEFT JOIN evaluations ce
                    ON ce.teacher_id = t.id AND ce.cycle = $1
                  LEFT JOIN evaluation_ratings r
                    ON r.evaluation_id = ce.id AND r.criterion_id = c.id
                  WHERE c.is_active = TRUE
                  GROUP BY c.id, c.label, c.sort_order
                ) criterion_averages
              ) AS criteria_averages
       FROM teachers t
       LEFT JOIN evaluations e
         ON e.teacher_id = t.id AND e.cycle = $1
       LEFT JOIN evaluation_ratings er ON er.evaluation_id = e.id
       ${whereSql}
       GROUP BY t.id, t.name
       ORDER BY t.name, t.id
       LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      listValues,
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM teachers t ${totalWhereSql}`, values.slice(1)),
    pool.query(
      `SELECT COUNT(DISTINCT user_id)::int AS total_students
       FROM evaluation_submissions
       WHERE cycle = $1`,
      [cycle],
    ),
    pool.query('SELECT DISTINCT department FROM teachers WHERE is_active = TRUE ORDER BY department'),
  ]);

  const totalCount = total.rows[0].total;
  return {
    cycle,
    total_students: totalStudents.rows[0].total_students,
    teachers: list.rows,
    departments: departments.rows.map((row) => row.department),
    pagination: { page, limit, total: totalCount, totalPages: Math.ceil(totalCount / limit) },
  };
}

async function createTeacher({ name, department }) {
  try {
    const result = await pool.query(
      `INSERT INTO teachers (name, department)
       VALUES ($1, $2)
       RETURNING id, public_id, name, department, is_active`,
      [name, department],
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === '23505') {
      throw new EvaluationError(409, 'A teacher with this name and department already exists');
    }
    throw error;
  }
}

async function submitEvaluation({ userId, teacherId, ratings, comment }) {
  const cycle = getCurrentCycle();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const teacher = await client.query(
      'SELECT id, public_id FROM teachers WHERE (public_id = $1 OR id::text = $1) AND is_active = TRUE',
      [teacherId],
    );
    if (teacher.rowCount === 0) {
      throw new EvaluationError(404, 'Teacher not found');
    }

    const criteria = await client.query('SELECT id FROM evaluation_criteria WHERE is_active = TRUE');
    const required = new Set(criteria.rows.map((row) => String(row.id)));
    const provided = new Set(ratings.map((entry) => entry.criterionId));
    const complete = required.size === provided.size && [...required].every((id) => provided.has(id));
    if (!complete) {
      throw new EvaluationError(400, 'Every evaluation criterion must be rated exactly once');
    }

    let submission;
    try {
      submission = await client.query(
        'INSERT INTO evaluation_submissions (user_id, teacher_id, cycle) VALUES ($1, $2, $3) RETURNING submitted_at',
        [userId, teacher.rows[0].id, cycle],
      );
    } catch (error) {
      if (error.code === '23505') {
        throw new EvaluationError(409, 'You have already evaluated this teacher for the current cycle');
      }
      throw error;
    }

    const evaluation = await client.query(
      'INSERT INTO evaluations (teacher_id, cycle, comment) VALUES ($1, $2, $3) RETURNING id, public_id',
      [teacher.rows[0].id, cycle, comment],
    );

    await client.query(
      `INSERT INTO evaluation_ratings (evaluation_id, criterion_id, rating)
       SELECT $1, r.criterion_id, r.rating
       FROM UNNEST($2::bigint[], $3::smallint[]) AS r(criterion_id, rating)`,
      [
        evaluation.rows[0].id,
        ratings.map((entry) => entry.criterionId),
        ratings.map((entry) => entry.rating),
      ],
    );

    await client.query('COMMIT');
    return {
      submitted: true,
      teacherId: teacher.rows[0].public_id,
      evaluationId: evaluation.rows[0].public_id,
      submittedAt: submission.rows[0].submitted_at,
      cycle,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  EvaluationError,
  getCurrentCycle,
  getCriteria,
  getTeachers,
  getAdminTeacherEvaluations,
  createTeacher,
  submitEvaluation,
};
