require('dotenv').config();

const express = require('express');
const pool = require('./config/dbConfig');
const authRoutes = require('./routes/authRoutes');
const concernRoutes = require('./routes/concernRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'https://cafsys.vercel.app,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.use((request, response, next) => {
  const origin = request.get('Origin');

  if (origin) {
    response.vary('Origin');

    if (allowedOrigins.has(origin)) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
  }

  if (request.method === 'OPTIONS') {
    return response.sendStatus(204);
  }

  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes);
app.use('/api/concerns', concernRoutes);
app.use('/concerns', concernRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/feedback', feedbackRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/evaluations', evaluationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/admin', adminRoutes);

app.get('/health', async (_request, response) => {
  try {
    await pool.query('SELECT 1');
    response.status(200).json({
      status: 'ok',
      service: 'cafsys-backend',
      database: 'connected',
    });
  } catch (error) {
    console.error('Health check database query failed:', error);
    response.status(503).json({
      status: 'error',
      service: 'cafsys-backend',
      database: 'unavailable',
    });
  }
});

app.use((_request, response) => {
  response.status(404).json({ error: 'Route not found' });
});

module.exports = app;
