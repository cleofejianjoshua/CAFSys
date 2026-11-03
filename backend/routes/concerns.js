const express = require('express');
const { createConcern } = require('../controllers/concernController');
const requireStudent = require('../middleware/requireStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.post('/', requireStudent, uploadConcernAttachments, createConcern);

module.exports = router;
