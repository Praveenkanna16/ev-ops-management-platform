const express = require('express');
const { protect } = require('../middleware/auth');
const { upload } = require('../services/uploadService');
const {
  listClaims,
  getClaim,
  createClaim,
  updateClaim,
  attachDocument,
  generateAiSummary,
  approveAiSummary,
  claimStats,
} = require('../controllers/claimController');

const router = express.Router();
router.use(protect);
router.get('/', listClaims);
router.get('/analytics/stats', claimStats);
router.post('/', createClaim);
router.get('/:id', getClaim);
router.patch('/:id', updateClaim);
router.post('/:id/documents', upload.single('file'), attachDocument);
router.post('/:id/ai-summary', generateAiSummary);
router.post('/:id/ai-summary/approve', approveAiSummary);

module.exports = router;
