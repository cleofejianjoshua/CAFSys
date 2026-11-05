const pool = require('../config/db');

async function createNotification(client, userId, message, type) {
  const result = await client.query(
    `INSERT INTO notifications (user_id, message, type)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, message, type, is_read, created_at`,
    [userId, message, type],
  );
  return result.rows[0];
}

async function notifyConcernSubmitter(client, concernId, message, type) {
  await client.query(
    `INSERT INTO notifications (user_id, message, type)
     SELECT user_id, $2, $3
     FROM concern_submissions
     WHERE concern_id = $1`,
    [concernId, message, type],
  );
}

async function listNotifications(userId, unreadOnly) {
  const result = await pool.query(
    `SELECT id, message, type, is_read, created_at
     FROM notifications
     WHERE user_id = $1
       AND ($2 = FALSE OR is_read = FALSE)
     ORDER BY created_at DESC`,
    [userId, unreadOnly],
  );
  return result.rows;
}

module.exports = { createNotification, notifyConcernSubmitter, listNotifications };
