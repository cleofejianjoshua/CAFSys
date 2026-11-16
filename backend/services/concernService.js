const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/db');
const { uploadDirectory } = require('../middleware/concernUpload');
const { findMatches } = require('../utils/keywordMatcher');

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

async function getConcernDetailsById(concernId) {
  const concernResult = await pool.query(
    `SELECT id, category, title, description, status, created_at, updated_at
     FROM concerns
     WHERE id = $1`,
    [concernId],
  );
  if (concernResult.rowCount === 0) return null;

  const [attachmentsResult, historyResult, matchesResult, voteCountsResult] = await Promise.all([
    pool.query(
      `SELECT id, original_name AS name, mime_type, size_bytes, created_at
       FROM concern_attachments
       WHERE concern_id = $1
       ORDER BY created_at ASC, id ASC`,
      [concernId],
    ),
    pool.query(
      `SELECT id, status, response_text, created_at
       FROM concern_updates
       WHERE concern_id = $1
       ORDER BY created_at ASC, id ASC`,
      [concernId],
    ),
    pool.query(
      `SELECT COUNT(DISTINCT CASE
                WHEN primary_concern_id = $1 THEN matched_concern_id
                ELSE primary_concern_id
              END)::int AS match_count
       FROM matched_concerns
       WHERE primary_concern_id = $1 OR matched_concern_id = $1`,
      [concernId],
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE vote_type = 'upvote')::int AS upvotes,
         COUNT(*) FILTER (WHERE vote_type = 'downvote')::int AS downvotes
       FROM votes
       WHERE concern_id = $1`,
      [concernId],
    ),
  ]);

  const concern = concernResult.rows[0];
  return {
    ...concern,
    status_stepper: {
      steps: ['Pending', 'Ongoing', 'Resolved'],
      current_status: concern.status,
      is_overdue: concern.status === 'Overdue',
    },
    attachments: attachmentsResult.rows,
    admin_history: historyResult.rows,
    match_count: matchesResult.rows[0].match_count,
    votes: voteCountsResult.rows[0],
  };
}

async function saveConcernVote({ concernId, userId, voteType }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const concernExists = await client.query('SELECT 1 FROM concerns WHERE id = $1', [concernId]);
    if (concernExists.rowCount === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    await client.query(
      `INSERT INTO votes (user_id, concern_id, vote_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, concern_id)
       DO UPDATE SET vote_type = EXCLUDED.vote_type, updated_at = NOW()`,
      [userId, concernId, voteType],
    );
    const countsResult = await client.query(
      `SELECT
         COUNT(*) FILTER (WHERE vote_type = 'upvote')::int AS upvotes,
         COUNT(*) FILTER (WHERE vote_type = 'downvote')::int AS downvotes
       FROM votes
       WHERE concern_id = $1`,
      [concernId],
    );
    await client.query('COMMIT');
    return { concern_id: concernId, vote_type: voteType, votes: countsResult.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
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

    const activeConcernsResult = await client.query(
      `SELECT id, title, description
       FROM concerns
       WHERE id <> $1 AND status <> 'Resolved'`,
      [concern.id],
    );
    const matches = findMatches(concern, activeConcernsResult.rows);
    for (const match of matches) {
      await client.query(
        `INSERT INTO matched_concerns (primary_concern_id, matched_concern_id, similarity_score)
         VALUES ($1, $2, $3)
         ON CONFLICT (primary_concern_id, matched_concern_id)
         DO UPDATE SET similarity_score = EXCLUDED.similarity_score`,
        [concern.id, match.concernId, match.similarityScore],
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

module.exports = {
  createConcernSubmission,
  getConcernDetailsById,
  getConcerns,
  removeUploadedFiles,
  saveConcernVote,
};
