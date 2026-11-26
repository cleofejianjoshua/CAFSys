const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

process.env.VERCEL = '1';

const { uploadDirectory } = require('../middleware/concernUpload');

test('concern uploads use the Vercel temporary directory', () => {
  assert.equal(
    uploadDirectory,
    path.join(os.tmpdir(), 'cafsys', 'uploads', 'concerns'),
  );
  assert.equal(fs.existsSync(uploadDirectory), true);
});
