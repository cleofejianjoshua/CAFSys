const express = require('express');
const requireStudent = require('../middleware/requireStudent');
const { listTeachers, submitEvaluation } = require('../controllers/evaluationController');

const router = express.Router();

router.use(requireStudent);
router.get('/teachers', listTeachers);
router.post('/submit', submitEvaluation);

module.exports = router;
