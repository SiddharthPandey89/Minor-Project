import { Router } from 'express';
import config from '../config/env.js';
import { sendError, sendSuccess } from '../utils/response.js';

const router = Router();
const ML_SERVICE_URL = String(config.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');
const ML_ELEVATION_TIMEOUT_MS = 30000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const postJsonWithRetry = async (url, body, { serviceName = 'ML service', timeoutMs = ML_ELEVATION_TIMEOUT_MS, maxRetries = 2 } = {}) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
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
        const error = new Error(message);
        error.statusCode = response.status;
        error.transient = retryable;
        error.upstreamStatus = response.status;
        error.upstreamPayload = payload;
        console.error(`${serviceName} request failed`, {
          url,
          attempt: attempt + 1,
          status: response.status,
          message,
        });
        if (retryable && attempt < maxRetries) {
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw error;
      }

      if (!payload || typeof payload !== 'object') {
        throw new Error(`${serviceName} returned an invalid response payload.`);
      }

      return payload;
    } catch (error) {
      const timedOut = error?.name === 'AbortError' || error?.name === 'TimeoutError';
      const networkError = timedOut || error?.code === 'ECONNREFUSED' || error?.code === 'ENOTFOUND' || error?.cause?.code;
      if (timedOut || (!error?.statusCode && networkError)) {
        const message = timedOut
          ? `${serviceName} request timed out.`
          : `Unable to connect to ${serviceName}.`;
        lastError = new Error(message);
        lastError.statusCode = timedOut ? 504 : 503;
        lastError.transient = true;
        console.error(`${serviceName} connectivity failure`, {
          url,
          attempt: attempt + 1,
          timedOut,
          code: error?.code || error?.cause?.code || null,
          message: error?.message,
        });
        if (attempt < maxRetries) {
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      if (error?.statusCode) {
        throw error;
      }

      lastError = new Error(error?.message || `${serviceName} request failed.`);
      lastError.statusCode = 502;
      console.error(`${serviceName} unexpected failure`, { url, attempt: attempt + 1, message: error?.message });
      if (attempt < maxRetries) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw lastError || new Error(`${serviceName} request failed.`);
};

router.post('/', async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  try {
    const payload = await postJsonWithRetry(
      `${ML_SERVICE_URL}/api/v1/elevation/analyze`,
      { latitude: body.latitude, longitude: body.longitude },
      { serviceName: 'Elevation analysis service', timeoutMs: ML_ELEVATION_TIMEOUT_MS }
    );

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
    const statusCode = error?.statusCode || 500;
    sendError(res, error?.message || 'Unable to reach elevation service.', statusCode);
  }
});

export default router;
