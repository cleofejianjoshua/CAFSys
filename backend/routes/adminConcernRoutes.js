const express = require('express');
const { showConcern, respond } = require('../controllers/adminConcernController');
const { createConcern } = require('../controllers/reportPromotionController');
const { listConcerns } = require('../controllers/concernController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);

router.get('/', listConcerns);
router.post('/', createConcern);
router.get('/:id', showConcern);
router.post('/:id/response', respond);

module.exports = router;
