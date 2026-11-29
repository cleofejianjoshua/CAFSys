const EMAIL_PATTERN = /^[^\s@]+@adnu\.edu\.ph$/i;

function validateRegistration(request, response, next) {
  const email = typeof request.body.email === 'string'
    ? request.body.email.trim().toLowerCase()
    : '';
  const password = typeof request.body.password === 'string' ? request.body.password : '';
  const studentId = typeof request.body.studentId === 'string' ? request.body.studentId.trim() : '';
  const program = typeof request.body.program === 'string' ? request.body.program.trim() : '';
  const yearLevel = request.body.yearLevel;

  if (!EMAIL_PATTERN.test(email)) {
    return response.status(400).json({ error: 'A valid @adnu.edu.ph email is required' });
  }
  if (password.length < 8) {
    return response.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{1,31}$/.test(studentId)) {
    return response.status(400).json({ error: 'studentId must be 2 to 32 characters and contain only letters, numbers, or hyphens' });
  }
  if (!program || program.length > 100) {
    return response.status(400).json({ error: 'program is required and must be at most 100 characters' });
  }
  const parsedYearLevel = Number(yearLevel);
  if (!/^\d+$/.test(String(yearLevel)) || !Number.isInteger(parsedYearLevel) || parsedYearLevel < 1 || parsedYearLevel > 8) {
    return response.status(400).json({ error: 'yearLevel must be an integer from 1 to 8' });
  }

  request.body.email = email;
  request.body.studentId = studentId;
  request.body.program = program;
  request.body.yearLevel = parsedYearLevel;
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
