const assert = require('node:assert/strict');
const test = require('node:test');

const pool = require('../config/dbConfig');
const { getConcernDetail } = require('../services/concernService');

test('getConcernDetail loads attachments and responses after resolving the concern', async () => {
  const originalQuery = pool.query;
  const concern = {
    id: 42,
    public_id: 'C-00001',
    upvotes: 2,
    downvotes: 1,
    total_votes: 3,
    current_user_vote: 'upvote',
  };
  const relatedQueries = [];

  pool.query = async (query, values) => {
    if (query.includes('FROM concerns c')) {
      return { rowCount: 1, rows: [concern] };
    }

    relatedQueries.push({ query, values });
    return { rows: [] };
  };

  try {
    const result = await getConcernDetail('C-00001', 7);

    assert.equal(result.concern.id, 42);
    assert.deepEqual(result.concern.vote_totals, { upvotes: 2, downvotes: 1, total: 3 });
    assert.equal(relatedQueries.length, 2);
    assert.deepEqual(relatedQueries.map(({ values }) => values), [[42], [42]]);
  } finally {
    pool.query = originalQuery;
  }
});
