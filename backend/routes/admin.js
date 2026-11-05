const express = require('express');
const requireAdmin = require('../middleware/requireAdmin');
const {
  getDashboard,
  postConcernResponse,
  getReports,
  exportReportsCsv,
} = require('../controllers/adminController');

const router = express.Router();

router.use(requireAdmin);
router.get('/dashboard', getDashboard);
router.get('/reports/export-csv', exportReportsCsv);
router.get('/reports', getReports);
router.post('/concerns/:id/response', postConcernResponse);

module.exports = router;
