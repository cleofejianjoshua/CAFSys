const bcrypt = require('bcryptjs');
const {
  createUser,
  findUserByEmail,
  createAccessToken,
  revokeAccessToken,
} = require('../services/authService');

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

async function login(request, response) {
  try {
    const user = await findUserByEmail(request.body.email);
    const passwordMatches = user
      ? await bcrypt.compare(request.body.password, user.password_hash)
      : false;

    if (!user || !passwordMatches) {
      return response.status(401).json({ error: 'Invalid email or password' });
    }

    const token = await createAccessToken(user);
    return response.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return response.status(500).json({ error: 'Unable to log in' });
  }
}

async function logout(request, response) {
  const authorization = request.get('authorization');
  const bearerMatch = authorization && authorization.match(/^Bearer\s+(.+)$/i);
  const bearerToken = bearerMatch ? bearerMatch[1].trim() : '';
  const token = bearerToken || (request.body && request.body.token);

  if (!token || typeof token !== 'string') {
    return response.status(401).json({ error: 'A bearer access token is required' });
  }

  try {
    await revokeAccessToken(token);
    return response.status(204).send();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return response.status(401).json({ error: 'Invalid or expired access token' });
    }
    console.error('Logout failed:', error);
    return response.status(500).json({ error: 'Unable to log out' });
  }
}

function currentUser(request, response) {
  return response.status(200).json({
    user: {
      id: Number(request.user.id),
      email: request.user.email,
      role: request.user.role,
    },
  });
}

module.exports = { register, login, logout, currentUser };
