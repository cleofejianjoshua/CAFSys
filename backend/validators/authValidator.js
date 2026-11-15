const EMAIL_PATTERN = /^[^\s@]+@adnu\.edu\.ph$/i;

function validateRegistration(request, response, next) {
  const email = typeof request.body.email === 'string'
    ? request.body.email.trim().toLowerCase()
    : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';

  if (!EMAIL_PATTERN.test(email)) {
    return response.status(400).json({ error: 'A valid @adnu.edu.ph email is required' });
  }
  if (password.length < 8) {
    return response.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  request.body.email = email;
  return next();
}

function validateLogin(request, response, next) {
  const email = typeof request.body.email === 'string'
    ? request.body.email.trim().toLowerCase()
    : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';

  if (!EMAIL_PATTERN.test(email) || password.length === 0) {
    return response.status(400).json({ error: 'Email and password are required' });
  }

  request.body.email = email;
  return next();
}

module.exports = { validateRegistration, validateLogin };
