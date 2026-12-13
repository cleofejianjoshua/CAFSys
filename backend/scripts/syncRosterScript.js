const pool = require('../config/dbConfig');
const { syncAllowedStudentEmails } = require('../services/classroomRosterService');

async function main() {
  const emails = await syncAllowedStudentEmails(pool);
  console.log(`Synchronized ${emails.length} allowed student email addresses`);
  await pool.end();
}

main().catch(async (error) => {
  console.error('Google Classroom roster sync failed:', error);
  await pool.end();
  process.exitCode = 1;
});
