const pool = require('../config/dbConfig');
const { refreshKeywordMatches } = require('./keywordMatchingService');
const { notifyStudentsOfCreatedConcern } = require('./notificationService');

class ReportPromotionError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ReportPromotionError';
    this.status = status;
  }
}

async function createConcernFromReports({ reportIds, category, title, description }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const reports = await client.query(
      `SELECT id, public_id, category, title, description
       FROM concerns
       WHERE record_type = 'report'
         AND (public_id = ANY($1::text[]) OR id::text = ANY($1::text[]))
       FOR UPDATE`,
        [reportIds],
    );
    if (reports.rowCount !== reportIds.length) {
      throw new ReportPromotionError(404, 'One or more reports were not found or were already promoted');
    }

    const source = reports.rows[0];
    const concernResult = await client.query(
      `INSERT INTO concerns (category, title, description, record_type)
       VALUES ($1, $2, $3, 'concern')
       RETURNING id, public_id, category, title, description, status, created_at`,
      [category || source.category, title || source.title, description || source.description],
    );
    const concern = concernResult.rows[0];

    await refreshKeywordMatches(concern.id, client);

    for (const reportId of reportIds) {
      await client.query(
        `INSERT INTO concern_matches (concern_id, matched_concern_id)
         VALUES ($1, $2)`,
        [concern.id, reportId],
      );
    }

    await notifyStudentsOfCreatedConcern({ concernId: concern.id }, client);

    await client.query('COMMIT');
    return { concern, reports: reports.rows };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { ReportPromotionError, createConcernFromReports };
