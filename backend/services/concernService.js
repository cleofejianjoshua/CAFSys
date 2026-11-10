const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/db');
const { uploadDirectory } = require('../middleware/concernUpload');

function buildConcernFilters({ search, category, status }) {
  const conditions = [];
  const values = [];

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(c.title ILIKE $${values.length} OR c.description ILIKE $${values.length})`);
  }
  if (category !== undefined) {
    values.push(category);
    conditions.push(`c.category = $${values.length}`);
  }
  if (status !== undefined) {
    values.push(status);
    conditions.push(`c.status = $${values.length}`);
  }

  return {
    whereSql: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    values,
  };
}

async function getConcerns({ search, category, status, sortBy, sortOrder, page, limit }) {
  const { whereSql, values } = buildConcernFilters({ search, category, status });
  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM concerns c ${whereSql}`,
    values,
  );
  const total = countResult.rows[0].total;
  const offset = (page - 1) * limit;
  const sortExpression = sortBy === 'total_votes' ? 'COALESCE(v.total_votes, 0)' : 'c.created_at';
  const queryValues = [...values, limit, offset];

  const result = await pool.query(
    `SELECT c.id, c.category, c.title, c.description, c.status, c.created_at,
            COALESCE(v.total_votes, 0)::int AS total_votes
     FROM concerns c
     LEFT JOIN (
       SELECT concern_id, COUNT(*) AS total_votes
       FROM votes
       GROUP BY concern_id
     ) v ON v.concern_id = c.id
     ${whereSql}
     ORDER BY ${sortExpression} ${sortOrder.toUpperCase()}, c.id DESC
     LIMIT $${queryValues.length - 1} OFFSET $${queryValues.length}`,
    queryValues,
  );

  return {
    concerns: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function removeUploadedFiles(files = []) {
  await Promise.all(files.map((file) => fs.rm(
    path.join(uploadDirectory, path.basename(file.filename)),
    { force: true },
  )));
}

async function createConcernSubmission({ category, title, description, userId, files }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const concernResult = await client.query(
      `INSERT INTO concerns (category, title, description)
       VALUES ($1, $2, $3)
       RETURNING id, category, title, description, status, created_at`,
      [category, title, description],
    );
    const concern = concernResult.rows[0];

    await client.query(
      'INSERT INTO concern_submissions (concern_id, user_id) VALUES ($1, $2)',
      [concern.id, userId],
    );

    for (const file of files) {
      await client.query(
        `INSERT INTO concern_attachments (concern_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)`,
        [concern.id, path.basename(file.originalname), file.filename, file.mimetype, file.size],
      );
    }

    await client.query('COMMIT');
    return {
      concern,
      attachments: files.map((file) => ({
        name: path.basename(file.originalname),
        mime_type: file.mimetype,
        size_bytes: file.size,
      })),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    await removeUploadedFiles(files);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { createConcernSubmission, getConcerns, removeUploadedFiles };
