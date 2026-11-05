const bcrypt = require('bcryptjs');
const pool = require('../config/db');

async function register(request, response) {
  try {
    const passwordHash = await bcrypt.hash(request.body.password, 12);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, role, created_at`,
      [request.body.email, passwordHash],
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
