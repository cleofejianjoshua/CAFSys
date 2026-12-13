const pool = require('../config/dbConfig');

const TYPES = Object.freeze({
  STATUS_UPDATE: 'status_update',
  ADMIN_RESPONSE: 'admin_response',
  NEW_REPORT: 'new_report',
  CONCERN_CREATED: 'concern_created',
  SYSTEM: 'system',
});

const UPDATE_TYPES = [
  TYPES.STATUS_UPDATE,
  TYPES.ADMIN_RESPONSE,
  TYPES.NEW_REPORT,
  TYPES.CONCERN_CREATED,
];

async function getNotifications({ userId, tab, page, limit }) {
  const values = [userId];
  const conditions = ['user_id = $1'];

  if (tab === 'unread') {
    conditions.push('is_read = FALSE');
  } else if (tab === 'updates') {
    values.push(UPDATE_TYPES);
    conditions.push(`type = ANY($${values.length}::text[])`);
  }
  const whereSql = conditions.join(' AND ');
  const offset = (page - 1) * limit;
  const listValues = [...values, limit, offset];

  const [list, total, unread] = await Promise.all([
    pool.query(
      `SELECT id, concern_id, message, type, is_read, created_at
       FROM notifications
       WHERE ${whereSql}
       ORDER BY created_at DESC, id DESC
       LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
      listValues,
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM notifications WHERE ${whereSql}`, values),
    pool.query(
      `SELECT COUNT(*)::int AS unread
       FROM notifications
       WHERE user_id = $1 AND is_read = FALSE`,
      [userId],
    ),
  ]);

  const totalCount = total.rows[0].total;
  return {
    notifications: list.rows,
    unreadCount: unread.rows[0].unread,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
    },
  };
}

async function markNotificationsRead({ userId, all, ids }) {
  const result = all
    ? await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND is_read = FALSE`,
      [userId],
    )
    : await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = $1 AND id = ANY($2::bigint[]) AND is_read = FALSE`,
      [userId, ids],
    );

  const unread = await pool.query(
    `SELECT COUNT(*)::int AS unread
     FROM notifications
     WHERE user_id = $1 AND is_read = FALSE`,
    [userId],
  );

  return { updated: result.rowCount, unreadCount: unread.rows[0].unread };
}

async function createNotification(
  { userId, concernId = null, message, type = TYPES.SYSTEM },
  db = pool,
) {
  const { rows } = await db.query(
    `INSERT INTO notifications (user_id, concern_id, message, type)
     VALUES ($1, $2, $3, $4)
     RETURNING id, user_id, concern_id, message, type, is_read, created_at`,
    [userId, concernId, message, type],
  );
  return rows[0];
}

async function notifyConcernFollowers({ concernId, type, messagePrefix, messageSuffix }, db = pool) {
  const result = await db.query(
    `INSERT INTO notifications (user_id, concern_id, message, type)
     SELECT f.user_id, c.id, $2::text || c.title || $3::text, $4::text
     FROM concerns c
     JOIN (
       SELECT concern_id, user_id FROM concern_submissions
       UNION
       SELECT concern_id, user_id FROM votes
       UNION
       SELECT cm.concern_id, cs.user_id
       FROM concern_matches cm
       JOIN concern_submissions cs ON cs.concern_id = cm.matched_concern_id
     ) f ON f.concern_id = c.id
     WHERE c.id = $1`,
    [concernId, messagePrefix, messageSuffix, type],
  );
  return { notified: result.rowCount };
}

async function notifyAdminsOfNewReport({ reportId }, db = pool) {
  const result = await db.query(
    `INSERT INTO notifications (user_id, concern_id, message, type)
     SELECT u.id, c.id, 'A new student report was submitted: "' || c.title || '".', $2::text
     FROM users u
     CROSS JOIN concerns c
     WHERE u.role = 'admin' AND c.id = $1 AND c.record_type = 'report'`,
    [reportId, TYPES.NEW_REPORT],
  );
  return { notified: result.rowCount };
}

async function notifyStudentsOfCreatedConcern({ concernId }, db = pool) {
  const result = await db.query(
    `INSERT INTO notifications (user_id, concern_id, message, type)
     SELECT DISTINCT cs.user_id, c.id,
            'A concern was created from your report: "' || c.title || '".',
            $2::text
     FROM concern_matches cm
     JOIN concern_submissions cs ON cs.concern_id = cm.matched_concern_id
     JOIN concerns c ON c.id = cm.concern_id
     WHERE c.id = $1 AND c.record_type = 'concern'`,
    [concernId, TYPES.CONCERN_CREATED],
  );
  return { notified: result.rowCount };
}

function notifyStatusChange({ concernId, newStatus }, db = pool) {
  return notifyConcernFollowers(
    {
      concernId,
      type: TYPES.STATUS_UPDATE,
      messagePrefix: 'The status of "',
      messageSuffix: `" was updated to ${newStatus}.`,
    },
    db,
  );
}

function notifyAdminResponse({ concernId }, db = pool) {
  return notifyConcernFollowers(
    {
      concernId,
      type: TYPES.ADMIN_RESPONSE,
      messagePrefix: 'The CCS department posted an official response to "',
      messageSuffix: '".',
    },
    db,
  );
}

module.exports = {
  TYPES,
  UPDATE_TYPES,
  getNotifications,
  markNotificationsRead,
  createNotification,
  notifyAdminsOfNewReport,
  notifyStudentsOfCreatedConcern,
  notifyStatusChange,
  notifyAdminResponse,
};
