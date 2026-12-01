const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const OPEN_METEO_AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const WEATHERAPI_URL = 'https://api.weatherapi.com/v1/current.json';
const OPENWEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';
const REQUEST_TIMEOUT_MS = 15000;
const OPEN_METEO_MAX_RETRIES = 5;
const OPEN_METEO_BASE_BACKOFF_MS = 2000;

const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const weatherCache = new Map();
const weatherInFlight = new Map();

const AIR_QUALITY_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const airQualityCache = new Map();
const airQualityInFlight = new Map();

const airQualityCacheKey = (latitude, longitude) =>
  `airquality|${Number(latitude).toFixed(4)}|${Number(longitude).toFixed(4)}`;

const INSTANCE_ID = `${process.pid}-${Date.now()}`;
let externalWeatherCallCount = 0;

const weatherCacheKey = (latitude, longitude) =>
  `weather|${Number(latitude).toFixed(4)}|${Number(longitude).toFixed(4)}`;

// --- Precipitation Cache + dedup ---
const PRECIP_HISTORICAL_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes (historical data is static)
const PRECIP_FORECAST_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes (forecast updates)

const precipHistoricalCache = new Map();
const precipHistoricalInFlight = new Map();
const precipForecastCache = new Map();
const precipForecastInFlight = new Map();

const precipHistoricalCacheKey = (latitude, longitude, startDate, endDate) =>
  `precip-hist|${Number(latitude).toFixed(4)}|${Number(longitude).toFixed(4)}|${startDate}|${endDate}`;

const precipForecastCacheKey = (latitude, longitude) =>
  `precip-fcst|${Number(latitude).toFixed(4)}|${Number(longitude).toFixed(4)}`;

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
    throw createServiceError(`${name} is required.`, 400);
  }

  const coordinate = typeof value === 'string' ? Number(value.trim()) : value;
  if (!Number.isFinite(coordinate) || coordinate < minimum || coordinate > maximum) {
    throw createServiceError(`${name} must be between ${minimum} and ${maximum}.`, 400);
  }

  return coordinate;
};

