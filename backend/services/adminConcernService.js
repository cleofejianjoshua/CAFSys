const pool = require('../config/dbConfig');
const { notifyStatusChange, notifyAdminResponse } = require('./notificationService');
const { MATCHED_COUNT_COLUMN, matchedReportsJoinSql } = require('./reportMatchesService');
const path = require('path');
const { removeUploadedFiles } = require('./concernService');
const { storeUploadedFiles, cleanupTemporaryFiles } = require('./attachmentStorageService');

class ConcernResponseError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ConcernResponseError';
    this.status = status;
  }
}

const STATUS_TRANSITIONS = Object.freeze({
  Pending: ['Ongoing'],
  Ongoing: ['Resolved'],
  Overdue: ['Ongoing', 'Resolved'],
  Resolved: [],
});

function allowedStatusesFor(status) {
  return STATUS_TRANSITIONS[status] || [];
}

async function getResponseHistory(concernId, db = pool) {
  const result = await db.query(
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
    [concernId],
  );
  return result.rows;
}

async function getAdminConcern(concernId) {
  const concernResult = await pool.query(
    `SELECT c.id, c.public_id, c.category, c.title, c.description, c.status, c.created_at, c.updated_at,
            (SELECT COUNT(*) FROM votes v WHERE v.concern_id = c.id)::int AS total_votes,
            ${MATCHED_COUNT_COLUMN}::int AS report_count
     FROM concerns c
     ${matchedReportsJoinSql('c')}
     WHERE (c.public_id = $1 OR c.id::text = $1) AND c.record_type = 'concern'`,
    [concernId],
  );
  if (concernResult.rowCount === 0) return null;
  const concern = concernResult.rows[0];

  const [attachments, responses] = await Promise.all([
    pool.query(
      `SELECT id, original_name, mime_type, size_bytes
       FROM concern_attachments
       WHERE concern_id = $1
       ORDER BY id`,
      [concern.id],
    ),
    getResponseHistory(concern.id),
  ]);

  return {
    concern,
    attachments: attachments.rows,
    allowedStatuses: allowedStatusesFor(concern.status),
    responses,
  };
}

async function postResponse({ concernId, adminId, responseText, files = [] }) {
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await storeUploadedFiles(files);
    await cleanupTemporaryFiles(files);
    await client.query('BEGIN');
    transactionStarted = true;

    const current = await client.query(
      "SELECT id, public_id, status FROM concerns WHERE (public_id = $1 OR id::text = $1) AND record_type = 'concern' FOR UPDATE",
      [concernId],
    );
    if (current.rowCount === 0) {
      throw new ConcernResponseError(404, 'Concern not found');
    }

    const currentStatus = current.rows[0].status;

    const inserted = await client.query(
      `INSERT INTO admin_responses (concern_id, admin_id, response_text, previous_status, new_status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, response_text, previous_status, new_status, created_at`,
      [current.rows[0].id, adminId, responseText, currentStatus, currentStatus],
    );

    const attachments = [];
    for (const file of files) {
      const attachment = await client.query(
        `INSERT INTO admin_response_attachments
           (response_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, original_name, mime_type, size_bytes`,
        [
          inserted.rows[0].id,
          path.basename(file.originalname),
          file.storagePath,
          file.mimetype,
          file.size,
        ],
      );
      attachments.push(attachment.rows[0]);
    }

    await notifyAdminResponse({ concernId: current.rows[0].id }, client);

    await client.query('COMMIT');
    transactionStarted = false;
    return {
      concern: { id: current.rows[0].public_id, status: currentStatus },
      response: {
        ...inserted.rows[0],
        attachments,
      },
    };
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK');
    await removeUploadedFiles(files);
    throw error;
  } finally {
    client.release();
  }
}

async function updateStatus({ concernId, adminId, status, responseText }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const current = await client.query(
      "SELECT id, public_id, status FROM concerns WHERE (public_id = $1 OR id::text = $1) AND record_type = 'concern' FOR UPDATE",
      [concernId],
    );
    if (current.rowCount === 0) {
      throw new ConcernResponseError(404, 'Concern not found');
    }

    const previousStatus = current.rows[0].status;
    if (status === previousStatus) {
      throw new ConcernResponseError(409, `Concern is already ${status}`);
    }
    if (!allowedStatusesFor(previousStatus).includes(status)) {
      throw new ConcernResponseError(
        409,
        `A concern that is ${previousStatus} cannot be changed to ${status}`,
      );
    }

    const updated = await client.query(
      `UPDATE concerns
       SET status = $2, updated_at = NOW()
       WHERE id = $1
       RETURNING id, public_id, status, updated_at`,
      [current.rows[0].id, status],
    );

    let insertedResponse = null;
    if (Number.isSafeInteger(adminId) && adminId > 0) {
      const entryText = responseText || `Status changed from ${previousStatus} to ${status}`;
      const inserted = await client.query(
        `INSERT INTO admin_responses (concern_id, admin_id, response_text, previous_status, new_status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, response_text, previous_status, new_status, created_at`,
        [current.rows[0].id, adminId, entryText, previousStatus, status],
      );
      insertedResponse = inserted.rows[0];
    }

    await notifyStatusChange({ concernId: current.rows[0].id, newStatus: status }, client);
    await client.query('COMMIT');
    return {
      concern: { ...updated.rows[0], id: updated.rows[0].public_id },
      ...(insertedResponse ? { response: insertedResponse } : {}),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  ConcernResponseError,
  STATUS_TRANSITIONS,
  allowedStatusesFor,
  getResponseHistory,
  getAdminConcern,
  postResponse,
  updateStatus,
};
