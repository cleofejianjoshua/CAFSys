const fs = require('fs/promises');
const path = require('path');
const { uploadDirectory } = require('../middleware/concernUpload');

const STORAGE_FOLDER = 'attachments';

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || '').trim();
  const configured = Boolean(url || key || bucket);

  if (configured && (!url || !key || !bucket)) {
    throw new Error('SUPABASE_URL, a Supabase secret key, and SUPABASE_STORAGE_BUCKET must all be configured');
  }
  if (!configured && process.env.VERCEL) {
    throw new Error('Supabase Storage must be configured for attachment uploads on Vercel');
  }

  return configured ? { url, key, bucket } : null;
}

function encodeObjectPath(objectPath) {
  return objectPath.split('/').map(encodeURIComponent).join('/');
}

function storageUrl(config, suffix) {
  return `${config.url}/storage/v1/object/${suffix}`;
}

function storageHeaders(config, contentType) {
  return {
    apikey: config.key,
    ...(!config.key.startsWith('sb_secret_')
      ? { Authorization: `Bearer ${config.key}` }
      : {}),
    ...(contentType ? { 'Content-Type': contentType } : {}),
  };
}

async function throwStorageError(response, action) {
  const detail = await response.text().catch(() => '');
  const error = new Error(`Supabase Storage ${action} failed (${response.status})${detail ? `: ${detail}` : ''}`);
  error.status = response.status;
  throw error;
}

async function storeUploadedFiles(files = []) {
  if (!files.length) return;
  const config = getSupabaseConfig();

  for (const file of files) {
    if (!config) {
      file.storagePath = path.basename(file.filename);
      continue;
    }

    if (typeof fetch !== 'function') throw new Error('This Node.js runtime does not support fetch');
    const objectPath = `${STORAGE_FOLDER}/${path.basename(file.filename)}`;
    const body = await fs.readFile(file.path);
    const result = await fetch(
      storageUrl(config, `${encodeURIComponent(config.bucket)}/${encodeObjectPath(objectPath)}`),
      {
        method: 'POST',
        headers: { ...storageHeaders(config, file.mimetype), 'x-upsert': 'false' },
        body,
      },
    );
    if (!result.ok) await throwStorageError(result, 'upload');
    file.storagePath = objectPath;
  }
}

async function cleanupTemporaryFiles(files = []) {
  await Promise.all(files
    .filter((file) => file.storagePath?.startsWith(`${STORAGE_FOLDER}/`) && file.path)
    .map((file) => fs.rm(file.path, { force: true })));
}

async function removeUploadedFiles(files = []) {
  let config = null;
  try {
    config = getSupabaseConfig();
  } catch (error) {
    console.error('Supabase Storage cleanup is unavailable:', error.message);
  }
  await Promise.all(files.map(async (file) => {
    if (config && file.storagePath?.startsWith(`${STORAGE_FOLDER}/`)) {
      try {
        const result = await fetch(
          storageUrl(config, encodeURIComponent(config.bucket)),
          {
            method: 'DELETE',
            headers: storageHeaders(config, 'application/json'),
            body: JSON.stringify({ prefixes: [file.storagePath] }),
          },
        );
        if (!result.ok) await throwStorageError(result, 'delete');
      } catch (error) {
        console.error('Unable to remove orphaned Supabase attachment:', error.message);
      }
    }
    if (file.path) await fs.rm(file.path, { force: true });
  }));
}

async function downloadStoredFile(storedName) {
  if (storedName?.startsWith(`${STORAGE_FOLDER}/`)) {
    const config = getSupabaseConfig();
    if (!config) throw new Error('Supabase Storage is not configured for this attachment');
    const result = await fetch(
      storageUrl(config, `authenticated/${encodeURIComponent(config.bucket)}/${encodeObjectPath(storedName)}`),
      { headers: storageHeaders(config) },
    );
    if (!result.ok) await throwStorageError(result, 'download');
    return Buffer.from(await result.arrayBuffer());
  }

  return fs.readFile(path.join(uploadDirectory, path.basename(storedName)));
}

module.exports = { storeUploadedFiles, cleanupTemporaryFiles, removeUploadedFiles, downloadStoredFile };
