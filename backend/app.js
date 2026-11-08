require('dotenv').config();

const express = require('express');
const pool = require('./config/db');
const authRoutes = require('./routes/auth');
const concernRoutes = require('./routes/concerns');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/auth', authRoutes);
app.use('/api/concerns', concernRoutes);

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
