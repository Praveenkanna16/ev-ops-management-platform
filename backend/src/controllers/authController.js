const User = require('../models/User');
const { signToken, asyncHandler } = require('../utils/helpers');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password').populate('dealer', 'name code region');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = signToken(user._id);
  res.json({ token, user: user.toSafeJSON() });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, region, dealer } = req.body;
  if (!['admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only admins can create users' });
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return res.status(409).json({ message: 'Email already registered' });

  const user = await User.create({ name, email, password, role, region, dealer });
  res.status(201).json({ user: user.toSafeJSON() });
});

module.exports = { login, me, register };
