function requireAdmin(request, response, next) {
  if (!request.user || request.user.role !== 'admin' || !Number.isSafeInteger(Number(request.user.id))) {
    return response.status(403).json({ error: 'Administrator access is required' });
  }
  return next();
}

module.exports = requireAdmin;
