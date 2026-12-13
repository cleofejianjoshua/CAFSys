const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const test = require('node:test');

process.env.JWT_SECRET = 'test-secret';

const pool = require('../config/dbConfig');
const originalQuery = pool.query;
const verifyStudent = require('../middleware/verifyStudent');
const concernsRouter = require('../routes/concernRoutes');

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
  };
}

function requestWithToken(token) {
  return {
    user: undefined,
    get(name) {
      return name === 'authorization' ? `Bearer ${token}` : undefined;
    },
  };
}

function tokenFor(claims, options) {
  return jwt.sign(
    { id: 7, email: 'student@adnu.edu.ph', role: 'student', ...claims },
    process.env.JWT_SECRET,
    { jwtid: '00000000-0000-0000-0000-000000000007', expiresIn: '1h', ...options },
  );
}

test.after(() => {
  pool.query = originalQuery;
});

test('verifyStudent rejects a missing bearer token with 401', () => {
  const response = responseDouble();
  let called = false;

  verifyStudent({ get: () => undefined }, response, () => {
    called = true;
  });

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'A bearer access token is required' });
  assert.equal(called, false);
});

test('verifyStudent rejects an invalid JWT with 401', () => {
  const response = responseDouble();

  verifyStudent(requestWithToken('not-a-token'), response, () => {});

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'Invalid or expired access token' });
});

test('verifyStudent rejects a revoked token with 401', async () => {
  pool.query = async () => ({ rowCount: 0, rows: [] });
  const response = responseDouble();

  verifyStudent(requestWithToken(tokenFor()), response, () => {});
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'Invalid or revoked access token' });
});

test('verifyStudent rejects an authenticated non-student with 403', async () => {
  pool.query = async () => ({ rowCount: 1, rows: [{ jti: 'token' }] });
  const response = responseDouble();
  const request = requestWithToken(tokenFor({ role: 'admin' }));

  verifyStudent(request, response, () => {});
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, { error: 'Student access is required' });
});

test('verifyStudent attaches an active student payload and calls next', async () => {
  pool.query = async () => ({ rowCount: 1, rows: [{ jti: 'token' }] });
  const response = responseDouble();
  const request = requestWithToken(tokenFor());
  let called = false;

  verifyStudent(request, response, () => {
    called = true;
  });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 200);
  assert.equal(called, true);
  assert.equal(request.user.id, 7);
  assert.equal(request.user.role, 'student');
});

test('all concern routes use verifyStudent', () => {
  const routes = concernsRouter.stack
    .filter((layer) => layer.route)
    .map((layer) => layer.route);

  assert.equal(routes.length, 5);
  for (const route of routes) {
    assert.equal(route.stack.some((layer) => layer.handle === verifyStudent), true);
  }
});
