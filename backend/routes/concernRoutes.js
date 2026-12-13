const express = require('express');
const {
  downloadAdminResponseAttachment,
  downloadAttachment,
  listConcerns,
  showConcern,
} = require('../controllers/concernController');
const { getVote, putVote, deleteVote } = require('../controllers/voteController');
const verifyStudent = require('../middleware/verifyStudent');

const router = express.Router();

router.get('/', verifyStudent, listConcerns);
router.get('/:id/vote', verifyStudent, getVote);
router.put('/:id/vote', verifyStudent, putVote);
router.delete('/:id/vote', verifyStudent, deleteVote);
router.get('/:id/attachments/:attachmentId', verifyStudent, downloadAttachment);
router.get('/:id/responses/:responseId/attachments/:attachmentId', verifyStudent, downloadAdminResponseAttachment);
router.get('/:id', verifyStudent, showConcern);

module.exports = router;
