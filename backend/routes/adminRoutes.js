const express = require('express');
const verifyAdmin = require('../middleware/verifyAdmin');
const { dashboard } = require('../controllers/dashboardController');
const {
  showConcern,
  respond,
  changeStatus,
} = require('../controllers/adminConcernController');
const {
  downloadAdminAttachment,
  downloadAdminResponseAttachment,
  downloadAttachment,
  listConcerns,
} = require('../controllers/concernController');
const { createConcern } = require('../controllers/reportPromotionController');
const { listReports, showReport, removeReport, exportReportsCsv } = require('../controllers/reportController');
const {
  addTeacher,
  listAdminTeacherEvaluations,
} = require('../controllers/evaluationController');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.use(verifyAdmin);

router.get('/dashboard', dashboard);

router.get('/concerns', listConcerns);
router.post('/concerns', createConcern);
router.get('/concerns/:id/attachments/:attachmentId', downloadAttachment);
router.get(
  '/concerns/:id/responses/:responseId/attachments/:attachmentId',
  downloadAdminResponseAttachment,
);
router.get('/concerns/:id', showConcern);
router.post('/concerns/:id/response', uploadConcernAttachments, respond);
router.patch('/concerns/:id/status', changeStatus);

router.get('/reports', listReports);
router.get('/reports/export-csv', exportReportsCsv);
router.delete('/reports/:id', removeReport);
router.get('/reports/:id', showReport);
router.get('/reports/:id/attachments/:attachmentId', downloadAdminAttachment);

router.get('/teachers/evaluations', listAdminTeacherEvaluations);
router.post('/teachers', addTeacher);

// Keep the page-oriented endpoint available for the admin teacher-evaluation screen.
router.get('/teacher-evaluation', listAdminTeacherEvaluations);

module.exports = router;
