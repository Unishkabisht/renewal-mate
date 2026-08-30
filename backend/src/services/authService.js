const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const { jwtSecret } = require('../config');
const { query } = require('../db');
const { ApiError } = require('../utils/apiError');
const { sendPasswordResetEmail } = require('./emailService');

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    tier: user.tier,
    createdAt: user.createdAt
  };
}

function createToken(user) {
  return jwt.sign({ sub: user.id, tier: user.tier }, jwtSecret, { expiresIn: '7d' });
}

async function signup({ name, email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();

  if (!cleanName) throw new ApiError(400, 'Name is required');
  if (!cleanEmail || !cleanEmail.includes('@')) throw new ApiError(400, 'A valid email is required');
  if (!password || String(password).length < 8) throw new ApiError(400, 'Password must be at least 8 characters');

  const existing = await query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
  if (existing.length > 0) throw new ApiError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' '); // MySQL DATETIME format
  const user = {
    id: randomUUID(),
    name: cleanName,
    email: cleanEmail,
    password: passwordHash,
    tier: 'free',
    createdAt: now,
    updatedAt: now
  };

  await query(
    'INSERT INTO users (id, name, email, password, tier, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [user.id, user.name, user.email, user.password, user.tier, user.createdAt, user.updatedAt]
  );

  return { user: publicUser(user), token: createToken(user) };
}

async function login({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const rows = await query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
  const user = rows[0];

  if (!user || !(await bcrypt.compare(String(password || ''), user.password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return { user: publicUser(user), token: createToken(user) };
}

async function forgotPassword(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) throw new ApiError(400, 'Email is required');

  const rows = await query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
  const user = rows[0];

  // Always return success to prevent email enumeration attacks
  if (!user) return { message: 'If that email is registered, a password reset link has been sent.' };

  const token = randomUUID().replace(/-/g, '');
  const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
  const expiryStr = expiry.toISOString().slice(0, 19).replace('T', ' ');

  await query('UPDATE users SET resetToken = ?, resetTokenExpiry = ? WHERE id = ?', [token, expiryStr, user.id]);

  await sendPasswordResetEmail(user, token);

  return { message: 'If that email is registered, a password reset link has been sent.' };
}

async function resetPassword({ token, password }) {
  if (!token) throw new ApiError(400, 'Invalid or missing token');
  if (!password || String(password).length < 8) throw new ApiError(400, 'Password must be at least 8 characters');

  const rows = await query('SELECT * FROM users WHERE resetToken = ?', [token]);
  const user = rows[0];

  if (!user) throw new ApiError(400, 'Invalid or expired token');

  const expiry = new Date(user.resetTokenExpiry);
  if (expiry < new Date()) {
    throw new ApiError(400, 'Invalid or expired token');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  await query(
    'UPDATE users SET password = ?, resetToken = NULL, resetTokenExpiry = NULL, updatedAt = ? WHERE id = ?',
    [passwordHash, now, user.id]
  );

  return { message: 'Password has been successfully reset. You can now log in.' };
}

module.exports = { login, publicUser, signup, forgotPassword, resetPassword };
