const mongoose = require('mongoose');

const aiDigestSchema = new mongoose.Schema(
  {
    scopeType: { type: String, enum: ['dealer', 'region', 'fleet'], required: true },
    scopeId: { type: String, required: true },
    scopeLabel: { type: String, required: true },
    weekStart: { type: Date, required: true },
    weekEnd: { type: Date, required: true },
    content: { type: String, required: true },
    metricsSnapshot: {
      openTickets: Number,
      slaBreaches: Number,
      avgSoh: Number,
      salesVsTarget: Number,
      pendingClaims: Number,
    },
    status: { type: String, enum: ['draft', 'approved', 'rejected'], default: 'draft' },
    generatedBy: { type: String, default: 'ai' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

aiDigestSchema.index({ scopeType: 1, scopeId: 1, weekStart: -1 });

module.exports = mongoose.model('AIDigest', aiDigestSchema);
