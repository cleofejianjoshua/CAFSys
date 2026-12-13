const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const test = require('node:test');

process.env.JWT_SECRET = 'test-secret';

const pool = require('../config/dbConfig');
const originalQuery = pool.query;
const verifyAdmin = require('../middleware/verifyAdmin');
const verifyStudent = require('../middleware/verifyStudent');
const adminRouter = require('../routes/adminRoutes');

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

function tokenFor(role = 'admin') {
  return jwt.sign(
    { id: 8, email: 'admin@adnu.edu.ph', role },
    process.env.JWT_SECRET,
    { jwtid: '00000000-0000-0000-0000-000000000008', expiresIn: '1h' },
  );
}

test.after(() => {
  pool.query = originalQuery;
});

test('verifyAdmin rejects a missing bearer token with 401', () => {
  const response = responseDouble();
  verifyAdmin({ get: () => undefined }, response, () => {});

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'A bearer access token is required' });
});

test('verifyAdmin rejects an authenticated student with 403', async () => {
  pool.query = async () => ({ rowCount: 1, rows: [{ jti: 'token' }] });
  const response = responseDouble();

  verifyAdmin(requestWithToken(tokenFor('student')), response, () => {});
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, { error: 'Admin access is required' });
});

test('verifyAdmin rejects a revoked token with 401', async () => {
  pool.query = async () => ({ rowCount: 0, rows: [] });
  const response = responseDouble();

  verifyAdmin(requestWithToken(tokenFor()), response, () => {});
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: 'Invalid or revoked access token' });
});

test('verifyAdmin attaches an active admin payload and calls next', async () => {
  pool.query = async () => ({ rowCount: 1, rows: [{ jti: 'token' }] });
  const response = responseDouble();
  const request = requestWithToken(tokenFor());
  let called = false;

  verifyAdmin(request, response, () => {
    called = true;
  });
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 200);
  assert.equal(called, true);
  assert.equal(request.user.role, 'admin');
});

test('admin router applies verifyAdmin before administrative handlers', () => {
  assert.equal(adminRouter.stack.at(-1).handle, verifyAdmin);
  for (const layer of adminRouter.stack.slice(0, -1)) {
    assert.equal(layer.handle.stack[0].handle, verifyAdmin);
  }
});

test('student middleware remains separate from admin permissions', async () => {
  pool.query = async () => ({ rowCount: 1, rows: [{ jti: 'token' }] });
  const response = responseDouble();

  verifyStudent(requestWithToken(tokenFor()), response, () => {});
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, { error: 'Student access is required' });
});
