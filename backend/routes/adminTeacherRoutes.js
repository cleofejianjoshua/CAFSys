const express = require('express');
const { addTeacher } = require('../controllers/evaluationController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);
router.post('/', addTeacher);

module.exports = router;
