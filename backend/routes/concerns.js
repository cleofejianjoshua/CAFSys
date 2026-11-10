const express = require('express');
const { createConcern, listConcerns } = require('../controllers/concernController');
const requireStudent = require('../middleware/requireStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.get('/', listConcerns);
router.post('/', requireStudent, uploadConcernAttachments, createConcern);

module.exports = router;
