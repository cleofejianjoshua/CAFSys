// routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/notificationController');

// Any logged-in user (student OR admin) has a notifications page.
// verifyUser = generic JWT check from Developer 1 (see notes).
const { verifyUser } = require('../middleware/auth');

router.use(verifyUser);

router.get('/', ctrl.getNotifications);
router.patch('/mark-read', ctrl.markRead);

module.exports = router;

// In app.js / server.js:
//   app.use('/api/notifications', require('./routes/notificationRoutes'));
