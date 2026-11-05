const pool = require('../config/db');
const { notifyConcernSubmitter } = require('../services/notificationService');
const { markOverdueConcerns } = require('../services/overdueService');

const VALID_STATUSES = new Set(['Pending', 'Ongoing', 'Resolved']);
const MAX_RESPONSE_LENGTH = 10000;

async function getDashboard(_request, response) {
  try {
    await markOverdueConcerns();
    const [metrics, recent] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending,
                COUNT(*) FILTER (WHERE status = 'Ongoing')::int AS ongoing,
                COUNT(*) FILTER (WHERE status = 'Resolved')::int AS resolved,
                COUNT(*) FILTER (WHERE status = 'Overdue')::int AS overdue
         FROM concerns`,
      ),
      pool.query(
        `SELECT c.id, c.category, c.title, c.status, c.created_at, c.updated_at,
                COALESCE(v.vote_count, 0)::int AS vote_count,
                COALESCE(r.report_count, 0)::int AS report_count
         FROM concerns c
         LEFT JOIN (
           SELECT concern_id, COUNT(*)::int AS vote_count
           FROM concern_votes GROUP BY concern_id
         ) v ON v.concern_id = c.id
         LEFT JOIN (
           SELECT concern_id, COUNT(*)::int AS report_count
           FROM concern_reports GROUP BY concern_id
         ) r ON r.concern_id = c.id
         ORDER BY c.created_at DESC
         LIMIT 10`,
      ),
    ]);
    return response.json({ metrics: metrics.rows[0], recent_concerns: recent.rows });
  } catch (error) {
    console.error('Admin dashboard retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve dashboard data' });
  }
}

async function postConcernResponse(request, response) {
  const concernId = Number(request.params.id);
  const rawResponseText = request.body
    && (request.body.response_text ?? request.body.responseText ?? request.body.response);
  const responseText = typeof rawResponseText === 'string'
    ? rawResponseText.trim()
    : '';
  const status = request.body && request.body.status;
  if (!Number.isSafeInteger(concernId) || concernId <= 0) {
    return response.status(400).json({ error: 'Concern id must be an integer' });
  }
  if (!responseText || responseText.length > MAX_RESPONSE_LENGTH) {
    return response.status(400).json({ error: `Response must be between 1 and ${MAX_RESPONSE_LENGTH} characters` });
  }
  if (!VALID_STATUSES.has(status)) {
    return response.status(400).json({ error: 'Status must be Pending, Ongoing, or Resolved' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const concernResult = await client.query(
      'SELECT id, title, status FROM concerns WHERE id = $1 FOR UPDATE',
      [concernId],
    );
    if (concernResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return response.status(404).json({ error: 'Concern not found' });
    }

    const updatedConcern = await client.query(
      `UPDATE concerns SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, title, status, updated_at`,
      [status, concernId],
    );
    const responseResult = await client.query(
      `INSERT INTO admin_responses (concern_id, admin_id, response_text, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id, concern_id, response_text, status, created_at`,
      [concernId, Number(request.user.id), responseText, status],
    );
    await notifyConcernSubmitter(
      client,
      concernId,
      `An update was posted for your concern "${updatedConcern.rows[0].title}".`,
      'admin_response',
    );
    await client.query('COMMIT');
    return response.status(201).json({
      concern: updatedConcern.rows[0],
      admin_response: responseResult.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Admin concern response failed:', error);
    return response.status(500).json({ error: 'Unable to publish concern response' });
  } finally {
    client.release();
  }
}

function buildReportFilters(query) {
  const values = [];
  const clauses = [];
  if (typeof query.search === 'string' && query.search.trim()) {
    values.push(`%${query.search.trim()}%`);
    clauses.push(`(c.title ILIKE $${values.length} OR c.description ILIKE $${values.length} OR c.category ILIKE $${values.length})`);
  }
  if (typeof query.category === 'string' && query.category.trim()) {
    values.push(query.category.trim());
    clauses.push(`c.category = $${values.length}`);
  }
  if (typeof query.status === 'string' && query.status.trim()) {
    values.push(query.status.trim());
    clauses.push(`c.status = $${values.length}`);
  }
  return { values, where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '' };
}

async function getReports(request, response) {
  try {
    await markOverdueConcerns();
    const { values, where } = buildReportFilters(request.query);
    const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM concerns c ${where}`, values);
    const result = await pool.query(
      `SELECT c.id, c.category, c.title, c.status, c.created_at, c.updated_at,
              COALESCE(m.report_count, 0)::int AS matched_reports,
              COALESCE(v.vote_count, 0)::int AS vote_count
       FROM concerns c
       LEFT JOIN (SELECT concern_id, COUNT(*) AS report_count FROM concern_reports GROUP BY concern_id) m
         ON m.concern_id = c.id
       LEFT JOIN (SELECT concern_id, COUNT(*) AS vote_count FROM concern_votes GROUP BY concern_id) v
         ON v.concern_id = c.id
       ${where}
       ORDER BY c.created_at DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    );
    return response.json({
      reports: result.rows,
      pagination: { page, limit, total: countResult.rows[0].total, pages: Math.ceil(countResult.rows[0].total / limit) },
    });
  } catch (error) {
    console.error('Admin reports retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve reports' });
  }
}

function csvCell(value) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

async function exportReportsCsv(request, response) {
  try {
    await markOverdueConcerns();
    const { values, where } = buildReportFilters(request.query);
    const result = await pool.query(
      `SELECT c.id, c.category, c.title, c.status, c.created_at, c.updated_at,
              COALESCE(m.report_count, 0)::int AS matched_reports,
              COALESCE(v.vote_count, 0)::int AS vote_count
       FROM concerns c
       LEFT JOIN (SELECT concern_id, COUNT(*) AS report_count FROM concern_reports GROUP BY concern_id) m
         ON m.concern_id = c.id
       LEFT JOIN (SELECT concern_id, COUNT(*) AS vote_count FROM concern_votes GROUP BY concern_id) v
         ON v.concern_id = c.id
       ${where}
       ORDER BY c.created_at DESC`,
      values,
    );
    const headers = ['id', 'category', 'title', 'status', 'created_at', 'updated_at', 'matched_reports', 'vote_count'];
    const lines = [headers.join(',')];
    for (const row of result.rows) {
      lines.push(headers.map((header) => csvCell(row[header])).join(','));
    }
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader('Content-Disposition', 'attachment; filename="cafsys-reports.csv"');
    return response.send(`${lines.join('\r\n')}\r\n`);
  } catch (error) {
    console.error('Admin report export failed:', error);
    return response.status(500).json({ error: 'Unable to export reports' });
  }
}

module.exports = { getDashboard, postConcernResponse, getReports, exportReportsCsv };
