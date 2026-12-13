const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const { once } = require('node:events');
const { after, before, test } = require('node:test');

process.env.JWT_SECRET = 'test-secret';

const pool = require('../config/dbConfig');
const originalQuery = pool.query;
pool.query = async (query) => {
  if (query.includes('FROM access_tokens')) {
    return { rowCount: 1, rows: [{ jti: 'integration-token' }] };
  }
  throw new Error(`Unexpected query in API integration test: ${query}`);
};

const app = require('../app');
const server = app.listen(0);

before(async () => {
  await once(server, 'listening');
});

after(async () => {
  server.close();
  await once(server, 'close');
  pool.query = originalQuery;
});

function makeRequest(method, path, token) {
  return new Promise((resolve, reject) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const request = http.request(
      { method, port: server.address().port, path, headers },
      (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          body += chunk;
        });
        response.on('end', () => resolve({ statusCode: response.statusCode, body }));
      },
    );

    request.on('error', reject);
    request.end();
  });
}

function tokenFor(role) {
  return jwt.sign(
    { id: 7, email: `${role}@adnu.edu.ph`, role },
    process.env.JWT_SECRET,
    { jwtid: 'integration-token', expiresIn: '1h' },
  );
}

test('GET /api/auth/me returns the authenticated user for either role', async () => {
  for (const role of ['student', 'admin']) {
    const response = await makeRequest('GET', '/api/auth/me', tokenFor(role));

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), {
      user: { id: 7, email: `${role}@adnu.edu.ph`, role },
    });
  }
});

test('feature API routes are mounted and require their access tokens', async () => {
  const protectedRoutes = [
    ['POST', '/api/feedback'],
    ['GET', '/api/evaluations/teachers'],
    ['GET', '/api/evaluations/criteria'],
    ['POST', '/api/evaluations/submit'],
    ['GET', '/api/notifications'],
    ['PATCH', '/api/notifications/mark-read'],
    ['GET', '/api/admin/dashboard'],
    ['GET', '/api/admin/concerns'],
    ['GET', '/api/admin/concerns/1'],
    ['POST', '/api/admin/concerns/1/response'],
    ['GET', '/api/admin/reports'],
    ['GET', '/api/admin/reports/export-csv'],
  ];

  for (const [method, path] of protectedRoutes) {
    const response = await makeRequest(method, path);
    assert.equal(response.statusCode, 401, `${method} ${path} should require authentication`);
  }
});
