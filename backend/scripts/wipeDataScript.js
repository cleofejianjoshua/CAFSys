require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const pool = require('../config/dbConfig');

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}

async function main() {
  const client = await pool.connect();

  try {
    const databaseResult = await client.query('SELECT current_database() AS name, current_schema() AS schema');
    const { name: databaseName, schema } = databaseResult.rows[0];
    const confirmedDatabaseName = process.argv[2];

    if (confirmedDatabaseName !== databaseName) {
      throw new Error(`To wipe this database, pass its exact name: npm run wipe-data -- ${databaseName}`);
    }

    const tablesResult = await client.query(
      `SELECT tablename
       FROM pg_tables
       WHERE schemaname = $1
       ORDER BY tablename`,
      [schema],
    );
    const tables = tablesResult.rows.map(({ tablename }) =>
      `${quoteIdentifier(schema)}.${quoteIdentifier(tablename)}`);

    if (!tables.length) {
      console.log(`No tables found in ${databaseName}.${schema}; nothing to wipe.`);
      return;
    }

    await client.query('BEGIN');
    await client.query(`TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY CASCADE`);
    await client.query('COMMIT');
    console.log(`Wiped data from ${tables.length} tables in ${databaseName}.${schema}; tables were kept.`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Database data wipe failed:', error.message);
  process.exitCode = 1;
});
