import { Router } from 'express';
import {
  getActiveFires,
  getFireRisk,
  getFireHistory,
  getBurnedArea,
  getFireWeather,
} from '../services/fire.service.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = Router();

const validateFireRequest = (req, res, next) => {
  const body = req.body;
  
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }
  
  if (typeof body.latitude !== 'number' || !Number.isFinite(body.latitude) || body.latitude < -90 || body.latitude > 90) {
    sendError(res, 'Valid latitude is required (between -90 and 90).', 400);
    return;
  }
  
  if (typeof body.longitude !== 'number' || !Number.isFinite(body.longitude) || body.longitude < -180 || body.longitude > 180) {
    sendError(res, 'Valid longitude is required (between -180 and 180).', 400);
    return;
  }
  
  if (!body.regionName || typeof body.regionName !== 'string' || body.regionName.trim().length === 0) {
    sendError(res, 'regionName is required.', 400);
    return;
  }
  
  next();
};

router.post('/active', validateFireRequest, async (req, res) => {
  try {
    const result = await getActiveFires({
      regionName: req.body.regionName,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      days: req.body.days || 1,
      area_km2: req.body.area_km2 || 100,
      source: 'fire-active-route',
    });
    sendSuccess(res, result);
  } catch (error) {
    const statusCode = (typeof error?.statusCode === 'number' && Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode <= 599) ? error.statusCode : 500;
    const message = error?.message || (statusCode === 500 ? 'Unable to complete active fire analysis request.' : 'Active fire analysis request failed.');
    console.error('Active fire analysis request failed:', { message: error?.message, statusCode: error?.statusCode, stack: error?.stack });
    sendError(res, message, statusCode);
  }
});

router.post('/risk', validateFireRequest, async (req, res) => {
  try {
    const result = await getFireRisk({
      regionName: req.body.regionName,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      weather: req.body.weather,
      airQuality: req.body.airQuality,
      vegetation: req.body.vegetation,
      historicalFires: req.body.historicalFires,
      source: 'fire-risk-route',
    });
    sendSuccess(res, result);
  } catch (error) {
    const statusCode = (typeof error?.statusCode === 'number' && Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode <= 599) ? error.statusCode : 500;
    const message = error?.message || (statusCode === 500 ? 'Unable to complete fire risk analysis request.' : 'Fire risk analysis request failed.');
    console.error('Fire risk analysis request failed:', { message: error?.message, statusCode: error?.statusCode, stack: error?.stack });
    sendError(res, message, statusCode);
  }
});

router.post('/history', validateFireRequest, async (req, res) => {
  try {
    const result = await getFireHistory({
      regionName: req.body.regionName,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      days: req.body.days || 365,
      area_km2: req.body.area_km2 || 5000,
      source: 'fire-history-route',
    });
    sendSuccess(res, result);
  } catch (error) {
    const statusCode = (typeof error?.statusCode === 'number' && Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode <= 599) ? error.statusCode : 500;
    const message = error?.message || (statusCode === 500 ? 'Unable to complete fire history analysis request.' : 'Fire history analysis request failed.');
    console.error('Fire history analysis request failed:', { message: error?.message, statusCode: error?.statusCode, stack: error?.stack });
    sendError(res, message, statusCode);
  }
});

router.post('/burned-area', validateFireRequest, async (req, res) => {
  try {
    const result = await getBurnedArea({
      regionName: req.body.regionName,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      source: 'fire-burned-area-route',
    });
    sendSuccess(res, result);
  } catch (error) {
    const statusCode = (typeof error?.statusCode === 'number' && Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode <= 599) ? error.statusCode : 500;
    const message = error?.message || (statusCode === 500 ? 'Unable to complete burned area analysis request.' : 'Burned area analysis request failed.');
    console.error('Burned area analysis request failed:', { message: error?.message, statusCode: error?.statusCode, stack: error?.stack });
    sendError(res, message, statusCode);
  }
});

router.post('/weather', validateFireRequest, async (req, res) => {
  try {
    const result = await getFireWeather({
      regionName: req.body.regionName,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      weather: req.body.weather,
      source: 'fire-weather-route',
    });
    sendSuccess(res, result);
  } catch (error) {
    const statusCode = (typeof error?.statusCode === 'number' && Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode <= 599) ? error.statusCode : 500;
    const message = error?.message || (statusCode === 500 ? 'Unable to complete fire weather analysis request.' : 'Fire weather analysis request failed.');
    console.error('Fire weather analysis request failed:', { message: error?.message, statusCode: error?.statusCode, stack: error?.stack });
    sendError(res, message, statusCode);
  }
});

export default router;