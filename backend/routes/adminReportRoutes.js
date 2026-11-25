const express = require('express');
const { listReports, exportReportsCsv } = require('../controllers/reportController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);

router.get('/', listReports);
router.get('/export-csv', exportReportsCsv);

module.exports = router;
