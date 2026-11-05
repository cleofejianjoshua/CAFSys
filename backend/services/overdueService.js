const pool = require('../config/db');

async function markOverdueConcerns() {
  const days = Number(process.env.CONCERN_OVERDUE_DAYS || 7);
  if (!Number.isFinite(days) || days <= 0) {
    throw new Error('CONCERN_OVERDUE_DAYS must be a positive number');
  }
  await pool.query(
    `UPDATE concerns
     SET status = 'Overdue', updated_at = NOW()
     WHERE status IN ('Pending', 'Ongoing')
       AND created_at < NOW() - ($1 * INTERVAL '1 day')`,
    [days],
  );
}

module.exports = { markOverdueConcerns };
