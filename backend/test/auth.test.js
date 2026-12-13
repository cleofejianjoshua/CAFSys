const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const test = require('node:test');

process.env.JWT_SECRET = 'test-secret';

const user = {
  id: 7,
  email: 'student@adnu.edu.ph',
  role: 'student',
  password_hash: bcrypt.hashSync('correct-password', 12),
};

const pool = require('../config/dbConfig');
const originalQuery = pool.query;

pool.query = async (query) => {
  if (query.includes('FROM users')) {
    return { rows: [user] };
  }
  if (query.includes('INSERT INTO access_tokens')) {
    return { rows: [] };
  }
  if (query.includes('UPDATE access_tokens')) {
    return { rowCount: 1 };
  }
  throw new Error(`Unexpected query in auth test: ${query}`);
};

const { login, logout } = require('../controllers/authController');
const { validateLogin } = require('../validators/authValidator');

function responseDouble() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

test.after(() => {
  pool.query = originalQuery;
});

test('login authenticates registered credentials and returns required JWT claims', async () => {
  const request = { body: { email: user.email, password: 'correct-password' } };
  const response = responseDouble();

  await login(request, response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.user, {
    id: user.id,
    email: user.email,
    role: user.role,
  });
  const claims = jwt.verify(response.body.token, process.env.JWT_SECRET);
  assert.equal(claims.id, user.id);
  assert.equal(claims.email, user.email);
  assert.equal(claims.role, user.role);
});

test('login rejects an incorrect password', async () => {
  const response = responseDouble();

  await login({ body: { email: user.email, password: 'wrong-password' } }, response);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'Invalid email or password' });
});

test('login validation rejects malformed credentials', () => {
  const response = responseDouble();
  let called = false;

  validateLogin({ body: { email: 'not-an-adnu-email', password: '' } }, response, () => {
    called = true;
  });

  assert.equal(response.statusCode, 400);
  assert.equal(called, false);
});

test('logout revokes a valid access token', async () => {
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { jwtid: '00000000-0000-0000-0000-000000000007', expiresIn: '1h' },
  );
  const response = responseDouble();
  const request = {
    body: {},
    get(name) {
      return name === 'authorization' ? `Bearer ${token}` : undefined;
    },
  };

  await logout(request, response);

  assert.equal(response.statusCode, 204);
});

test('logout rejects an invalid token', async () => {
  const response = responseDouble();
  const request = {
    body: { token: 'not-a-token' },
    get() {
      return undefined;
    },
  };

  await logout(request, response);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'Invalid or expired access token' });
});
