const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { query } = require('../db');
const { ApiError } = require('../utils/apiError');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return next(new ApiError(401, 'Authentication required'));
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    const userRows = await query('SELECT * FROM users WHERE id = ?', [payload.sub]);
    const user = userRows[0];

    if (!user) {
      return next(new ApiError(401, 'User no longer exists'));
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      tier: user.tier
    };

    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Invalid or expired token'));
    }
    return next(error);
  }
}

module.exports = { requireAuth };
