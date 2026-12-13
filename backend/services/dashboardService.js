const pool = require('../config/dbConfig');
const { MATCHED_COUNT_COLUMN, matchedReportsJoinSql } = require('./reportMatchesService');

const STATS_SQL = `
  SELECT COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending,
         COUNT(*) FILTER (WHERE status = 'Ongoing')::int AS ongoing,
         COUNT(*) FILTER (WHERE status = 'Resolved')::int AS resolved,
         COUNT(*) FILTER (WHERE status = 'Overdue')::int AS overdue
  FROM concerns
  WHERE record_type = 'concern'`;

const RECENT_SQL = `
  WITH recent AS (
    SELECT id, public_id, category, title, status, created_at
    FROM concerns
    WHERE record_type = 'concern'
    ORDER BY created_at DESC, id DESC
    LIMIT $1
  )
  SELECT r.id, r.public_id, r.category, r.title, r.status, r.created_at,
         COALESCE(v.upvotes, 0)::int AS upvotes,
         COALESCE(v.downvotes, 0)::int AS downvotes,
         COALESCE(v.total_votes, 0)::int AS total_votes,
         ${MATCHED_COUNT_COLUMN}::int AS report_count
  FROM recent r
  LEFT JOIN LATERAL (
    SELECT COUNT(*) FILTER (WHERE vote_type = 'upvote') AS upvotes,
           COUNT(*) FILTER (WHERE vote_type = 'downvote') AS downvotes,
           COUNT(*) AS total_votes
    FROM votes
    WHERE concern_id = r.id
  ) v ON TRUE
  ${matchedReportsJoinSql('r')}
  ORDER BY r.created_at DESC, r.id DESC`;

async function getDashboard({ recentLimit }) {
  const [stats, recent] = await Promise.all([
    pool.query(STATS_SQL),
    pool.query(RECENT_SQL, [recentLimit]),
  ]);

  return {
    stats: stats.rows[0],
    recentConcerns: recent.rows,
  };
}

module.exports = { getDashboard, STATS_SQL, RECENT_SQL };
