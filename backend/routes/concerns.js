const express = require('express');
const { createConcern, listConcerns } = require('../controllers/concernController');
const verifyStudent = require('../middleware/verifyStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.get('/', verifyStudent, listConcerns);
router.post('/', verifyStudent, uploadConcernAttachments, createConcern);

module.exports = router;
