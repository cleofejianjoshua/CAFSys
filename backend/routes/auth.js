const express = require('express');
const { register, login, logout } = require('../controllers/authController');
const { validateRegistration, validateLogin } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validateRegistration, register);
router.post('/login', validateLogin, login);
router.post('/logout', logout);

module.exports = router;
