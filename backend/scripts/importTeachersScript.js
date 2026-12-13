const fs = require('fs/promises');
const pool = require('../config/dbConfig');

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Usage: node scripts/importTeachersScript.js <teachers.json>');

  const teachers = JSON.parse(await fs.readFile(file, 'utf8'));
  if (!Array.isArray(teachers)) throw new Error('The file must contain a JSON array');

  const names = [];
  const departments = [];
  const seen = new Set();
  for (const entry of teachers) {
    const name = typeof entry.name === 'string' ? entry.name.trim() : '';
    const department = typeof entry.department === 'string' ? entry.department.trim() : '';
    if (!name || !department) throw new Error(`Each teacher needs a name and department: ${JSON.stringify(entry)}`);
    const key = `${name}\u0000${department}`;
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    departments.push(department);
  }

  const result = await pool.query(
    `INSERT INTO teachers (name, department)
     SELECT * FROM UNNEST($1::text[], $2::text[])
     ON CONFLICT (name, department) DO UPDATE SET is_active = TRUE`,
    [names, departments],
  );
  console.log(`Imported ${result.rowCount} teacher(s)`);
  await pool.end();
}

main().catch(async (error) => {
  console.error('Teacher import failed:', error.message);
  await pool.end();
  process.exitCode = 1;
});
