const express = require('express');
const { createConcern, listConcerns, showConcern } = require('../controllers/concernController');
const { getVote, putVote, deleteVote } = require('../controllers/voteController');
const verifyStudent = require('../middleware/verifyStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.get('/', verifyStudent, listConcerns);
router.get('/:id/vote', verifyStudent, getVote);
router.put('/:id/vote', verifyStudent, putVote);
router.delete('/:id/vote', verifyStudent, deleteVote);
router.get('/:id', verifyStudent, showConcern);
router.post('/', verifyStudent, uploadConcernAttachments, createConcern);

module.exports = router;
