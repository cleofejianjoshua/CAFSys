const express = require('express');
const { downloadAdminAttachment } = require('../controllers/concernController');
const { listReports, exportReportsCsv } = require('../controllers/reportController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);

router.get('/', listReports);
router.get('/export-csv', exportReportsCsv);
router.get('/:id/attachments/:attachmentId', downloadAdminAttachment);

module.exports = router;
