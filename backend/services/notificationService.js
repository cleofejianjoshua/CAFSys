const pool = require('../config/db');

const TYPES = Object.freeze({
  STATUS_UPDATE: 'status_update',
  ADMIN_RESPONSE: 'admin_response',
  SYSTEM: 'system',
});

async function createNotification(
  { userId, concernId = null, message, type = TYPES.SYSTEM },
  db = pool
) {
  const { rows } = await db.query(
    `INSERT INTO notifications (user_id, concern_id, message, type)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, concernId, message, type]
  );
  return rows[0];
}

async function createBulkNotifications(
  { userIds, concernId = null, message, type = TYPES.SYSTEM },
  db = pool
) {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return [];
  const { rows } = await db.query(
    `INSERT INTO notifications (user_id, concern_id, message, type)
     SELECT uid, $2, $3, $4 FROM UNNEST($1::int[]) AS uid
     RETURNING *`,
    [unique, concernId, message, type]
  );
  return rows;
}

function notifyStatusChange({ userIds, concernId, concernTitle, newStatus }, db = pool) {
  return createBulkNotifications(
    {
      userIds,
      concernId,
      type: TYPES.STATUS_UPDATE,
      message: `The status of "${concernTitle}" was updated to ${newStatus}.`,
    },
    db
  );
}

function notifyAdminResponse({ userIds, concernId, concernTitle }, db = pool) {
  return createBulkNotifications(
    {
      userIds,
      concernId,
      type: TYPES.ADMIN_RESPONSE,
      message: `The CCS department posted an official response to "${concernTitle}".`,
    },
    db
  );
}

module.exports = {
  TYPES,
  createNotification,
  createBulkNotifications,
  notifyStatusChange,
  notifyAdminResponse,
};
