const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const EMAIL_PATTERN = /^[^\s@]+@adnu\.edu\.ph$/i;

async function register(request, response) {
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

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, role, created_at`,
      [email, passwordHash],
    );

    return response.status(201).json({ user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return response.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Registration failed:', error);
    return response.status(500).json({ error: 'Unable to register account' });
  }
}

module.exports = { register };
