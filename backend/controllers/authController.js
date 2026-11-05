const bcrypt = require('bcryptjs');
const { createUser } = require('../services/authService');

async function register(request, response) {
  try {
    const passwordHash = await bcrypt.hash(request.body.password, 12);
    const user = await createUser(request.body.email, passwordHash);

    return response.status(201).json({ user });
  } catch (error) {
    if (error.code === '23505') {
      return response.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Registration failed:', error);
    return response.status(500).json({ error: 'Unable to register account' });
  }
}

module.exports = { register };
