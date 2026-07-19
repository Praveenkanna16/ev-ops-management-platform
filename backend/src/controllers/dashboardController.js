const Dealer = require('../models/Dealer');
const Vehicle = require('../models/Vehicle');
const ServiceTicket = require('../models/ServiceTicket');
const WarrantyClaim = require('../models/WarrantyClaim');
const { asyncHandler } = require('../utils/helpers');
const { applyDataScope } = require('../middleware/auth');

const overview = asyncHandler(async (req, res) => {
  let match = applyDataScope({}, req.user);
  if (match._impossible) {
    return res.json({
      dealers: 0,
      vehicles: 0,
      openTickets: 0,
      slaBreaches: 0,
      avgSoh: 0,
      pendingClaims: 0,
      salesVsTargetPct: 0,
    });
  }

  const dealerMatch = { ...match, isActive: true };
  // Dealer model uses dealer field only for vehicle-like collections; for dealers themselves
  // dealer/technician scope should match _id
  let dealerFilter = { isActive: true };
  if (req.user.role === 'dealer' || req.user.role === 'technician') {
    dealerFilter._id = req.user.dealer?._id || req.user.dealer;
  } else if (req.user.role === 'regional_manager') {
    dealerFilter.region = req.user.region;
  }

  const [dealers, vehicles, openTickets, slaBreaches, pendingClaims, sohAgg, dealerStats] =
    await Promise.all([
      Dealer.countDocuments(dealerFilter),
      Vehicle.countDocuments({ ...match, status: { $ne: 'decommissioned' } }),
      ServiceTicket.countDocuments({ ...match, status: { $nin: ['resolved', 'closed'] } }),
      ServiceTicket.countDocuments({
        ...match,
        status: { $nin: ['resolved', 'closed'] },
        slaDueAt: { $lt: new Date() },
      }),
      WarrantyClaim.countDocuments({ ...match, status: { $in: ['submitted', 'under_review'] } }),
      Vehicle.aggregate([
        { $match: { ...match, status: { $ne: 'decommissioned' } } },
        { $group: { _id: null, avgSoh: { $avg: '$latestSoh' } } },
      ]),
      Dealer.aggregate([
        { $match: dealerFilter },
        {
          $group: {
            _id: null,
            sales: { $sum: '$monthlySales' },
            target: { $sum: '$monthlyTarget' },
          },
        },
      ]),
    ]);

  const sales = dealerStats[0]?.sales || 0;
  const target = dealerStats[0]?.target || 0;

  res.json({
    dealers,
    vehicles,
    openTickets,
    slaBreaches,
    pendingClaims,
    avgSoh: sohAgg[0] ? Math.round(sohAgg[0].avgSoh * 10) / 10 : 0,
    salesVsTargetPct: target ? Math.round((sales / target) * 100) : 0,
  });
});

const globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) return res.json({ dealers: [], vehicles: [], tickets: [], claims: [] });

  let scope = applyDataScope({}, req.user);
  if (scope._impossible) return res.json({ dealers: [], vehicles: [], tickets: [], claims: [] });

  const rx = new RegExp(q, 'i');

  let dealerFilter = {
    $or: [{ name: rx }, { code: rx }, { city: rx }],
  };
  if (req.user.role === 'dealer' || req.user.role === 'technician') {
    dealerFilter._id = req.user.dealer?._id || req.user.dealer;
  } else if (req.user.role === 'regional_manager') {
    dealerFilter.region = req.user.region;
  }

  const [dealers, vehicles, tickets, claims] = await Promise.all([
    Dealer.find(dealerFilter).limit(8).select('name code region city category'),
    Vehicle.find({ ...scope, $or: [{ vin: rx }, { customerName: rx }, { fleetAccount: rx }] })
      .limit(8)
      .select('vin productLine model latestSoh customerName'),
    ServiceTicket.find({ ...scope, $or: [{ ticketId: rx }, { title: rx }, { vin: rx }] })
      .limit(8)
      .select('ticketId title status priority vin'),
    WarrantyClaim.find({ ...scope, $or: [{ claimId: rx }, { vin: rx }, { issueSummary: rx }] })
      .limit(8)
      .select('claimId status vin claimAmount'),
  ]);

  res.json({ dealers, vehicles, tickets, claims });
});

module.exports = { overview, globalSearch };
