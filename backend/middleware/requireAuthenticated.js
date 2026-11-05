function requireAuthenticated(request, response, next) {
  if (!request.user || !Number.isSafeInteger(Number(request.user.id))) {
    return response.status(401).json({ error: 'Authentication is required' });
  }
  return next();
}

module.exports = requireAuthenticated;
