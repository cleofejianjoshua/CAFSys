const pool = require('../config/dbConfig');
const { MATCH_THRESHOLD_PERCENT } = require('./reportMatchesService');
const DESCRIPTION_SIMILARITY_MIN_PERCENT = 20;

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'also', 'and', 'are', 'because', 'been', 'being', 'but',
  'can', 'could', 'did', 'does', 'for', 'from', 'get', 'got', 'had', 'has', 'have',
  'into', 'its', 'just', 'more', 'most', 'not', 'our', 'out', 'please', 'some', 'such',
  'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'too', 'was', 'were', 'when', 'where', 'which', 'while', 'will',
  'with', 'would', 'you', 'your', 'report', 'reports', 'concern', 'concerns', 'issue',
  'issues', 'problem', 'problems', 'student', 'students', 'school', 'campus',
]);

function tokenize(value) {
  return new Set(String(value || '').toLowerCase().match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 2 && !STOP_WORDS.has(word)) || []);
}

function jaccard(left, right) {
  if (!left.size && !right.size) return null;
  if (!left.size || !right.size) return 0;
  let intersection = 0;
  for (const word of left) if (right.has(word)) intersection += 1;
  return intersection / (left.size + right.size - intersection);
}

function calculateKeywordSimilarity(left, right) {
  const titleSimilarity = jaccard(tokenize(left.title), tokenize(right.title));
  const descriptionSimilarity = jaccard(tokenize(left.description), tokenize(right.description));
  const parts = [];
  if (titleSimilarity !== null) parts.push([titleSimilarity, 0.3]);
  if (descriptionSimilarity !== null) parts.push([descriptionSimilarity, 0.7]);
  if (!parts.length) return 0;
  const weight = parts.reduce((total, [, partWeight]) => total + partWeight, 0);
  return Math.round((parts.reduce((total, [score, partWeight]) => total + score * partWeight, 0) / weight) * 100);
}

function isPotentialMatch(left, right, similarity) {
  const descriptionSimilarity = jaccard(tokenize(left.description), tokenize(right.description));
  return similarity >= MATCH_THRESHOLD_PERCENT
    && descriptionSimilarity !== null
    && descriptionSimilarity * 100 >= DESCRIPTION_SIMILARITY_MIN_PERCENT;
}

async function refreshKeywordMatches(recordId, db = pool) {
  const recordResult = await db.query(
    'SELECT id, record_type, title, description FROM concerns WHERE id = $1',
    [recordId],
  );
  if (!recordResult.rowCount) return;
  const record = recordResult.rows[0];
  const candidates = await db.query(
    `SELECT id, record_type, title, description
     FROM concerns
     WHERE id <> $1 AND ($2::text = 'report' OR record_type = 'report')`,
    [record.id, record.record_type],
  );

  const matches = [];
  for (const candidate of candidates.rows) {
    if (record.record_type !== 'report' && candidate.record_type !== 'report') continue;
    const similarity = calculateKeywordSimilarity(record, candidate);
    if (!isPotentialMatch(record, candidate, similarity)) continue;
    if (record.record_type === 'report' && candidate.record_type === 'report') {
      matches.push([record.id, candidate.id, similarity], [candidate.id, record.id, similarity]);
    } else {
      const reportId = record.record_type === 'report' ? record.id : candidate.id;
      const matchedRecordId = record.record_type === 'report' ? candidate.id : record.id;
      matches.push([reportId, matchedRecordId, similarity]);
    }
  }
  await insertMatches(matches, db);
}

async function insertMatches(matches, db) {
  const batchSize = 500;
  for (let start = 0; start < matches.length; start += batchSize) {
    const batch = matches.slice(start, start + batchSize);
    const values = [];
    const rows = batch.map((match, index) => {
      const firstParameter = index * 3 + 1;
      values.push(...match);
      return `($${firstParameter}, $${firstParameter + 1}, $${firstParameter + 2})`;
    });
    await db.query(
      `INSERT INTO report_keyword_matches (report_id, matched_record_id, similarity_percent)
       VALUES ${rows.join(', ')}
       ON CONFLICT (report_id, matched_record_id)
       DO UPDATE SET similarity_percent = EXCLUDED.similarity_percent`,
      values,
    );
  }
}

async function refreshAllKeywordMatches(db = pool) {
  const result = await db.query('SELECT id, record_type, title, description FROM concerns ORDER BY id');
  const reports = result.rows.filter((record) => record.record_type === 'report');
  const concerns = result.rows.filter((record) => record.record_type === 'concern');
  const matches = [];

  for (let left = 0; left < reports.length; left += 1) {
    for (let right = left + 1; right < reports.length; right += 1) {
      const similarity = calculateKeywordSimilarity(reports[left], reports[right]);
      if (isPotentialMatch(reports[left], reports[right], similarity)) {
        matches.push(
          [reports[left].id, reports[right].id, similarity],
          [reports[right].id, reports[left].id, similarity],
        );
      }
    }
    for (const concern of concerns) {
      const similarity = calculateKeywordSimilarity(reports[left], concern);
      if (isPotentialMatch(reports[left], concern, similarity)) matches.push([reports[left].id, concern.id, similarity]);
    }
  }

  await db.query('DELETE FROM report_keyword_matches');
  await insertMatches(matches, db);
}

module.exports = {
  MATCH_THRESHOLD_PERCENT,
  DESCRIPTION_SIMILARITY_MIN_PERCENT,
  calculateKeywordSimilarity,
  refreshKeywordMatches,
  refreshAllKeywordMatches,
};
