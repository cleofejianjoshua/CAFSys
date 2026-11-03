function requireStudent(request, response, next) {
  if (!request.user || request.user.role !== 'student' || !Number.isSafeInteger(Number(request.user.id))) {
    return response.status(401).json({ error: 'Student authentication is required' });
  }
  return next();
}

module.exports = requireStudent;
