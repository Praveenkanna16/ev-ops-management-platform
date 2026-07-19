const express = require('express');
const { protect } = require('../middleware/auth');
const {
  listVehicles,
  getVehicle,
  getTelemetry,
  sohTrend,
} = require('../controllers/vehicleController');

const router = express.Router();
router.use(protect);
router.get('/', listVehicles);
router.get('/analytics/soh', sohTrend);
router.get('/:id', getVehicle);
router.get('/:id/telemetry', getTelemetry);

module.exports = router;
