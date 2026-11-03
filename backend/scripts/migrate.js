const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/db');

async function main() {
  const migrationPath = path.join(__dirname, '..', 'migrations', '001_auth.sql');
  const migration = await fs.readFile(migrationPath, 'utf8');
  await pool.query(migration);
  console.log('Database migrations applied');
  await pool.end();
}

main().catch(async (error) => {
  console.error('Database migration failed:', error);
  await pool.end();
  process.exitCode = 1;
});
