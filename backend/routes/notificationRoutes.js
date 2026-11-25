const express = require('express');
const { listNotifications, markRead } = require('../controllers/notificationController');
const verifyStudent = require('../middleware/verifyStudent');

const router = express.Router();

router.use(verifyStudent);

router.get('/', listNotifications);
router.patch('/mark-read', markRead);

module.exports = router;
