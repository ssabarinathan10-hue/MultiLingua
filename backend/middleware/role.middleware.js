function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).json({ success: false, error: 'Forbidden: insufficient permissions.' });
    }
    return next();
  };
}

module.exports = { requireRole };
