const express = require('express');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

// Keep every current and future administrative endpoint behind the admin guard.
router.use(verifyAdmin);

module.exports = router;
