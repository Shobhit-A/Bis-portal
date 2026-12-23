const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../db');

// Login tokens carry a short fingerprint of the password hash, so changing a password ends older logins
const passwordFingerprint = (passwordHash) => crypto.createHash('sha256').update(passwordHash).digest('hex').slice(0, 16);

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token provided' });
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Reset, approval and CAPTCHA tokens are signed with the same key but are not logins
    if (decoded.type) return res.status(401).json({ error: 'Invalid token' });
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, username: true, email: true, role: true, allowedForms: true, passwordHash: true }
    });
    if (!user) return res.status(401).json({ error: 'User not found' });
    // shortcut: tokens issued before fingerprints existed have no pv and are accepted until they expire (7 days)
    if (decoded.pv && decoded.pv !== passwordFingerprint(user.passwordHash)) return res.status(401).json({ error: 'Password changed, please log in again' });
    delete user.passwordHash;
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return res.status(401).json({ error: 'Token expired' });
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const adminMiddleware = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' });
  next();
};

module.exports = { authMiddleware, adminMiddleware, passwordFingerprint };
