const express = require('express');
const { protect } = require('../middleware/auth');
const { upload } = require('../services/uploadService');
const {
  listTickets,
  getTicket,
  createTicket,
  updateTicket,
  attachFile,
  ticketTrends,
} = require('../controllers/ticketController');

const router = express.Router();
router.use(protect);
router.get('/', listTickets);
router.get('/analytics/trends', ticketTrends);
router.post('/', createTicket);
router.get('/:id', getTicket);
router.patch('/:id', updateTicket);
router.post('/:id/attachments', upload.single('file'), attachFile);

module.exports = router;
