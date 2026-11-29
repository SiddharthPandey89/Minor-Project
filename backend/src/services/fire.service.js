import config from '../config/env.js';
import { sendError, sendSuccess } from '../utils/response.js';
import { createHash } from 'crypto';

const FIRMS_API_BASE = 'https://firms.modaps.eosdis.nasa.gov/api';
const PC_STAC_API = 'https://planetarycomputer.microsoft.com/api/stac/v1';
const REQUEST_TIMEOUT_MS = 30000; // 30s for most endpoints
const FIRE_HISTORY_TIMEOUT_MS = 300000; // 5 minutes for fire history (many API calls)
const FIRE_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes for active/risk/history/weather
const BURNED_AREA_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour for burned area (changes less frequently)

const fireCache = new Map();
const fireInFlight = new Map();

const hashObj = (obj) => {
  if (!obj) return 'none';
  const deepSort = (val) => {
    if (Array.isArray(val)) return val.map(deepSort);
    if (val !== null && typeof val === 'object') {
      return Object.keys(val)
        .sort()
        .reduce((acc, key) => { acc[key] = deepSort(val[key]); return acc; }, {});
    }
    return val;
  };
  const str = JSON.stringify(deepSort(obj));
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
};

const fireCacheKey = (type, latitude, longitude, params = '') =>
  `fire|${type}|${Number(latitude).toFixed(4)}|${Number(longitude).toFixed(4)}|${params}`;

const getMapKey = () => {
  const key = config.NASA_FIRMS_MAP_KEY;
  if (!key || key.trim().length === 0) {
    return null;
  }
  return key.trim();
};

const createServiceError = (message, statusCode, extra = {}) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  Object.assign(error, extra);
  return error;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchWithTimeout = async (url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
};

const parseRetryAfterMs = (response) => {
  const header = response.headers?.get?.('retry-after');
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 60000);
  }
  const date = Date.parse(header);
  if (Number.isFinite(date)) {
    return Math.min(Math.max(date - Date.now(), 0), 60000);
  }
  return null;
};

const buildFirmsUrl = (endpoint, params) => {
  const mapKey = getMapKey();
  if (!mapKey) {
    throw createServiceError('NASA FIRMS MAP_KEY is not configured. Please set NASA_FIRMS_MAP_KEY environment variable.', 503, { noKey: true });
  }

  // NASA FIRMS area/csv NRT endpoint: /api/area/csv/MAP_KEY/SOURCE/AREA/DAY_RANGE
  // NASA FIRMS area/csv Archive endpoint: /api/area/csv/MAP_KEY/SOURCE/AREA/DAY_RANGE/DATE
  if (endpoint === 'area/csv') {
    const { source, area, day, date } = params;
    let url = `${FIRMS_API_BASE}/${endpoint}/${mapKey}/${source}/${area}/${day}`;
    if (date) {
      url += `/${date}`;
    }
    return url;
  }

  // Fallback for other endpoints (if any) using query parameters
  const url = new URL(`${FIRMS_API_BASE}/${mapKey}/${endpoint}`);
  url.search = new URLSearchParams(params);
  return url;
};

const getCached = (key, customTtl = null) => {
  const entry = fireCache.get(key);
  if (!entry) return null;
  const ttl = customTtl || FIRE_CACHE_TTL_MS;
  if (Date.now() - entry.timestamp > ttl) {
    fireCache.delete(key);
    return null;
  }
  return entry.value;
};

const setCached = (key, value, customTtl = null) => {
  fireCache.set(key, { value, timestamp: Date.now() });
};

const withDedupAndCache = async (key, factory, bypassCache = false, customTtl = null) => {
  if (!bypassCache) {
    const cached = getCached(key, customTtl);
    if (cached !== null) {
      console.log(`[FIRE CACHE HIT] ${key}`);
      return cached;
    }
  }

  const inFlight = fireInFlight.get(key);
  if (inFlight) {
    console.log(`[FIRE DEDUP] Waiting for in-flight request: ${key}`);
    return inFlight;
  }

  const startTime = Date.now();
  console.log(`[FIRE REQUEST START] ${key}`);
  
  const promise = factory()
    .finally(() => {
      fireInFlight.delete(key);
      console.log(`[FIRE REQUEST COMPLETE] ${key} - ${Date.now() - startTime}ms`);
    });
  fireInFlight.set(key, promise);
  const result = await promise;
  setCached(key, result, customTtl);
  return result;
};

