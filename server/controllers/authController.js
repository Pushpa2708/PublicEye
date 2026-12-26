const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function issueToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    { sub: user.id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department
  };
}

function hasValidAdminInviteCode(inviteCode) {
  const configuredCode = process.env.ADMIN_INVITE_CODE;
  if (
    typeof configuredCode !== 'string' ||
    !configuredCode.trim() ||
    typeof inviteCode !== 'string'
  ) {
    return false;
  }

  const providedBuffer = Buffer.from(inviteCode);
  const configuredBuffer = Buffer.from(configuredCode);
  return providedBuffer.length === configuredBuffer.length &&
    crypto.timingSafeEqual(providedBuffer, configuredBuffer);
}

async function register(req, res, next) {
  try {
    const { name, email, password, role = 'citizen', department } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (!['citizen', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be citizen or admin.' });
    }
    if (role === 'admin' && !hasValidAdminInviteCode(req.body.inviteCode)) {
      return res.status(403).json({ message: 'Invalid Municipal Invite Code' });
    }
    if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Password must be at most 72 bytes.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      department: typeof department === 'string' ? department.trim() : '',
      role
    });

    return res.status(201).json({
      token: issueToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, role } = req.body;
    if (!email || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    if (role !== undefined && !['citizen', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be citizen or admin.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
    const matches = user && await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (role && user.role !== role) {
      return res.status(403).json({ message: `This account is registered as a ${user.role}.` });
    }

    return res.json({
      token: issueToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res) {
  return res.json({ user: publicUser(req.user) });
}

async function listAssignees(req, res, next) {
  try {
    const users = await User.find({ role: 'admin' })
      .select('name department')
      .sort({ department: 1, name: 1 });
    return res.json({
      assignees: users.map((user) => ({
        id: user.id,
        name: user.name,
        department: user.department
      }))
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, me, listAssignees };
