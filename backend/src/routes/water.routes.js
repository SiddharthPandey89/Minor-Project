import express from 'express';
import config from '../config/env.js';
import { BadRequestError } from '../utils/errors.js';
import { getPrecipitationAnalysis } from '../services/analysis.service.js';

const router = express.Router();

const ML_SERVICE_URL = String(config.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');
const ML_WATER_SURFACE_URL = `${ML_SERVICE_URL}/api/v1/water/surface-water`;
const ML_WATER_BODIES_URL = `${ML_SERVICE_URL}/api/v1/water/nearby-bodies`;
const ML_WATER_BODIES_TIMEOUT_MS = 130000; // 130 seconds for Overpass API (with retries)
const ML_REQUEST_TIMEOUT_MS = 120000; // 2 minutes for ML processing

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const createServiceError = (message, statusCode, extra = {}) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  Object.assign(error, extra);
  return error;
};

const toCoordinate = (value, name, minimum, maximum) => {
  if (
    value === null
    || value === undefined
    || (typeof value === 'string' && value.trim().length === 0)
    || (typeof value !== 'string' && typeof value !== 'number')
  ) {
    throw new BadRequestError(`${name} is required.`);
  }

  const coordinate = typeof value === 'string' ? Number(value.trim()) : value;
  if (!Number.isFinite(coordinate) || coordinate < minimum || coordinate > maximum) {
    throw new BadRequestError(`${name} must be between ${minimum} and ${maximum}.`);
  }

  return coordinate;
};

