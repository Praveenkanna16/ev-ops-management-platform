const mongoose = require('mongoose');

const STATUSES = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'paid'];

const documentSchema = new mongoose.Schema(
  {
    filename: String,
    url: String,
    mimeType: String,
    size: Number,
  },
  { _id: false }
);

const warrantyClaimSchema = new mongoose.Schema(
  {
    claimId: { type: String, unique: true, required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    vin: { type: String, required: true },
    dealer: { type: mongoose.Schema.Types.ObjectId, ref: 'Dealer', required: true },
    region: { type: String, required: true },
    productLine: { type: String, required: true },
    issueSummary: { type: String, required: true },
    claimAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'submitted' },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    documents: [documentSchema],
    aiSummary: String,
    aiSummaryApproved: { type: Boolean, default: false },
    aiSummaryApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewNotes: String,
    relatedTicket: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceTicket' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WarrantyClaim', warrantyClaimSchema);
module.exports.STATUSES = STATUSES;
