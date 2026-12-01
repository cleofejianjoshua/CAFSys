const express = require('express');
const { addTeacher, listAdminTeacherEvaluations } = require('../controllers/evaluationController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);
router.get('/evaluations', listAdminTeacherEvaluations);
router.post('/', addTeacher);

module.exports = router;
