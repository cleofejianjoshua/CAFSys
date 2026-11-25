const { validateReportQuery } = require('../validators/reportValidator');
const { getReports } = require('../services/reportService');
const { streamReportsCsv } = require('../services/reportCsvService');

async function listReports(request, response) {
  const validation = validateReportQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    return response.status(200).json(await getReports(validation.value));
  } catch (error) {
    console.error('Report listing failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve reports' });
  }
}

async function exportReportsCsv(request, response) {
  const validation = validateReportQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    await streamReportsCsv({ filters: validation.value, response });
    return undefined;
  } catch (error) {
    console.error('Report export failed:', error);
    if (response.headersSent) {
      response.destroy(error);
      return undefined;
    }
    return response.status(500).json({ error: 'Unable to export reports' });
  }
}

module.exports = { listReports, exportReportsCsv };
