const MATCHED_COUNT_COLUMN = 'm.matched_count';

function matchedReportsJoinSql(_alias) {
  return 'LEFT JOIN LATERAL (SELECT 0::int AS matched_count) m ON TRUE';
}

module.exports = { MATCHED_COUNT_COLUMN, matchedReportsJoinSql };