async function getActiveFires({ regionName, latitude, longitude, days = 1, area_km2 = 100, source = 'fire-route' } = {}) {
  const validLatitude = Number(latitude);
  const validLongitude = Number(longitude);
  
  if (!Number.isFinite(validLatitude) || validLatitude < -90 || validLatitude > 90) {
    throw createServiceError('Invalid latitude.', 400);
  }
  if (!Number.isFinite(validLongitude) || validLongitude < -180 || validLongitude > 180) {
    throw createServiceError('Invalid longitude.', 400);
  }
  if (!Number.isFinite(days) || days < 1 || days > 5) {
    throw createServiceError('Days must be between 1 and 5 (NRT API limit).', 400);
  }
  if (!Number.isFinite(area_km2) || area_km2 <= 0 || area_km2 > 10000) {
    throw createServiceError('Area must be between 0.1 and 10000 km².', 400);
  }

  const key = fireCacheKey('active', validLatitude, validLongitude, `days=${days}|area=${area_km2}`);
  
  return withDedupAndCache(key, async () => {
    const sideKm = Math.sqrt(area_km2);
    const halfLat = sideKm / 111.32 / 2;
    const halfLon = sideKm / (111.32 * Math.max(Math.cos(validLatitude * Math.PI / 180), 0.01)) / 2;
    
    const bbox = [
      Number((validLongitude - halfLon).toFixed(4)),
      Number((validLatitude - halfLat).toFixed(4)),
      Number((validLongitude + halfLon).toFixed(4)),
      Number((validLatitude + halfLat).toFixed(4))
    ].join(',');

    // Region center for distance calculations
    const regionCenter = { lat: validLatitude, lon: validLongitude };
    const regionRadiusKm = sideKm / Math.sqrt(2); // Approximate radius of the square

    let lastError;
    for (let attempt = 0; attempt <= 2; attempt++) {
      try {
        const url = buildFirmsUrl('area/csv', {
          source: 'VIIRS_NOAA20_NRT',
          area: bbox,
          day: String(days),
        });

        console.log('[FIRE] Requesting NASA FIRMS:', url);
        
        const response = await fetchWithTimeout(url);
        
        if (response.status === 429) {
          const retryAfterMs = parseRetryAfterMs(response);
          throw createServiceError('NASA FIRMS API rate limited.', 429, { retryAfterMs, provider: 'nasa-firms' });
        }
        
        if (!response.ok) {
          const errorBody = await response.text().catch(() => 'Unable to read error body');
          console.error('[FIRE] NASA FIRMS API error:', response.status, errorBody);
          throw createServiceError(`NASA FIRMS API returned HTTP ${response.status}: ${errorBody}`, response.status >= 500 ? 502 : response.status, { provider: 'nasa-firms' });
        }

        const csvText = await response.text();
        let fires = parseFirmsCsv(csvText);
        
        // Enhance each fire detection with distance and proximity info
        fires = fires.map(fire => ({
          ...fire,
          distance_from_center_km: calculateDistance(regionCenter.lat, regionCenter.lon, fire.latitude, fire.longitude),
          inside_region: isInsideRegion(fire.latitude, fire.longitude, regionCenter.lat, regionCenter.lon, halfLat, halfLon),
        }));

        // Day-wise aggregation
        const dayWiseStats = aggregateDaily(fires);
        
        // Proximity breakdown
        const proximity = {
          inside_region: fires.filter(f => f.inside_region).length,
          outside_region: fires.filter(f => !f.inside_region).length,
          within_5km: fires.filter(f => f.distance_from_center_km <= 5).length,
          within_10km: fires.filter(f => f.distance_from_center_km <= 10).length,
          within_25km: fires.filter(f => f.distance_from_center_km <= 25).length,
          within_50km: fires.filter(f => f.distance_from_center_km <= 50).length,
          nearest_detection_km: fires.length > 0 ? Math.min(...fires.map(f => f.distance_from_center_km)) : null,
        };

        return {
          region: { name: regionName, latitude: validLatitude, longitude: validLongitude, area_km2, radius_km: Math.round(regionRadiusKm * 100) / 100 },
          active_fires: fires.slice(0, 500), // Limit for response size
          detection_count: fires.length,
          day_wise_stats: dayWiseStats,
          proximity_breakdown: proximity,
          period_days: days,
          data_source: 'NASA FIRMS VIIRS NOAA-20 NRT',
          satellite: 'VIIRS',
          retrievedAt: new Date().toISOString(),
        };
      } catch (error) {
        lastError = error;
        if (error?.statusCode && error.statusCode >= 400 && error.statusCode < 500 && error.statusCode !== 429) {
          throw error;
        }
        if (attempt < 2) {
          await sleep(1000 * (attempt + 1));
        }
      }
    }
    throw lastError;
  }, false);
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c * 100) / 100;
}

function isInsideRegion(lat, lon, centerLat, centerLon, halfLat, halfLon) {
  return lat >= (centerLat - halfLat) && lat <= (centerLat + halfLat) &&
         lon >= (centerLon - halfLon) && lon <= (centerLon + halfLon);
}

function aggregateDaily(fires) {
  const daily = {};
  fires.forEach(fire => {
    if (!fire.acq_date) return;
    if (!daily[fire.acq_date]) {
      daily[fire.acq_date] = { count: 0, max_frp: 0, total_frp: 0, satellites: new Set(), confidences: [] };
    }
    daily[fire.acq_date].count++;
    if (fire.frp > daily[fire.acq_date].max_frp) daily[fire.acq_date].max_frp = fire.frp;
    daily[fire.acq_date].total_frp += fire.frp || 0;
    if (fire.satellite) daily[fire.acq_date].satellites.add(fire.satellite);
    if (fire.confidence && !isNaN(parseInt(fire.confidence))) {
      daily[fire.acq_date].confidences.push(parseInt(fire.confidence));
    }
  });
  
  return Object.entries(daily)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({
      date,
      detection_count: data.count,
      max_frp: data.max_frp,
      avg_frp: data.count > 0 ? Math.round(data.total_frp / data.count * 100) / 100 : 0,
      satellites: Array.from(data.satellites),
      avg_confidence: data.confidences.length > 0 ? Math.round(data.confidences.reduce((a,b) => a+b, 0) / data.confidences.length) : null,
    }));
}

async function getFireRisk({ regionName, latitude, longitude, weather, airQuality, vegetation, historicalFires, source = 'fire-route' } = {}) {
  const validLatitude = Number(latitude);
  const validLongitude = Number(longitude);
  
  if (!Number.isFinite(validLatitude) || validLatitude < -90 || validLatitude > 90) {
    throw createServiceError('Invalid latitude.', 400);
  }
  if (!Number.isFinite(validLongitude) || validLongitude < -180 || validLongitude > 180) {
    throw createServiceError('Invalid longitude.', 400);
  }

  // Only hash weather, airQuality, vegetation for cache key - historicalFires is optional and slow
  const inputHash = hashObj({ weather, airQuality, vegetation });
  const key = fireCacheKey('risk', validLatitude, validLongitude, `inputs=${inputHash}`);
  
  return withDedupAndCache(key, async () => {
    const risk = calculateFireRisk(weather, airQuality, vegetation, historicalFires);
    
    return {
      region: { name: regionName, latitude: validLatitude, longitude: validLongitude },
      fire_risk: risk,
      data_source: 'Environmental Fire Risk Assessment (modelled)',
      methodology: 'Multi-factor index: Temperature (30), Humidity (25), Wind (15), Precipitation (10), Air Quality (10), Vegetation/NDVI (15), Land Cover (10), Historical Fires (15). Normalized to 0-100 scale.',
      retrievedAt: new Date().toISOString(),
    };
  }, false);
}

