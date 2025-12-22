// backend/middleware/simpleAuth.js
module.exports = function simpleAuth(req, res, next) {
  // allow auth routes
  if (req.path.startsWith('/api/auth')) return next();

  const loggedIn = req.cookies?.loggedIn;
  if (loggedIn !== 'true') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};
