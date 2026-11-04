// controllers/notificationController.js
const pool = require('../config/db');

const UPDATE_TYPES = ['status_update', 'admin_response'];

/**
 * GET /api/notifications?tab=all|unread|updates&page=1&limit=20
 * Powers the All / Unread / Updates tabs.
 */
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const tab = (req.query.tab || 'all').toLowerCase();
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const offset = (page - 1) * limit;

    if (!['all', 'unread', 'updates'].includes(tab)) {
      return res.status(400).json({ message: 'Invalid tab. Use all, unread, or updates.' });
    }

    const where = ['user_id = $1'];
    const params = [userId];
    if (tab === 'unread') where.push('is_read = FALSE');
    if (tab === 'updates') {
      params.push(UPDATE_TYPES);
      where.push(`type = ANY($${params.length})`);
    }
    const whereSql = where.join(' AND ');

    const listParams = [...params, limit, offset];
    const [list, total, unread] = await Promise.all([
      pool.query(
        `SELECT id, concern_id, message, type, is_read, created_at
         FROM notifications
         WHERE ${whereSql}
         ORDER BY created_at DESC, id DESC
         LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
        listParams
      ),
      pool.query(`SELECT COUNT(*)::int AS count FROM notifications WHERE ${whereSql}`, params),
      pool.query(
        `SELECT COUNT(*)::int AS count FROM notifications
         WHERE user_id = $1 AND is_read = FALSE`,
        [userId]
      ),
    ]);

    res.json({
      notifications: list.rows,
      unreadCount: unread.rows[0].count, // for a navbar badge
      pagination: {
        page,
        limit,
        total: total.rows[0].count,
        totalPages: Math.ceil(total.rows[0].count / limit),
      },
    });
  } catch (err) {
    console.error('getNotifications error:', err);
    res.status(500).json({ message: 'Failed to retrieve notifications.' });
  }
};

/**
 * PATCH /api/notifications/mark-read
 * Body: { "ids": [1, 2, 3] }  -> mark specific notifications as read
 *       { "all": true }       -> "Mark All as Read"
 * Only ever touches the logged-in user's own rows.
 */
exports.markRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { ids, all } = req.body || {};

    let result;
    if (all === true) {
      result = await pool.query(
        `UPDATE notifications SET is_read = TRUE
         WHERE user_id = $1 AND is_read = FALSE`,
        [userId]
      );
    } else if (Array.isArray(ids) && ids.length > 0 && ids.every(Number.isInteger)) {
      result = await pool.query(
        `UPDATE notifications SET is_read = TRUE
         WHERE user_id = $1 AND id = ANY($2::int[]) AND is_read = FALSE`,
        [userId, ids]
      );
    } else {
      return res
        .status(400)
        .json({ message: 'Provide either { "all": true } or { "ids": [integers] }.' });
    }

    res.json({ message: 'Notifications marked as read.', updated: result.rowCount });
  } catch (err) {
    console.error('markRead error:', err);
    res.status(500).json({ message: 'Failed to update notifications.' });
  }
};
