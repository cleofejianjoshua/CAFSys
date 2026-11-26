const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { after, before, test } = require('node:test');

process.env.CORS_ORIGINS = 'https://cafsys.vercel.app';

const app = require('../app');
const server = app.listen(0);

before(async () => {
  await once(server, 'listening');
});

after(async () => {
  server.close();
  await once(server, 'close');
});

function makeRequest(method, headers, path = '/api/auth/login', body) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        method,
        port: server.address().port,
        path,
        headers,
      },
      (response) => {
        response.resume();
        response.on('end', () => {
          resolve(response);
        });
      },
    );

    request.on('error', reject);
    if (body !== undefined) {
      request.write(body);
    }
    request.end();
  });
}

test('preflight permits the configured frontend origin and required headers', async () => {
  const response = await makeRequest('OPTIONS', {
    Origin: 'https://cafsys.vercel.app',
    'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type,authorization',
  });

  assert.equal(response.statusCode, 204);
  assert.equal(response.headers['access-control-allow-origin'], 'https://cafsys.vercel.app');
  assert.match(response.headers['access-control-allow-methods'], /\bPOST\b/);
  assert.equal(response.headers['access-control-allow-headers'], 'Content-Type, Authorization');
});

test('preflight does not allow an unconfigured origin', async () => {
  const response = await makeRequest('OPTIONS', {
    Origin: 'https://untrusted.example',
    'Access-Control-Request-Method': 'POST',
  });

  assert.equal(response.statusCode, 204);
  assert.equal(response.headers['access-control-allow-origin'], undefined);
});

test('login is also available at the frontend /auth/login path', async () => {
  const response = await makeRequest(
    'POST',
    { 'Content-Type': 'application/json' },
    '/auth/login',
    JSON.stringify({ email: 'invalid', password: '' }),
  );

  assert.equal(response.statusCode, 400);
});

test('concern and admin routes are also available without the /api prefix', async () => {
  const concernsResponse = await makeRequest('GET', {}, '/concerns');
  const adminResponse = await makeRequest('GET', {}, '/admin');

  assert.equal(concernsResponse.statusCode, 401);
  assert.equal(adminResponse.statusCode, 401);
});