const postJson = async (url, body, { serviceName = 'ML service', timeoutMs = ML_REQUEST_TIMEOUT_MS } = {}) => {
  let lastError;
  for (let attempt = 0; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const message = payload?.message || payload?.detail || `${serviceName} returned HTTP ${response.status}.`;
        const retryable = response.status === 408 || response.status === 429 || response.status >= 500;
        const error = createServiceError(message, response.status, {
          transient: retryable,
          upstreamStatus: response.status,
          upstreamPayload: payload,
        });
        console.error(`${serviceName} request failed`, {
          url,
          attempt: attempt + 1,
          status: response.status,
          message,
        });
        if (retryable && attempt < 2) {
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw error;
      }

      if (!payload || typeof payload !== 'object') {
        throw createServiceError(`${serviceName} returned an invalid response payload.`, 502);
      }

      return payload;
    } catch (error) {
      const timedOut = error?.name === 'AbortError' || error?.name === 'TimeoutError';
      const networkError = timedOut || error?.code === 'ECONNREFUSED' || error?.code === 'ENOTFOUND' || error?.cause?.code;
      if (timedOut || (!error?.statusCode && networkError)) {
        const message = timedOut
          ? `${serviceName} request timed out.`
          : `Unable to connect to ${serviceName}.`;
        lastError = createServiceError(message, timedOut ? 504 : 503, { transient: true });
        console.error(`${serviceName} connectivity failure`, {
          url,
          attempt: attempt + 1,
          timedOut,
          code: error?.code || error?.cause?.code || null,
          message: error?.message,
        });
        if (attempt < 2) {
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      if (error?.statusCode) {
        throw error;
      }

      lastError = createServiceError(error?.message || `${serviceName} request failed.`, 502);
      console.error(`${serviceName} unexpected failure`, { url, attempt: attempt + 1, message: error?.message });
      if (attempt < 2) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw lastError || createServiceError(`${serviceName} request failed.`, 502);
};

const CACHE_TTL_MS = 3600000; // 60 minutes
const waterSurfaceCache = new Map();
const waterBodiesCache = new Map();
const inFlightRequests = new Map();

const cacheKey = (kind, latitude, longitude, extra = '') =>
  `${kind}|${latitude.toFixed(4)}|${longitude.toFixed(4)}|${extra}`;

const getCached = (cache, key) => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.value;
};

const setCached = (cache, key, value) => {
  cache.set(key, { value, timestamp: Date.now() });
};

const withDedupAndCache = async (kind, key, factory, bypassCache = false) => {
  if (!bypassCache) {
    const cache = kind === 'surface-water' ? waterSurfaceCache : waterBodiesCache;
    const cached = getCached(cache, key);
    if (cached !== null) return cached;
  }

  const inFlight = inFlightRequests.get(key);
  if (inFlight) return inFlight;

  const promise = factory().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  const result = await promise;
  const cache = kind === 'surface-water' ? waterSurfaceCache : waterBodiesCache;
  setCached(cache, key, result);
  return result;
};

const unavailableResponse = (kind, reason, details = {}) => ({
  success: true,
  data_available: false,
  region: details.region || {},
  [kind === 'surface-water' ? 'surface_water' : 'water_bodies']: null,
  data_source: kind === 'surface-water' ? 'Sentinel-2 L2A (MNDWI)' : 'OpenStreetMap Overpass API',
  dataset: kind === 'surface-water' ? 'Sentinel-2 MultiSpectral Instrument (MSI), Level-2A' : 'OpenStreetMap water features',
  confidence: null,
  confidence_note: 'No confidence estimate available.',
  unavailable_reason: reason,
  ...details,
});

/**
 * POST /api/water/surface-water
 * Get surface water coverage analysis using Sentinel-2 MNDWI
 * Body: { latitude: number, longitude: number, area_km2?: number, bypass_cache?: boolean }
 */
router.post('/surface-water', async (req, res) => {
  try {
    const { latitude, longitude, area_km2 = 1.0, bypass_cache = false } = req.body;

    const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
    const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

    if (typeof area_km2 !== 'number' || !Number.isFinite(area_km2) || area_km2 <= 0 || area_km2 > 100) {
      throw new BadRequestError('area_km2 must be a number between 0.1 and 100.');
    }

    const key = cacheKey('surface-water', validLatitude, validLongitude, `${area_km2}`);

    const payload = await withDedupAndCache('surface-water', key, async () =>
      postJson(ML_WATER_SURFACE_URL, {
        latitude: validLatitude,
        longitude: validLongitude,
        area_km2,
        bypass_cache,
      }, { serviceName: 'Surface water analysis service', timeoutMs: ML_REQUEST_TIMEOUT_MS })
    , bypass_cache);

    if (payload?.data_available !== true) {
      return res.json({
        success: true,
        data: unavailableResponse('surface-water', payload?.unavailable_reason || 'No surface water data available.', {
          region: payload?.region || { latitude: validLatitude, longitude: validLongitude, area_km2 },
          resolution_m: 10,
          scene_ids: payload?.scene_ids || [],
          observation_dates: payload?.observation_dates || [],
          scene_count: 0,
          reason_code: payload?.reason_code,
        }),
      });
    }

    res.json({
      success: true,
      data: {
        ...payload,
        region: {
          ...payload.region,
          latitude: validLatitude,
          longitude: validLongitude,
        },
        retrievedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Surface water analysis error:', error);
    const statusCode = error?.statusCode || 500;
    res.status(statusCode).json({
      error: 'Surface water analysis failed',
      message: error?.message || 'Failed to retrieve surface water data',
      transient: error?.transient === true,
    });
  }
});

/**
 * POST /api/water/nearby-bodies
 * Get nearby water bodies from OpenStreetMap
 * Body: { latitude: number, longitude: number, radius_km?: number, max_results?: number, bypass_cache?: boolean }
 */
router.post('/nearby-bodies', async (req, res) => {
  try {
    const { latitude, longitude, radius_km = 10.0, max_results = 50, bypass_cache = false } = req.body;

    const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
    const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

    if (typeof radius_km !== 'number' || !Number.isFinite(radius_km) || radius_km <= 0 || radius_km > 50) {
      throw new BadRequestError('radius_km must be a number between 0.1 and 50.');
    }
    if (typeof max_results !== 'number' || !Number.isInteger(max_results) || max_results < 1 || max_results > 200) {
      throw new BadRequestError('max_results must be an integer between 1 and 200.');
    }

    const key = cacheKey('water-bodies', validLatitude, validLongitude, `${radius_km}|${max_results}`);

    const payload = await withDedupAndCache('water-bodies', key, async () =>
      postJson(ML_WATER_BODIES_URL, {
        latitude: validLatitude,
        longitude: validLongitude,
        radius_km,
        max_results,
        bypass_cache,
      }, { serviceName: 'Water bodies service', timeoutMs: ML_WATER_BODIES_TIMEOUT_MS })
    , bypass_cache);

    if (payload?.data_available !== true) {
      return res.json({
        success: true,
        data: unavailableResponse('water-bodies', payload?.unavailable_reason || 'No water bodies found.', {
          region: payload?.region || { latitude: validLatitude, longitude: validLongitude, search_radius_km: radius_km },
          total_found: 0,
          search_radius_km: radius_km,
          attribution: '© OpenStreetMap contributors',
          license: 'ODbL 1.0',
        }),
      });
    }

    res.json({
      success: true,
      data: {
        ...payload,
        region: {
          ...payload.region,
          latitude: validLatitude,
          longitude: validLongitude,
        },
        retrievedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Water bodies analysis error:', error);
    const statusCode = error?.statusCode || 500;
    res.status(statusCode).json({
      error: 'Water bodies analysis failed',
      message: error?.message || 'Failed to retrieve water bodies data',
      transient: error?.transient === true,
    });
  }
});

/**
 * POST /api/water/precipitation
 * Get precipitation data (historical and forecast) for a location
 * Body: { latitude: number, longitude: number }
 */
router.post('/precipitation', async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
    const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

    const result = await getPrecipitationAnalysis({
      latitude: validLatitude,
      longitude: validLongitude,
    });

    const { historical, forecast, dataProvider, retrievedAt } = result;

    res.json({
      success: true,
      data: {
        historical,
        forecast,
        units: {
          precipitation: 'mm',
          dailyPrecipitation: 'mm',
        },
        dataProvider,
        retrievedAt,
      },
    });
  } catch (error) {
    console.error('Water precipitation analysis error:', error);
    const statusCode = error?.statusCode || 500;
    res.status(statusCode).json({
      error: 'Water precipitation analysis failed',
      message: error?.message || 'Failed to retrieve precipitation data',
      transient: error?.transient === true,
    });
  }
});

export default router;