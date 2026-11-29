import { Router } from 'express';
import { buildVegetationIndicator } from '../services/habitability.service.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = Router();

const toCoordinate = (value, name, minimum, maximum) => {
  if (
    value === null
    || value === undefined
    || (typeof value === 'string' && value.trim().length === 0)
    || (typeof value !== 'string' && typeof value !== 'number')
  ) {
    throw new Error(`${name} is required.`);
  }

  const coordinate = typeof value === 'string' ? Number(value.trim()) : value;
  if (!Number.isFinite(coordinate) || coordinate < minimum || coordinate > maximum) {
    throw new Error(`${name} must be between ${minimum} and ${maximum}.`);
  }

  return coordinate;
};

router.post('/', async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  try {
    const latitude = toCoordinate(body.latitude, 'latitude', -90, 90);
    const longitude = toCoordinate(body.longitude, 'longitude', -180, 180);
    const retry = body.retry === true;

    const result = await buildVegetationIndicator(latitude, longitude, retry);
    sendSuccess(res, result);
  } catch (error) {
    const statusCode = Number.isInteger(error?.statusCode)
      && error.statusCode >= 400
      && error.statusCode <= 599
      ? error.statusCode
      : 500;
    const message = statusCode >= 500
      ? 'Unable to complete vegetation analysis request.'
      : error.message || 'Vegetation analysis request failed.';

    console.error('Vegetation analysis request failed:', error.message);
    sendError(res, message, statusCode);
  }
});

export default router;