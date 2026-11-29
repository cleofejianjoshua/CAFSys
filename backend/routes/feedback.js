const express = require('express');
const { createReport } = require('../controllers/concernController');
const verifyStudent = require('../middleware/verifyStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.post('/', verifyStudent, uploadConcernAttachments, createReport);

module.exports = router;
