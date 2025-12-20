// backend/routes/auth.js
const express = require('express');
const router = express.Router();

function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { password } = req.body || {};

  if (!password) return res.status(400).json({ error: 'Password required' });

  if (password === process.env.APP_PASSWORD) {
    res.cookie('loggedIn', 'true', cookieOptions());
    return res.json({ ok: true });
  }

  return res.status(401).json({ ok: false, error: 'Wrong password' });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('loggedIn', { path: '/' });
  return res.json({ ok: true });
});

// GET /api/auth/me (opsional)
router.get('/me', (req, res) => {
  const ok = req.cookies?.loggedIn === 'true';
  res.json({ loggedIn: ok });
});

module.exports = router;
