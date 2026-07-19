const WarrantyClaim = require('../models/WarrantyClaim');
const Vehicle = require('../models/Vehicle');
const { asyncHandler, paginate } = require('../utils/helpers');
const { applyDataScope } = require('../middleware/auth');
const { persistUpload } = require('../services/uploadService');
const { summarizeWarrantyClaim } = require('../services/aiService');

const nextClaimId = async () => {
  const count = await WarrantyClaim.countDocuments();
  return `WC-${String(count + 1).padStart(5, '0')}`;
};

const listClaims = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  let filter = applyDataScope({}, req.user);
  if (filter._impossible) return res.json({ data: [], total: 0, page, limit });

  if (req.query.status) filter.status = req.query.status;
  if (req.query.productLine) filter.productLine = req.query.productLine;
  if (req.query.q) {
    filter.$or = [
      { claimId: new RegExp(req.query.q, 'i') },
      { vin: new RegExp(req.query.q, 'i') },
      { issueSummary: new RegExp(req.query.q, 'i') },
    ];
  }

  const [data, total] = await Promise.all([
    WarrantyClaim.find(filter)
      .populate('dealer', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    WarrantyClaim.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit });
});

const getClaim = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const claim = await WarrantyClaim.findOne(filter)
    .populate('dealer', 'name code region')
    .populate('vehicle')
    .populate('submittedBy', 'name')
    .populate('reviewedBy', 'name');
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  res.json(claim);
});

const createClaim = asyncHandler(async (req, res) => {
  const { vehicleId, issueSummary, claimAmount, relatedTicket } = req.body;
  const vehicleFilter = applyDataScope({ _id: vehicleId }, req.user);
  if (vehicleFilter._impossible) return res.status(403).json({ message: 'Forbidden' });

  const vehicle = await Vehicle.findOne(vehicleFilter);
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

  const claim = await WarrantyClaim.create({
    claimId: await nextClaimId(),
    vehicle: vehicle._id,
    vin: vehicle.vin,
    dealer: vehicle.dealer,
    region: vehicle.region,
    productLine: vehicle.productLine,
    issueSummary,
    claimAmount,
    relatedTicket,
    submittedBy: req.user._id,
  });

  res.status(201).json(claim);
});

const updateClaim = asyncHandler(async (req, res) => {
  if (!['admin', 'regional_manager'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only regional managers and admins can review claims' });
  }

  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });

  const claim = await WarrantyClaim.findOne(filter);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });

  if (req.body.status) claim.status = req.body.status;
  if (req.body.reviewNotes !== undefined) claim.reviewNotes = req.body.reviewNotes;
  claim.reviewedBy = req.user._id;
  await claim.save();
  res.json(claim);
});

const attachDocument = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const claim = await WarrantyClaim.findOne(filter);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  if (!req.file) return res.status(400).json({ message: 'File required' });

  const meta = await persistUpload(req.file);
  claim.documents.push(meta);
  await claim.save();
  res.json(claim);
});

const generateAiSummary = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const claim = await WarrantyClaim.findOne(filter).populate('vehicle');
  if (!claim) return res.status(404).json({ message: 'Claim not found' });

  const summary = await summarizeWarrantyClaim({
    claimId: claim.claimId,
    vin: claim.vin,
    productLine: claim.productLine,
    issueSummary: claim.issueSummary,
    claimAmount: claim.claimAmount,
    warrantyExpiresAt: claim.vehicle?.warrantyExpiresAt,
    amcExpiresAt: claim.vehicle?.amcExpiresAt,
    latestSoh: claim.vehicle?.latestSoh,
  });

  claim.aiSummary = summary;
  claim.aiSummaryApproved = false;
  await claim.save();
  res.json({
    claim,
    reviewGate: 'AI summary is DRAFT until a human approves it. Never auto-finalize.',
  });
});

const approveAiSummary = asyncHandler(async (req, res) => {
  if (!['admin', 'regional_manager'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Insufficient permissions' });
  }
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const claim = await WarrantyClaim.findOne(filter);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  if (!claim.aiSummary) return res.status(400).json({ message: 'Generate an AI summary first' });

  claim.aiSummaryApproved = true;
  claim.aiSummaryApprovedBy = req.user._id;
  await claim.save();
  res.json(claim);
});

const claimStats = asyncHandler(async (req, res) => {
  let match = applyDataScope({}, req.user);
  if (match._impossible) return res.json({ byStatus: [], approvalRatePct: 0 });

  const byStatus = await WarrantyClaim.aggregate([
    { $match: match },
    { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$claimAmount' } } },
  ]);
  const total = byStatus.reduce((s, r) => s + r.count, 0);
  const approved = byStatus
    .filter((r) => ['approved', 'paid'].includes(r._id))
    .reduce((s, r) => s + r.count, 0);

  res.json({
    byStatus,
    total,
    approvalRatePct: total ? Math.round((approved / total) * 100) : 0,
  });
});

module.exports = {
  listClaims,
  getClaim,
  createClaim,
  updateClaim,
  attachDocument,
  generateAiSummary,
  approveAiSummary,
  claimStats,
};