const requireNumber = (value, field) => {
  if (!Number.isFinite(value)) {
    throw createServiceError(`Weather provider returned an incomplete response: ${field}.`, 502);
  }
  return value;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

// --- Provider: Open-Meteo (primary, no key required) ---
const fetchOpenMeteo = async ({ latitude, longitude, source }) => {
  // Use Asia/Kolkata timezone for proper day alignment in India
  const TIMEZONE = 'Asia/Kolkata';
  const url = new URL(OPEN_METEO_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m,cloud_cover,pressure_msl,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,uv_index_max,weather_code,precipitation_probability_max',
    timezone: TIMEZONE,
    forecast_days: '14',
  });

  externalWeatherCallCount += 1;
  console.log(`[Weather][${INSTANCE_ID}] Open-Meteo call #${externalWeatherCallCount} source=${source} lat=${latitude} lon=${longitude} tz=${TIMEZONE} forecast_days=14`);

  let lastError;
  for (let attempt = 0; attempt <= OPEN_METEO_MAX_RETRIES; attempt++) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      const msg = error.name === 'TimeoutError' ? 'Weather data request timed out.' : 'Unable to connect to weather provider.';
      lastError = createServiceError(msg, error.name === 'TimeoutError' ? 504 : 503, { provider: 'open-meteo' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        console.warn(`[Weather][${INSTANCE_ID}] Open-Meteo attempt ${attempt + 1} failed, retrying in ${backoff}ms: ${error.message}`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    console.log(`[Weather][${INSTANCE_ID}] Open-Meteo status=${response.status} source=${source} attempt=${attempt + 1}`);

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response);
      let body = '';
      try { body = await response.text(); } catch { body = '<unreadable>'; }
      console.warn(`[Weather][${INSTANCE_ID}] Open-Meteo 429 source=${source} attempt=${attempt + 1} Retry-After=${response.headers?.get?.('retry-after') ?? 'none'} body=${body.slice(0, 300)}`);
      
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = retryAfterMs > 0 ? retryAfterMs : OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        console.log(`[Weather][${INSTANCE_ID}] Backing off for ${backoff}ms before retry`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      lastError = createServiceError('Open-Meteo rate limited (HTTP 429).', 429, { provider: 'open-meteo', retryAfterMs });
      throw lastError;
    }

    if (!response.ok) {
      lastError = createServiceError(`Open-Meteo returned HTTP ${response.status}.`, response.status >= 500 ? 502 : response.status, { provider: 'open-meteo' });
      if (attempt < OPEN_METEO_MAX_RETRIES && response.status >= 500) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        console.warn(`[Weather][${INSTANCE_ID}] Open-Meteo ${response.status}, retrying in ${backoff}ms`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    let payload;
    try { payload = await response.json(); } catch {
      lastError = createServiceError('Open-Meteo returned invalid JSON.', 502, { provider: 'open-meteo' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    const current = payload?.current;
    const daily = payload?.daily;
    const cu = payload?.current_units || {};
    const du = payload?.daily_units || {};
    if (!current || !daily) {
      lastError = createServiceError('Open-Meteo returned incomplete response.', 502, { provider: 'open-meteo' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    // Validate we have at least some daily data
    const dailyTime = daily.time || [];
    const forecastDaysReceived = dailyTime.length;
    if (forecastDaysReceived === 0) {
      lastError = createServiceError('Open-Meteo returned no daily forecast data.', 502, { provider: 'open-meteo' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }
    if (forecastDaysReceived < 14) {
      console.warn(`[Weather][${INSTANCE_ID}] Open-Meteo returned only ${forecastDaysReceived} forecast days (expected 14)`);
    }

    return {
      region: { name: '', latitude, longitude },
      analysis: {
        current: {
          temperature: requireNumber(current.temperature_2m, 'temperature_2m'),
          relativeHumidity: requireNumber(current.relative_humidity_2m, 'relative_humidity_2m'),
          precipitation: requireNumber(current.precipitation, 'precipitation'),
          windSpeed: requireNumber(current.wind_speed_10m, 'wind_speed_10m'),
          windDirection: current.wind_direction_10m != null ? requireNumber(current.wind_direction_10m, 'wind_direction_10m') : null,
          cloudCover: current.cloud_cover != null ? requireNumber(current.cloud_cover, 'cloud_cover') : null,
          pressure: current.pressure_msl != null ? requireNumber(current.pressure_msl, 'pressure_msl') : null,
          weatherCode: current.weather_code != null ? requireNumber(current.weather_code, 'weather_code') : null,
        },
        daily: {
        time: dailyTime,
        maximumTemperature: daily.temperature_2m_max || [],
        minimumTemperature: daily.temperature_2m_min || [],
        precipitation: daily.precipitation_sum || [],
        weatherCode: daily.weather_code || [],
        uvIndexMax: daily.uv_index_max || [],
        precipitationProbability: daily.precipitation_probability_max || [],
      },
    },
    units: {
      temperature: cu.temperature_2m || '°C',
      relativeHumidity: cu.relative_humidity_2m || '%',
      precipitation: cu.precipitation || 'mm',
      windSpeed: cu.wind_speed_10m || 'km/h',
      windDirection: cu.wind_direction_10m || '°',
      cloudCover: cu.cloud_cover || '%',
      pressure: cu.pressure_msl || 'hPa',
      dailyMaximumTemperature: du.temperature_2m_max || '°C',
      dailyMinimumTemperature: du.temperature_2m_min || '°C',
      dailyPrecipitation: du.precipitation_sum || 'mm',
      uvIndexMax: du.uv_index_max || 'UV index',
      weatherCode: 'wmo code',
    },
    dataProvider: 'Open-Meteo',
    retrievedAt: new Date().toISOString(),
    forecastDaysReceived,
    timezone: TIMEZONE,
  };
};

// --- Provider: Open-Meteo Air Quality (primary, no key required) ---
const fetchOpenMeteoAirQuality = async ({ latitude, longitude, source }) => {
  const url = new URL(OPEN_METEO_AIR_QUALITY_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
    timezone: 'UTC',
    forecast_days: '7',
  });

  externalWeatherCallCount += 1;
  console.log(`[AirQuality][${INSTANCE_ID}] Open-Meteo Air Quality call #${externalWeatherCallCount} source=${source} lat=${latitude} lon=${longitude}`);

  let lastError;
  for (let attempt = 0; attempt <= OPEN_METEO_MAX_RETRIES; attempt++) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      const msg = error.name === 'TimeoutError' ? 'Air quality data request timed out.' : 'Unable to connect to air quality provider.';
      lastError = createServiceError(msg, error.name === 'TimeoutError' ? 504 : 503, { provider: 'open-meteo-air-quality' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        console.warn(`[AirQuality][${INSTANCE_ID}] Open-Meteo AQ attempt ${attempt + 1} failed, retrying in ${backoff}ms: ${error.message}`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    console.log(`[AirQuality][${INSTANCE_ID}] Open-Meteo Air Quality status=${response.status} source=${source} attempt=${attempt + 1}`);

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response);
      let body = '';
      try { body = await response.text(); } catch { body = '<unreadable>'; }
      console.warn(`[AirQuality][${INSTANCE_ID}] Open-Meteo Air Quality 429 source=${source} attempt=${attempt + 1} Retry-After=${response.headers?.get?.('retry-after') ?? 'none'} body=${body.slice(0, 300)}`);
      
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = retryAfterMs > 0 ? retryAfterMs : OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        console.log(`[AirQuality][${INSTANCE_ID}] Backing off for ${backoff}ms before retry`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      lastError = createServiceError('Open-Meteo Air Quality rate limited (HTTP 429).', 429, { provider: 'open-meteo-air-quality', retryAfterMs });
      throw lastError;
    }

    if (!response.ok) {
      lastError = createServiceError(`Open-Meteo Air Quality returned HTTP ${response.status}.`, response.status >= 500 ? 502 : response.status, { provider: 'open-meteo-air-quality' });
      if (attempt < OPEN_METEO_MAX_RETRIES && response.status >= 500) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        console.warn(`[AirQuality][${INSTANCE_ID}] Open-Meteo AQ ${response.status}, retrying in ${backoff}ms`);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    let payload;
    try { payload = await response.json(); } catch {
      lastError = createServiceError('Open-Meteo Air Quality returned invalid JSON.', 502, { provider: 'open-meteo-air-quality' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }

    const hourly = payload?.hourly;
    const hu = payload?.hourly_units || {};

    if (!hourly || !hourly.time || !Array.isArray(hourly.time)) {
      lastError = createServiceError('Open-Meteo Air Quality returned incomplete response.', 502, { provider: 'open-meteo-air-quality' });
      if (attempt < OPEN_METEO_MAX_RETRIES) {
        const backoff = OPEN_METEO_BASE_BACKOFF_MS * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, backoff));
        continue;
      }
      throw lastError;
    }
    throw createServiceError(`Open-Meteo Air Quality returned HTTP ${response.status}.`, response.status >= 500 ? 502 : response.status, { provider: 'open-meteo-air-quality' });
  }

  let payload;
  try { payload = await response.json(); } catch {
    throw createServiceError('Open-Meteo Air Quality returned invalid JSON.', 502, { provider: 'open-meteo-air-quality' });
  }

  const hourly = payload?.hourly;
  const hu = payload?.hourly_units || {};

  if (!hourly || !hourly.time || !Array.isArray(hourly.time)) {
    throw createServiceError('Open-Meteo Air Quality returned incomplete response.', 502, { provider: 'open-meteo-air-quality' });
  }

  // Find the current hour index (closest to now in UTC)
  const now = new Date();
  const currentHourISO = now.toISOString().slice(0, 13) + ':00:00.000Z';
  let currentIndex = hourly.time.findIndex(t => t === currentHourISO);
  if (currentIndex === -1) {
    // Find closest hour
    const nowTime = now.getTime();
    let minDiff = Infinity;
    hourly.time.forEach((t, i) => {
      const tTime = new Date(t).getTime();
      const diff = Math.abs(tTime - nowTime);
      if (diff < minDiff) {
        minDiff = diff;
        currentIndex = i;
      }
    });
  }
  if (currentIndex === -1) currentIndex = 0;

  const getHourlyValue = (param, index) => {
    const arr = hourly[param];
    if (!arr || !Array.isArray(arr)) return null;
    const val = arr[index];
    return (typeof val === 'number' && Number.isFinite(val)) ? val : null;
  };

  // Current values from the current hour
  const pm10Current = getHourlyValue('pm10', currentIndex);
  const pm25Current = getHourlyValue('pm2_5', currentIndex);
  const coCurrent = getHourlyValue('carbon_monoxide', currentIndex);
  const no2Current = getHourlyValue('nitrogen_dioxide', currentIndex);
  const so2Current = getHourlyValue('sulphur_dioxide', currentIndex);
  const o3Current = getHourlyValue('ozone', currentIndex);

  // Compute US EPA AQI from PM2.5 and PM10 (simplified)
  const calculateAQI = (pm25, pm10) => {
    if (pm25 == null && pm10 == null) return null;
    // Simplified AQI calculation based on PM2.5 (primary driver)
    if (pm25 != null) {
      if (pm25 <= 12.0) return Math.round((50 / 12.0) * pm25);
      if (pm25 <= 35.4) return Math.round(51 + ((100 - 51) / (35.4 - 12.1)) * (pm25 - 12.1));
      if (pm25 <= 55.4) return Math.round(101 + ((150 - 101) / (55.4 - 35.5)) * (pm25 - 35.5));
      if (pm25 <= 150.4) return Math.round(151 + ((200 - 151) / (150.4 - 55.5)) * (pm25 - 55.5));
      if (pm25 <= 250.4) return Math.round(201 + ((300 - 201) / (250.4 - 150.5)) * (pm25 - 150.5));
      return Math.round(301 + ((500 - 301) / (500.4 - 250.5)) * (pm25 - 250.5));
    }
    // Fallback to PM10
    if (pm10 != null) {
      if (pm10 <= 54) return Math.round((50 / 54) * pm10);
      if (pm10 <= 154) return Math.round(51 + ((100 - 51) / (154 - 55)) * (pm10 - 55));
      if (pm10 <= 254) return Math.round(101 + ((150 - 101) / (254 - 155)) * (pm10 - 155));
      if (pm10 <= 354) return Math.round(151 + ((200 - 151) / (354 - 255)) * (pm10 - 255));
      if (pm10 <= 424) return Math.round(201 + ((300 - 201) / (424 - 355)) * (pm10 - 355));
      return Math.round(301 + ((500 - 301) / (604 - 425)) * (pm10 - 425));
    }
    return null;
  };

  const aqiValue = calculateAQI(pm25Current, pm10Current);
  let aqiCategory = 'Unknown';
  let aqiStandard = 'us_epa';

  if (typeof aqiValue === 'number' && Number.isFinite(aqiValue)) {
    if (aqiValue <= 50) aqiCategory = 'Good';
    else if (aqiValue <= 100) aqiCategory = 'Moderate';
    else if (aqiValue <= 150) aqiCategory = 'Unhealthy for Sensitive Groups';
    else if (aqiValue <= 200) aqiCategory = 'Unhealthy';
    else if (aqiValue <= 300) aqiCategory = 'Very Unhealthy';
    else aqiCategory = 'Hazardous';
  }

  // Build daily forecast from hourly data (group by date, take max)
  const dailyMap = new Map();
  hourly.time.forEach((timeStr, i) => {
    const date = timeStr.slice(0, 10); // YYYY-MM-DD
    if (!dailyMap.has(date)) {
      dailyMap.set(date, {
        date,
        pm10Max: null,
        pm25Max: null,
        coMax: null,
        no2Max: null,
        so2Max: null,
        o3Max: null,
      });
    }
    const day = dailyMap.get(date);
    const updateMax = (dayObj, dayKey, param) => {
      const val = getHourlyValue(param, i);
      if (val != null) {
        if (dayObj[dayKey] === null || val > dayObj[dayKey]) dayObj[dayKey] = val;
      }
    };
    updateMax(day, 'pm10Max', 'pm10');
    updateMax(day, 'pm25Max', 'pm2_5');
    updateMax(day, 'coMax', 'carbon_monoxide');
    updateMax(day, 'no2Max', 'nitrogen_dioxide');
    updateMax(day, 'so2Max', 'sulphur_dioxide');
    updateMax(day, 'o3Max', 'ozone');
  });

  const dailyForecast = Array.from(dailyMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 7);

  return {
    region: { name: '', latitude, longitude },
    current: {
      aqi: {
        value: aqiValue,
        category: aqiCategory,
        standard: aqiStandard,
        europeanValue: null, // Not provided by API
      },
      pm25: pm25Current != null ? { value: pm25Current, unit: hu.pm2_5 || 'µg/m³' } : null,
      pm10: pm10Current != null ? { value: pm10Current, unit: hu.pm10 || 'µg/m³' } : null,
      co: coCurrent != null ? { value: coCurrent, unit: hu.carbon_monoxide || 'µg/m³' } : null,
      no2: no2Current != null ? { value: no2Current, unit: hu.nitrogen_dioxide || 'µg/m³' } : null,
      so2: so2Current != null ? { value: so2Current, unit: hu.sulphur_dioxide || 'µg/m³' } : null,
      o3: o3Current != null ? { value: o3Current, unit: hu.ozone || 'µg/m³' } : null,
    },
    forecast: {
      daily: dailyForecast.map(day => ({
        date: day.date,
        aqiMax: day.pm25Max != null ? calculateAQI(day.pm25Max, day.pm10Max) : null,
        pm10Max: day.pm10Max,
        pm25Max: day.pm25Max,
        no2Max: day.no2Max,
        so2Max: day.so2Max,
        o3Max: day.o3Max,
        coMax: day.coMax,
      })),
    },
    units: {
      aqi: 'index',
      europeanAqi: 'index',
      pm25: hu.pm2_5 || 'µg/m³',
      pm10: hu.pm10 || 'µg/m³',
      co: hu.carbon_monoxide || 'µg/m³',
      no2: hu.nitrogen_dioxide || 'µg/m³',
      so2: hu.sulphur_dioxide || 'µg/m³',
      o3: hu.ozone || 'µg/m³',
    },
    dataProvider: 'Open-Meteo Air Quality (CAMS)',
    retrievedAt: new Date().toISOString(),
    dataType: 'modelled_forecast',
    notes: 'Values are CAMS model forecasts, not ground-station measurements. AQI computed from PM2.5/PM10 using US EPA breakpoints.',
  };
};

// --- Provider: WeatherAPI.com (fallback, key required) ---
const fetchWeatherAPI = async ({ latitude, longitude, source }) => {
  const apiKey = (process.env.WEATHERAPI_KEY || '').trim();
  if (!apiKey) throw createServiceError('WeatherAPI key not configured.', 503, { provider: 'weatherapi', noKey: true });

  const url = new URL(WEATHERAPI_URL);
  url.search = new URLSearchParams({ key: apiKey, q: `${latitude},${longitude}`, aqi: 'no' });

  externalWeatherCallCount += 1;
  console.log(`[Weather][${INSTANCE_ID}] WeatherAPI call #${externalWeatherCallCount} source=${source}`);

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    throw createServiceError('WeatherAPI request failed.', 503, { provider: 'weatherapi' });
  }

  console.log(`[Weather][${INSTANCE_ID}] WeatherAPI status=${response.status} source=${source}`);

  if (!response.ok) {
    let body = '';
    try { body = await response.text(); } catch { body = '<unreadable>'; }
    console.warn(`[Weather][${INSTANCE_ID}] WeatherAPI error source=${source} body=${body.slice(0, 300)}`);
    throw createServiceError(`WeatherAPI returned HTTP ${response.status}.`, response.status, { provider: 'weatherapi' });
  }

  let payload;
  try { payload = await response.json(); } catch {
    throw createServiceError('WeatherAPI returned invalid JSON.', 502, { provider: 'weatherapi' });
  }

  const cur = payload?.current;
  if (!cur || !Number.isFinite(cur.temp_c)) {
    throw createServiceError('WeatherAPI returned incomplete response.', 502, { provider: 'weatherapi' });
  }

  return {
    region: { name: payload?.location?.name || '', latitude, longitude },
    analysis: {
      current: {
        temperature: cur.temp_c,
        relativeHumidity: cur.humidity,
        precipitation: cur.precip_mm ?? 0,
        windSpeed: cur.wind_kph,
        windDirection: cur.wind_degree ?? null,
        cloudCover: cur.cloud ?? null,
        pressure: cur.pressure_mb ?? null,
      },
      daily: {
        maximumTemperature: cur.temp_c,
        minimumTemperature: cur.temp_c,
        precipitation: cur.precip_mm ?? 0,
        uvIndexMax: cur.uv ?? null,
      },
    },
    units: {
      temperature: '°C', relativeHumidity: '%', precipitation: 'mm', windSpeed: 'km/h',
      windDirection: '°', cloudCover: '%', pressure: 'hPa',
      dailyMaximumTemperature: '°C', dailyMinimumTemperature: '°C', dailyPrecipitation: 'mm',
      uvIndexMax: 'UV index',
    },
    dataProvider: 'WeatherAPI.com',
    retrievedAt: new Date().toISOString(),
  };
};

// --- Provider: OpenWeatherMap (fallback, key required) ---
const fetchOpenWeatherMap = async ({ latitude, longitude, source }) => {
  const apiKey = (process.env.OPENWEATHERMAP_KEY || '').trim();
  if (!apiKey) throw createServiceError('OpenWeatherMap key not configured.', 503, { provider: 'openweathermap', noKey: true });

  const url = new URL(OPENWEATHER_URL);
  url.search = new URLSearchParams({ lat: String(latitude), lon: String(longitude), appid: apiKey, units: 'metric' });

  externalWeatherCallCount += 1;
  console.log(`[Weather][${INSTANCE_ID}] OpenWeatherMap call #${externalWeatherCallCount} source=${source}`);

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    throw createServiceError('OpenWeatherMap request failed.', 503, { provider: 'openweathermap' });
  }

  console.log(`[Weather][${INSTANCE_ID}] OpenWeatherMap status=${response.status} source=${source}`);

  if (!response.ok) {
    let body = '';
    try { body = await response.text(); } catch { body = '<unreadable>'; }
    console.warn(`[Weather][${INSTANCE_ID}] OpenWeatherMap error source=${source} body=${body.slice(0, 300)}`);
    throw createServiceError(`OpenWeatherMap returned HTTP ${response.status}.`, response.status, { provider: 'openweathermap' });
  }

  let payload;
  try { payload = await response.json(); } catch {
    throw createServiceError('OpenWeatherMap returned invalid JSON.', 502, { provider: 'openweathermap' });
  }

  const main = payload?.main;
  const wind = payload?.wind;
  if (!main || !Number.isFinite(main.temp)) {
    throw createServiceError('OpenWeatherMap returned incomplete response.', 502, { provider: 'openweathermap' });
  }

  return {
    region: { name: payload?.name || '', latitude, longitude },
    analysis: {
      current: {
        temperature: main.temp,
        relativeHumidity: main.humidity,
        precipitation: 0,
        windSpeed: wind?.speed ? wind.speed * 3.6 : 0,
        windDirection: wind?.deg ?? null,
        cloudCover: payload?.clouds?.all ?? null,
        pressure: main.pressure ?? null,
      },
      daily: {
        maximumTemperature: main.temp_max ?? main.temp,
        minimumTemperature: main.temp_min ?? main.temp,
        precipitation: 0,
        uvIndexMax: null,
      },
    },
    units: {
      temperature: '°C', relativeHumidity: '%', precipitation: 'mm', windSpeed: 'km/h',
      windDirection: '°', cloudCover: '%', pressure: 'hPa',
      dailyMaximumTemperature: '°C', dailyMinimumTemperature: '°C', dailyPrecipitation: 'mm',
      uvIndexMax: 'UV index',
    },
    dataProvider: 'OpenWeatherMap',
    retrievedAt: new Date().toISOString(),
  };
};

// --- Unified fetch with fallback ---
const fetchWeatherFromProvider = async ({ latitude, longitude, source, regionName }) => {
  const errors = [];

  // 1. Try Open-Meteo (primary)
  try {
    const result = await fetchOpenMeteo({ latitude, longitude, source });
    result.region.name = regionName.trim();
    return result;
  } catch (err) {
    console.warn(`[Weather][${INSTANCE_ID}] Open-Meteo failed source=${source}: ${err?.message} (status=${err?.statusCode})`);
    errors.push(err);
    // Only fall back on 429 or 5xx or network errors; rethrow 4xx client errors
    if (err?.statusCode && err.statusCode >= 400 && err.statusCode < 500 && err.statusCode !== 429) {
      throw err;
    }
  }

  // 2. Try WeatherAPI.com (fallback)
  try {
    const result = await fetchWeatherAPI({ latitude, longitude, source });
    result.region.name = regionName.trim();
    console.log(`[Weather][${INSTANCE_ID}] Fallback to WeatherAPI succeeded source=${source}`);
    return result;
  } catch (err) {
    if (!err?.noKey) {
      console.warn(`[Weather][${INSTANCE_ID}] WeatherAPI failed source=${source}: ${err?.message}`);
    }
    errors.push(err);
  }

  // 3. Try OpenWeatherMap (fallback)
  try {
    const result = await fetchOpenWeatherMap({ latitude, longitude, source });
    result.region.name = regionName.trim();
    console.log(`[Weather][${INSTANCE_ID}] Fallback to OpenWeatherMap succeeded source=${source}`);
    return result;
  } catch (err) {
    if (!err?.noKey) {
      console.warn(`[Weather][${INSTANCE_ID}] OpenWeatherMap failed source=${source}: ${err?.message}`);
    }
    errors.push(err);
  }

  // All providers failed
  const lastError = errors[errors.length - 1];
  throw createServiceError(
    `All weather providers failed. Last error: ${lastError?.message || 'unknown'}`,
    lastError?.statusCode || 503,
    { provider: 'all-failed', providersTried: errors.map((e) => e?.provider || 'unknown') }
  );
};

// --- Cache + dedup ---
const getWeatherAnalysis = async ({ regionName, latitude, longitude, source = 'unknown' } = {}) => {
  if (typeof regionName !== 'string' || regionName.trim().length === 0) {
    throw createServiceError('regionName is required.', 400);
  }

  const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
  const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

  const key = weatherCacheKey(validLatitude, validLongitude);

  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.timestamp <= WEATHER_CACHE_TTL_MS) {
    console.log(`[Weather][${INSTANCE_ID}] CACHE HIT key=${key} source=${source} age=${Date.now() - cached.timestamp}ms`);
    return cached.value;
  }

  console.log(`[Weather][${INSTANCE_ID}] CACHE MISS key=${key} source=${source}`);

  const inFlight = weatherInFlight.get(key);
  if (inFlight) {
    console.log(`[Weather][${INSTANCE_ID}] IN-FLIGHT DEDUP key=${key} source=${source}`);
    return inFlight;
  }

  const promise = fetchWeatherFromProvider({
    regionName: regionName.trim(),
    latitude: validLatitude,
    longitude: validLongitude,
    source,
  })
    .then((result) => {
      weatherCache.set(key, { value: result, timestamp: Date.now() });
      console.log(`[Weather][${INSTANCE_ID}] CACHE SET key=${key} source=${source} (cache size=${weatherCache.size})`);
      return result;
    })
    .catch((error) => {
      console.error(`[Weather][${INSTANCE_ID}] Fetch failed key=${key} source=${source} status=${error?.statusCode} message=${error?.message}`);
      throw error;
    })
    .finally(() => {
      weatherInFlight.delete(key);
    });

  weatherInFlight.set(key, promise);
  console.log(`[Weather][${INSTANCE_ID}] STARTING new fetch key=${key} source=${source}`);
  return promise;
};

// --- Air Quality Cache + dedup ---
const getAirQualityAnalysis = async ({ regionName, latitude, longitude, source = 'unknown' } = {}) => {
  if (typeof regionName !== 'string' || regionName.trim().length === 0) {
    throw createServiceError('regionName is required.', 400);
  }

  const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
  const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

  const key = airQualityCacheKey(validLatitude, validLongitude);

  const cached = airQualityCache.get(key);
  if (cached && Date.now() - cached.timestamp <= AIR_QUALITY_CACHE_TTL_MS) {
    console.log(`[AirQuality][${INSTANCE_ID}] CACHE HIT key=${key} source=${source} age=${Date.now() - cached.timestamp}ms`);
    return cached.value;
  }

  console.log(`[AirQuality][${INSTANCE_ID}] CACHE MISS key=${key} source=${source}`);

  const inFlight = airQualityInFlight.get(key);
  if (inFlight) {
    console.log(`[AirQuality][${INSTANCE_ID}] IN-FLIGHT DEDUP key=${key} source=${source}`);
    return inFlight;
  }

  const promise = fetchOpenMeteoAirQuality({
    latitude: validLatitude,
    longitude: validLongitude,
    source,
  })
    .then((result) => {
      result.region.name = regionName.trim();
      airQualityCache.set(key, { value: result, timestamp: Date.now() });
      console.log(`[AirQuality][${INSTANCE_ID}] CACHE SET key=${key} source=${source} (cache size=${airQualityCache.size})`);
      return result;
    })
    .catch((error) => {
      console.error(`[AirQuality][${INSTANCE_ID}] Fetch failed key=${key} source=${source} status=${error?.statusCode} message=${error?.message}`);
      throw error;
    })
    .finally(() => {
      airQualityInFlight.delete(key);
    });

  airQualityInFlight.set(key, promise);
  console.log(`[AirQuality][${INSTANCE_ID}] STARTING new fetch key=${key} source=${source}`);
  return promise;
};

export { INSTANCE_ID, externalWeatherCallCount };


const OPEN_METEO_ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

export async function getHistoricalWeather({ latitude, longitude, startDate, endDate } = {}) {
  const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
  const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

  if (typeof startDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    throw createServiceError('startDate must be in YYYY-MM-DD format.', 400);
  }
  if (typeof endDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    throw createServiceError('endDate must be in YYYY-MM-DD format.', 400);
  }

  const url = new URL(OPEN_METEO_ARCHIVE_URL);
  url.search = new URLSearchParams({
    latitude: String(validLatitude),
    longitude: String(validLongitude),
    start_date: startDate,
    end_date: endDate,
    daily: 'temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum,relative_humidity_2m_mean',
    timezone: 'UTC',
  });

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  } catch (error) {
    throw createServiceError('Historical weather request failed.', 503);
  }

  if (!response.ok) {
    throw createServiceError('Historical weather provider returned HTTP ' + response.status + '.', response.status >= 500 ? 502 : response.status);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw createServiceError('Historical weather provider returned invalid JSON.', 502);
  }

  const daily = payload?.daily;
  if (!daily || !Array.isArray(daily.time)) {
    throw createServiceError('Historical weather provider returned incomplete data.', 502);
  }

  const entries = daily.time.map((date, i) => ({
    date,
    temperatureMax: daily.temperature_2m_max?.[i] ?? null,
    temperatureMin: daily.temperature_2m_min?.[i] ?? null,
    temperatureMean: daily.temperature_2m_mean?.[i] ?? null,
    precipitation: daily.precipitation_sum?.[i] ?? null,
    humidity: daily.relative_humidity_2m_mean?.[i] ?? null,
  }));

  return {
    region: { latitude: validLatitude, longitude: validLongitude },
    startDate,
    endDate,
    daily: entries,
    dataProvider: 'Open-Meteo Archive',
    retrievedAt: new Date().toISOString(),
  };
}

// --- Precipitation Analysis (Historical 30-day + Forecast 7-day) ---
async function getPrecipitationAnalysis({ latitude, longitude } = {}) {
  const validLatitude = toCoordinate(latitude, 'latitude', -90, 90);
  const validLongitude = toCoordinate(longitude, 'longitude', -180, 180);

  const now = new Date();
  const endDate = now.toISOString().split('T')[0];
  const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [historicalResult, forecastResult] = await Promise.all([
    fetchHistoricalPrecipitation(validLatitude, validLongitude, startDate, endDate),
    fetchForecastPrecipitation(validLatitude, validLongitude),
  ]);

  return {
    region: { latitude: validLatitude, longitude: validLongitude },
    historical: {
      startDate,
      endDate,
      daily: historicalResult.daily,
      totalPrecipitation: historicalResult.daily.reduce((sum, d) => sum + (d.precipitation || 0), 0),
      averageDailyPrecipitation: historicalResult.daily.length
        ? historicalResult.daily.reduce((sum, d) => sum + (d.precipitation || 0), 0) / historicalResult.daily.length
        : 0,
      rainyDays: historicalResult.daily.filter(d => (d.precipitation || 0) > 0.1).length,
    },
    forecast: {
      daily: forecastResult.daily,
      totalPrecipitation: forecastResult.daily.reduce((sum, d) => sum + (d.precipitation || 0), 0),
      averageDailyPrecipitation: forecastResult.daily.length
        ? forecastResult.daily.reduce((sum, d) => sum + (d.precipitation || 0), 0) / forecastResult.daily.length
        : 0,
      rainyDays: forecastResult.daily.filter(d => (d.precipitation || 0) > 0.1).length,
    },
    dataProvider: 'Open-Meteo (Archive + Forecast)',
    retrievedAt: new Date().toISOString(),
  };
}

async function fetchHistoricalPrecipitation(latitude, longitude, startDate, endDate) {
  const key = precipHistoricalCacheKey(latitude, longitude, startDate, endDate);

  // Check cache
  const cached = precipHistoricalCache.get(key);
  if (cached && Date.now() - cached.timestamp <= PRECIP_HISTORICAL_CACHE_TTL_MS) {
    console.log(`[PrecipHist][${INSTANCE_ID}] CACHE HIT key=${key} age=${Date.now() - cached.timestamp}ms`);
    return cached.value;
  }

  console.log(`[PrecipHist][${INSTANCE_ID}] CACHE MISS key=${key}`);

  // Check in-flight
  const inFlight = precipHistoricalInFlight.get(key);
  if (inFlight) {
    console.log(`[PrecipHist][${INSTANCE_ID}] IN-FLIGHT DEDUP key=${key}`);
    return inFlight;
  }

  const promise = _fetchHistoricalPrecipitationWithRetry(latitude, longitude, startDate, endDate, key)
    .then((result) => {
      precipHistoricalCache.set(key, { value: result, timestamp: Date.now() });
      console.log(`[PrecipHist][${INSTANCE_ID}] CACHE SET key=${key} (cache size=${precipHistoricalCache.size})`);
      return result;
    })
    .catch((error) => {
      console.error(`[PrecipHist][${INSTANCE_ID}] Fetch failed key=${key} status=${error?.statusCode} message=${error?.message}`);
      throw error;
    })
    .finally(() => {
      precipHistoricalInFlight.delete(key);
    });

  precipHistoricalInFlight.set(key, promise);
  console.log(`[PrecipHist][${INSTANCE_ID}] STARTING new fetch key=${key}`);
  return promise;
}

async function _fetchHistoricalPrecipitationWithRetry(latitude, longitude, startDate, endDate, cacheKey) {
  const url = new URL(OPEN_METEO_ARCHIVE_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    start_date: startDate,
    end_date: endDate,
    daily: 'precipitation_sum',
    timezone: 'UTC',
  });

  const MAX_RETRIES = 3;
  const BASE_BACKOFF_MS = 2000;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    } catch (error) {
      const msg = error.name === 'TimeoutError' ? 'Historical precipitation request timed out.' : 'Unable to connect to precipitation provider.';
      throw createServiceError(msg, error.name === 'TimeoutError' ? 504 : 503, { provider: 'open-meteo-archive' });
    }

    console.log(`[PrecipHist][${INSTANCE_ID}] Open-Meteo Archive status=${response.status} attempt=${attempt + 1}`);

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response);
      let body = '';
      try { body = await response.text(); } catch { body = '<unreadable>'; }
      console.warn(`[PrecipHist][${INSTANCE_ID}] Open-Meteo Archive 429 Retry-After=${response.headers?.get?.('retry-after') ?? 'none'} body=${body.slice(0, 300)}`);

      if (attempt < MAX_RETRIES) {
        const backoff = retryAfterMs ?? (BASE_BACKOFF_MS * Math.pow(2, attempt) + Math.random() * 1000);
        console.log(`[PrecipHist][${INSTANCE_ID}] Backing off for ${backoff}ms before retry`);
        await sleep(backoff);
        continue;
      }
      throw createServiceError('Open-Meteo Archive rate limited (HTTP 429).', 429, { provider: 'open-meteo-archive', retryAfterMs });
    }

    if (!response.ok) {
      throw createServiceError('Historical precipitation provider returned HTTP ' + response.status + '.', response.status >= 500 ? 502 : response.status);
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw createServiceError('Historical precipitation provider returned invalid JSON.', 502);
    }

    const daily = payload?.daily;
    if (!daily || !Array.isArray(daily.time)) {
      throw createServiceError('Historical precipitation provider returned incomplete data.', 502);
    }

    const entries = daily.time.map((date, i) => ({
      date,
      precipitation: daily.precipitation_sum?.[i] ?? null,
    }));

    return {
      region: { latitude, longitude },
      startDate,
      endDate,
      daily: entries,
      dataProvider: 'Open-Meteo Archive',
      retrievedAt: new Date().toISOString(),
    };
  }

  throw createServiceError('Historical precipitation request failed after retries.', 503);
}

async function fetchForecastPrecipitation(latitude, longitude) {
  const key = precipForecastCacheKey(latitude, longitude);

  // Check cache
  const cached = precipForecastCache.get(key);
  if (cached && Date.now() - cached.timestamp <= PRECIP_FORECAST_CACHE_TTL_MS) {
    console.log(`[PrecipFcst][${INSTANCE_ID}] CACHE HIT key=${key} age=${Date.now() - cached.timestamp}ms`);
    return cached.value;
  }

  console.log(`[PrecipFcst][${INSTANCE_ID}] CACHE MISS key=${key}`);

  // Check in-flight
  const inFlight = precipForecastInFlight.get(key);
  if (inFlight) {
    console.log(`[PrecipFcst][${INSTANCE_ID}] IN-FLIGHT DEDUP key=${key}`);
    return inFlight;
  }

  const promise = _fetchForecastPrecipitationWithRetry(latitude, longitude, key)
    .then((result) => {
      precipForecastCache.set(key, { value: result, timestamp: Date.now() });
      console.log(`[PrecipFcst][${INSTANCE_ID}] CACHE SET key=${key} (cache size=${precipForecastCache.size})`);
      return result;
    })
    .catch((error) => {
      console.error(`[PrecipFcst][${INSTANCE_ID}] Fetch failed key=${key} status=${error?.statusCode} message=${error?.message}`);
      throw error;
    })
    .finally(() => {
      precipForecastInFlight.delete(key);
    });

  precipForecastInFlight.set(key, promise);
  console.log(`[PrecipFcst][${INSTANCE_ID}] STARTING new fetch key=${key}`);
  return promise;
}

async function _fetchForecastPrecipitationWithRetry(latitude, longitude, cacheKey) {
  const url = new URL(OPEN_METEO_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: 'precipitation_sum',
    timezone: 'UTC',
    forecast_days: '7',
  });

  const MAX_RETRIES = 3;
  const BASE_BACKOFF_MS = 2000;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      const msg = error.name === 'TimeoutError' ? 'Forecast precipitation request timed out.' : 'Unable to connect to precipitation provider.';
      throw createServiceError(msg, error.name === 'TimeoutError' ? 504 : 503, { provider: 'open-meteo' });
    }

    console.log(`[PrecipFcst][${INSTANCE_ID}] Open-Meteo Forecast status=${response.status} attempt=${attempt + 1}`);

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response);
      let body = '';
      try { body = await response.text(); } catch { body = '<unreadable>'; }
      console.warn(`[PrecipFcst][${INSTANCE_ID}] Open-Meteo Forecast 429 Retry-After=${response.headers?.get?.('retry-after') ?? 'none'} body=${body.slice(0, 300)}`);

      if (attempt < MAX_RETRIES) {
        const backoff = retryAfterMs ?? (BASE_BACKOFF_MS * Math.pow(2, attempt) + Math.random() * 1000);
        console.log(`[PrecipFcst][${INSTANCE_ID}] Backing off for ${backoff}ms before retry`);
        await sleep(backoff);
        continue;
      }
      throw createServiceError('Open-Meteo Forecast rate limited (HTTP 429).', 429, { provider: 'open-meteo', retryAfterMs });
    }

    if (!response.ok) {
      throw createServiceError('Forecast precipitation provider returned HTTP ' + response.status + '.', response.status >= 500 ? 502 : response.status);
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw createServiceError('Forecast precipitation provider returned invalid JSON.', 502);
    }

    const daily = payload?.daily;
    if (!daily || !Array.isArray(daily.time)) {
      throw createServiceError('Forecast precipitation provider returned incomplete data.', 502);
    }

    const entries = daily.time.map((date, i) => ({
      date,
      precipitation: daily.precipitation_sum?.[i] ?? null,
    }));

    return {
      region: { latitude, longitude },
      daily: entries,
      dataProvider: 'Open-Meteo Forecast',
      retrievedAt: new Date().toISOString(),
    };
  }

  throw createServiceError('Forecast precipitation request failed after retries.', 503);
}

export { getWeatherAnalysis, getAirQualityAnalysis, getPrecipitationAnalysis };
export default getWeatherAnalysis;
