import { Router } from 'express';
import config from '../config/env.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = Router();
const ML_SERVICE_URL = String(config.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');

router.post('/', async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  try {
    const response = await fetch(`${ML_SERVICE_URL}/api/v1/elevation/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      sendError(res, payload?.message || 'Elevation analysis failed.', response.status);
      return;
    }

    // ML service returns { success: true, ...dataFields }
    // Extract data fields, transform snake_case to camelCase, wrap in standard success response
    const { success, ...mlData } = payload;
    if (success !== true) {
      sendError(res, payload?.message || 'Elevation analysis returned unsuccessful status.');
      return;
    }

    // Transform field names to match frontend expectations
    const data = {
      latitude: mlData.latitude,
      longitude: mlData.longitude,
      elevation_m: mlData.elevation_m,
      elevation_ft: mlData.elevation_ft,
      terrain_category: mlData.terrain_category,
      data_available: mlData.data_available,
      data_source: mlData.data_source,
      source: mlData.source_url,
      retrievedAt: mlData.retrieved_at,
      unavailable_reason: mlData.unavailable_reason,
      method: mlData.method,
    };

    sendSuccess(res, data);
  } catch (error) {
    console.error('Elevation proxy failed:', error.message);
    sendError(res, 'Unable to reach elevation service.', 502);
  }
});

export default router;
