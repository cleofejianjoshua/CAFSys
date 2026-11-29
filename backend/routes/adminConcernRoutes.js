const express = require('express');
const { showConcern, respond } = require('../controllers/adminConcernController');
const { listConcerns } = require('../controllers/concernController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);

router.get('/', listConcerns);
router.get('/:id', showConcern);
router.post('/:id/response', respond);

module.exports = router;
