const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 45000;
const ML_SERVICE_URL = (import.meta.env.VITE_ML_SERVICE_URL || 'http://localhost:8000').replace(/\/$/, '');
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const SEARCH_RESULT_LIMIT = 100;

// Request deduplication cache
const requestCache = new Map();
const inFlightRequests = new Map();
const CACHE_TTL_MS = 30000; // 30 seconds

function getCacheKey(endpoint, body) {
  return `${endpoint}:${JSON.stringify(body)}`;
}

function getCachedResponse(key) {
  const entry = requestCache.get(key);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL_MS) {
    return entry.data;
  }
  return null;
}

function setCachedResponse(key, data) {
  requestCache.set(key, { data, timestamp: Date.now() });
}

function removeInFlightRequest(key) {
  inFlightRequests.delete(key);
}

const readJson = async (response, fallbackMessage = 'The weather analysis request failed.') => {
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The service returned an invalid response.');
  }

  if (!response.ok) {
    throw new Error(payload?.message || fallbackMessage);
  }

  return payload;
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error) {
    if (error.name === 'AbortError') {
      const err = new Error('Request timed out');
      err.name = 'AbortError';
      err.timeout = true;
      throw err;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

const fetchWithCache = async (url, options = {}, cacheKey = null, skipCache = false) => {
  if (!skipCache && cacheKey) {
    const cached = getCachedResponse(cacheKey);
    if (cached) {
      console.log(`[CACHE HIT] ${cacheKey}`);
      return cached;
    }
  }
  
  // Check for in-flight request
  if (cacheKey && inFlightRequests.has(cacheKey)) {
    console.log(`[DEDUP] Waiting for in-flight request: ${cacheKey}`);
    try {
      const result = await inFlightRequests.get(cacheKey);
      return result;
    } catch (error) {
      // If the in-flight request failed, remove it and continue with a fresh request
      console.log(`[DEDUP] In-flight request failed, removing: ${cacheKey}`, error.message);
      removeInFlightRequest(cacheKey);
    }
  }
  
  const startTime = performance.now();
  
  const promise = fetchWithTimeout(url, options)
    .then(response => readJson(response))
    .then(payload => {
      const elapsed = performance.now() - startTime;
      console.log(`[API] ${options.method || 'GET'} ${url} - ${elapsed.toFixed(0)}ms`);
      
      if (cacheKey && payload?.success !== false) {
        setCachedResponse(cacheKey, payload);
      }
      return payload;
    })
    .catch(error => {
      // Don't cache errors
      if (cacheKey) {
        removeInFlightRequest(cacheKey);
      }
      throw error;
    });
  
  if (cacheKey) {
    inFlightRequests.set(cacheKey, promise);
  }
  
  return promise;
};

const normalizeSearchText = (value = '') => value
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
  .trim();

const uniqueParts = (parts) => [...new Set(parts.filter(Boolean).map((part) => part.trim()))];

const editDistance = (left, right) => {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      );
    }
    for (let index = 0; index < current.length; index += 1) previous[index] = current[index];
  }
  return previous[right.length];
};

const getPlaceType = (featureCode = '') => {
  if (featureCode === 'PPLA' || featureCode === 'PPLA2' || featureCode === 'PPLA3' || featureCode === 'PPLA4') {
    return 'Administrative center';
  }
  if (featureCode === 'PPLC') return 'Capital city';
  if (featureCode === 'PPL') return 'Populated place';
  if (featureCode.startsWith('PPL')) return 'Populated place';
  return featureCode || 'Place';
};

const getSuggestedZoom = (featureCode = '') => {
  if (featureCode === 'PPLC') return 5;
  if (featureCode === 'PPLA' || featureCode === 'PPLA2') return 8;
  if (featureCode.startsWith('PPL')) return 12;
  return 10;
};

const toPlaceResult = (result, query, index, fallbackUsed = false) => {
  const name = result.name || result.toponymName || 'Unnamed place';
  const context = uniqueParts([
    result.admin4,
    result.admin3,
    result.admin2,
    result.admin1,
    result.country,
  ]).join(' · ');
  const normalizedQuery = normalizeSearchText(query.split(',')[0]);
  const normalizedName = normalizeSearchText(name);
  const matchType = normalizedName === normalizedQuery
    ? 'exact'
    : normalizedName.startsWith(normalizedQuery)
      ? 'prefix'
      : fallbackUsed
        ? 'broader-prefix'
        : 'provider-match';

  return {
    ...result,
    name,
    displayName: context ? `${name} — ${context}` : name,
    context,
    placeType: getPlaceType(result.feature_code),
    zoom: getSuggestedZoom(result.feature_code),
    matchType,
    _searchRank: matchType === 'exact' ? 0 : matchType === 'prefix' ? 1 : 2,
    _nameDistance: fallbackUsed ? editDistance(normalizedName, normalizedQuery) : 0,
    _providerIndex: index,
  };
};

const rankPlaces = (results, query, fallbackUsed = false) => results
  .map((result, index) => toPlaceResult(result, query, index, fallbackUsed))
  .sort((left, right) => (
    left._searchRank - right._searchRank
    || (fallbackUsed && left._nameDistance - right._nameDistance)
    || (Number(right.population) || 0) - (Number(left.population) || 0)
    || left._providerIndex - right._providerIndex
  ))
  .map(({ _searchRank, _nameDistance, _providerIndex, ...result }) => result);

export async function requestWeatherAnalysis({ regionName, latitude, longitude }) {
  const body = { regionName, latitude, longitude };
  const cacheKey = getCacheKey('/api/analysis', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/analysis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The weather analysis request failed.');
  }
  return payload.data;
}

