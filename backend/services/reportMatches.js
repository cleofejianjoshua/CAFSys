const MATCHED_COUNT_COLUMN = 'm.matched_count';

function matchedReportsJoinSql(alias) {
  return `LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS matched_count,
           COALESCE(array_agg(matched.public_id ORDER BY cm.matched_concern_id), ARRAY[]::text[]) AS matching_concern_ids,
           COALESCE(array_agg(matched.public_id ORDER BY cm.matched_concern_id), ARRAY[]::text[]) AS matching_report_ids
    FROM concern_matches cm
    JOIN concerns matched ON matched.id = cm.matched_concern_id
    WHERE cm.concern_id = ${alias}.id
  ) m ON TRUE`;
}

function reportMatchesJoinSql(alias) {
  return `LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS matched_count,
           COALESCE(array_agg(matched.public_id ORDER BY cm.concern_id), ARRAY[]::text[]) AS matching_concern_ids,
           COALESCE(array_agg(matched.public_id ORDER BY cm.concern_id), ARRAY[]::text[]) AS matching_report_ids
    FROM concern_matches cm
    JOIN concerns matched ON matched.id = cm.concern_id
    WHERE cm.matched_concern_id = ${alias}.id
  ) m ON TRUE`;
}

module.exports = { MATCHED_COUNT_COLUMN, matchedReportsJoinSql, reportMatchesJoinSql };
