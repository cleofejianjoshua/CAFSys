require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const pool = require('../config/dbConfig');

function quoteIdentifier(identifier) {
  return `"${identifier.replace(/"/g, '""')}"`;
}

async function main() {
  const client = await pool.connect();

  try {
    const databaseResult = await client.query(
      'SELECT current_database() AS name, current_schema() AS schema',
    );
    const { name: databaseName, schema } = databaseResult.rows[0];

    if (process.argv[2] !== databaseName) {
      throw new Error(
        `To reset evaluations in this database, pass its exact name: npm run reset:evaluations -- ${databaseName}`,
      );
    }

    const schemaName = quoteIdentifier(schema);
    await client.query('BEGIN');

    const submissions = await client.query(
      `DELETE FROM ${schemaName}.evaluation_submissions`,
    );
    const evaluations = await client.query(
      `DELETE FROM ${schemaName}.evaluations`,
    );

    await client.query('COMMIT');
    console.log(
      `Reset evaluations in ${databaseName}.${schema}: deleted ${submissions.rowCount} submissions and ${evaluations.rowCount} evaluations. Teachers and criteria were kept.`,
    );
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Evaluation reset failed:', error.message);
  process.exitCode = 1;
});
