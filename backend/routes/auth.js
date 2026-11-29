const express = require('express');
const { register, login, logout, currentUser } = require('../controllers/authController');
const { validateRegistration, validateLogin } = require('../validators/authValidator');
const verifyAuthenticated = require('../middleware/verifyAuthenticated');

const router = express.Router();

router.post('/register', validateRegistration, register);
router.post('/login', validateLogin, login);
router.post('/logout', logout);
router.get('/me', verifyAuthenticated, currentUser);

module.exports = router;
