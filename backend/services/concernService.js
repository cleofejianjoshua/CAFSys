const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/db');
const { uploadDirectory } = require('../middleware/concernUpload');

async function removeUploadedFiles(files = []) {
  await Promise.all(files.map((file) => fs.rm(
    path.join(uploadDirectory, path.basename(file.filename)),
    { force: true },
  )));
}

async function createConcernSubmission({ category, title, description, userId, files }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const concernResult = await client.query(
      `INSERT INTO concerns (category, title, description)
       VALUES ($1, $2, $3)
       RETURNING id, category, title, description, status, created_at`,
      [category, title, description],
    );
    const concern = concernResult.rows[0];

    await client.query(
      'INSERT INTO concern_submissions (concern_id, user_id) VALUES ($1, $2)',
      [concern.id, userId],
    );

    for (const file of files) {
      await client.query(
        `INSERT INTO concern_attachments (concern_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)`,
        [concern.id, path.basename(file.originalname), file.filename, file.mimetype, file.size],
      );
    }

    await client.query('COMMIT');
    return {
      concern,
      attachments: files.map((file) => ({
        name: path.basename(file.originalname),
        mime_type: file.mimetype,
        size_bytes: file.size,
      })),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    await removeUploadedFiles(files);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { createConcernSubmission, removeUploadedFiles };
