const ServiceTicket = require('../models/ServiceTicket');
const Dealer = require('../models/Dealer');
const Vehicle = require('../models/Vehicle');
const { asyncHandler, paginate } = require('../utils/helpers');
const { applyDataScope } = require('../middleware/auth');
const { persistUpload } = require('../services/uploadService');

const nextTicketId = async () => {
  const count = await ServiceTicket.countDocuments();
  return `ST-${String(count + 1).padStart(5, '0')}`;
};

const listTickets = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  let filter = applyDataScope({}, req.user);
  if (filter._impossible) return res.json({ data: [], total: 0, page, limit });

  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.productLine) filter.productLine = req.query.productLine;
  if (req.query.q) {
    filter.$or = [
      { ticketId: new RegExp(req.query.q, 'i') },
      { title: new RegExp(req.query.q, 'i') },
      { vin: new RegExp(req.query.q, 'i') },
    ];
  }

  const [data, total] = await Promise.all([
    ServiceTicket.find(filter)
      .populate('dealer', 'name code')
      .populate('assignedTo', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ServiceTicket.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit });
});

const getTicket = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const ticket = await ServiceTicket.findOne(filter)
    .populate('dealer', 'name code region')
    .populate('vehicle')
    .populate('createdBy', 'name role')
    .populate('assignedTo', 'name role');
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  res.json(ticket);
});

const createTicket = asyncHandler(async (req, res) => {
  const { vehicleId, title, description, category, priority } = req.body;
  if (!vehicleId || !title || !description) {
    return res.status(400).json({ message: 'vehicleId, title and description are required' });
  }

  const vehicleFilter = applyDataScope({ _id: vehicleId }, req.user);
  if (vehicleFilter._impossible) return res.status(403).json({ message: 'Forbidden' });

  const vehicle = await Vehicle.findOne(vehicleFilter);
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });

  const hours = { critical: 8, high: 24, medium: 48, low: 72 }[priority || 'medium'];
  const slaDueAt = new Date(Date.now() + hours * 60 * 60 * 1000);

  const ticket = await ServiceTicket.create({
    ticketId: await nextTicketId(),
    vehicle: vehicle._id,
    vin: vehicle.vin,
    dealer: vehicle.dealer,
    region: vehicle.region,
    productLine: vehicle.productLine,
    title,
    description,
    category: category || 'other',
    priority: priority || 'medium',
    createdBy: req.user._id,
    slaDueAt,
  });

  await Dealer.findByIdAndUpdate(vehicle.dealer, { $inc: { openTickets: 1 } });
  res.status(201).json(ticket);
});

const updateTicket = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });

  const ticket = await ServiceTicket.findOne(filter);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  const allowed = ['status', 'priority', 'assignedTo', 'resolutionNotes', 'category'];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) ticket[key] = req.body[key];
  });

  const closing = ['resolved', 'closed'].includes(ticket.status);
  if (closing && !ticket.resolvedAt) {
    ticket.resolvedAt = new Date();
    await Dealer.findByIdAndUpdate(ticket.dealer, { $inc: { openTickets: -1 } });
  }

  await ticket.save();
  res.json(ticket);
});

const attachFile = asyncHandler(async (req, res) => {
  const filter = applyDataScope({ _id: req.params.id }, req.user);
  if (filter._impossible) return res.status(403).json({ message: 'Forbidden' });
  const ticket = await ServiceTicket.findOne(filter);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (!req.file) return res.status(400).json({ message: 'File required' });

  const meta = await persistUpload(req.file);
  ticket.attachments.push(meta);
  await ticket.save();
  res.json(ticket);
});

const ticketTrends = asyncHandler(async (req, res) => {
  let match = applyDataScope({}, req.user);
  if (match._impossible) return res.json({ volume: [], resolution: [] });

  const since = new Date();
  since.setDate(since.getDate() - 30);
  match.createdAt = { $gte: since };

  const volume = await ServiceTicket.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        created: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] },
        },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const resolution = await ServiceTicket.aggregate([
    { $match: { ...match, resolvedAt: { $ne: null } } },
    {
      $group: {
        _id: '$productLine',
        avgHours: {
          $avg: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60] },
        },
        count: { $sum: 1 },
      },
    },
    { $project: { productLine: '$_id', avgHours: { $round: ['$avgHours', 1] }, count: 1, _id: 0 } },
  ]);

  res.json({ volume, resolution });
});

module.exports = {
  listTickets,
  getTicket,
  createTicket,
  updateTicket,
  attachFile,
  ticketTrends,
};
