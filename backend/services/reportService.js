const pool = require('../config/dbConfig');
const path = require('path');
const { uploadDirectory } = require('../middleware/concernUpload');
const { removeUploadedFiles } = require('./attachmentStorageService');
const { MATCHED_COUNT_COLUMN, reportMatchesJoinSql } = require('./reportMatchesService');

function getReportTimeZone() {
  return (process.env.REPORTS_TIMEZONE || 'Asia/Manila').trim();
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

const SORT_EXPRESSIONS = Object.freeze({
  created_at: 'c.created_at',
  category: 'c.category',
  status: 'c.status',
  title: 'c.title',
  total_votes: 'COALESCE(v.total_votes, 0)',
  matched_reports: MATCHED_COUNT_COLUMN,
});

function buildReportFilters({ search, category, status, dateFrom, dateTo }, values = []) {
  const conditions = ["c.record_type = 'report'"];

  if (search) {
    values.push(`%${escapeLike(search)}%`);
    const index = values.length;
    conditions.push(`(c.title ILIKE $${index} ESCAPE '\\' OR c.description ILIKE $${index} ESCAPE '\\')`);
  }
  if (category !== undefined) {
    values.push(category);
    conditions.push(`c.category = $${values.length}`);
  }
  if (status !== undefined) {
    values.push(status);
    conditions.push(`c.status = $${values.length}`);
  }
  if (dateFrom !== undefined) {
    values.push(getReportTimeZone(), dateFrom);
    conditions.push(`(c.created_at AT TIME ZONE $${values.length - 1})::date >= $${values.length}::date`);
  }
  if (dateTo !== undefined) {
    values.push(getReportTimeZone(), dateTo);
    conditions.push(`(c.created_at AT TIME ZONE $${values.length - 1})::date <= $${values.length}::date`);
  }

  return {
    whereSql: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    values,
  };
}

const VOTES_JOIN = `LEFT JOIN LATERAL (
         SELECT COUNT(*) AS total_votes,
                COUNT(*) FILTER (WHERE vote_type = 'upvote') AS upvotes,
                COUNT(*) FILTER (WHERE vote_type = 'downvote') AS downvotes
         FROM votes WHERE concern_id = c.id
       ) v ON TRUE`;

async function getReports(filters) {
  const { sortBy, sortOrder, page, limit } = filters;
  const { whereSql, values } = buildReportFilters(filters);

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM concerns c ${whereSql}`,
    values,
  );
  const total = countResult.rows[0].total;

  const offset = (page - 1) * limit;
  const queryValues = [...values, limit, offset];
  const result = await pool.query(
    `SELECT c.id, c.public_id, c.category, c.title, c.description, c.status, c.created_at,
            COALESCE(v.total_votes, 0)::int AS total_votes,
            COALESCE(v.upvotes, 0)::int AS upvotes,
            COALESCE(v.downvotes, 0)::int AS downvotes,
            ${MATCHED_COUNT_COLUMN}::int AS matched_reports,
            m.matching_report_ids, m.matching_concern_ids,
            a.attachments,
            c.description AS submission_description,
            json_build_object('upvotes', COALESCE(v.upvotes, 0)::int, 'downvotes', COALESCE(v.downvotes, 0)::int, 'total', COALESCE(v.total_votes, 0)::int) AS vote_breakdown
     FROM concerns c
     ${VOTES_JOIN}
     ${reportMatchesJoinSql('c')}
     LEFT JOIN LATERAL (
       SELECT COALESCE(
         json_agg(json_build_object(
           'id', ca.id,
           'original_name', ca.original_name,
           'mime_type', ca.mime_type,
           'size_bytes', ca.size_bytes
         ) ORDER BY ca.id),
         '[]'::json
       ) AS attachments
       FROM concern_attachments ca
       WHERE ca.concern_id = c.id
     ) a ON TRUE
     ${whereSql}
     ORDER BY ${SORT_EXPRESSIONS[sortBy]} ${sortOrder.toUpperCase()}, c.id DESC
     LIMIT $${queryValues.length - 1} OFFSET $${queryValues.length}`,
    queryValues,
  );

  return {
    reports: result.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function getReportById(reportId) {
  const result = await pool.query(
    `SELECT c.id, c.public_id, c.category, c.title, c.description, c.status, c.created_at,
            COALESCE(v.total_votes, 0)::int AS total_votes,
            COALESCE(v.upvotes, 0)::int AS upvotes,
            COALESCE(v.downvotes, 0)::int AS downvotes,
            ${MATCHED_COUNT_COLUMN}::int AS matched_reports,
            m.matching_report_ids, m.matching_concern_ids,
            a.attachments,
            c.description AS submission_description,
            json_build_object('upvotes', COALESCE(v.upvotes, 0)::int, 'downvotes', COALESCE(v.downvotes, 0)::int, 'total', COALESCE(v.total_votes, 0)::int) AS vote_breakdown
     FROM concerns c
     ${VOTES_JOIN}
     ${reportMatchesJoinSql('c')}
     LEFT JOIN LATERAL (
       SELECT COALESCE(
         json_agg(json_build_object(
           'id', ca.id,
           'original_name', ca.original_name,
           'mime_type', ca.mime_type,
           'size_bytes', ca.size_bytes
         ) ORDER BY ca.id),
         '[]'::json
       ) AS attachments
       FROM concern_attachments ca
       WHERE ca.concern_id = c.id
     ) a ON TRUE
     WHERE c.record_type = 'report'
       AND (c.public_id = $1 OR c.id::text = $1)
     LIMIT 1`,
    [String(reportId)],
  );
  return result.rowCount ? result.rows[0] : null;
}

async function deleteReport(reportId) {
  const client = await pool.connect();
  let report;
  let attachments = [];
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `SELECT id, public_id FROM concerns
       WHERE record_type = 'report'
         AND (public_id = $1 OR id::text = $1)
       FOR UPDATE`,
      [String(reportId)],
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return null;
    }

    report = result.rows[0];
    const attachmentResult = await client.query(
      'SELECT stored_name FROM concern_attachments WHERE concern_id = $1',
      [report.id],
    );
    attachments = attachmentResult.rows.map(({ stored_name }) => ({
      storagePath: stored_name,
      ...(!stored_name.startsWith('attachments/')
        ? { path: path.join(uploadDirectory, path.basename(stored_name)) }
        : {}),
    }));

    await client.query(
      "DELETE FROM concerns WHERE id = $1 AND record_type = 'report'",
      [report.id],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  await removeUploadedFiles(attachments);
  return report;
}

async function getReportBatch(filters, afterId, batchSize) {
  const { whereSql, values } = buildReportFilters(filters);
  let keysetSql = '';
  if (afterId !== null && afterId !== undefined) {
    values.push(afterId);
    keysetSql = `${whereSql ? 'AND' : 'WHERE'} c.id < $${values.length}::bigint`;
  }
  values.push(getReportTimeZone(), batchSize);

  const result = await pool.query(
    `SELECT c.id, c.public_id, c.category, c.title, c.description, c.status,
            TO_CHAR(c.created_at AT TIME ZONE $${values.length - 1}, 'YYYY-MM-DD HH24:MI') AS submitted_at,
            COALESCE(v.total_votes, 0)::int AS total_votes,
            COALESCE(v.upvotes, 0)::int AS upvotes,
            COALESCE(v.downvotes, 0)::int AS downvotes,
            ${MATCHED_COUNT_COLUMN}::int AS matched_reports,
            m.matching_report_ids, m.matching_concern_ids,
            c.description AS submission_description,
            json_build_object('upvotes', COALESCE(v.upvotes, 0)::int, 'downvotes', COALESCE(v.downvotes, 0)::int, 'total', COALESCE(v.total_votes, 0)::int) AS vote_breakdown
     FROM concerns c
     ${VOTES_JOIN}
     ${reportMatchesJoinSql('c')}
     ${whereSql}
     ${keysetSql}
     ORDER BY c.id DESC
     LIMIT $${values.length}`,
    values,
  );
  return result.rows;
}

module.exports = { getReports, getReportById, deleteReport, getReportBatch, buildReportFilters, getReportTimeZone };
