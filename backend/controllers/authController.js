const bcrypt = require('bcryptjs');
const {
  createUser,
  findUserByEmail,
  createAccessToken,
  revokeAccessToken,
} = require('../services/authService');

function publicUser(user) {
  return {
    id: user.id,
    publicId: user.public_id,
    email: user.email,
    role: user.role,
    studentId: user.student_id ?? user.studentId,
    program: user.program,
    yearLevel: user.year_level ?? user.yearLevel,
    created_at: user.created_at,
  };
}

async function register(request, response) {
  try {
    const passwordHash = await bcrypt.hash(request.body.password, 12);
    const user = await createUser(request.body.email, passwordHash, request.body);

    return response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === '23505') {
      const message = error.constraint === 'users_student_id_unique'
        ? 'An account with this student ID already exists'
        : 'An account with this email already exists';
      return response.status(409).json({ error: message });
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
      user: publicUser(user),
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
      publicId: request.user.publicId,
      email: request.user.email,
      role: request.user.role,
      studentId: request.user.studentId,
      program: request.user.program,
      yearLevel: request.user.yearLevel,
    },
  });
}

module.exports = { register, login, logout, currentUser };
