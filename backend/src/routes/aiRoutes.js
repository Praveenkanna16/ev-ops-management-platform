const express = require('express');
const { protect } = require('../middleware/auth');
const {
  ask,
  listTools,
  listDigests,
  generateDigest,
  reviewDigest,
} = require('../controllers/aiController');

const router = express.Router();
router.use(protect);
router.post('/ask', ask);
router.get('/tools', listTools);
router.get('/digests', listDigests);
router.post('/digests', generateDigest);
router.patch('/digests/:id/review', reviewDigest);

module.exports = router;
