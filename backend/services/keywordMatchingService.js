const pool = require('../config/dbConfig');
const { MATCH_THRESHOLD_PERCENT } = require('./reportMatchesService');
const ACADEMIC_CONTEXT_WORDS = new Set([
  'class', 'classes', 'course', 'courses', 'lesson', 'lessons', 'lecture', 'lectures',
  'study', 'studying', 'semester', 'exam', 'exams', 'school', 'college', 'university',
]);
const DIFFICULTY_WORDS = new Set([
  'difficult', 'difficulties', 'difficulty', 'hard', 'harder', 'hardest', 'struggle',
  'struggling', 'struggles', 'stress', 'stressed', 'stressing', 'confusing', 'confused',
  'confusion',
]);
const IRREGULAR_PLURALS = new Map([
  ['analyses', 'analysis'], ['buses', 'bus'], ['campuses', 'campus'], ['children', 'child'],
  ['cookies', 'cookie'], ['diagnoses', 'diagnosis'], ['feet', 'foot'], ['geese', 'goose'],
  ['men', 'man'], ['mice', 'mouse'], ['movies', 'movie'], ['people', 'person'],
  ['teeth', 'tooth'], ['women', 'woman'],
]);
const RELATED_WORD_FORMS = new Map([
  ['difficult', 'difficult'], ['difficulty', 'difficult'], ['difficulties', 'difficult'],
  ['struggle', 'struggle'], ['struggles', 'struggle'], ['struggling', 'struggle'], ['struggled', 'struggle'],
  ['stress', 'stress'], ['stresses', 'stress'], ['stressed', 'stress'], ['stressing', 'stress'],
  ['confuse', 'confuse'], ['confuses', 'confuse'], ['confused', 'confuse'],
  ['confusing', 'confuse'], ['confusion', 'confuse'],
]);
const UNCHANGED_S_ENDINGS = new Set(['news', 'series', 'species', 'status']);
const NEGATION_CUES = new Set(['not', 'no', 'never', 'without', 'cannot']);

const STOP_WORDS = new Set([
  'about', 'above', 'across', 'after', 'again', 'against', 'ago', 'all', 'almost',
  'also', 'although', 'always', 'among', 'an', 'and', 'another', 'any', 'anyone',
  'anything', 'anyway', 'are', 'around', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'came', 'can', 'cannot', 'come', 'comes', 'coming', 'could',
  'did', 'do', 'does', 'doing', 'done', 'each', 'either', 'else', 'enough', 'etc', 'even',
  'ever', 'every', 'everyone', 'everything', 'few', 'for', 'from', 'further', 'get',
  'gets', 'getting', 'give', 'given', 'gives', 'giving', 'go', 'goes', 'going', 'gone',
  'got', 'had', 'has', 'have', 'having', 'hence', 'here', 'hopefully', 'however', 'if',
  'into', 'its', 'just', 'later', 'least', 'less', 'let', 'lets', 'like', 'likely',
  'lot', 'lots', 'mainly', 'many', 'maybe', 'meanwhile', 'might', 'more', 'most', 'much',
  'must', 'near', 'nearly', 'need', 'needed', 'needs', 'neither', 'never', 'next',
  'nobody', 'none', 'noone', 'nor', 'not', 'nothing', 'now', 'nowhere', 'often', 'okay',
  'one', 'ones', 'only', 'onto', 'or', 'other', 'others', 'otherwise', 'our', 'out',
  'overall', 'per', 'perhaps', 'please', 'possible', 'probably', 'quite', 'rather',
  'really', 'same', 'say', 'says', 'second', 'several', 'since', 'some', 'somehow',
  'someone', 'something', 'sometimes', 'somewhere', 'still', 'such', 'sure', 'take',
  'taken', 'takes', 'taking', 'than', 'that', 'the', 'their', 'them', 'then', 'there',
  'therefore', 'these', 'they', 'thing', 'things', 'this', 'those', 'though', 'through',
  'throughout', 'thus', 'together', 'too', 'toward', 'towards', 'tried', 'tries', 'truly',
  'try', 'trying', 'twice', 'under', 'until', 'upon', 'us', 'use', 'used', 'using',
  'usually', 'various', 'very', 'via', 'want', 'wanted', 'wants', 'way', 'ways', 'well',
  'went', 'were', 'what', 'whatever', 'when', 'whenever', 'where', 'whereas', 'whether',
  'which', 'while', 'who', 'whoever', 'whole', 'whom', 'whose', 'why', 'will', 'with',
  'within', 'without', 'would', 'yes', 'yet', 'you', 'your', 'report', 'reports',
  'concern', 'concerns', 'issue', 'issues', 'problem', 'problems', 'student', 'students',
  'school', 'campus',
]);

