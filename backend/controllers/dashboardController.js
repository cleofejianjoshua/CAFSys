const { validateDashboardQuery } = require('../validators/dashboardValidator');
const { getDashboard } = require('../services/dashboardService');

async function dashboard(request, response) {
  const validation = validateDashboardQuery(request.query);
  if (!validation.valid) {
    return response.status(400).json({ error: validation.error });
  }

  try {
    const result = await getDashboard(validation.value);
    return response.status(200).json(result);
  } catch (error) {
    console.error('Dashboard retrieval failed:', error);
    return response.status(500).json({ error: 'Unable to retrieve dashboard' });
  }
}

module.exports = { dashboard };