async function getFireHistory({ regionName, latitude, longitude, days = 365, area_km2 = 5000, source = 'fire-route' } = {}) {
  const validLatitude = Number(latitude);
  const validLongitude = Number(longitude);
  
  if (!Number.isFinite(validLatitude) || validLatitude < -90 || validLatitude > 90) {
    throw createServiceError('Invalid latitude.', 400);
  }
  if (!Number.isFinite(validLongitude) || validLongitude < -180 || validLongitude > 180) {
    throw createServiceError('Invalid longitude.', 400);
  }
  if (!Number.isFinite(days) || days < 1 || days > 3650) {
    throw createServiceError('Days must be between 1 and 3650.', 400);
  }
  if (!Number.isFinite(area_km2) || area_km2 < 1 || area_km2 > 1000000) {
    throw createServiceError('Area must be between 1 and 1,000,000 km².', 400);
  }

  const key = fireCacheKey('history', validLatitude, validLongitude, `days=${days},area=${area_km2}`);
  
  return withDedupAndCache(key, async () => {
    const sideKm = Math.sqrt(area_km2);
    const halfLat = sideKm / 111.32 / 2;
    const halfLon = sideKm / (111.32 * Math.max(Math.cos(validLatitude * Math.PI / 180), 0.01)) / 2;
    
    const bbox = [
      Number((validLongitude - halfLon).toFixed(4)),
      Number((validLatitude - halfLat).toFixed(4)),
      Number((validLongitude + halfLon).toFixed(4)),
      Number((validLatitude + halfLat).toFixed(4))
    ].join(',');

    // Use FIRMS Archive API (_SP sources) for historical data
    // Chunk into 5-day blocks as per API limits
    const endDate = new Date();
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - days);
    
    // Archive sources: VIIRS_NOAA20_SP, VIIRS_SNPP_SP, MODIS_SP
    const archiveSources = ['VIIRS_NOAA20_SP', 'VIIRS_SNPP_SP', 'MODIS_SP'];
    const allFires = [];
    const errors = [];
    
    // Process in chunks of 5 days (API limit for archive)
    const chunkDays = 5;
    let currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const chunkEnd = new Date(currentDate);
      chunkEnd.setDate(chunkEnd.getDate() + chunkDays - 1);
      if (chunkEnd > endDate) chunkEnd.setTime(endDate.getTime());
      
      const dateStr = formatDateForArchive(currentDate);
      
      // Try each source for this date chunk
      for (const src of archiveSources) {
        try {
          const url = buildFirmsUrl('area/csv', {
            source: src,
            area: bbox,
            day: String(chunkDays),
            date: dateStr,
          });
          
          console.log(`[FIRE] Requesting FIRMS Archive (${src}):`, url);
          
const response = await fetchWithTimeout(url, {}, FIRE_HISTORY_TIMEOUT_MS);
          
          if (response.status === 429) {
            const retryAfterMs = parseRetryAfterMs(response);
            throw createServiceError('NASA FIRMS Archive API rate limited.', 429, { retryAfterMs, provider: 'nasa-firms-archive' });
          }
          
          if (!response.ok) {
            const errorBody = await response.text().catch(() => 'Unable to read error body');
            // 404 is expected for dates with no data
            if (response.status === 404) {
              console.log(`[FIRE] No data for ${src} on ${dateStr}`);
              break; // Try next date chunk
            }
            throw createServiceError(`FIRMS Archive API (${src}) returned HTTP ${response.status}: ${errorBody}`, response.status >= 500 ? 502 : response.status, { provider: 'nasa-firms-archive' });
          }
          
          const csvText = await response.text();
          const fires = parseFirmsCsv(csvText);
          
          // Add source info to each fire
          fires.forEach(f => f.archive_source = src);
          allFires.push(...fires);
          
          // Small delay between requests to be nice to the API
          await sleep(200);
        } catch (error) {
          if (error?.statusCode === 404) {
            // No data for this source/date - continue to next source
            continue;
          }
          errors.push({ source: src, date: dateStr, error: error.message });
          // Continue with other sources
        }
      }
      
      currentDate.setDate(currentDate.getDate() + chunkDays);
    }
    
    // Deduplicate by detection_timestamp (some fires may appear in multiple sources)
    const uniqueFires = deduplicateFires(allFires);
    
    const monthlyStats = aggregateMonthly(uniqueFires);
    const yearlyStats = aggregateYearly(uniqueFires);
    
    // Also get recent NRT data for the last 10 days to ensure we have latest
    let nrtFires = [];
    try {
      const nrtUrl = buildFirmsUrl('area/csv', {
        source: 'VIIRS_NOAA20_NRT',
        area: bbox,
        day: '10',
      });
      const nrtResponse = await fetchWithTimeout(nrtUrl, {}, FIRE_HISTORY_TIMEOUT_MS);
      if (nrtResponse.ok) {
        const nrtCsv = await nrtResponse.text();
        nrtFires = parseFirmsCsv(nrtCsv);
      }
    } catch (e) {
      console.warn('[FIRE] NRT recent data fetch failed:', e.message);
    }
    
    // Combine and deduplicate again
    const combinedFires = deduplicateFires([...uniqueFires, ...nrtFires]);
    
    return {
      region: { name: regionName, latitude: validLatitude, longitude: validLongitude, area_km2 },
      historical_fires: combinedFires.slice(0, 2000),
      total_detections: combinedFires.length,
      monthly_activity: monthlyStats,
      yearly_activity: yearlyStats,
      period_days: days,
      data_source: 'NASA FIRMS Archive (VIIRS_NOAA20_SP, VIIRS_SNPP_SP, MODIS_SP) + NRT (last 10 days)',
      satellites: ['VIIRS_NOAA20', 'VIIRS_SNPP', 'MODIS'],
      note: `Retrieved ${archiveSources.length} archive sources in ${Math.ceil(days/5)} chunks. ${errors.length > 0 ? `${errors.length} source/date combinations had errors (see errors array).` : 'All chunks retrieved successfully.'}`,
      errors: errors.length > 0 ? errors : undefined,
      retrievedAt: new Date().toISOString(),
    };
  }, false);
}

