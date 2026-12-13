const MATCH_THRESHOLD_PERCENT = 40;
const MATCHED_COUNT_COLUMN = 'm.matched_count';

function matchedReportsJoinSql(alias) {
  return `LEFT JOIN LATERAL (
    SELECT COUNT(*) FILTER (WHERE km.similarity_percent >= ${MATCH_THRESHOLD_PERCENT})::int AS matched_count
    FROM report_keyword_matches km
    JOIN concerns matched ON matched.id = km.report_id AND matched.record_type = 'report'
    WHERE km.matched_record_id = ${alias}.id
  ) m ON TRUE`;
}

function reportMatchesJoinSql(alias) {
  return `LEFT JOIN LATERAL (
    SELECT COUNT(*) FILTER (
             WHERE matched.record_type = 'report'
               AND km.similarity_percent >= ${MATCH_THRESHOLD_PERCENT}
           )::int AS matched_count,
           COALESCE(
             array_agg(matched.public_id || ' (' || km.similarity_percent || '%)'
               ORDER BY km.similarity_percent DESC, matched.public_id)
               FILTER (WHERE matched.record_type = 'report'
                            AND km.similarity_percent >= ${MATCH_THRESHOLD_PERCENT}),
             ARRAY[]::text[]
           ) AS matching_report_ids,
           COALESCE((
             SELECT array_agg(included.public_id ORDER BY included.public_id)
             FROM concern_matches cm
             JOIN concerns included ON included.id = cm.concern_id
                                    AND included.record_type = 'concern'
             WHERE cm.matched_concern_id = ${alias}.id
           ), ARRAY[]::text[]) AS matching_concern_ids
    FROM report_keyword_matches km
    JOIN concerns matched ON matched.id = km.matched_record_id
    WHERE km.report_id = ${alias}.id
  ) m ON TRUE`;
}

module.exports = { MATCH_THRESHOLD_PERCENT, MATCHED_COUNT_COLUMN, matchedReportsJoinSql, reportMatchesJoinSql };
