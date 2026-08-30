const express = require('express');
const { login, publicUser, signup, forgotPassword, resetPassword } = require('../services/authService');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/asyncHandler');

const router = express.Router();

router.post('/signup', asyncHandler(async (req, res) => {
  const result = await signup(req.body);
  res.status(201).json(result);
}));

router.post('/login', asyncHandler(async (req, res) => {
  const result = await login(req.body);
  res.json(result);
}));

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post('/forgot-password', asyncHandler(async (req, res) => {
  const result = await forgotPassword(req.body.email);
  res.json(result);
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
  const result = await resetPassword(req.body);
  res.json(result);
}));

module.exports = router;
