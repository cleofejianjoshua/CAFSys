const express = require('express');
const verifyAdmin = require('../middleware/verifyAdmin');
const dashboardRoutes = require('./adminDashboardRoutes');
const concernRoutes = require('./adminConcernRoutes');
const reportRoutes = require('./adminReportRoutes');
const teacherRoutes = require('./adminTeacherRoutes');
const { listAdminTeacherEvaluations } = require('../controllers/evaluationController');

const router = express.Router();

router.use('/dashboard', dashboardRoutes);
router.use('/concerns', concernRoutes);
router.use('/reports', reportRoutes);
router.use('/teachers', teacherRoutes);
// Keep the page-oriented endpoint available for the admin teacher-evaluation screen.
router.get('/teacher-evaluation', verifyAdmin, listAdminTeacherEvaluations);
router.use(verifyAdmin);

module.exports = router;