export async function requestHabitabilityAnalysis({ regionName, latitude, longitude, retryModules = [] }) {
  const body = { regionName, latitude, longitude, retryModules };
  const cacheKey = getCacheKey('/api/habitability', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/habitability`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The habitability analysis request failed.');
  }
  return payload.data;
}

export async function requestElevationAnalysis({ latitude, longitude }) {
  const body = { latitude, longitude };
  const cacheKey = getCacheKey('/api/elevation', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/elevation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The elevation analysis request failed.');
  }
  return payload.data;
}

export async function requestSoilAnalysis({ latitude, longitude, retry = false }) {
  const body = { latitude, longitude, retry };
  const cacheKey = getCacheKey('/api/soil', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/soil`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The soil analysis request failed.');
  }
  return payload.data;
}

export async function requestVegetationAnalysis({ latitude, longitude, retry = false }) {
  const body = { latitude, longitude, retry };
  const cacheKey = getCacheKey('/api/vegetation', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/vegetation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The vegetation analysis request failed.');
  }
  return payload.data;
}

export async function requestAirQualityAnalysis({ regionName, latitude, longitude }) {
  const body = { regionName, latitude, longitude };
  const cacheKey = getCacheKey('/api/air', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/air`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The air quality analysis request failed.');
  }
  return payload.data;
}

export async function requestWaterPrecipitationAnalysis({ latitude, longitude }) {
  const body = { latitude, longitude };
  const cacheKey = getCacheKey('/api/water/precipitation', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/water/precipitation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The water precipitation analysis request failed.');
  }
  return payload.data;
}

export async function requestWaterSurfaceWaterAnalysis({ latitude, longitude, area_km2 = 1.0 }) {
  const body = { latitude, longitude, area_km2 };
  const cacheKey = getCacheKey('/api/water/surface-water', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/water/surface-water`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The surface water analysis request failed.');
  }
  return payload.data;
}

export async function requestWaterBodiesAnalysis({ latitude, longitude, radius_km = 10.0, max_results = 50 }) {
  const body = { latitude, longitude, radius_km, max_results };
  const cacheKey = getCacheKey('/api/water/nearby-bodies', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/water/nearby-bodies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The water bodies analysis request failed.');
  }
  return payload.data;
}

export async function requestFireActiveAnalysis({ regionName, latitude, longitude, days = 1, area_km2 = 100 }) {
  const body = { regionName, latitude, longitude, days, area_km2 };
  const cacheKey = getCacheKey('/api/fire/active', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/fire/active`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The active fire analysis request failed.');
  }
  return payload.data;
}

export async function requestFireRiskAnalysis({ regionName, latitude, longitude, weather, airQuality, vegetation, historicalFires }) {
  const body = { regionName, latitude, longitude, weather, airQuality, vegetation, historicalFires };
  const cacheKey = getCacheKey('/api/fire/risk', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/fire/risk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The fire risk analysis request failed.');
  }
  return payload.data;
}

export async function requestFireHistoryAnalysis({ regionName, latitude, longitude, days = 365, area_km2 = 5000 }) {
  const body = { regionName, latitude, longitude, days, area_km2 };
  const cacheKey = getCacheKey('/api/fire/history', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/fire/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The fire history analysis request failed.');
  }
  return payload.data;
}

export async function requestFireBurnedAreaAnalysis({ regionName, latitude, longitude }) {
  const body = { regionName, latitude, longitude };
  const cacheKey = getCacheKey('/api/fire/burned-area', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/fire/burned-area`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The burned area analysis request failed.');
  }
  return payload.data;
}

export async function requestFireWeatherAnalysis({ regionName, latitude, longitude, weather }) {
  const body = { regionName, latitude, longitude, weather };
  const cacheKey = getCacheKey('/api/fire/weather', body);
  const payload = await fetchWithCache(`${API_BASE_URL}/api/fire/weather`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  }, cacheKey);
  if (payload?.success !== true) {
    throw new Error(payload?.message || 'The fire weather analysis request failed.');
  }
  return payload.data;
}

export async function searchPlaces(name, { signal, countryCode } = {}) {
  const query = typeof name === 'string' ? name.trim() : '';
  if (query.length < 2) return [];

  const requestProvider = async (providerQuery) => {
    const url = new URL(GEOCODING_URL);
    url.search = new URLSearchParams({
      name: providerQuery,
      count: String(SEARCH_RESULT_LIMIT),
      language: 'en',
      format: 'json',
      ...(countryCode ? { countryCode } : {}),
    });

    const response = await fetch(url, { signal });
    return readJson(response, 'The place search service failed.');
  };

  const payload = await requestProvider(query);
  const directResults = Array.isArray(payload?.results) ? payload.results : [];
  if (directResults.length > 0 || query.length < 6) {
    return rankPlaces(directResults, query);
  }

  // Open-Meteo uses prefix matching. A single shorter retry can surface a
  // likely alternate spelling, but the user must still choose the result.
  const broaderQuery = query.slice(0, 5);
  const broaderPayload = await requestProvider(broaderQuery);
  const broaderResults = Array.isArray(broaderPayload?.results) ? broaderPayload.results : [];
  return rankPlaces(broaderResults, query, broaderResults.length > 0);
}

export async function geocodePlace(name, options) {
  const results = await searchPlaces(name, options);
  const result = results[0];

  if (!result) {
    throw new Error('No matching place was found.');
  }

  return result;
}