function formatDateForArchive(date) {
  // FIRMS Archive expects YYYY-MM-DD format
  return date.toISOString().split('T')[0];
}

function deduplicateFires(fires) {
  const seen = new Map();
  fires.forEach(fire => {
    const key = fire.detection_timestamp || `${fire.acq_date}_${fire.acq_time}_${fire.latitude}_${fire.longitude}`;
    if (!seen.has(key) || (fire.frp || 0) > (seen.get(key).frp || 0)) {
      seen.set(key, fire);
    }
  });
  return Array.from(seen.values());
}

async function getBurnedArea({ regionName, latitude, longitude, source = 'fire-route' } = {}) {
  const validLatitude = Number(latitude);
  const validLongitude = Number(longitude);
  
  if (!Number.isFinite(validLatitude) || validLatitude < -90 || validLatitude > 90) {
    throw createServiceError('Invalid latitude.', 400);
  }
  if (!Number.isFinite(validLongitude) || validLongitude < -180 || validLongitude > 180) {
    throw createServiceError('Invalid longitude.', 400);
  }

  const key = fireCacheKey('burned', validLatitude, validLongitude);
  
  return withDedupAndCache(key, async () => {
    // Create a bounding box for the region (10km radius)
    const radiusKm = 10;
    const halfLat = radiusKm / 111.32;
    const halfLon = radiusKm / (111.32 * Math.max(Math.cos(validLatitude * Math.PI / 180), 0.01));
    
    const bbox = [
      validLongitude - halfLon,
      validLatitude - halfLat,
      validLongitude + halfLon,
      validLatitude + halfLat
    ];
    
    // Query Microsoft Planetary Computer STAC for MODIS MCD64A1
    const stacUrl = `${PC_STAC_API}/search`;
    const searchBody = {
      collections: ['modis-64A1-061'],
      bbox: bbox,
      datetime: `${new Date(Date.now() - 365*24*60*60*1000).toISOString().split('T')[0]}/${new Date().toISOString().split('T')[0]}`,
      limit: 100,
    };
    
    let burnedAreaResult = {
      available: false,
      total_hectares: null,
      total_km2: null,
      monthly_burned_area: [],
      burn_dates: [],
      scenes_found: 0,
      message: 'Unable to retrieve burned area data from Planetary Computer STAC.',
      note: 'Burned area requires MODIS MCD64A1 Collection 6.1 data. Access via Microsoft Planetary Computer STAC API. Accurate burned area requires raster analysis of GeoTIFFs; scene metadata alone cannot provide precise burned hectares.',
    };
    
    try {
      const response = await fetchWithTimeout(stacUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(searchBody),
      });
      
      if (response.ok) {
        const stacData = await response.json();
        const items = stacData.features || [];
        
        if (items.length > 0) {
          // Process items to extract scene metadata
          // Note: Actual pixel-level burned area analysis requires downloading and processing GeoTIFFs
          // This endpoint provides scene metadata only - not calculated burned area
          const monthlyScenes = {};
          const burnDates = [];
          
          items.forEach(item => {
            const props = item.properties || {};
            const datetime = props.datetime || props.start_datetime;
            if (datetime) {
              const month = datetime.slice(0, 7);
              const date = datetime.slice(0, 10);
              if (!monthlyScenes[month]) monthlyScenes[month] = { count: 0 };
              monthlyScenes[month].count++;
              if (!burnDates.includes(date)) burnDates.push(date);
            }
          });
          
          const monthlyStats = Object.entries(monthlyScenes)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([month, data]) => ({
              month,
              scenes_available: data.count,
              note: 'Scene count only. Burned area requires raster analysis of GeoTIFFs.',
            }));
          
          burnedAreaResult = {
            available: true,
            total_hectares: null,
            total_km2: null,
            monthly_burned_area: monthlyStats,
            burn_dates: burnDates.sort(),
            scenes_found: items.length,
            message: `Found ${items.length} MCD64A1 scenes covering the region. Burned area cannot be calculated from scene metadata alone - requires raster analysis.`,
            note: 'Values are not estimated. Accurate burned area requires downloading and processing MODIS MCD64A1 GeoTIFFs for each scene.',
            data_source: 'MODIS MCD64A1 Collection 6.1 via Microsoft Planetary Computer STAC',
          };
        }
      } else {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.warn('[FIRE] PC STAC search failed:', response.status, errorText);
        burnedAreaResult.message = `STAC search failed: HTTP ${response.status}`;
      }
    } catch (error) {
      console.warn('[FIRE] Burned area STAC query error:', error.message);
      burnedAreaResult.message = `Query error: ${error.message}`;
    }
    
    return {
      region: { name: regionName, latitude: validLatitude, longitude: validLongitude },
      burned_area: burnedAreaResult,
      data_source: 'MODIS MCD64A1 Collection 6.1 via Microsoft Planetary Computer STAC',
      retrievedAt: new Date().toISOString(),
    };
  }, false, BURNED_AREA_CACHE_TTL_MS);
}

