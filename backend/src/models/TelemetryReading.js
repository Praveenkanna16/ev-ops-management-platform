const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema(
  {
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true, index: true },
    vin: { type: String, required: true, index: true },
    recordedAt: { type: Date, required: true, index: true },
    batterySoh: { type: Number, required: true, min: 0, max: 100 },
    stateOfCharge: { type: Number, min: 0, max: 100 },
    estimatedRangeKm: { type: Number, required: true },
    chargeCycles: { type: Number, required: true },
    odometerKm: { type: Number, default: 0 },
    ambientTempC: Number,
    faultCodes: [{ type: String }],
    locationCity: String,
  },
  { timestamps: true }
);

telemetrySchema.index({ vehicle: 1, recordedAt: -1 });

module.exports = mongoose.model('TelemetryReading', telemetrySchema);
