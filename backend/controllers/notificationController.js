const {
  validateNotificationQuery,
  validateMarkReadPayload,
} = require('../validators/notificationValidator');
const {
  getNotifications,
  markNotificationsRead,
} = require('../services/notificationService');

async function listNotifications(request, response) {
  const validation = validateNotificationQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await getNotifications({
      ...validation.value,
      userId: Number(request.user.id),
    });
    return response.status(200).json(result);
  } catch (error) {
    console.error('Notification listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve notifications' });
  }
}

async function markRead(request, response) {
  const validation = validateMarkReadPayload(request.body || {});
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await markNotificationsRead({
      ...validation.value,
      userId: Number(request.user.id),
    });
    return response.status(200).json(result);
  } catch (error) {
    console.error('Marking notifications as read failed:', error);
    return response.status(500).json({ error: 'Unable to update notifications' });
  }
}

module.exports = { listNotifications, markRead };
