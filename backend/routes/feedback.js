const express = require('express');
const { createConcern } = require('../controllers/concernController');
const verifyStudent = require('../middleware/verifyStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.post('/', verifyStudent, uploadConcernAttachments, createConcern);

module.exports = router;
