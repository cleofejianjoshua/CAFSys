const express = require('express');
const {
  createConcern,
  getConcernDetails,
  listConcerns,
  voteOnConcern,
} = require('../controllers/concernController');
const requireStudent = require('../middleware/requireStudent');
const { uploadConcernAttachments } = require('../middleware/concernUpload');

const router = express.Router();

router.get('/', listConcerns);
router.get('/:id', getConcernDetails);
router.post('/:id/vote', requireStudent, voteOnConcern);
router.post('/', requireStudent, uploadConcernAttachments, createConcern);

module.exports = router;
