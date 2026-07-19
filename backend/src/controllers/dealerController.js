const Dealer = require('../models/Dealer');
const { asyncHandler, paginate } = require('../utils/helpers');

const dealerCollectionScope = (user) => {
  if (user.role === 'dealer' || user.role === 'technician') {
    if (!user.dealer) return { _impossible: true };
    return { _id: user.dealer._id || user.dealer };
  }
  if (user.role === 'regional_manager' && user.region) {
    return { region: user.region };
  }
  return {};
};

const listDealers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  let filter = dealerCollectionScope(req.user);
  if (filter._impossible) return res.json({ data: [], total: 0, page, limit });

  if (req.query.region) filter.region = req.query.region;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.q) {
    filter.$or = [
      { name: new RegExp(req.query.q, 'i') },
      { code: new RegExp(req.query.q, 'i') },
      { city: new RegExp(req.query.q, 'i') },
    ];
  }

  const [data, total] = await Promise.all([
    Dealer.find(filter).sort({ region: 1, name: 1 }).skip(skip).limit(limit),
    Dealer.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit });
});

const getDealer = asyncHandler(async (req, res) => {
  const filter = { ...dealerCollectionScope(req.user), _id: req.params.id };
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const dealer = await Dealer.findOne(filter);
  if (!dealer) return res.status(404).json({ message: 'Dealer not found' });
  res.json(dealer);
});

const scorecard = asyncHandler(async (req, res) => {
  let match = { isActive: true, ...dealerCollectionScope(req.user) };
  if (match._impossible) return res.json([]);
  if (req.query.region) match.region = req.query.region;

  const data = await Dealer.aggregate([
    { $match: match },
    {
      $addFields: {
        salesPct: {
          $cond: [
            { $eq: ['$monthlyTarget', 0] },
            0,
            { $round: [{ $multiply: [{ $divide: ['$monthlySales', '$monthlyTarget'] }, 100] }, 0] },
          ],
        },
        score: {
          $add: [
            {
              $cond: [
                { $eq: ['$monthlyTarget', 0] },
                0,
                { $multiply: [{ $divide: ['$monthlySales', '$monthlyTarget'] }, 50] },
              ],
            },
            { $multiply: [{ $divide: ['$slaCompliancePct', 100] }, 50] },
          ],
        },
      },
    },
    { $sort: { score: -1 } },
    { $limit: 25 },
  ]);

  res.json(data);
});

module.exports = { listDealers, getDealer, scorecard };
