const AIDigest = require('../models/AIDigest');
const Dealer = require('../models/Dealer');
const Vehicle = require('../models/Vehicle');
const ServiceTicket = require('../models/ServiceTicket');
const WarrantyClaim = require('../models/WarrantyClaim');
const { asyncHandler } = require('../utils/helpers');
const { askVoltPulse, generateDigestText } = require('../services/aiService');

const ask = asyncHandler(async (req, res) => {
  const { question } = req.body;
  const result = await askVoltPulse(question, req.user);
  res.json(result);
});

const listTools = asyncHandler(async (req, res) => {
  const { TOOL_CATALOG } = require('../services/aiService');
  res.json({
    tools: TOOL_CATALOG,
    policy:
      'Ask VoltPulse only selects from this whitelist. Args are sanitized. No raw LLM queries are executed against MongoDB.',
  });
});

const listDigests = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'dealer' || req.user.role === 'technician') {
    filter = { scopeType: 'dealer', scopeId: String(req.user.dealer?._id || req.user.dealer) };
  } else if (req.user.role === 'regional_manager') {
    filter = { $or: [{ scopeType: 'region', scopeId: req.user.region }, { scopeType: 'dealer' }] };
  }

  const digests = await AIDigest.find(filter).sort({ createdAt: -1 }).limit(30);
  res.json(digests);
});

const generateDigest = asyncHandler(async (req, res) => {
  if (!['admin', 'regional_manager'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only managers can generate digests' });
  }

  const { scopeType, scopeId } = req.body;
  if (!['dealer', 'region'].includes(scopeType) || !scopeId) {
    return res.status(400).json({ message: 'scopeType and scopeId required' });
  }

  let scopeLabel;
  let match = {};

  if (scopeType === 'dealer') {
    const dealer = await Dealer.findById(scopeId);
    if (!dealer) return res.status(404).json({ message: 'Dealer not found' });
    if (req.user.role === 'regional_manager' && dealer.region !== req.user.region) {
      return res.status(403).json({ message: 'Dealer outside your region' });
    }
    scopeLabel = `${dealer.name} (${dealer.code})`;
    match = { dealer: dealer._id };
  } else {
    if (req.user.role === 'regional_manager' && scopeId !== req.user.region) {
      return res.status(403).json({ message: 'Cannot generate for other regions' });
    }
    scopeLabel = `${scopeId} region`;
    match = { region: scopeId };
  }

  const openTickets = await ServiceTicket.countDocuments({
    ...match,
    status: { $nin: ['resolved', 'closed'] },
  });
  const slaBreaches = await ServiceTicket.countDocuments({
    ...match,
    status: { $nin: ['resolved', 'closed'] },
    slaDueAt: { $lt: new Date() },
  });
  const sohAgg = await Vehicle.aggregate([
    { $match: { ...match, status: { $ne: 'decommissioned' } } },
    { $group: { _id: null, avgSoh: { $avg: '$latestSoh' } } },
  ]);
  const pendingClaims = await WarrantyClaim.countDocuments({
    ...match,
    status: { $in: ['submitted', 'under_review'] },
  });

  let salesVsTarget = null;
  if (scopeType === 'dealer') {
    const d = await Dealer.findById(scopeId);
    salesVsTarget = d.monthlyTarget
      ? Math.round((d.monthlySales / d.monthlyTarget) * 100)
      : 0;
  } else {
    const dealers = await Dealer.find({ region: scopeId, isActive: true });
    const sales = dealers.reduce((s, d) => s + d.monthlySales, 0);
    const target = dealers.reduce((s, d) => s + d.monthlyTarget, 0);
    salesVsTarget = target ? Math.round((sales / target) * 100) : 0;
  }

  const metricsSnapshot = {
    openTickets,
    slaBreaches,
    avgSoh: sohAgg[0] ? Math.round(sohAgg[0].avgSoh * 10) / 10 : null,
    salesVsTarget,
    pendingClaims,
  };

  const content = await generateDigestText(scopeLabel, metricsSnapshot);
  const weekEnd = new Date();
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);

  const digest = await AIDigest.create({
    scopeType,
    scopeId: String(scopeId),
    scopeLabel,
    weekStart,
    weekEnd,
    content,
    metricsSnapshot,
    status: 'draft',
  });

  res.status(201).json({
    digest,
    reviewGate: 'Digest is DRAFT. Approve before sharing with dealers or leadership.',
  });
});

const reviewDigest = asyncHandler(async (req, res) => {
  if (!['admin', 'regional_manager'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Insufficient permissions' });
  }

  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'status must be approved or rejected' });
  }

  const digest = await AIDigest.findById(req.params.id);
  if (!digest) return res.status(404).json({ message: 'Digest not found' });

  digest.status = status;
  digest.reviewedBy = req.user._id;
  digest.reviewedAt = new Date();
  await digest.save();
  res.json(digest);
});

module.exports = { ask, listTools, listDigests, generateDigest, reviewDigest };
