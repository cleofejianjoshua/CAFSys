const path = require('path');
const pool = require('../config/dbConfig');
const {
  storeUploadedFiles,
  cleanupTemporaryFiles,
  removeUploadedFiles,
} = require('./attachmentStorageService');
const { MATCHED_COUNT_COLUMN, matchedReportsJoinSql } = require('./reportMatchesService');
const { notifyAdminsOfNewReport } = require('./notificationService');
const { refreshKeywordMatches } = require('./keywordMatchingService');

function buildConcernFilters({ search, category, status }) {
  const conditions = ["c.record_type = 'concern'"];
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

async function getConcerns({ search, category, status, sortBy, sortOrder, page, limit }, userId) {
  const { whereSql, values } = buildConcernFilters({ search, category, status });
  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM concerns c ${whereSql}`,
    values,
  );
  const total = countResult.rows[0].total;
  const offset = (page - 1) * limit;
  const sortExpression = sortBy === 'total_votes' ? 'COALESCE(v.vote_score, 0)' : 'c.created_at';
  const userIdParameter = values.length + 1;
  const queryValues = [...values, userId, limit, offset];

  const result = await pool.query(
    `SELECT c.id, c.public_id, c.category, c.title, c.description, c.status, c.created_at,
            COALESCE(v.upvotes, 0)::int AS upvotes,
            COALESCE(v.downvotes, 0)::int AS downvotes,
            COALESCE(v.vote_score, 0)::int AS total_votes,
            uv.vote_type AS current_user_vote,
            ${MATCHED_COUNT_COLUMN}::int AS report_count
     FROM concerns c
     LEFT JOIN (
       SELECT concern_id,
              COUNT(*) FILTER (WHERE vote_type = 'upvote') AS upvotes,
              COUNT(*) FILTER (WHERE vote_type = 'downvote') AS downvotes,
              COUNT(*) FILTER (WHERE vote_type = 'upvote')
                - COUNT(*) FILTER (WHERE vote_type = 'downvote') AS vote_score
       FROM votes
       GROUP BY concern_id
     ) v ON v.concern_id = c.id
     LEFT JOIN votes uv ON uv.concern_id = c.id AND uv.user_id = $${userIdParameter}
     ${matchedReportsJoinSql('c')}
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

async function getConcernDetail(concernId, userId) {
  const concernResult = await pool.query(
    `SELECT c.id, c.public_id, c.category, c.title, c.description, c.status, c.created_at, c.updated_at,
            COALESCE(v.upvotes, 0)::int AS upvotes,
            COALESCE(v.downvotes, 0)::int AS downvotes,
            COALESCE(v.total_votes, 0)::int AS total_votes,
            uv.vote_type AS current_user_vote,
            ${MATCHED_COUNT_COLUMN}::int AS report_count
     FROM concerns c
     LEFT JOIN LATERAL (
       SELECT COUNT(*) FILTER (WHERE vote_type = 'upvote') AS upvotes,
              COUNT(*) FILTER (WHERE vote_type = 'downvote') AS downvotes,
              COUNT(*) AS total_votes
       FROM votes WHERE concern_id = c.id
     ) v ON TRUE
     LEFT JOIN votes uv ON uv.concern_id = c.id AND uv.user_id = $2
     ${matchedReportsJoinSql('c')}
     WHERE (c.public_id = $1 OR c.id::text = $1) AND c.record_type = 'concern'`, [concernId, userId],
  );
  if (concernResult.rowCount === 0) return null;
  const concern = concernResult.rows[0];
  const [attachments, responses] = await Promise.all([
    pool.query(`SELECT id, original_name, mime_type, size_bytes, created_at FROM concern_attachments WHERE concern_id = $1 ORDER BY id`, [concern.id]),
    pool.query(
      `SELECT r.id, r.response_text, r.previous_status, r.new_status, r.created_at,
              COALESCE(a.attachments, '[]'::json) AS attachments
       FROM admin_responses r
       LEFT JOIN LATERAL (
         SELECT json_agg(json_build_object(
           'id', ra.id,
           'original_name', ra.original_name,
           'mime_type', ra.mime_type,
           'size_bytes', ra.size_bytes
         ) ORDER BY ra.id) AS attachments
         FROM admin_response_attachments ra
         WHERE ra.response_id = r.id
       ) a ON TRUE
       WHERE r.concern_id = $1
       ORDER BY r.created_at DESC, r.id DESC`,
      [concern.id],
    ),
  ]);
  return {
    concern: {
      ...concern,
      vote_totals: { upvotes: concern.upvotes, downvotes: concern.downvotes, total: concern.total_votes },
      current_user_vote: concern.current_user_vote || null,
    },
    attachments: attachments.rows,
    responses: responses.rows,
  };
}

async function getConcernAttachment(concernId, attachmentId, recordTypes = ['concern']) {
  const result = await pool.query(
    `SELECT a.id, a.original_name, a.stored_name, a.mime_type, a.size_bytes
     FROM concern_attachments a
     JOIN concerns c ON c.id = a.concern_id
     WHERE a.id = $2
       AND (c.public_id = $1 OR c.id::text = $1)
       AND c.record_type = ANY($3::text[])`,
    [concernId, attachmentId, recordTypes],
  );

  return result.rowCount === 0 ? null : result.rows[0];
}

async function getAdminResponseAttachment(concernId, responseId, attachmentId) {
  const result = await pool.query(
    `SELECT a.id, a.original_name, a.stored_name, a.mime_type, a.size_bytes
     FROM admin_response_attachments a
     JOIN admin_responses r ON r.id = a.response_id
     JOIN concerns c ON c.id = r.concern_id
     WHERE a.id = $3
       AND r.id = $2
       AND (c.public_id = $1 OR c.id::text = $1)
       AND c.record_type = 'concern'`,
    [concernId, responseId, attachmentId],
  );
  return result.rowCount === 0 ? null : result.rows[0];
}

async function createReportSubmission({ category, title, description, userId, files }) {
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await storeUploadedFiles(files);
    await cleanupTemporaryFiles(files);
    await client.query('BEGIN');
    transactionStarted = true;
    const concernResult = await client.query(
      `INSERT INTO concerns (category, title, description, record_type)
       VALUES ($1, $2, $3, 'report')
       RETURNING id, public_id, category, title, description, status, created_at`,
      [category, title, description],
    );
    const concern = concernResult.rows[0];

    await refreshKeywordMatches(concern.id, client);

    await client.query(
      'INSERT INTO concern_submissions (concern_id, user_id) VALUES ($1, $2)',
      [concern.id, userId],
    );

    for (const file of files) {
      await client.query(
        `INSERT INTO concern_attachments (concern_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)`,
        [concern.id, path.basename(file.originalname), file.storagePath, file.mimetype, file.size],
      );
    }

    await notifyAdminsOfNewReport({ reportId: concern.id }, client);

    await client.query('COMMIT');
    transactionStarted = false;
    return {
      concern,
      attachments: files.map((file) => ({
        name: path.basename(file.originalname),
        mime_type: file.mimetype,
        size_bytes: file.size,
      })),
    };
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK');
    await removeUploadedFiles(files);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  createReportSubmission,
  getConcerns,
  getConcernDetail,
  getConcernAttachment,
  getAdminResponseAttachment,
  removeUploadedFiles,
};
