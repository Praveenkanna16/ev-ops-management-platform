const express = require('express');
const { login, me, register } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.get('/me', protect, me);
router.post('/register', protect, authorize('admin'), register);

module.exports = router;
