const express = require('express');
const requireAuthenticated = require('../middleware/requireAuthenticated');
const { getNotifications, markNotificationsRead } = require('../controllers/notificationController');

const router = express.Router();

router.use(requireAuthenticated);
router.get('/', getNotifications);
router.patch('/mark-read', markNotificationsRead);
router.patch('/:id/mark-read', (request, response, next) => {
  request.body = { ...(request.body || {}), id: request.params.id };
  return markNotificationsRead(request, response, next);
});

module.exports = router;
