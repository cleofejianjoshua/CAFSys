const express = require('express');
const { register } = require('../controllers/authController');
const { validateRegistration } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validateRegistration, register);

module.exports = router;
