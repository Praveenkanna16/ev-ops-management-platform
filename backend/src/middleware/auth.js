const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).populate('dealer', 'name code region');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive account' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Insufficient permissions for this action' });
  }
  next();
};

/**
 * Scope queries by role — dealers/technicians only see their dealership data.
 * Regional managers see their region. Admins see everything.
 */
const applyDataScope = (filter = {}, user) => {
  const scoped = { ...filter };
  if (user.role === 'dealer' || user.role === 'technician') {
    if (!user.dealer) {
      scoped._impossible = true;
      return scoped;
    }
    scoped.dealer = user.dealer._id || user.dealer;
  } else if (user.role === 'regional_manager' && user.region) {
    scoped.region = user.region;
  }
  return scoped;
};

module.exports = { protect, authorize, applyDataScope };
