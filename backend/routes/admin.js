const express = require('express');
const verifyAdmin = require('../middleware/verifyAdmin');
const dashboardRoutes = require('./adminDashboardRoutes');
const concernRoutes = require('./adminConcernRoutes');
const reportRoutes = require('./adminReportRoutes');
const teacherRoutes = require('./adminTeacherRoutes');

const router = express.Router();

router.use('/dashboard', dashboardRoutes);
router.use('/concerns', concernRoutes);
router.use('/reports', reportRoutes);
router.use('/teachers', teacherRoutes);
router.use(verifyAdmin);

module.exports = router;
