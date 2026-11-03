const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/db');
const { uploadDirectory } = require('../middleware/concernUpload');

const MIN_TITLE_LENGTH = 5;
const MAX_TITLE_LENGTH = 150;
const MIN_DESCRIPTION_LENGTH = 20;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_CATEGORY_LENGTH = 50;

async function removeUploadedFiles(files = []) {
  await Promise.all(files.map((file) => fs.rm(path.join(uploadDirectory, file.filename), { force: true })));
}

async function createConcern(request, response) {
  const category = typeof request.body.category === 'string' ? request.body.category.trim() : '';
  const title = typeof request.body.title === 'string' ? request.body.title.trim() : '';
  const description = typeof request.body.description === 'string' ? request.body.description.trim() : '';

  if (!category || category.length > MAX_CATEGORY_LENGTH) {
    await removeUploadedFiles(request.files);
    return response.status(400).json({ error: `Category is required and must be at most ${MAX_CATEGORY_LENGTH} characters` });
  }
  if (title.length < MIN_TITLE_LENGTH || title.length > MAX_TITLE_LENGTH) {
    await removeUploadedFiles(request.files);
    return response.status(400).json({ error: `Title must be between ${MIN_TITLE_LENGTH} and ${MAX_TITLE_LENGTH} characters` });
  }
  if (description.length < MIN_DESCRIPTION_LENGTH || description.length > MAX_DESCRIPTION_LENGTH) {
    await removeUploadedFiles(request.files);
    return response.status(400).json({ error: `Description must be between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH} characters` });
  }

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
      [concern.id, Number(request.user.id)],
    );

    for (const file of request.files || []) {
      await client.query(
        `INSERT INTO concern_attachments (concern_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)`,
        [concern.id, path.basename(file.originalname), file.filename, file.mimetype, file.size],
      );
    }

    await client.query('COMMIT');
    return response.status(201).json({
      concern,
      attachments: (request.files || []).map((file) => ({
        name: path.basename(file.originalname),
        mime_type: file.mimetype,
        size_bytes: file.size,
      })),
    });
  } catch (error) {
    await client.query('ROLLBACK');
    await removeUploadedFiles(request.files);
    console.error('Concern submission failed:', error);
    return response.status(500).json({ error: 'Unable to submit concern' });
  } finally {
    client.release();
  }
}

module.exports = { createConcern };
