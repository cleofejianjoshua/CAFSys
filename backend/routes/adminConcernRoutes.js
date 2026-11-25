const express = require('express');
const { showConcern, respond } = require('../controllers/adminConcernController');
const verifyAdmin = require('../middleware/verifyAdmin');

const router = express.Router();

router.use(verifyAdmin);

router.get('/:id', showConcern);
router.post('/:id/response', respond);

module.exports = router;
