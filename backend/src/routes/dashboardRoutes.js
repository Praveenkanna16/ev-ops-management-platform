const express = require('express');
const { protect } = require('../middleware/auth');
const { overview, globalSearch } = require('../controllers/dashboardController');

const router = express.Router();
router.use(protect);
router.get('/overview', overview);
router.get('/search', globalSearch);

module.exports = router;
