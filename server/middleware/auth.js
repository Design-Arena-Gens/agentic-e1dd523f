const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const checkPremium = async (req, res, next) => {
  try {
    if (!req.user.isPremium) {
      return res.status(403).json({
        error: 'Premium membership required',
        needsPremium: true
      });
    }

    if (req.user.premiumExpiry && new Date() > req.user.premiumExpiry) {
      req.user.isPremium = false;
      await req.user.save();
      return res.status(403).json({
        error: 'Premium membership expired',
        needsPremium: true
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

const checkAdmin = async (req, res, next) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { auth, checkPremium, checkAdmin };
