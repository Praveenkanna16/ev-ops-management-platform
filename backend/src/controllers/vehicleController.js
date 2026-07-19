const Vehicle = require('../models/Vehicle');
const TelemetryReading = require('../models/TelemetryReading');
const { asyncHandler, paginate } = require('../utils/helpers');
const { applyDataScope } = require('../middleware/auth');

const listVehicles = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  let filter = applyDataScope({}, req.user);
  if (filter._impossible) return res.json({ data: [], total: 0, page, limit });

  if (req.query.productLine) filter.productLine = req.query.productLine;
  if (req.query.region) filter.region = req.query.region;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    filter.$or = [
      { vin: new RegExp(req.query.q, 'i') },
      { customerName: new RegExp(req.query.q, 'i') },
      { fleetAccount: new RegExp(req.query.q, 'i') },
    ];
  }

  const [data, total] = await Promise.all([
    Vehicle.find(filter).populate('dealer', 'name code city').sort({ latestSoh: 1 }).skip(skip).limit(limit),
    Vehicle.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit });
});

const getVehicle = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const vehicle = await Vehicle.findOne(filter).populate('dealer', 'name code region city');
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
  res.json(vehicle);
});

const getTelemetry = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const vehicle = await Vehicle.findOne(filter);
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

  const readings = await TelemetryReading.find({ vehicle: vehicle._id })
    .sort({ recordedAt: -1 })
    .limit(parseInt(req.query.limit, 10) || 30);
  res.json({ vehicleId: vehicle._id, vin: vehicle.vin, readings: readings.reverse() });
});

const sohTrend = asyncHandler(async (req, res) => {
  let match = applyDataScope({}, req.user);
  if (match._impossible) return res.json([]);

  // Aggregate latest SoH buckets for dashboard
  const vehicles = await Vehicle.find({
    ...match,
    status: { $ne: 'decommissioned' },
  }).select('latestSoh productLine');

  const buckets = {
    healthy: 0,
    watch: 0,
    risk: 0,
  };
  vehicles.forEach((v) => {
    if (v.latestSoh >= 90) buckets.healthy += 1;
    else if (v.latestSoh >= 80) buckets.watch += 1;
    else buckets.risk += 1;
  });

  const byLine = await Vehicle.aggregate([
    { $match: { ...match, status: { $ne: 'decommissioned' } } },
    {
      $group: {
        _id: '$productLine',
        avgSoh: { $avg: '$latestSoh' },
        count: { $sum: 1 },
      },
    },
    { $project: { productLine: '$_id', avgSoh: { $round: ['$avgSoh', 1] }, count: 1, _id: 0 } },
  ]);

  res.json({ buckets, byLine, total: vehicles.length });
});

module.exports = { listVehicles, getVehicle, getTelemetry, sohTrend };
