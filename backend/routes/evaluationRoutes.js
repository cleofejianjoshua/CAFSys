const express = require('express');
const { listTeachers, listCriteria, submit } = require('../controllers/evaluationController');
const verifyAuthenticated = require('../middleware/verifyAuthenticated');

const router = express.Router();

router.use(verifyAuthenticated);

router.get('/teachers', listTeachers);
router.get('/criteria', listCriteria);
router.post('/submit', submit);

module.exports = router;
