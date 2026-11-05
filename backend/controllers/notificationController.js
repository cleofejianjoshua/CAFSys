const pool = require('../config/db');
const { listNotifications } = require('../services/notificationService');

async function getNotifications(request, response) {
  try {
    const unreadOnly = request.query.unread === 'true';
    const notifications = await listNotifications(Number(request.user.id), unreadOnly);
    return response.json({ notifications });
  } catch (error) {
    console.error('Notification retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve notifications' });
  }
}

async function markNotificationsRead(request, response) {
  const notificationId = request.body && (request.body.id ?? request.body.notification_id);
  const ids = Array.isArray(request.body && request.body.ids) ? request.body.ids : null;
  if (notificationId !== undefined && !Number.isSafeInteger(Number(notificationId))) {
    return response.status(400).json({ error: 'Notification id must be an integer' });
  }
  if (ids && ids.some((id) => !Number.isSafeInteger(Number(id)))) {
    return response.status(400).json({ error: 'Notification ids must be integers' });
  }

  try {
    let result;
    if (notificationId !== undefined) {
      result = await pool.query(
        `UPDATE notifications SET is_read = TRUE
         WHERE id = $1 AND user_id = $2
         RETURNING id`,
        [Number(notificationId), Number(request.user.id)],
      );
    } else if (ids) {
      result = await pool.query(
        `UPDATE notifications SET is_read = TRUE
         WHERE id = ANY($1::bigint[]) AND user_id = $2
         RETURNING id`,
        [ids.map(Number), Number(request.user.id)],
      );
    } else {
      result = await pool.query(
        `UPDATE notifications SET is_read = TRUE
         WHERE user_id = $1 AND is_read = FALSE
         RETURNING id`,
        [Number(request.user.id)],
      );
    }
    return response.json({ updated: result.rowCount });
  } catch (error) {
    console.error('Notification update failed:', error);
    return response.status(500).json({ error: 'Unable to mark notifications as read' });
  }
}

module.exports = { getNotifications, markNotificationsRead };
