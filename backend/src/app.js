
import express from 'express';
import config from './config/env.js';
import regionsRouter from './routes/region.routes.js';
import analysisRouter from './routes/analysis.routes.js';
import habitabilityRouter from './routes/habitability.routes.js';
import soilRouter from './routes/soil.routes.js';
import vegetationRouter from './routes/vegetation.routes.js';
import aiRouter from './routes/ai.routes.js';
import elevationRouter from './routes/elevation.routes.js';
import anomaliesRouter from './routes/anomalies.routes.js';
import satelliteRouter from './routes/satellite.routes.js';
import riskRouter from './routes/risk.routes.js';
import landcoverRouter from './routes/landcover.routes.js';
import airRouter from './routes/air.routes.js';
import waterRouter from './routes/water.routes.js';
import fireRouter from './routes/fire.routes.js';
import reportRouter from './routes/report.routes.js';

const app = express();

const configuredOrigins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set(config.NODE_ENV === 'production'
  ? configuredOrigins
  : [...configuredOrigins, 'http://localhost:5173', 'http://localhost:3000'] );

app.use((req, res, next) => {
  const origin = req.get('Origin');

  if (!origin) {
    next();
    return;
  }

  res.setHeader('Vary', 'Origin');

  if (!allowedOrigins.has(origin)) {
    if (req.method === 'OPTIONS') {
      res.status(403).json({
        success: false,
        message: 'CORS origin not allowed.',
      });
      return;
    }

    next();
    return;
  }

  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  res.setHeader('Access-Control-Max-Age', '600');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
});

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'earth-geointelligence-backend',
    environment: config.NODE_ENV,
  });
});

app.use('/api/regions', regionsRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/habitability', habitabilityRouter);
app.use('/api/soil', soilRouter);
app.use('/api/vegetation', vegetationRouter);
app.use('/api/ai', aiRouter);
app.use('/api/elevation', elevationRouter);
app.use('/api/anomalies', anomaliesRouter);
app.use('/api/satellite', satelliteRouter);
app.use('/api/risk', riskRouter);
app.use('/api/landcover', landcoverRouter);
app.use('/api/air', airRouter);
app.use('/api/water', waterRouter);
app.use('/api/fire', fireRouter);
app.use('/api/report', reportRouter);

export default app;
