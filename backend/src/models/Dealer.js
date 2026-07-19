const mongoose = require('mongoose');

const CATEGORIES = ['platinum', 'gold', 'silver', 'authorized'];
const REGIONS = ['North', 'South', 'East', 'West', 'Central'];

const dealerSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    region: { type: String, enum: REGIONS, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, default: 'authorized' },
    productLines: {
      type: [{ type: String, enum: ['Montra', 'Cellestial', 'Rhino'] }],
      default: ['Montra'],
    },
    monthlyTarget: { type: Number, default: 20 },
    monthlySales: { type: Number, default: 0 },
    slaCompliancePct: { type: Number, default: 90, min: 0, max: 100 },
    openTickets: { type: Number, default: 0 },
    contactName: String,
    contactPhone: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

dealerSchema.virtual('salesVsTargetPct').get(function salesVsTargetPct() {
  if (!this.monthlyTarget) return 0;
  return Math.round((this.monthlySales / this.monthlyTarget) * 100);
});

dealerSchema.set('toJSON', { virtuals: true });
dealerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Dealer', dealerSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.REGIONS = REGIONS;
