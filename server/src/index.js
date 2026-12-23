require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const prisma = require('./db');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const submissionsRoutes = require('./routes/submissions');
const { authMiddleware } = require('./middleware/authMiddleware');

const app = express();

// Render (and most PaaS hosts) sit behind a reverse proxy — without this,
// req.protocol always reads 'http' (breaks the email approve-link URL) and
// express-rate-limit sees the proxy's IP for every visitor instead of the
// real client IP (breaks per-visitor rate limiting).
app.set('trust proxy', 1);

// Rate limiting — per logged-in user, so autosave can't lock out a busy user and
// colleagues sharing one office IP don't share one bucket. Logged-out traffic is per IP.
// Only a validly signed token counts, so the key can't be spoofed to dodge the limit.
const userIdFromToken = (req) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  try { return jwt.verify(h.slice(7), process.env.JWT_SECRET).userId || null; } catch { return null; }
};
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  keyGenerator: (req) => { const id = userIdFromToken(req); return id ? `user:${id}` : `ip:${req.ip}`; },
  max: (req) => (userIdFromToken(req) ? 1000 : 300),
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(limiter);

// Documents are stored in Cloudflare R2, served via authenticated API routes
// (see routes/admin.js and routes/submissions.js) — no local static mount needed.

app.use('/api/auth', authRoutes);
app.use('/api/admin', authMiddleware, adminRoutes);
app.use('/api/submissions', authMiddleware, submissionsRoutes);

// Health check — also touches the DB so external uptime pings (e.g. every 5-10min)
// double as keep-alive for both Render's free-tier sleep and Supabase's 7-day pause
app.get('/api/health', async (req, res) => {
  // Express 4 doesn't catch async errors — an uncaught DB failure here would crash the whole server
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', time: new Date().toISOString() });
  } catch (err) {
    console.error('Health check DB error:', err.message);
    res.status(503).json({ status: 'db unavailable' });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File too large for this upload.' });
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`BIS Portal server running on port ${PORT}`));