function normalizeWord(word) {
  if (IRREGULAR_PLURALS.has(word)) return IRREGULAR_PLURALS.get(word);
  if (UNCHANGED_S_ENDINGS.has(word)) return word;
  if (word.length > 4 && /[^aeiou]ies$/.test(word)) return word.slice(0, -3) + 'y';
  if (word.length > 4 && /(ches|shes|sses|xes|zes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && /s$/.test(word) && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

function tokenize(value) {
  return new Set(String(value || '').toLowerCase().match(/[a-z0-9]+/g)
    ?.map(normalizeWord)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word)) || []);
}

function normalizeWord(word) {
  if (RELATED_WORD_FORMS.has(word)) return RELATED_WORD_FORMS.get(word);
  if (IRREGULAR_PLURALS.has(word)) return IRREGULAR_PLURALS.get(word);
  if (UNCHANGED_S_ENDINGS.has(word)) return word;
  if (word.length > 4 && /[^aeiou]ies$/.test(word)) return word.slice(0, -3) + 'y';
  if (word.length > 4 && /(ches|shes|sses|xes|zes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && /s$/.test(word) && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

function averageOverlap(left, right) {
  if (!left.size && !right.size) return null;
  if (!left.size || !right.size) return 0;
  let intersection = 0;
  for (const word of left) if (right.has(word)) intersection += 1;
  return intersection / ((left.size + right.size) / 2);
}

function getPolarityTerms(value) {
  const expandedText = String(value || '')
    .toLowerCase()
    .replace(/\b(?:is|are|was|were|do|does|did|has|have|had|can|could|will|would|should|must|might|may)n['’]t\b/g, ' not ')
    .replace(/\b(?:won['’]t|shan['’]t|ain['’]t)\b/g, ' not ')
    .replace(/\bnot\s+only\b/g, ' only ');
  const positive = new Set();
  const negative = new Set();

  for (const clause of expandedText.split(/[.!?;,:]+/)) {
    let negatesNextTerm = false;
    const words = clause.match(/[a-z0-9]+/g) || [];
    for (const word of words) {
      const normalizedWord = normalizeWord(word);
      if (NEGATION_CUES.has(word)) {
        negatesNextTerm = true;
        continue;
      }
      if (normalizedWord.length <= 2 || STOP_WORDS.has(normalizedWord)) continue;

      (negatesNextTerm ? negative : positive).add(normalizedWord);
      negatesNextTerm = false;
    }
  }

  return { positive, negative };
}

function hasPolarityConflict(left, right) {
  const leftTerms = getPolarityTerms(`${left.title || ''}. ${left.description || ''}`);
  const rightTerms = getPolarityTerms(`${right.title || ''}. ${right.description || ''}`);
  for (const word of leftTerms.positive) {
    if (!leftTerms.negative.has(word)
      && rightTerms.negative.has(word)
      && !rightTerms.positive.has(word)) return true;
  }
  for (const word of rightTerms.positive) {
    if (!rightTerms.negative.has(word)
      && leftTerms.negative.has(word)
      && !leftTerms.positive.has(word)) return true;
  }
  return false;
}

function calculateKeywordSimilarity(left, right) {
  if (hasPolarityConflict(left, right)) return 0;

  const titleSimilarity = averageOverlap(tokenize(left.title), tokenize(right.title));
  const descriptionSimilarity = averageOverlap(tokenize(left.description), tokenize(right.description));
  const score = Math.round(Math.max(titleSimilarity || 0, descriptionSimilarity || 0) * 100);
  return hasSharedAcademicDifficultyTopic(left, right)
    ? Math.max(score, MATCH_THRESHOLD_PERCENT)
    : score;
}

function hasSharedAcademicDifficultyTopic(left, right) {
  const leftText = `${left.title || ''} ${left.description || ''}`.toLowerCase();
  const rightText = `${right.title || ''} ${right.description || ''}`.toLowerCase();
  const hasAcademicContext = (value) => [...ACADEMIC_CONTEXT_WORDS]
    .some((word) => new RegExp(`\\b${word}\\b`).test(value));
  const hasDifficulty = (value) => [...DIFFICULTY_WORDS]
    .some((word) => new RegExp(`\\b${word}\\b`).test(value))
    || /\b(?:does not|doesn't|is not|isn't|aren't|are not)\s+(?:make|making)\s+sense\b/.test(value);

  if (!hasAcademicContext(leftText) || !hasAcademicContext(rightText)
    || !hasDifficulty(leftText) || !hasDifficulty(rightText)) return false;

  const leftTitleTokens = tokenize(left.title);
  const rightTitleTokens = tokenize(right.title);
  for (const word of leftTitleTokens) {
    if (rightTitleTokens.has(word) && !ACADEMIC_CONTEXT_WORDS.has(word) && !DIFFICULTY_WORDS.has(word)) {
      return true;
    }
  }
  return false;
}

function isPotentialMatch(left, right, similarity) {
  if (hasPolarityConflict(left, right)) return false;
  return similarity >= MATCH_THRESHOLD_PERCENT || hasSharedAcademicDifficultyTopic(left, right);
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
     WHERE id <> $1 AND record_type = 'report'`,
    [record.id],
  );

  const matches = [];
  for (const candidate of candidates.rows) {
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
  calculateKeywordSimilarity,
  refreshKeywordMatches,
  refreshAllKeywordMatches,
};
