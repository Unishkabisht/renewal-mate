const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getDashboard } = require('../services/dashboardService');

const router = express.Router();

const { asyncHandler } = require('../middleware/asyncHandler');

router.get('/', requireAuth, asyncHandler(async (req, res) => {
  res.json(await getDashboard(req.user.id));
}));

module.exports = router;
