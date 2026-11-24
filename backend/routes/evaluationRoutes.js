const express = require('express');
const { listTeachers, listCriteria, submit } = require('../controllers/evaluationController');
const verifyStudent = require('../middleware/verifyStudent');

const router = express.Router();

router.use(verifyStudent);

router.get('/teachers', listTeachers);
router.get('/criteria', listCriteria);
router.post('/submit', submit);

module.exports = router;
