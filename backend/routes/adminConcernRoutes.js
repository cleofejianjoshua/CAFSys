const express = require('express');
const { showConcern, respond, changeStatus } = require('../controllers/adminConcernController');
const {
  downloadAdminResponseAttachment,
  downloadAttachment,
} = require('../controllers/concernController');
const { createConcern } = require('../controllers/reportPromotionController');
const { listConcerns } = require('../controllers/concernController');
const verifyAdmin = require('../middleware/verifyAdmin');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.use(verifyAdmin);

router.get('/', listConcerns);
router.post('/', createConcern);
router.get('/:id/attachments/:attachmentId', downloadAttachment);
router.get('/:id/responses/:responseId/attachments/:attachmentId', downloadAdminResponseAttachment);
router.get('/:id', showConcern);
router.post('/:id/response', uploadConcernAttachments, respond);
router.patch('/:id/status', changeStatus);

module.exports = router;
