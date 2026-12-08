const express = require('express');
const { listNotifications, markRead } = require('../controllers/notificationController');
const verifyAccessToken = require('../middleware/verifyAccessToken');

const router = express.Router();

router.use(verifyAccessToken());
router.use((request, response, next) => {
  if (!['student', 'admin'].includes(request.user.role)) {
    return response.status(403).json({ error: 'Student or admin access is required' });
  }
  return next();
});

router.get('/', listNotifications);
router.patch('/mark-read', markRead);

module.exports = router;
