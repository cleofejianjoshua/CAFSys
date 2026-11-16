const DEFAULT_THRESHOLD = 0.4;

// Common words add little signal when comparing student concern descriptions.
const STOP_WORDS = new Set((
  'a an and are as at be been but by can could did do does for from had has have he her hers '
  + 'him his how i if in into is it its me my of on or our ours she so than that the their theirs '
  + 'them then there these they this those to too us was we were what when where which who why will '
  + 'with would you your yours'
).split(/\s+/));

function preprocessText(value) {
  if (typeof value !== 'string') return [];

  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((term) => term && !STOP_WORDS.has(term));
}

function calculateSimilarity(left, right) {
  const leftTerms = new Set(Array.isArray(left) ? left : preprocessText(left));
  const rightTerms = new Set(Array.isArray(right) ? right : preprocessText(right));
  if (leftTerms.size === 0 || rightTerms.size === 0) return 0;

  let sharedTerms = 0;
  for (const term of leftTerms) {
    if (rightTerms.has(term)) sharedTerms += 1;
  }

  return sharedTerms / (leftTerms.size + rightTerms.size - sharedTerms);
}

function findMatches(incoming, concerns, threshold = DEFAULT_THRESHOLD) {
  const incomingTerms = preprocessText(`${incoming.title || ''} ${incoming.description || ''}`);

  return concerns
    .filter((concern) => String(concern.id) !== String(incoming.id))
    .map((concern) => ({
      concernId: concern.id,
      similarityScore: calculateSimilarity(
        incomingTerms,
        preprocessText(`${concern.title || ''} ${concern.description || ''}`),
      ),
    }))
    .filter((match) => match.similarityScore >= threshold)
    .sort((a, b) => b.similarityScore - a.similarityScore);
}

module.exports = {
  DEFAULT_THRESHOLD,
  calculateSimilarity,
  findMatches,
  preprocessText,
};
