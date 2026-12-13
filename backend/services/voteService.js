const pool = require('../config/dbConfig');

async function getVoteSummary(concernId, userId) {
  const result = await pool.query(
    `SELECT EXISTS(SELECT 1 FROM concerns WHERE (public_id = $1 OR id::text = $1) AND record_type = 'concern') AS concern_exists,
            COUNT(v.*) FILTER (WHERE v.vote_type = 'upvote')::int AS upvotes,
            COUNT(v.*) FILTER (WHERE v.vote_type = 'downvote')::int AS downvotes,
            MAX(uv.vote_type) AS current_user_vote
     FROM votes v
     LEFT JOIN votes uv ON uv.concern_id = (SELECT id FROM concerns WHERE public_id = $1 OR id::text = $1) AND uv.user_id = $2
     WHERE v.concern_id = (SELECT id FROM concerns WHERE public_id = $1 OR id::text = $1)`, [concernId, userId],
  );
  const row = result.rows[0];
  if (!row.concern_exists) return null;
  return {
    upvotes: row.upvotes,
    downvotes: row.downvotes,
    total: row.upvotes + row.downvotes,
    current_user_vote: row.current_user_vote || null,
  };
}

async function setVote(concernId, userId, vote) {
  const exists = await pool.query("SELECT id FROM concerns WHERE (public_id = $1 OR id::text = $1) AND record_type = 'concern'", [concernId]);
  if (exists.rowCount === 0) return null;
  await pool.query(
    `INSERT INTO votes (user_id, concern_id, vote_type) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, concern_id) DO UPDATE
     SET vote_type = EXCLUDED.vote_type, updated_at = NOW()`, [userId, exists.rows[0].id, vote],
  );
  return getVoteSummary(concernId, userId);
}

async function removeVote(concernId, userId) {
  const exists = await pool.query("SELECT id FROM concerns WHERE (public_id = $1 OR id::text = $1) AND record_type = 'concern'", [concernId]);
  if (exists.rowCount === 0) return null;
  await pool.query('DELETE FROM votes WHERE concern_id = $1 AND user_id = $2', [exists.rows[0].id, userId]);
  return getVoteSummary(concernId, userId);
}

module.exports = { getVoteSummary, setVote, removeVote };
