const fs = require('fs/promises');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/dbConfig');
const { refreshAllKeywordMatches } = require('../services/keywordMatchingService');

async function main() {
  const migrationsDirectory = path.join(__dirname, '..', 'migrations');
  const migrationFiles = (await fs.readdir(migrationsDirectory))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of migrationFiles) {
    const migration = await fs.readFile(path.join(migrationsDirectory, file), 'utf8');
    await pool.query(migration);
    console.log(`Applied ${file}`);
  }
  await refreshAllKeywordMatches(pool);
  console.log('Report keyword matches refreshed');
  console.log('Database migrations applied');
  await pool.end();
}

main().catch(async (error) => {
  console.error('Database migration failed:', error);
  await pool.end();
  process.exitCode = 1;
});
