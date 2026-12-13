const assert = require('node:assert/strict');
const test = require('node:test');

const pool = require('../config/dbConfig');
const { getAdminTeacherEvaluations } = require('../services/evaluationService');

test('admin teacher evaluations return cycle-scoped averages for active criteria', async () => {
  const originalQuery = pool.query;
  const originalCycle = process.env.EVALUATION_CYCLE;
  process.env.EVALUATION_CYCLE = 'SY 2026-2027';

  const teachers = [
    {
      teacher_id: 'T-1',
      teacher_name: 'Teacher One',
      responses: 2,
      date_submitted: '2026-09-01T00:00:00.000Z',
      latest_submission: '2026-09-02T00:00:00.000Z',
      avg_rating: 4.5,
      criteria_averages: [
        { criterion_id: 1, label: 'Lesson Clarity', average_score: 4.25 },
        { criterion_id: 2, label: 'Class Management', average_score: null },
      ],
    },
    {
      teacher_id: 'T-2',
      teacher_name: 'Teacher Two',
      responses: 1,
      date_submitted: '2026-09-03T00:00:00.000Z',
      latest_submission: '2026-09-03T00:00:00.000Z',
      avg_rating: 2.5,
      criteria_averages: [
        { criterion_id: 1, label: 'Lesson Clarity', average_score: 2.5 },
        { criterion_id: 2, label: 'Class Management', average_score: null },
      ],
    },
  ];
  let listQuery;

  pool.query = async (query, values) => {
    if (query.includes('COUNT(DISTINCT e.id)::int AS responses')) {
      listQuery = { query, values };
      return { rows: teachers };
    }
    if (query.includes('SELECT COUNT(*)::int AS total FROM teachers')) {
      return { rows: [{ total: teachers.length }] };
    }
    if (query.includes('AS total_students')) {
      return { rows: [{ total_students: 3 }] };
    }
    if (query.includes('SELECT DISTINCT department')) {
      return { rows: [{ department: 'Science' }] };
    }
    throw new Error(`Unexpected query: ${query}`);
  };

  try {
    const result = await getAdminTeacherEvaluations({ page: 1, limit: 10 });

    assert.equal(result.cycle, 'SY 2026-2027');
    assert.equal(listQuery.values[0], 'SY 2026-2027');
    assert.match(listQuery.query, /ce\.teacher_id\s*=\s*t\.id\s+AND\s+ce\.cycle\s*=\s*\$1/);
    assert.match(listQuery.query, /r\.evaluation_id\s*=\s*ce\.id\s+AND\s+r\.criterion_id\s*=\s*c\.id/);
    assert.match(listQuery.query, /WHERE c\.is_active = TRUE/);
    assert.match(listQuery.query, /ROUND\(AVG\(r\.rating\)::numeric, 2\)::float AS average_score/);

    assert.deepEqual(result.teachers[0], {
      teacher_id: 'T-1',
      teacher_name: 'Teacher One',
      responses: 2,
      date_submitted: '2026-09-01T00:00:00.000Z',
      latest_submission: '2026-09-02T00:00:00.000Z',
      avg_rating: 4.5,
      criteria_averages: [
        { criterion_id: 1, label: 'Lesson Clarity', average_score: 4.25 },
        { criterion_id: 2, label: 'Class Management', average_score: null },
      ],
    });
    assert.deepEqual(result.teachers[1].criteria_averages, [
      { criterion_id: 1, label: 'Lesson Clarity', average_score: 2.5 },
      { criterion_id: 2, label: 'Class Management', average_score: null },
    ]);
  } finally {
    pool.query = originalQuery;
    if (originalCycle === undefined) {
      delete process.env.EVALUATION_CYCLE;
    } else {
      process.env.EVALUATION_CYCLE = originalCycle;
    }
  }
});
