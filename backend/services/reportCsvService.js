const { getReportBatch } = require('./reportService');

const COLUMNS = [
  ['ID', 'public_id'],
  ['Category', 'category'],
  ['Title', 'title'],
  ['Description', 'description'],
  ['Status', 'status'],
  ['Date Submitted', 'submitted_at'],
  ['Total Votes', 'total_votes'],
  ['Matched Reports', 'matched_reports'],
  ['Matching Report IDs', 'matching_report_ids'],
  ['Matching Concern IDs', 'matching_concern_ids'],
];
const DEFAULT_BATCH_SIZE = 500;
const BOM = '\uFEFF';

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function csvRow(cells) {
  return `${cells.map(csvCell).join(',')}\r\n`;
}

function waitForDrain(response) {
  return new Promise((resolve) => {
    const done = () => {
      response.removeListener('drain', done);
      response.removeListener('close', done);
      resolve();
    };
    response.once('drain', done);
    response.once('close', done);
  });
}

async function streamReportsCsv({ filters, response, batchSize = DEFAULT_BATCH_SIZE, now = new Date() }) {
  let closed = false;
  response.on('close', () => { closed = true; });

  let afterId = null;
  let started = false;

  for (;;) {
    const rows = await getReportBatch(filters, afterId, batchSize);
    if (closed) return;

    if (!started) {
      started = true;
      response.status(200);
      response.setHeader('Content-Type', 'text/csv; charset=utf-8');
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="cafsys-reports-${now.toISOString().slice(0, 10)}.csv"`,
      );
      response.setHeader('Cache-Control', 'no-store');
      response.write(BOM + csvRow(COLUMNS.map(([label]) => label)));
    }

    const chunk = rows.map((row) => csvRow(COLUMNS.map(([, key]) => (
      Array.isArray(row[key]) ? row[key].join('; ') : row[key]
    )))).join('');
    if (chunk && !response.write(chunk)) {
      await waitForDrain(response);
      if (closed) return;
    }

    if (closed || rows.length < batchSize) break;
    afterId = rows[rows.length - 1].id;
  }

  if (!closed) response.end();
}

module.exports = { streamReportsCsv, csvCell, csvRow, COLUMNS };
