const express = require('express');
const { protect } = require('../middleware/auth');
const { listDealers, getDealer, scorecard } = require('../controllers/dealerController');

const router = express.Router();
router.use(protect);
router.get('/', listDealers);
router.get('/scorecard', scorecard);
router.get('/:id', getDealer);

module.exports = router;
