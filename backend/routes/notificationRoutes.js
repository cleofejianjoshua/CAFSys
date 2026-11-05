const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/notificationController');

const { verifyUser } = require('../middleware/auth');

router.use(verifyUser);

router.get('/', ctrl.getNotifications);
router.patch('/mark-read', ctrl.markRead);

module.exports = router;
