import { Router } from 'express';
import { getAirQualityAnalysis } from '../services/analysis.service.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = Router();

router.post('/', async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  try {
    const result = await getAirQualityAnalysis({
      regionName: body.regionName,
      latitude: body.latitude,
      longitude: body.longitude,
      source: 'air-route',
    });

    sendSuccess(res, result);
  } catch (error) {
    const statusCode = Number.isInteger(error?.statusCode)
      && error.statusCode >= 400
      && error.statusCode <= 599
      ? error.statusCode
      : 500;

    const message = statusCode === 500
      ? 'Unable to complete air quality analysis request.'
      : error.message || 'Air quality analysis request failed.';

    console.error('Air quality analysis request failed:', error.message);

    sendError(res, message, statusCode);
  }
});

export default router;