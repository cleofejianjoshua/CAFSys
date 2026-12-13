const jwt = require('jsonwebtoken');
const pool = require('../config/dbConfig');

function unauthorized(response, message) {
  return response.status(401).json({ error: message });
}

function verifyAccessToken(requiredRole, roleErrorMessage) {
  return function verifyRole(request, response, next) {
    const roleLabel = requiredRole || 'user';
    const authorization = request.get('authorization');
    const bearerMatch = authorization && authorization.match(/^Bearer\s+(\S+)$/i);

    if (!bearerMatch) {
      return unauthorized(response, 'A bearer access token is required');
    }

    if (!process.env.JWT_SECRET) {
      console.error(`${roleLabel} authentication failed: JWT_SECRET is not configured`);
      return response.status(500).json({ error: 'Authentication is unavailable' });
    }

    let payload;
    try {
      payload = jwt.verify(bearerMatch[1], process.env.JWT_SECRET);
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return unauthorized(response, 'Invalid or expired access token');
      }
      console.error(`${roleLabel} token verification failed:`, error);
      return response.status(500).json({ error: 'Unable to verify access token' });
    }

    if (
      !payload
      || typeof payload !== 'object'
      || !Number.isSafeInteger(Number(payload.id))
      || typeof payload.email !== 'string'
      || typeof payload.role !== 'string'
      || typeof payload.jti !== 'string'
    ) {
      return unauthorized(response, 'Invalid access token claims');
    }

    pool.query(
      `SELECT jti
       FROM access_tokens
       WHERE jti = $1
         AND revoked_at IS NULL
         AND expires_at > NOW()`,
      [payload.jti],
    ).then((result) => {
      if (result.rowCount === 0) {
        return unauthorized(response, 'Invalid or revoked access token');
      }

      if (requiredRole && payload.role !== requiredRole) {
        return response.status(403).json({ error: roleErrorMessage });
      }

      request.user = payload;
      return next();
    }).catch((error) => {
      console.error(`${roleLabel} access-token lookup failed:`, error);
      return response.status(500).json({ error: 'Unable to verify access token' });
    });
  };
}

module.exports = verifyAccessToken;