async function getFireWeather({ regionName, latitude, longitude, weather, source = 'fire-route' } = {}) {
  const validLatitude = Number(latitude);
  const validLongitude = Number(longitude);
  
  if (!Number.isFinite(validLatitude) || validLatitude < -90 || validLatitude > 90) {
    throw createServiceError('Invalid latitude.', 400);
  }
  if (!Number.isFinite(validLongitude) || validLongitude < -180 || validLongitude > 180) {
    throw createServiceError('Invalid longitude.', 400);
  }

  const inputHash = hashObj(weather);
  const key = fireCacheKey('weather', validLatitude, validLongitude, `inputs=${inputHash}`);
  
  return withDedupAndCache(key, async () => {
    const current = weather?.analysis?.current || {};
    const hourly = weather?.analysis?.hourly || {};
    
    // Calculate additional fire weather indices
    const fireWeatherIndices = calculateFireWeatherIndices(current, hourly);
    
    return {
      region: { name: regionName, latitude: validLatitude, longitude: validLongitude },
      fire_weather: {
        // Current conditions
        temperature: current.temperature ?? null,
        relative_humidity: current.relativeHumidity ?? null,
        wind_speed: current.windSpeed ?? null,
        wind_direction: current.windDirection ?? null,
        wind_gust: current.windGust ?? null,
        precipitation: current.precipitation ?? null,
        precipitation_probability: current.precipitationProbability ?? null,
        cloud_cover: current.cloudCover ?? null,
        pressure: current.pressure ?? null,
        weather_code: current.weatherCode ?? null,
        dew_point: current.dewPoint ?? null,
        visibility: current.visibility ?? null,
        
        // Fire-specific indices
        dryness_index: calculateDrynessIndex(current),
        fire_weather_index: fireWeatherIndices.fwi,
        initial_spread_index: fireWeatherIndices.isi,
        buildup_index: fireWeatherIndices.bui,
        duff_moisture_code: fireWeatherIndices.dmc,
        drought_code: fireWeatherIndices.dc,
        fine_fuel_moisture_code: fireWeatherIndices.ffmc,
        
        // Hourly forecast for next 24h (fire relevant)
        hourly_forecast: hourly.temperature ? hourly.temperature.slice(0, 24).map((temp, i) => ({
          time: hourly.time[i],
          temperature: temp,
          humidity: hourly.relativeHumidity?.[i] ?? null,
          wind_speed: hourly.windSpeed?.[i] ?? null,
          wind_direction: hourly.windDirection?.[i] ?? null,
          precipitation: hourly.precipitation?.[i] ?? null,
          dryness_index: calculateDrynessIndex({
            temperature: temp,
            relativeHumidity: hourly.relativeHumidity?.[i] ?? null,
            precipitation: hourly.precipitation?.[i] ?? null,
          }),
        })) : [],
        
        // Daily forecast summary (7 days)
        daily_summary: weather?.analysis?.daily ? summarizeDailyFireWeather(weather.analysis.daily) : [],
      },
      data_source: 'Open-Meteo (shared from weather analysis)',
      retrievedAt: new Date().toISOString(),
    };
  }, false);
}

function calculateFireWeatherIndices(current, hourly) {
  // Simplified Canadian Forest Fire Weather Index (FWI) System calculations
  // These are approximations - full FWI requires daily noon observations and overwintering
  const temp = current.temperature ?? 20;
  const humidity = current.relativeHumidity ?? 50;
  const wind = current.windSpeed ?? 5;
  const precip = current.precipitation ?? 0;
  
  // Fine Fuel Moisture Code (FFMC) - simplified
  let ffmc = 85; // default
  if (humidity < 100 && temp > -2) {
    const rh = Math.max(humidity, 1);
    const m = 147.2 * (101 - ffmc) / (59.5 + ffmc);
    let m_r = m;
    if (precip > 0.5) {
      const r = precip - 0.5;
      if (m > 150) m_r = m + 42.5 * r * Math.exp(-100 / (251 - m)) * (1 - Math.exp(-6.93 / r));
      else m_r = m + r * (1 - Math.exp(-6.93 / r));
      if (m_r > 250) m_r = 250;
    }
    const k = 0.424 * (1 - Math.exp(-0.0347 * (100 - rh)));
    const m_new = m_r / (1 + k);
    ffmc = (59.5 * (250 - m_new)) / (147.2 + m_new);
    ffmc = Math.max(0, Math.min(101, ffmc));
  }
  
  // Duff Moisture Code (DMC) - simplified
  let dmc = 20;
  const dayLength = 12; // approximate
  if (precip > 1.5) {
    const r = precip - 1.5;
    const b = 0.001 * (temp + 273) * (1 - Math.exp(-0.005 * r));
    dmc = dmc * Math.exp(-b * dayLength);
  }
  const k_dmc = 1.894 * (temp + 1.1) * (100 - humidity) * 1e-4 * dayLength;
  dmc = dmc + k_dmc;
  dmc = Math.max(0, dmc);
  
  // Drought Code (DC) - simplified
  let dc = 100;
  if (precip > 2.8) {
    const r = precip - 2.8;
    const b = 0.0001 * (temp + 273) * (1 - Math.exp(-0.0005 * r));
    dc = dc * Math.exp(-b * dayLength);
  }
  const k_dc = 0.001 * (temp + 273) * (100 - humidity) * 1e-4 * dayLength;
  dc = dc + k_dc;
  dc = Math.max(0, dc);
  
  // Initial Spread Index (ISI)
  const f_wind = Math.exp(0.05039 * wind);
  const m_ffmc = 147.2 * (101 - ffmc) / (59.5 + ffmc);
  const isi = 0.208 * f_wind * (1 - Math.exp(-0.0623 * m_ffmc));
  
  // Buildup Index (BUI)
  const bui = 0.8 * dmc * dc / (dmc + 0.4 * dc);
  
  // Fire Weather Index (FWI)
  let fwi;
  if (bui <= 80) {
    fwi = 0.1 * isi * (0.626 * Math.pow(bui, 0.809) + 2);
  } else {
    fwi = 0.1 * isi * (1000 / (25 + 108.64 / Math.exp(0.023 * bui)));
  }
  
  return {
    fwi: Math.round(fwi * 10) / 10,
    isi: Math.round(isi * 10) / 10,
    bui: Math.round(bui * 10) / 10,
    dmc: Math.round(dmc * 10) / 10,
    dc: Math.round(dc * 10) / 10,
    ffmc: Math.round(ffmc * 10) / 10,
  };
}

