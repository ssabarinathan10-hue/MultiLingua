function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ success: false, error: 'Authentication required. Please log in.' });
  }
  return next();
}

module.exports = { requireAuth };
