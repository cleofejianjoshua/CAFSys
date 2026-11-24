const express = require('express');
const { dashboard } = require('../controllers/dashboardController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);

router.get('/', dashboard);

module.exports = router;