function summarizeDailyFireWeather(daily) {
  const days = Math.min(7, daily.time?.length || 0);
  const summary = [];
  for (let i = 0; i < days; i++) {
    const tempMax = daily.temperature_2m_max?.[i];
    const tempMin = daily.temperature_2m_min?.[i];
    const humidity = daily.relative_humidity_2m_mean?.[i];
    const wind = daily.wind_speed_10m_max?.[i];
    const precip = daily.precipitation_sum?.[i];
    
    if (tempMax !== undefined && humidity !== undefined) {
      const dryness = calculateDrynessIndex({
        temperature: tempMax,
        relativeHumidity: humidity,
        precipitation: precip ?? 0,
      });
      summary.push({
        date: daily.time[i],
        temp_max: tempMax,
        temp_min: tempMin,
        humidity_mean: humidity,
        wind_max: wind,
        precipitation_sum: precip ?? 0,
        dryness_index: dryness,
      });
    }
  }
  return summary;
}

function parseFirmsCsv(csvText) {
  const lines = csvText.trim().split('\n');
  if (lines.length <= 1) return [];
  
  const headers = lines[0].split(',');
  const fires = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    if (values.length !== headers.length) continue;
    
    const fire = {};
    headers.forEach((header, idx) => {
      fire[header.trim()] = values[idx]?.trim() || '';
    });
    
    fires.push({
      latitude: parseFloat(fire.latitude),
      longitude: parseFloat(fire.longitude),
      brightness: parseFloat(fire.brightness),
      brightness_t31: parseFloat(fire.bright_t31),
      frp: parseFloat(fire.frp),
      scan: parseFloat(fire.scan),
      track: parseFloat(fire.track),
      acq_date: fire.acq_date,
      acq_time: fire.acq_time,
      satellite: fire.satellite,
      instrument: fire.instrument,
      confidence: fire.confidence,
      version: fire.version,
      daynight: fire.daynight,
      detection_timestamp: `${fire.acq_date}T${fire.acq_time.padStart(4, '0').replace(/(\d{2})(\d{2})/, '$1:$2')}:00Z`,
    });
  }
  
  return fires;
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function aggregateMonthly(fires) {
  const monthly = {};
  fires.forEach(fire => {
    if (!fire.acq_date) return;
    const month = fire.acq_date.slice(0, 7);
    if (!monthly[month]) {
      monthly[month] = { count: 0, max_frp: 0, avg_confidence: 0, confidence_sum: 0, confidence_count: 0 };
    }
    monthly[month].count++;
    if (fire.frp > monthly[month].max_frp) monthly[month].max_frp = fire.frp;
    if (fire.confidence && fire.confidence !== '') {
      const conf = parseInt(fire.confidence);
      if (!isNaN(conf)) {
        monthly[month].confidence_sum += conf;
        monthly[month].confidence_count++;
      }
    }
  });
  
  return Object.entries(monthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      detection_count: data.count,
      max_frp: data.max_frp,
      avg_confidence: data.confidence_count > 0 ? Math.round(data.confidence_sum / data.confidence_count) : null,
    }));
}

function aggregateYearly(fires) {
  const yearly = {};
  fires.forEach(fire => {
    if (!fire.acq_date) return;
    const year = fire.acq_date.slice(0, 4);
    if (!yearly[year]) {
      yearly[year] = { count: 0, max_frp: 0 };
    }
    yearly[year].count++;
    if (fire.frp > yearly[year].max_frp) yearly[year].max_frp = fire.frp;
  });
  
  return Object.entries(yearly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([year, data]) => ({
      year,
      detection_count: data.count,
      max_frp: data.max_frp,
    }));
}

