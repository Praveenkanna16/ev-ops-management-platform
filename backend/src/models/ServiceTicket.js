const mongoose = require('mongoose');

const STATUSES = ['open', 'assigned', 'in_progress', 'waiting_parts', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const CATEGORIES = ['battery', 'motor', 'telematics', 'chassis', 'charging', 'software', 'other'];

const attachmentSchema = new mongoose.Schema(
  {
    filename: String,
    url: String,
    mimeType: String,
    size: Number,
  },
  { _id: false }
);

const serviceTicketSchema = new mongoose.Schema(
  {
    ticketId: { type: String, unique: true, required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    vin: { type: String, required: true },
    dealer: { type: mongoose.Schema.Types.ObjectId, ref: 'Dealer', required: true },
    region: { type: String, required: true },
    productLine: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'open' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    slaDueAt: { type: Date, required: true },
    resolvedAt: Date,
    attachments: [attachmentSchema],
    resolutionNotes: String,
  },
  { timestamps: true }
);

serviceTicketSchema.virtual('isSlaBreached').get(function isSlaBreached() {
  if (['resolved', 'closed'].includes(this.status)) {
    return this.resolvedAt && this.slaDueAt && this.resolvedAt > this.slaDueAt;
  }
  return this.slaDueAt && new Date() > this.slaDueAt;
});

serviceTicketSchema.set('toJSON', { virtuals: true });
serviceTicketSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('ServiceTicket', serviceTicketSchema);
module.exports.STATUSES = STATUSES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.CATEGORIES = CATEGORIES;
