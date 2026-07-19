const mongoose = require('mongoose');

const PRODUCT_LINES = ['Montra', 'Cellestial', 'Rhino'];
const MODELS = {
  Montra: ['Montra Super', 'Montra Electric Cargo', 'Montra Passenger'],
  Cellestial: ['Cellestial Agri 25', 'Cellestial Agri 40'],
  Rhino: ['Rhino 5538 EV', 'Rhino Haul 28'],
};

const vehicleSchema = new mongoose.Schema(
  {
    vin: { type: String, required: true, unique: true, uppercase: true },
    productLine: { type: String, enum: PRODUCT_LINES, required: true },
    model: { type: String, required: true },
    dealer: { type: mongoose.Schema.Types.ObjectId, ref: 'Dealer', required: true },
    region: { type: String, required: true },
    customerName: { type: String, required: true },
    customerType: { type: String, enum: ['individual', 'fleet', 'enterprise'], default: 'individual' },
    fleetAccount: String,
    deliveredAt: { type: Date, required: true },
    warrantyExpiresAt: { type: Date, required: true },
    amcExpiresAt: { type: Date },
    extendedWarranty: { type: Boolean, default: false },
    batteryCapacityKwh: { type: Number, default: 10 },
    ratedRangeKm: { type: Number, default: 197 },
    status: {
      type: String,
      enum: ['active', 'in_service', 'warranty_hold', 'decommissioned'],
      default: 'active',
    },
    latestSoh: { type: Number, default: 100, min: 0, max: 100 },
    latestRangeKm: { type: Number, default: 197 },
    chargeCycles: { type: Number, default: 0 },
    lastTelemetryAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
module.exports.PRODUCT_LINES = PRODUCT_LINES;
module.exports.MODELS = MODELS;