function calculateFireRisk(weather, airQuality, vegetation, historicalFires = null) {
  const current = weather?.analysis?.current || {};
  
  const temperature = current.temperature ?? null;
  const humidity = current.relativeHumidity ?? null;
  const windSpeed = current.windSpeed ?? null;
  const precipitation = current.precipitation ?? null;
  
  let riskScore = 0;
  let maxPossibleScore = 0;
  let factors = [];
  let dataAvailability = {
    weather: !!weather?.analysis?.current,
    airQuality: !!airQuality,
    vegetation: !!vegetation,
    historical: !!historicalFires,
  };
  
  // Temperature factor (max 30 points)
  if (temperature !== null) {
    maxPossibleScore += 30;
    if (temperature >= 35) { riskScore += 30; factors.push({ factor: 'temperature', value: temperature, unit: '°C', contribution: 'Very High', weight: 30, description: 'Extreme heat increases fire ignition probability and fuel dryness' }); }
    else if (temperature >= 30) { riskScore += 20; factors.push({ factor: 'temperature', value: temperature, unit: '°C', contribution: 'High', weight: 20, description: 'High temperatures dry out fuels rapidly' }); }
    else if (temperature >= 25) { riskScore += 10; factors.push({ factor: 'temperature', value: temperature, unit: '°C', contribution: 'Moderate', weight: 10, description: 'Warm conditions support fire spread' }); }
    else { riskScore += 0; factors.push({ factor: 'temperature', value: temperature, unit: '°C', contribution: 'Low', weight: 0, description: 'Cool temperatures reduce fire risk' }); }
  } else {
    factors.push({ factor: 'temperature', value: null, contribution: 'Unknown', weight: 0, description: 'Temperature data unavailable' });
  }
  
  // Humidity factor (max 25 points)
  if (humidity !== null) {
    maxPossibleScore += 25;
    if (humidity <= 20) { riskScore += 25; factors.push({ factor: 'humidity', value: humidity, unit: '%', contribution: 'Very High', weight: 25, description: 'Very low humidity creates extremely dry fuels' }); }
    else if (humidity <= 35) { riskScore += 18; factors.push({ factor: 'humidity', value: humidity, unit: '%', contribution: 'High', weight: 18, description: 'Low humidity dries fine fuels' }); }
    else if (humidity <= 50) { riskScore += 8; factors.push({ factor: 'humidity', value: humidity, unit: '%', contribution: 'Moderate', weight: 8, description: 'Moderate humidity allows fuel drying' }); }
    else { riskScore += 0; factors.push({ factor: 'humidity', value: humidity, unit: '%', contribution: 'Low', weight: 0, description: 'High humidity keeps fuels moist' }); }
  } else {
    factors.push({ factor: 'humidity', value: null, contribution: 'Unknown', weight: 0, description: 'Humidity data unavailable' });
  }
  
  // Wind factor (max 15 points)
  if (windSpeed !== null) {
    maxPossibleScore += 15;
    if (windSpeed >= 25) { riskScore += 15; factors.push({ factor: 'wind', value: windSpeed, unit: 'km/h', contribution: 'High', weight: 15, description: 'Strong winds rapidly spread fires and increase spotting' }); }
    else if (windSpeed >= 15) { riskScore += 8; factors.push({ factor: 'wind', value: windSpeed, unit: 'km/h', contribution: 'Moderate', weight: 8, description: 'Moderate winds increase fire spread rate' }); }
    else { riskScore += 0; factors.push({ factor: 'wind', value: windSpeed, unit: 'km/h', contribution: 'Low', weight: 0, description: 'Light winds have minimal effect on fire spread' }); }
  } else {
    factors.push({ factor: 'wind', value: null, contribution: 'Unknown', weight: 0, description: 'Wind data unavailable' });
  }
  
  // Precipitation factor (max 10 points)
  if (precipitation !== null) {
    maxPossibleScore += 10;
    if (precipitation === 0) { riskScore += 10; factors.push({ factor: 'precipitation', value: precipitation, unit: 'mm', contribution: 'High', weight: 10, description: 'No recent precipitation increases fuel dryness' }); }
    else if (precipitation <= 2) { riskScore += 4; factors.push({ factor: 'precipitation', value: precipitation, unit: 'mm', contribution: 'Moderate', weight: 4, description: 'Light precipitation has limited moistening effect' }); }
    else { riskScore += 0; factors.push({ factor: 'precipitation', value: precipitation, unit: 'mm', contribution: 'Low', weight: 0, description: 'Recent precipitation moistens fuels' }); }
  } else {
    factors.push({ factor: 'precipitation', value: null, contribution: 'Unknown', weight: 0, description: 'Precipitation data unavailable' });
  }
  
  // Air Quality factor (max 10 points)
  const aqi = airQuality?.analysis?.current?.aqi || airQuality?.current?.aqi || null;
  const pm25 = airQuality?.analysis?.current?.pm25 || airQuality?.current?.pm25 || null;
  if (aqi !== null) {
    maxPossibleScore += 10;
    if (aqi >= 150) { riskScore += 10; factors.push({ factor: 'air_quality', value: aqi, unit: 'AQI', contribution: 'High', weight: 10, description: 'Poor air quality indicates existing combustion and dry conditions' }); }
    else if (aqi >= 100) { riskScore += 6; factors.push({ factor: 'air_quality', value: aqi, unit: 'AQI', contribution: 'Moderate', weight: 6, description: 'Elevated AQI suggests regional smoke or dust' }); }
    else if (aqi >= 50) { riskScore += 2; factors.push({ factor: 'air_quality', value: aqi, unit: 'AQI', contribution: 'Low', weight: 2, description: 'Moderate AQI noted' }); }
    else { riskScore += 0; factors.push({ factor: 'air_quality', value: aqi, unit: 'AQI', contribution: 'Baseline', weight: 0, description: 'Good air quality' }); }
  } else if (pm25 !== null) {
    maxPossibleScore += 10;
    if (pm25 >= 55) { riskScore += 10; factors.push({ factor: 'air_quality', value: pm25, unit: 'µg/m³ PM2.5', contribution: 'High', weight: 10, description: 'High PM2.5 indicates smoke or dust from fires' }); }
    else if (pm25 >= 35) { riskScore += 5; factors.push({ factor: 'air_quality', value: pm25, unit: 'µg/m³ PM2.5', contribution: 'Moderate', weight: 5, description: 'Elevated PM2.5 suggests regional air quality impact' }); }
    else { riskScore += 0; factors.push({ factor: 'air_quality', value: pm25, unit: 'µg/m³ PM2.5', contribution: 'Low', weight: 0, description: 'Normal PM2.5 levels' }); }
  } else {
    factors.push({ factor: 'air_quality', value: null, contribution: 'Unknown', weight: 0, description: 'Air quality data unavailable' });
  }
  
  // Vegetation/NDVI factor (max 15 points)
  const ndvi = vegetation?.availableIndicators?.vegetation?.mean_ndvi ?? vegetation?.availableIndicators?.vegetation?.ndvi ?? null;
  if (ndvi !== null) {
    maxPossibleScore += 15;
    if (ndvi >= 0.6) { riskScore += 15; factors.push({ factor: 'vegetation', value: ndvi, unit: 'NDVI', contribution: 'High', weight: 15, description: 'Dense vegetation provides abundant fuel load' }); }
    else if (ndvi >= 0.3) { riskScore += 5; factors.push({ factor: 'vegetation', value: ndvi, unit: 'NDVI', contribution: 'Moderate', weight: 5, description: 'Moderate vegetation provides some fuel' }); }
    else { riskScore += 0; factors.push({ factor: 'vegetation', value: ndvi, unit: 'NDVI', contribution: 'Low', weight: 0, description: 'Sparse vegetation limits fuel availability' }); }
  } else {
    factors.push({ factor: 'vegetation', value: null, contribution: 'Unknown', weight: 0, description: 'Vegetation data unavailable' });
  }
  
  // Land cover factor (max 10 points)
  const landcover = vegetation?.availableIndicators?.landcover?.dominant_class || null;
  if (landcover && (landcover.includes('forest') || landcover.includes('grassland') || landcover.includes('shrub') || landcover.includes('woodland'))) {
    maxPossibleScore += 10;
    riskScore += 10;
    factors.push({ factor: 'land_cover', value: landcover, contribution: 'Elevated', weight: 10, description: 'Fire-prone land cover type detected' });
  } else if (landcover) {
    factors.push({ factor: 'land_cover', value: landcover, contribution: 'Baseline', weight: 0, description: 'Land cover type noted' });
  }
  
  // Historical fire activity (optional, max 15 points) - only if available
  if (historicalFires && historicalFires.total_detections !== undefined) {
    maxPossibleScore += 15;
    const fireCount = historicalFires.total_detections || 0;
    const recentFires = historicalFires.day_wise_stats 
      ? historicalFires.day_wise_stats.slice(-7).reduce((sum, d) => sum + d.detection_count, 0)
      : 0;
    
    if (fireCount > 100 || recentFires > 20) { riskScore += 15; factors.push({ factor: 'historical_fires', value: fireCount, unit: 'detections/year', contribution: 'High', weight: 15, description: 'Frequent historical fire activity indicates fire-prone area' }); }
    else if (fireCount > 20 || recentFires > 5) { riskScore += 8; factors.push({ factor: 'historical_fires', value: fireCount, unit: 'detections/year', contribution: 'Moderate', weight: 8, description: 'Moderate historical fire activity noted' }); }
    else if (fireCount > 0) { riskScore += 3; factors.push({ factor: 'historical_fires', value: fireCount, unit: 'detections/year', contribution: 'Low', weight: 3, description: 'Some historical fire activity recorded' }); }
    else { riskScore += 0; factors.push({ factor: 'historical_fires', value: 0, contribution: 'Baseline', weight: 0, description: 'No historical fire detections in period' }); }
  } else {
    factors.push({ factor: 'historical_fires', value: null, contribution: 'Unknown', weight: 0, description: 'Historical fire data unavailable' });
  }
  
  // Normalize score to 0-100 range based on AVAILABLE factors only
  const normalizedScore = maxPossibleScore > 0 
    ? Math.min(Math.round((riskScore / maxPossibleScore) * 100), 100)
    : 0;
  
  let riskLevel, riskColor, riskDescription;
  if (normalizedScore >= 70) { riskLevel = 'Very High'; riskColor = '#b80000'; riskDescription = 'Extreme fire danger. Conditions highly favorable for rapid fire ignition and spread.'; }
  else if (normalizedScore >= 50) { riskLevel = 'High'; riskColor = '#ff6b6b'; riskDescription = 'High fire danger. Conditions favorable for fire ignition and spread.'; }
  else if (normalizedScore >= 30) { riskLevel = 'Moderate'; riskColor = '#ffc864'; riskDescription = 'Moderate fire danger. Exercise caution with ignition sources.'; }
  else { riskLevel = 'Low'; riskColor = '#71e8a8'; riskDescription = 'Low fire danger. Conditions not favorable for significant fire spread.'; }
  
  // Count available factors
  const availableFactors = factors.filter(f => f.value !== null).length;
  const totalPotentialFactors = 8; // temp, humidity, wind, precip, air quality, vegetation, land cover, historical
  
  let assessmentCompleteness;
  if (availableFactors >= 6) assessmentCompleteness = 'Complete';
  else if (availableFactors >= 3) assessmentCompleteness = 'Partial';
  else assessmentCompleteness = 'Insufficient Data';
  
  // Identify top risk-increasing and risk-reducing factors
  const riskIncreasing = factors
    .filter(f => f.value !== null && ['Very High', 'High', 'Moderate', 'Elevated'].includes(f.contribution))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3)
    .map(f => ({ factor: f.factor, value: f.value, unit: f.unit, contribution: f.contribution }));
  
  const riskReducing = factors
    .filter(f => f.value !== null && ['Low', 'Baseline'].includes(f.contribution) && f.weight === 0)
    .sort((a, b) => a.weight - b.weight)
    .slice(0, 2)
    .map(f => ({ factor: f.factor, value: f.value, unit: f.unit, contribution: f.contribution }));
  
  return {
    overall_score: normalizedScore,
    raw_score: riskScore,
    max_possible_score: maxPossibleScore,
    risk_level: riskLevel,
    risk_color: riskColor,
    risk_description: riskDescription,
    factors,
    data_availability: dataAvailability,
    assessment_type: 'Environmental Fire Risk Assessment (modelled)',
    methodology: 'Multi-factor index using available environmental inputs. Each factor weighted: Temperature (30), Humidity (25), Wind (15), Precipitation (10), Air Quality (10), Vegetation/NDVI (15), Land Cover (10). Historical Fires (15) only when available. Score normalized to 0-100 based on available factors only.',
    disclaimer: 'This is an environmental risk assessment based on current weather, air quality, vegetation, and land cover conditions. It is not a fire prediction or warning system. Actual fire risk depends on many factors not captured here including human activity, fuel moisture, topography, firefighting resources, and ignition sources.',
    assessment_completeness: assessmentCompleteness,
    available_factors_count: availableFactors,
    total_potential_factors: totalPotentialFactors,
    risk_increasing_factors: riskIncreasing,
    risk_reducing_factors: riskReducing,
  };
}

function calculateDrynessIndex(current) {
  const temp = current.temperature;
  const humidity = current.relativeHumidity;
  const precip = current.precipitation;
  
  if (temp === undefined || humidity === undefined) return null;
  
  let index = 0;
  if (temp > 30) index += 2;
  else if (temp > 25) index += 1;
  
  if (humidity < 30) index += 3;
  else if (humidity < 50) index += 1;
  
  if (precip === 0) index += 2;
  else if (precip < 5) index += 1;
  
  if (index >= 5) return { level: 'Very High', value: index, max: 7 };
  if (index >= 3) return { level: 'High', value: index, max: 7 };
  if (index >= 1) return { level: 'Moderate', value: index, max: 7 };
  return { level: 'Low', value: index, max: 7 };
}

export { getActiveFires, getFireRisk, getFireHistory, getBurnedArea, getFireWeather };