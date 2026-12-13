const pool = require('../config/dbConfig');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT_SECRET is not configured');
    error.code = 'JWT_SECRET_MISSING';
    throw error;
  }
  return process.env.JWT_SECRET;
}

async function createUser(email, passwordHash, { studentId, program, yearLevel }) {
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, student_id, program, year_level)
     VALUES ($1, $2, $3, $4, $5)
    RETURNING id, public_id, email, role, student_id, program, year_level, created_at`,
    [email, passwordHash, studentId, program, yearLevel],
  );

  return result.rows[0];
}

async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT id, public_id, email, password_hash, role, student_id, program, year_level
     FROM users
     WHERE email = $1`,
    [email],
  );
  return result.rows[0] || null;
}

async function createAccessToken(user) {
  const jti = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || '1h';
  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      studentId: user.student_id,
      program: user.program,
      yearLevel: user.year_level,
    },
    getJwtSecret(),
    { expiresIn, jwtid: jti },
  );
  const decoded = jwt.decode(token);

  await pool.query(
    `INSERT INTO access_tokens (jti, user_id, expires_at)
     VALUES ($1, $2, TO_TIMESTAMP($3))`,
    [jti, user.id, decoded.exp],
  );
  return token;
}

async function revokeAccessToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  const result = await pool.query(
    `UPDATE access_tokens
     SET revoked_at = NOW()
     WHERE jti = $1 AND revoked_at IS NULL`,
    [payload.jti],
  );

  if (result.rowCount === 0) {
    const error = new Error('Access token is not active');
    error.name = 'JsonWebTokenError';
    throw error;
  }
}

module.exports = {
  createUser,
  findUserByEmail,
  createAccessToken,
  revokeAccessToken,
};
