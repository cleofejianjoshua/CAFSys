const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/dbConfig');
const { refreshAllKeywordMatches } = require('../services/keywordMatchingService');

async function refreshKeywordMatches() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await refreshAllKeywordMatches(client);
    await client.query('COMMIT');
    console.log('Report keyword matches refreshed.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

refreshKeywordMatches()
  .catch((error) => {
    console.error('Unable to refresh report keyword matches:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
