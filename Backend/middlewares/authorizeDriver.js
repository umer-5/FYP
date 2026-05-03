const authorizeDriver = (req, res, next) => {
  if (!req.user || req.user.role !== 'Driver') {
    return res.status(403).json({ error: 'Access denied. Drivers only.' });
  }
  next();
};

export default authorizeDriver;
