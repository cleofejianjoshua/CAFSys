const { validateReportQuery } = require('../validators/reportValidator');
const { getReports, getReportById, deleteReport } = require('../services/reportService');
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

async function showReport(request, response) {
  const reportId = String(request.params.id || '').trim();
  if (!/^(?:\d+|R-\d{5,})$/i.test(reportId)) {
    return response.status(400).json({ error: 'Invalid report id' });
  }

  try {
    const report = await getReportById(reportId);
    if (!report) return response.status(404).json({ error: 'Report not found' });
    return response.status(200).json({ report });
  } catch (error) {
    console.error('Report lookup failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve report' });
  }
}

async function removeReport(request, response) {
  const reportId = String(request.params.id || '').trim();
  if (!/^(?:\d+|R-\d{5,})$/i.test(reportId)) {
    return response.status(400).json({ error: 'Invalid report id' });
  }

  try {
    const report = await deleteReport(reportId);
    if (!report) return response.status(404).json({ error: 'Report not found' });
    return response.status(200).json({ message: 'Report deleted', report });
  } catch (error) {
    console.error('Report deletion failed:', error);
    return response.status(500).json({ error: 'Unable to delete report' });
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

module.exports = { listReports, showReport, removeReport, exportReportsCsv };
