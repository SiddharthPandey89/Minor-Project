import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ImageRun, PageBreak, Header, Footer, PageNumber, ExternalHyperlink } from 'docx';
import { createHash } from 'crypto';
import config from '../config/env.js';

const formatNumber = (value, decimals = 2) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return Number(value).toFixed(decimals);
};

const formatDate = (value) => {
  if (!value) return '—';
  try {
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return String(value);
  }
};

const formatDateOnly = (value) => {
  if (!value) return '—';
  try {
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  } catch {
    return String(value);
  }
};

const getDataStatus = (data) => {
  if (!data) return 'Unavailable';
  if (data.status === 'available' || data.data_available === true) return 'Available';
  if (data.error || data.unavailable_reason) return 'Unavailable';
  return 'Partial';
};

const getAQIDescription = (aqi) => {
  if (aqi === null || aqi === undefined) return '—';
  if (aqi <= 50) return 'Good — Air quality is satisfactory, and air pollution poses little or no risk.';
  if (aqi <= 100) return 'Moderate — Air quality is acceptable. However, there may be a risk for some people, particularly those who are unusually sensitive to air pollution.';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups — Members of sensitive groups may experience health effects. The general public is less likely to be affected.';
  if (aqi <= 200) return 'Unhealthy — Everyone may begin to experience health effects; members of sensitive groups may experience more serious health effects.';
  if (aqi <= 300) return 'Very Unhealthy — Health alert: The risk of health effects is increased for everyone.';
  return 'Hazardous — Health warning of emergency conditions: everyone is more likely to be affected.';
};

const getRiskDescription = (level) => {
  switch (level) {
    case 'Very High': return 'Extreme fire danger. Conditions highly favorable for rapid fire ignition and spread.';
    case 'High': return 'High fire danger. Conditions favorable for fire ignition and spread.';
    case 'Moderate': return 'Moderate fire danger. Exercise caution with ignition sources.';
    case 'Low': return 'Low fire danger. Conditions not favorable for significant fire spread.';
    default: return 'Risk level not determined.';
  }
};

const buildReportData = (payload) => {
  const {
    region,
    weather,
    airQuality,
    waterPrecipitation,
    waterSurfaceWater,
    waterBodies,
    fireRisk,
    fireActive,
    fireWeather,
    generatedAt = new Date().toISOString(),
  } = payload || {};

  const regionName = region?.name || 'Unknown Location';
  const latitude = region?.latitude ?? region?.lat ?? '—';
  const longitude = region?.longitude ?? region?.lon ?? '—';

  const reportData = {
    meta: {
      title: 'PANCHTATVA — Earth GeoIntelligence Report',
      subtitle: 'Comprehensive Environmental Analysis Across Five Elements',
      platform: 'PANCHTATVA — Earth GeoIntelligence Platform',
      description: 'PANCHTATVA combines satellite observations, weather models, and geospatial data to provide environmental intelligence for any location on Earth. This report presents analysis across five elements: Earth (land/soil/vegetation), Air (atmospheric quality), Water (hydrology/precipitation), Fire (wildfire risk/detections), and Sky (weather/forecast).',
      generatedAt: formatDate(generatedAt),
      generatedAtISO: generatedAt,
      location: {
        name: regionName,
        latitude: typeof latitude === 'number' ? latitude.toFixed(4) : latitude,
        longitude: typeof longitude === 'number' ? longitude.toFixed(4) : longitude,
      },
    },

    earth: buildEarthSection(weather, region),
    air: buildAirSection(airQuality),
    water: buildWaterSection(waterPrecipitation, waterSurfaceWater, waterBodies),
    fire: buildFireSection(fireRisk, fireActive, fireWeather),
    sky: buildSkySection(weather),

    summary: buildSummarySection(weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive, region),
  };

  return reportData;
};

function buildEarthSection(weather, region) {
  const analysis = weather?.analysis || weather || {};
  const current = analysis.current || {};
  const daily = analysis.daily || {};
  const provider = weather?.dataProvider || weather?.provider || 'Open-Meteo';
  const retrievedAt = weather?.retrievedAt || null;

  const elevation = analysis.elevation || {};
  const soil = analysis.soil || {};
  const vegetation = analysis.vegetation || {};
  const landcover = analysis.landcover || {};

  return {
    title: 'EARTH — Geospatial and Land Analysis',
    icon: '🌍',
    dataStatus: getDataStatus(weather),
    provider,
    retrievedAt: formatDate(retrievedAt),
    elevation: {
      value: elevation.elevation_m !== undefined ? `${formatNumber(elevation.elevation_m)} m` : '—',
      feet: elevation.elevation_ft !== undefined ? `${formatNumber(elevation.elevation_ft)} ft` : '—',
      source: elevation.data_source || 'USGS 3DEP',
      observationDate: elevation.observation_date || '—',
      description: 'Elevation above sea level derived from USGS 3D Elevation Program (3DEP) point query service.',
    },
    terrain: {
      category: elevation.terrain_category || '—',
      slope: elevation.slope_deg !== undefined ? `${formatNumber(elevation.slope_deg)}°` : '—',
      aspect: elevation.aspect_deg !== undefined ? `${formatNumber(elevation.aspect_deg)}°` : '—',
      description: 'Terrain classification and topographic characteristics derived from elevation model.',
    },
    soil: {
      status: soil.status || '—',
      provider: soil.provider || 'ISRIC SoilGrids / OpenLandMap',
      depth: soil.depth || '—',
      classification: soil.classification || '—',
      ph: soil.condition?.soil_ph !== undefined ? formatNumber(soil.condition.soil_ph) : '—',
      organicCarbon: soil.properties?.organic_carbon?.value !== undefined ? `${formatNumber(soil.properties.organic_carbon.value)} ${soil.properties.organic_carbon.unit || 'g/kg'}` : '—',
      nitrogen: soil.properties?.total_nitrogen?.value !== undefined ? `${formatNumber(soil.properties.total_nitrogen.value)} ${soil.properties.total_nitrogen.unit || 'g/kg'}` : '—',
      sand: soil.properties?.sand_fraction?.value !== undefined ? `${formatNumber(soil.properties.sand_fraction.value)}%` : '—',
      silt: soil.properties?.silt_fraction?.value !== undefined ? `${formatNumber(soil.properties.silt_fraction.value)}%` : '—',
      clay: soil.properties?.clay_fraction?.value !== undefined ? `${formatNumber(soil.properties.clay_fraction.value)}%` : '—',
      bulkDensity: soil.properties?.bulk_density?.value !== undefined ? `${formatNumber(soil.properties.bulk_density.value)} ${soil.properties.bulk_density.unit || 'g/cm³'}` : '—',
      cationExchange: soil.properties?.cation_exchange_capacity?.value !== undefined ? `${formatNumber(soil.properties.cation_exchange_capacity.value)} ${soil.properties.cation_exchange_capacity.unit || 'cmol/kg'}` : '—',
      observationDate: soil.observation_date || '—',
      description: 'Soil properties are modelled predictions from ISRIC SoilGrids 2.0 and OpenLandMap at standard depths. Not field measurements.',
    },
    vegetation: {
      status: vegetation.status || '—',
      provider: vegetation.provider || 'Sentinel-2 L2A (ESA)',
      meanNDVI: vegetation.ndvi?.mean !== undefined ? formatNumber(vegetation.ndvi.mean) : '—',
      minNDVI: vegetation.ndvi?.minimum !== undefined ? formatNumber(vegetation.ndvi.minimum) : '—',
      maxNDVI: vegetation.ndvi?.maximum !== undefined ? formatNumber(vegetation.ndvi.maximum) : '—',
      coverage: vegetation.vegetation?.coveragePercentage !== undefined ? `${formatNumber(vegetation.vegetation.coveragePercentage)}%` : '—',
      densityClass: vegetation.vegetation?.densityClass || '—',
      observationDate: vegetation.observationDate || vegetation.observation_date || '—',
      sceneId: vegetation.sceneId || '—',
      validPixels: vegetation.quality?.valid_pixel_percentage !== undefined ? `${formatNumber(vegetation.quality.valid_pixel_percentage)}%` : '—',
      description: 'NDVI (Normalized Difference Vegetation Index) derived from cloud-screened Sentinel-2 L2A imagery. Values range from -1 to 1; higher values indicate denser, healthier vegetation. Valid pixel percentage indicates data coverage, not model confidence.',
    },
    landcover: {
      status: landcover.status || '—',
      provider: landcover.provider || 'ESA WorldCover 2021 (10m)',
      dominantClass: landcover.dominant_class || '—',
      classes: landcover.classes || [],
      resolution: '10m',
      observationDate: '2021',
      description: 'Land cover classification from ESA WorldCover 2021 v100 (10m resolution). Derived from Sentinel-1 and Sentinel-2 data.',
    },
  };
}

function buildAirSection(airQuality) {
  const current = airQuality?.current || airQuality?.analysis?.current || {};
  const forecast = airQuality?.forecast || airQuality?.analysis?.forecast || {};
  const provider = airQuality?.dataProvider || airQuality?.provider || 'Open-Meteo CAMS';
  const retrievedAt = airQuality?.retrievedAt || null;
  const dataType = airQuality?.dataType || 'modelled_forecast';

  const aqi = current.aqi?.value;
  const aqiCategory = current.aqi?.category;
  const aqiStandard = current.aqi?.standard || 'US EPA';

  return {
    title: 'AIR — Atmospheric and Air Quality Analysis',
    icon: '🌬️',
    dataStatus: getDataStatus(airQuality),
    provider,
    retrievedAt: formatDate(retrievedAt),
    dataType,
    dataTypeNote: 'Values are CAMS model forecasts, not ground-station measurements. AQI computed from PM2.5/PM10 using US EPA breakpoints.',
    aqi: {
      value: aqi !== undefined ? formatNumber(aqi) : '—',
      category: aqiCategory || '—',
      standard: aqiStandard,
      description: getAQIDescription(aqi),
    },
    pollutants: {
      pm25: current.pm25 ? `${formatNumber(current.pm25.value)} ${current.pm25.unit || 'µg/m³'}` : '—',
      pm10: current.pm10 ? `${formatNumber(current.pm10.value)} ${current.pm10.unit || 'µg/m³'}` : '—',
      co: current.co ? `${formatNumber(current.co.value)} ${current.co.unit || 'µg/m³'}` : '—',
      no2: current.no2 ? `${formatNumber(current.no2.value)} ${current.no2.unit || 'µg/m³'}` : '—',
      so2: current.so2 ? `${formatNumber(current.so2.value)} ${current.so2.unit || 'µg/m³'}` : '—',
      o3: current.o3 ? `${formatNumber(current.o3.value)} ${current.o3.unit || 'µg/m³'}` : '—',
    },
    atmospheric: {
      temperature: current.temperature !== undefined ? `${formatNumber(current.temperature)}°C` : '—',
      humidity: current.humidity !== undefined ? `${formatNumber(current.humidity)}%` : '—',
      pressure: current.pressure !== undefined ? `${formatNumber(current.pressure)} hPa` : '—',
      windSpeed: current.windSpeed !== undefined ? `${formatNumber(current.windSpeed)} km/h` : '—',
      windDirection: current.windDirection !== undefined ? `${formatNumber(current.windDirection)}°` : '—',
    },
    forecast: forecast.daily?.slice(0, 7).map(day => ({
      date: day.date,
      aqiMax: day.aqiMax !== undefined ? formatNumber(day.aqiMax) : '—',
      pm25Max: day.pm25Max !== undefined ? formatNumber(day.pm25Max) : '—',
      pm10Max: day.pm10Max !== undefined ? formatNumber(day.pm10Max) : '—',
    })) || [],
    healthAdvisory: aqiCategory ? {
      outdoor: getOutdoorAdvice(aqiCategory),
      sensitive: getSensitiveAdvice(aqiCategory),
      general: getGeneralAdvice(aqiCategory),
    } : null,
  };
}

function getOutdoorAdvice(category) {
  const advice = {
    'Good': 'Ideal for all outdoor activities.',
    'Moderate': 'Enjoy usual outdoor activities.',
    'Unhealthy for Sensitive Groups': 'Sensitive individuals should reduce prolonged or heavy exertion.',
    'Unhealthy': 'Everyone should reduce prolonged or heavy exertion.',
    'Very Unhealthy': 'Avoid all outdoor exertion. Sensitive groups should remain indoors.',
    'Hazardous': 'Avoid all outdoor activity. Remain indoors with air filtration if possible.',
  };
  return advice[category] || '—';
}

function getSensitiveAdvice(category) {
  const advice = {
    'Good': 'No special precautions needed.',
    'Moderate': 'Unusually sensitive people should consider reducing prolonged outdoor exertion.',
    'Unhealthy for Sensitive Groups': 'People with respiratory or heart conditions, older adults, and children should limit outdoor exertion.',
    'Unhealthy': 'Sensitive groups should avoid prolonged outdoor exertion; consider indoor activities.',
    'Very Unhealthy': 'Sensitive groups should avoid all outdoor activity; keep windows closed and use air purifiers.',
    'Hazardous': 'Sensitive groups should remain indoors with filtered air; seek medical attention if symptoms occur.',
  };
  return advice[category] || '—';
}

function getGeneralAdvice(category) {
  const advice = {
    'Good': 'No restrictions.',
    'Moderate': 'No restrictions for general population.',
    'Unhealthy for Sensitive Groups': 'Consider reducing prolonged outdoor exertion.',
    'Unhealthy': 'Reduce prolonged outdoor exertion; take more breaks during outdoor activities.',
    'Very Unhealthy': 'Avoid prolonged outdoor exertion; consider rescheduling outdoor activities.',
    'Hazardous': 'Avoid all outdoor exertion; stay indoors.',
  };
  return advice[category] || '—';
}

function buildWaterSection(waterPrecipitation, waterSurfaceWater, waterBodies) {
  const precip = waterPrecipitation?.data || waterPrecipitation || {};
  const historical = precip.historical || {};
  const forecast = precip.forecast || {};
  const surfaceWater = waterSurfaceWater?.data || waterSurfaceWater || {};
  const bodies = waterBodies?.data || waterBodies || {};

  return {
    title: 'WATER — Water Resource Analysis',
    icon: '💧',
    dataStatus: getDataStatus(waterPrecipitation) || getDataStatus(waterSurfaceWater) || getDataStatus(waterBodies),
    provider: precip.dataProvider || 'Open-Meteo (Archive + Forecast) / Sentinel-2 MNDWI / OpenStreetMap',
    retrievedAt: formatDate(precip.retrievedAt),
    precipitation: {
      historical: {
        period: `${historical.startDate || '—'} to ${historical.endDate || '—'}`,
        total: historical.totalPrecipitation !== undefined ? `${formatNumber(historical.totalPrecipitation)} mm` : '—',
        averageDaily: historical.avgDailyPrecipitation !== undefined ? `${formatNumber(historical.avgDailyPrecipitation)} mm/day` : '—',
        rainyDays: historical.rainyDays !== undefined ? historical.rainyDays : '—',
        daily: historical.daily || [],
      },
      forecast: {
        period: '7 days',
        total: forecast.totalPrecipitation !== undefined ? `${formatNumber(forecast.totalPrecipitation)} mm` : '—',
        averageDaily: forecast.avgDailyPrecipitation !== undefined ? `${formatNumber(forecast.avgDailyPrecipitation)} mm/day` : '—',
        rainyDays: forecast.rainyDays !== undefined ? forecast.rainyDays : '—',
        daily: forecast.daily || [],
      },
      units: precip.units || { precipitation: 'mm', dailyPrecipitation: 'mm' },
      description: 'Historical precipitation from Open-Meteo Archive (ERA5 reanalysis). Forecast from Open-Meteo (ECMWF IFS model). Not real-time gauge measurements.',
    },
    surfaceWater: {
      dataAvailable: surfaceWater.data_available === true,
      coverage: surfaceWater.water_coverage_percent !== undefined ? `${formatNumber(surfaceWater.water_coverage_percent)}%` : '—',
      totalArea: surfaceWater.total_area_ha !== undefined ? `${formatNumber(surfaceWater.total_area_ha)} ha` : '—',
      waterArea: surfaceWater.water_area_ha !== undefined ? `${formatNumber(surfaceWater.water_area_ha)} ha` : '—',
      observationDate: surfaceWater.observation_date || surfaceWater.acquisition_date || '—',
      sceneCount: surfaceWater.scenes_used || surfaceWater.scene_count || '—',
      mndwiThreshold: surfaceWater.mndwi_threshold || '—',
      meanMNDWI: surfaceWater.mean_mndwi !== undefined ? formatNumber(surfaceWater.mean_mndwi) : '—',
      resolution: '10m (Sentinel-2)',
      methodology: 'MNDWI = (Green - SWIR1) / (Green + SWIR1). Cloud masking applied. Valid pixels only.',
      description: 'Satellite-observed surface water coverage from latest available Sentinel-2 imagery using Modified Normalized Difference Water Index (MNDWI). Not real-time water presence. Cloudy/missing pixels excluded.',
    },
    waterBodies: {
      dataAvailable: bodies.data_available === true,
      totalFound: bodies.total_found || bodies.total_features || 0,
      namedCount: bodies.named_count || 0,
      closestDistance: bodies.closest_distance_km !== undefined ? `${formatNumber(bodies.closest_distance_km)} km` : '—',
      searchRadius: bodies.search_radius_km || '—',
      features: bodies.features?.slice(0, 20).map(f => ({
        name: f.name || 'Unnamed',
        type: f.type || '—',
        distance: f.distance_km !== undefined ? `${formatNumber(f.distance_km)} km` : '—',
        coordinates: f.coordinates ? `${f.coordinates[1].toFixed(4)}, ${f.coordinates[0].toFixed(4)}` : '—',
      })) || [],
      description: 'Mapped water features from OpenStreetMap (OSM Overpass API). Not necessarily current water presence. Data may be incomplete or outdated.',
    },
  };
}

function buildFireSection(fireRisk, fireActive, fireWeather) {
  const risk = fireRisk || {};
  const active = fireActive?.data || fireActive || {};
  const weather = fireWeather?.fire_weather || fireWeather || {};

  return {
    title: 'FIRE — Wildfire and Fire Risk Assessment',
    icon: '🔥',
    dataStatus: getDataStatus(fireRisk) || getDataStatus(fireActive) || getDataStatus(fireWeather),
    provider: 'NASA FIRMS (VIIRS/MODIS) + Open-Meteo + Environmental Model',
    retrievedAt: formatDate(risk.retrievedAt || active.retrievedAt || weather.retrievedAt),
    riskAssessment: {
      score: risk.overall_score !== undefined ? risk.overall_score : '—',
      level: risk.risk_level || '—',
      color: risk.risk_color || '—',
      description: risk.risk_description || getRiskDescription(risk.risk_level),
      assessmentCompleteness: risk.assessment_completeness || '—',
      availableFactors: risk.available_factors_count !== undefined ? risk.available_factors_count : '—',
      totalPotentialFactors: risk.total_potential_factors || 8,
      methodology: risk.methodology || 'Multi-factor index using available environmental inputs.',
      disclaimer: risk.disclaimer || 'This is an environmental risk assessment based on current weather, air quality, vegetation, and land cover conditions. It is not a fire prediction or warning system.',
    },
    factors: risk.factors || [],
    riskIncreasing: risk.risk_increasing_factors || [],
    riskReducing: risk.risk_reducing_factors || [],
    fireWeather: {
      temperature: weather.temperature !== undefined ? `${formatNumber(weather.temperature)}°C` : '—',
      humidity: weather.relative_humidity !== undefined ? `${formatNumber(weather.relative_humidity)}%` : '—',
      windSpeed: weather.wind_speed !== undefined ? `${formatNumber(weather.wind_speed)} km/h` : '—',
      windDirection: weather.wind_direction !== undefined ? `${formatNumber(weather.wind_direction)}°` : '—',
      precipitation: weather.precipitation !== undefined ? `${formatNumber(weather.precipitation)} mm` : '—',
      cloudCover: weather.cloud_cover !== undefined ? `${formatNumber(weather.cloud_cover)}%` : '—',
      pressure: weather.pressure !== undefined ? `${formatNumber(weather.pressure)} hPa` : '—',
      drynessIndex: weather.dryness_index ? `${weather.dryness_index.level} (${weather.dryness_index.value}/${weather.dryness_index.max})` : '—',
      fwi: weather.fire_weather_index !== undefined ? formatNumber(weather.fire_weather_index) : '—',
      isi: weather.initial_spread_index !== undefined ? formatNumber(weather.initial_spread_index) : '—',
      bui: weather.buildup_index !== undefined ? formatNumber(weather.buildup_index) : '—',
      ffmc: weather.fine_fuel_moisture_code !== undefined ? formatNumber(weather.fine_fuel_moisture_code) : '—',
      dmc: weather.duff_moisture_code !== undefined ? formatNumber(weather.duff_moisture_code) : '—',
      dc: weather.drought_code !== undefined ? formatNumber(weather.drought_code) : '—',
      hourlyForecast: weather.hourly_forecast || [],
      dailySummary: weather.daily_summary || [],
    },
    activeFires: {
      detections24h: active.detections_24h || active.detections_count || 0,
      maxFRP: active.max_frp !== undefined ? formatNumber(active.max_frp) : '—',
      avgConfidence: active.avg_confidence !== undefined ? formatNumber(active.avg_confidence) : '—',
      satellites: active.satellites?.join(', ') || 'VIIRS/MODIS',
      proximity: active.proximity_breakdown || {},
      nearestDetection: active.nearest_detection_km !== undefined ? `${formatNumber(active.nearest_detection_km)} km` : '—',
      recentDetections: active.recent_detections?.slice(0, 10).map(d => ({
        time: d.detection_timestamp || d.acq_date + 'T' + d.acq_time,
        coordinates: `${d.latitude.toFixed(4)}, ${d.longitude.toFixed(4)}`,
        distance: d.distance_km !== undefined ? `${formatNumber(d.distance_km)} km` : '—',
        confidence: d.confidence || '—',
        frp: d.frp !== undefined ? formatNumber(d.frp) : '—',
        satellite: d.satellite || '—',
      })) || [],
      description: 'Active fire detections from NASA FIRMS NRT API (VIIRS NOAA-20, Suomi-NPP, MODIS Aqua/Terra). Detection ≠ confirmed fire on ground. Positional accuracy ~375m (VIIRS) to 1km (MODIS).',
    },
  };
}

function buildSkySection(weather) {
  const analysis = weather?.analysis || weather || {};
  const current = analysis.current || {};
  const daily = analysis.daily || {};
  const provider = weather?.dataProvider || weather?.provider || 'Open-Meteo';
  const retrievedAt = weather?.retrievedAt || null;

  return {
    title: 'SKY — Weather and Forecast Analysis',
    icon: '☁️',
    dataStatus: getDataStatus(weather),
    provider,
    retrievedAt: formatDate(retrievedAt),
    current: {
      temperature: current.temperature !== undefined ? `${formatNumber(current.temperature)}°C` : '—',
      humidity: current.relativeHumidity !== undefined ? `${formatNumber(current.relativeHumidity)}%` : '—',
      pressure: current.pressure !== undefined ? `${formatNumber(current.pressure)} hPa` : '—',
      windSpeed: current.windSpeed !== undefined ? `${formatNumber(current.windSpeed)} km/h` : '—',
      windDirection: current.windDirection !== undefined ? `${formatNumber(current.windDirection)}°` : '—',
      cloudCover: current.cloudCover !== undefined ? `${formatNumber(current.cloudCover)}%` : '—',
      precipitation: current.precipitation !== undefined ? `${formatNumber(current.precipitation)} mm` : '—',
      weatherCode: current.weatherCode !== undefined ? current.weatherCode : '—',
      dewPoint: current.dewPoint !== undefined ? `${formatNumber(current.dewPoint)}°C` : '—',
      uvIndex: current.uvIndex !== undefined ? formatNumber(current.uvIndex) : '—',
    },
    daily: daily.time?.slice(0, 7).map((date, i) => ({
      date,
      tempMax: daily.maximumTemperature?.[i] !== undefined ? `${formatNumber(daily.maximumTemperature[i])}°C` : '—',
      tempMin: daily.minimumTemperature?.[i] !== undefined ? `${formatNumber(daily.minimumTemperature[i])}°C` : '—',
      precipitation: daily.precipitation?.[i] !== undefined ? `${formatNumber(daily.precipitation[i])} mm` : '—',
      uvIndexMax: daily.uvIndexMax?.[i] !== undefined ? formatNumber(daily.uvIndexMax[i]) : '—',
      weatherCode: daily.weatherCode?.[i] || '—',
      precipProb: daily.precipitationProbability?.[i] !== undefined ? `${formatNumber(daily.precipitationProbability[i])}%` : '—',
    })) || [],
    units: analysis.units || {},
    description: 'Current conditions and 7-day forecast from Open-Meteo (ECMWF IFS / DWD ICON models). Data retrieved at analysis time.',
  };
}

function buildSummarySection(weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive, region) {
  const regionName = region?.name || 'Unknown Location';

  const elements = [
    {
      element: 'EARTH',
      indicator: getEarthMainIndicator(weather),
      value: getEarthMainValue(weather),
      status: getDataStatus(weather),
    },
    {
      element: 'AIR',
      indicator: 'AQI',
      value: getAirMainValue(airQuality),
      status: getDataStatus(airQuality),
    },
    {
      element: 'WATER',
      indicator: 'Surface Water / Precipitation',
      value: getWaterMainValue(waterPrecipitation, waterSurfaceWater),
      status: getDataStatus(waterPrecipitation) || getDataStatus(waterSurfaceWater) || getDataStatus(waterBodies),
    },
    {
      element: 'FIRE',
      indicator: 'Environmental Fire Risk',
      value: getFireMainValue(fireRisk),
      status: getDataStatus(fireRisk) || getDataStatus(fireActive),
    },
    {
      element: 'SKY',
      indicator: 'Weather Conditions',
      value: getSkyMainValue(weather),
      status: getDataStatus(weather),
    },
  ];

  const keyFindings = generateKeyFindings(weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive);
  const limitations = generateLimitations(weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive);

  return {
    title: 'Combined Environmental Summary',
    overview: generateOverview(regionName, weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive),
    elementsTable: elements,
    keyFindings,
    limitations,
  };
}

function getEarthMainIndicator(weather) {
  const analysis = weather?.analysis || weather || {};
  const soil = analysis.soil || {};
  const vegetation = analysis.vegetation || {};
  if (vegetation.ndvi?.mean !== undefined) return 'Mean NDVI';
  if (soil.condition?.soil_ph !== undefined) return 'Soil pH';
  return 'Elevation';
}

function getEarthMainValue(weather) {
  const analysis = weather?.analysis || weather || {};
  const soil = analysis.soil || {};
  const vegetation = analysis.vegetation || {};
  const elevation = analysis.elevation || {};
  if (vegetation.ndvi?.mean !== undefined) return `${formatNumber(vegetation.ndvi.mean)} (${vegetation.vegetation?.densityClass || '—'})`;
  if (soil.condition?.soil_ph !== undefined) return `${formatNumber(soil.condition.soil_ph)} pH`;
  if (elevation.elevation_m !== undefined) return `${formatNumber(elevation.elevation_m)} m`;
  return '—';
}

function getAirMainValue(airQuality) {
  const current = airQuality?.current || airQuality?.analysis?.current || {};
  const aqi = current.aqi?.value;
  if (aqi !== undefined) return `${formatNumber(aqi)} (${current.aqi?.category || '—'})`;
  return '—';
}

function getWaterMainValue(precip, surfaceWater) {
  const p = precip?.data || precip || {};
  const sw = surfaceWater?.data || surfaceWater || {};
  if (sw.water_coverage_percent !== undefined) return `${formatNumber(sw.water_coverage_percent)}% surface water`;
  if (p.historical?.totalPrecipitation !== undefined) return `${formatNumber(p.historical.totalPrecipitation)} mm (30-day)`;
  return '—';
}

function getFireMainValue(fireRisk) {
  if (fireRisk?.overall_score !== undefined) return `${fireRisk.overall_score} (${fireRisk.risk_level || '—'})`;
  return '—';
}

function getSkyMainValue(weather) {
  const analysis = weather?.analysis || weather || {};
  const current = analysis.current || {};
  if (current.temperature !== undefined) return `${formatNumber(current.temperature)}°C, ${current.relativeHumidity !== undefined ? formatNumber(current.relativeHumidity) + '%' : '—'} RH`;
  return '—';
}

function generateOverview(regionName, weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive) {
  const parts = [];
  parts.push(`This report presents a comprehensive environmental analysis for ${regionName} across five elements: Earth, Air, Water, Fire, and Sky.`);

  const analysis = weather?.analysis || weather || {};
  const current = analysis.current || {};

  if (current.temperature !== undefined) {
    parts.push(`Current weather shows ${formatNumber(current.temperature)}°C temperature with ${current.relativeHumidity !== undefined ? formatNumber(current.relativeHumidity) + '%' : 'unknown'} humidity.`);
  }

  const aqi = airQuality?.current?.aqi?.value || airQuality?.analysis?.current?.aqi?.value;
  if (aqi !== undefined) {
    parts.push(`Air quality index (AQI) is ${formatNumber(aqi)} (${airQuality?.current?.aqi?.category || airQuality?.analysis?.current?.aqi?.category || 'unknown'}). ${getAQIDescription(aqi).split(' — ')[1] || ''}`);
  }

  const p = waterPrecipitation?.data || waterPrecipitation || {};
  if (p.historical?.totalPrecipitation !== undefined) {
    parts.push(`Historical precipitation (30 days) totals ${formatNumber(p.historical.totalPrecipitation)} mm with ${p.historical.rainyDays || 0} rainy days.`);
  }

  const sw = waterSurfaceWater?.data || waterSurfaceWater || {};
  if (sw.water_coverage_percent !== undefined) {
    parts.push(`Satellite-observed surface water coverage is ${formatNumber(sw.water_coverage_percent)}% (observation: ${sw.observation_date || 'recent'}).`);
  }

  if (fireRisk?.overall_score !== undefined) {
    parts.push(`Environmental fire risk assessment: ${fireRisk.overall_score}/100 (${fireRisk.risk_level || 'unknown'}). ${fireRisk.risk_description || ''}`);
  }

  const active = fireActive?.data || fireActive || {};
  if (active.detections_24h || active.detections_count) {
    parts.push(`${active.detections_24h || active.detections_count} active fire detection(s) in the last 24 hours.`);
  }

  parts.push('Data availability varies by element. See detailed sections and limitations for specifics.');

  return parts.join(' ');
}

function generateKeyFindings(weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive) {
  const findings = [];

  const analysis = weather?.analysis || weather || {};
  const vegetation = analysis.vegetation || {};
  if (vegetation.ndvi?.mean !== undefined && vegetation.ndvi.mean > 0.5) {
    findings.push(`Healthy vegetation detected (Mean NDVI: ${formatNumber(vegetation.ndvi.mean)}) indicating good vegetation cover.`);
  } else if (vegetation.ndvi?.mean !== undefined && vegetation.ndvi.mean < 0.2) {
    findings.push(`Sparse vegetation detected (Mean NDVI: ${formatNumber(vegetation.ndvi.mean)}) indicating limited vegetation cover.`);
  }

  const aqi = airQuality?.current?.aqi?.value || airQuality?.analysis?.current?.aqi?.value;
  if (aqi !== undefined && aqi > 100) {
    findings.push(`Elevated air pollution (AQI: ${formatNumber(aqi)}) — sensitive groups should take precautions.`);
  } else if (aqi !== undefined && aqi <= 50) {
    findings.push(`Good air quality (AQI: ${formatNumber(aqi)}) — minimal health risk from air pollution.`);
  }

  const p = waterPrecipitation?.data || waterPrecipitation || {};
  if (p.historical?.totalPrecipitation !== undefined) {
    if (p.historical.totalPrecipitation > 100) {
      findings.push(`High historical precipitation (${formatNumber(p.historical.totalPrecipitation)} mm in 30 days) — wet conditions likely.`);
    } else if (p.historical.totalPrecipitation < 10) {
      findings.push(`Low historical precipitation (${formatNumber(p.historical.totalPrecipitation)} mm in 30 days) — dry conditions.`);
    }
  }

  const sw = waterSurfaceWater?.data || waterSurfaceWater || {};
  if (sw.water_coverage_percent !== undefined) {
    if (sw.water_coverage_percent > 10) {
      findings.push(`Significant surface water coverage (${formatNumber(sw.water_coverage_percent)}%) detected via satellite.`);
    } else if (sw.water_coverage_percent > 0) {
      findings.push(`Some surface water (${formatNumber(sw.water_coverage_percent)}%) detected via satellite.`);
    } else {
      findings.push(`No surface water detected in recent satellite imagery.`);
    }
  }

  const bodies = waterBodies?.data || waterBodies || {};
  if (bodies.total_found > 0) {
    findings.push(`${bodies.total_found} water bod${bodies.total_found === 1 ? 'y' : 'ies'} mapped in OpenStreetMap within ${bodies.search_radius_km || 10}km.`);
  }

  if (fireRisk?.overall_score !== undefined) {
    if (fireRisk.overall_score >= 70) {
      findings.push(`Very High environmental fire risk (${fireRisk.overall_score}/100) — conditions highly favorable for fire ignition and spread.`);
    } else if (fireRisk.overall_score >= 50) {
      findings.push(`High environmental fire risk (${fireRisk.overall_score}/100) — conditions favorable for fire ignition and spread.`);
    } else if (fireRisk.overall_score >= 30) {
      findings.push(`Moderate environmental fire risk (${fireRisk.overall_score}/100) — exercise caution with ignition sources.`);
    } else {
      findings.push(`Low environmental fire risk (${fireRisk.overall_score}/100) — conditions not favorable for significant fire spread.`);
    }
  }

  const active = fireActive?.data || fireActive || {};
  if (active.detections_24h || active.detections_count) {
    findings.push(`${active.detections_24h || active.detections_count} active fire detection(s) in last 24h — monitor for fire activity.`);
  }

  if (findings.length === 0) {
    findings.push('No significant findings — all parameters within normal ranges or data unavailable.');
  }

  return findings;
}

function generateLimitations(weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive) {
  const limitations = [];

  if (!weather || getDataStatus(weather) === 'Unavailable') {
    limitations.push('Weather data unavailable — no current conditions or forecast available for this location.');
  }

  if (!airQuality || getDataStatus(airQuality) === 'Unavailable') {
    limitations.push('Air quality data unavailable — no pollutant measurements or AQI available.');
  } else {
    limitations.push('Air quality data is modelled/forecast from Open-Meteo CAMS reanalysis. Not real-time ground-station measurements. AQI computed from PM2.5/PM10 using US EPA breakpoints.');
  }

  if (!waterPrecipitation || getDataStatus(waterPrecipitation) === 'Unavailable') {
    limitations.push('Precipitation data unavailable — no historical or forecast rainfall data.');
  } else {
    limitations.push('Precipitation data from Open-Meteo (ERA5 reanalysis for historical, ECMWF IFS for forecast). Not real-time gauge measurements.');
  }

  if (!waterSurfaceWater || getDataStatus(waterSurfaceWater) === 'Unavailable') {
    limitations.push('Surface water data unavailable — no valid Sentinel-2 imagery with required bands found for this location.');
  } else {
    limitations.push('Surface water from Sentinel-2 MNDWI analysis. Cloudy/missing pixels excluded. Not real-time water presence. Observation date may not be current.');
  }

  if (!waterBodies || getDataStatus(waterBodies) === 'Unavailable') {
    limitations.push('Water bodies data unavailable — no OSM features found or Overpass API error.');
  } else {
    limitations.push('Water bodies from OpenStreetMap mapping. Not necessarily current water presence. Data may be incomplete or outdated.');
  }

  if (!fireRisk || getDataStatus(fireRisk) === 'Unavailable') {
    limitations.push('Fire risk assessment unavailable — insufficient environmental data for assessment.');
  } else {
    limitations.push('Fire risk is an environmental assessment based on available factors, not a scientifically validated wildfire prediction. Actual fire risk depends on many factors not captured here (human activity, fuel moisture, topography, firefighting resources, ignition sources).');
    if (fireRisk.assessment_completeness === 'Partial') {
      limitations.push('Fire risk assessment is Partial — only some contributing factors were available.');
    } else if (fireRisk.assessment_completeness === 'Insufficient Data') {
      limitations.push('Fire risk assessment has Insufficient Data — very few contributing factors available.');
    }
  }

  if (!fireActive || getDataStatus(fireActive) === 'Unavailable') {
    limitations.push('Active fire data unavailable — NASA FIRMS API error or no detections.');
  } else {
    limitations.push('Active fire detections from NASA FIRMS NRT API. Detection ≠ confirmed fire on ground. Positional accuracy ~375m (VIIRS) to 1km (MODIS). NRT data only covers last 10 days.');
  }

  const soil = weather?.analysis?.soil || {};
  if (soil.status === 'available') {
    limitations.push('Soil values are modelled predictions (ISRIC SoilGrids/OpenLandMap), not field measurements.');
  }

  const vegetation = weather?.analysis?.vegetation || {};
  if (vegetation.status === 'available') {
    limitations.push('NDVI derived from cloud-screened Sentinel-2 L2A imagery. Valid-pixel percentage is data coverage, not model confidence.');
  }

  limitations.push('All values retrieved from configured public data providers; no values are estimated, imputed, or fabricated.');
  limitations.push('Do not interpret missing data as zero. Unavailable parameters are explicitly noted.');

  return limitations;
}

export async function generatePDFReport(reportData) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 60, right: 60 },
        info: {
          Title: reportData.meta.title,
          Subject: `Environmental Report for ${reportData.meta.location.name}`,
          Author: 'PANCHTATVA Earth GeoIntelligence',
          Creator: 'PANCHTATVA Report Generator',
          CreationDate: new Date(reportData.meta.generatedAtISO),
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      addCoverPage(doc, reportData);
      addTableOfContents(doc, reportData);

      addEarthSection(doc, reportData.earth);
      addAirSection(doc, reportData.air);
      addWaterSection(doc, reportData.water);
      addFireSection(doc, reportData.fire);
      addSkySection(doc, reportData.sky);
      addSummarySection(doc, reportData.summary);

      addPageNumbers(doc);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function addCoverPage(doc, reportData) {
  const { meta } = reportData;
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  let y = 100;

  doc.fontSize(10).fillColor('#666').text('CONFIDENTIAL — FOR AUTHORIZED USE ONLY', doc.page.margins.left, y, { width: pageWidth, align: 'center' });
  y += 30;

  try {
    doc.image('frontend/public/assets/panchtatva-logo.png', doc.page.margins.left + (pageWidth - 120) / 2, y, { width: 120 });
    y += 140;
  } catch (e) {
    y += 60;
  }

  doc.fontSize(28).fillColor('#1a3a5c').font('Helvetica-Bold').text('PANCHTATVA', doc.page.margins.left, y, { width: pageWidth, align: 'center' });
  y += 35;
  doc.fontSize(16).fillColor('#4a7c9e').font('Helvetica').text('EARTH GEOINTELLIGENCE', doc.page.margins.left, y, { width: pageWidth, align: 'center', characterSpacing: 2 });
  y += 50;

  doc.fontSize(20).fillColor('#1a3a5c').font('Helvetica-Bold').text('Environmental Intelligence Report', doc.page.margins.left, y, { width: pageWidth, align: 'center' });
  y += 40;

  doc.fontSize(12).fillColor('#444').font('Helvetica').text(meta.description, doc.page.margins.left + 40, y, { width: pageWidth - 80, align: 'center' });
  y += 60;

  doc.moveTo(doc.page.margins.left + 40, y).lineTo(doc.page.margins.left + pageWidth - 40, y).strokeColor('#ccc').stroke();
  y += 30;

  const info = [
    { label: 'Location', value: meta.location.name },
    { label: 'Coordinates', value: `${meta.location.latitude}°, ${meta.location.longitude}°` },
    { label: 'Report Generated', value: meta.generatedAt },
    { label: 'Platform', value: meta.platform },
  ];

  info.forEach(item => {
    doc.fontSize(11).fillColor('#666').font('Helvetica').text(item.label + ':', doc.page.margins.left + 60, y, { width: 120, align: 'right' });
    doc.fontSize(11).fillColor('#1a3a5c').font('Helvetica-Bold').text(item.value, doc.page.margins.left + 190, y, { width: pageWidth - 230, align: 'left' });
    y += 22;
  });

  doc.addPage();
}

function addTableOfContents(doc, reportData) {
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  let y = 80;

  doc.fontSize(18).fillColor('#1a3a5c').font('Helvetica-Bold').text('Table of Contents', doc.page.margins.left, y);
  y += 40;

  const sections = [
    { num: '1', title: 'EARTH — Geospatial and Land Analysis' },
    { num: '2', title: 'AIR — Atmospheric and Air Quality Analysis' },
    { num: '3', title: 'WATER — Water Resource Analysis' },
    { num: '4', title: 'FIRE — Wildfire and Fire Risk Assessment' },
    { num: '5', title: 'SKY — Weather and Forecast Analysis' },
    { num: '6', title: 'Combined Environmental Summary' },
  ];

  sections.forEach(s => {
    doc.fontSize(12).fillColor('#1a3a5c').font('Helvetica-Bold').text(`${s.num}.`, doc.page.margins.left, y);
    doc.fontSize(12).fillColor('#333').font('Helvetica').text(s.title, doc.page.margins.left + 30, y, { width: pageWidth - 50 });
    y += 25;
  });

  doc.addPage();
}

function addSectionHeader(doc, title, icon, dataStatus, provider, retrievedAt) {
  doc.addPage();
  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  let y = 50;

  doc.fontSize(16).fillColor('#1a3a5c').font('Helvetica-Bold').text(`${icon} ${title}`, doc.page.margins.left, y);
  y += 30;

  doc.fontSize(9).fillColor('#666').font('Helvetica').text(`Data Status: ${dataStatus}`, doc.page.margins.left, y);
  doc.fontSize(9).fillColor('#666').text(`Provider: ${provider}`, doc.page.margins.left + 150, y);
  doc.fontSize(9).fillColor('#666').text(`Retrieved: ${retrievedAt}`, doc.page.margins.left + 350, y);
  y += 20;

  doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.margins.left + pageWidth, y).strokeColor('#ccc').stroke();
  y += 15;

  return { doc, y, pageWidth };
}

function addKeyValueTable(doc, y, pageWidth, rows, col1Width = 180) {
  const col2Width = pageWidth - col1Width;
  const rowHeight = 20;

  rows.forEach(([key, value], i) => {
    if (y + rowHeight > doc.page.height - 80) {
      doc.addPage();
      y = 50;
    }

    const bgColor = i % 2 === 0 ? '#f8f9fa' : '#ffffff';
    doc.rect(doc.page.margins.left, y, pageWidth, rowHeight).fill(bgColor);
    doc.fillColor('#333').font('Helvetica-Bold').fontSize(9).text(key, doc.page.margins.left + 10, y + 5, { width: col1Width - 20 });
    doc.fillColor('#1a3a5c').font('Helvetica').fontSize(9).text(value, doc.page.margins.left + col1Width + 10, y + 5, { width: col2Width - 20 });
    y += rowHeight;
  });

  return y + 10;
}

function addParagraph(doc, y, pageWidth, text, options = {}) {
  const { fontSize = 10, font = 'Helvetica', color = '#333', bold = false, indent = 0, marginBottom = 8 } = options;
  doc.fontSize(fontSize).fillColor(color).font(bold ? 'Helvetica-Bold' : font);
  const maxWidth = pageWidth - indent;
  const lines = doc.heightOfString(text, { width: maxWidth }) / (fontSize * 1.2);
  doc.text(text, doc.page.margins.left + indent, y, { width: maxWidth });
  return y + (lines * fontSize * 1.2) + marginBottom;
}

function addEarthSection(doc, section) {
  let { doc: d, y, pageWidth } = addSectionHeader(doc, section.title, section.icon, section.dataStatus, section.provider, section.retrievedAt);

  if (section.elevation.value !== '—' || section.terrain.category !== '—') {
    y = addParagraph(d, y, pageWidth, 'Elevation & Terrain', { fontSize: 12, bold: true, marginBottom: 8 });
    const rows = [
      ['Elevation', section.elevation.value],
      ['Elevation (feet)', section.elevation.feet],
      ['Data Source', section.elevation.source],
      ['Observation Date', section.elevation.observationDate],
      ['Terrain Category', section.terrain.category],
      ['Slope', section.terrain.slope],
      ['Aspect', section.terrain.aspect],
    ];
    y = addKeyValueTable(d, y, pageWidth, rows);
    y = addParagraph(d, y, pageWidth, section.elevation.description, { fontSize: 9, color: '#666', marginBottom: 15 });
  }

  if (section.soil.status !== '—') {
    y = addParagraph(d, y, pageWidth, 'Soil Properties', { fontSize: 12, bold: true, marginBottom: 8 });
    const rows = [
      ['Status', section.soil.status],
      ['Provider', section.soil.provider],
      ['Depth', section.soil.depth],
      ['USDA Texture Class', section.soil.classification],
      ['Soil pH', section.soil.ph],
      ['Organic Carbon', section.soil.organicCarbon],
      ['Total Nitrogen', section.soil.nitrogen],
      ['Sand Fraction', section.soil.sand],
      ['Silt Fraction', section.soil.silt],
      ['Clay Fraction', section.soil.clay],
      ['Bulk Density', section.soil.bulkDensity],
      ['Cation Exchange Capacity', section.soil.cationExchange],
      ['Observation Date', section.soil.observationDate],
    ];
    y = addKeyValueTable(d, y, pageWidth, rows);
    y = addParagraph(d, y, pageWidth, section.soil.description, { fontSize: 9, color: '#666', marginBottom: 15 });
  }

  if (section.vegetation.meanNDVI !== '—') {
    y = addParagraph(d, y, pageWidth, 'Vegetation (NDVI)', { fontSize: 12, bold: true, marginBottom: 8 });
    const rows = [
      ['Status', section.vegetation.status],
      ['Provider', section.vegetation.provider],
      ['Mean NDVI', section.vegetation.meanNDVI],
      ['Min NDVI', section.vegetation.minNDVI],
      ['Max NDVI', section.vegetation.maxNDVI],
      ['Vegetation Coverage (NDVI ≥ 0.2)', section.vegetation.coverage],
      ['Density Class', section.vegetation.densityClass],
      ['Observation Date', section.vegetation.observationDate],
      ['Scene ID', section.vegetation.sceneId],
      ['Valid Pixel Coverage', section.vegetation.validPixels],
    ];
    y = addKeyValueTable(d, y, pageWidth, rows);
    y = addParagraph(d, y, pageWidth, section.vegetation.description, { fontSize: 9, color: '#666', marginBottom: 15 });
  }

  if (section.landcover.dominantClass !== '—') {
    y = addParagraph(d, y, pageWidth, 'Land Cover', { fontSize: 12, bold: true, marginBottom: 8 });
    const rows = [
      ['Status', section.landcover.status],
      ['Provider', section.landcover.provider],
      ['Dominant Class', section.landcover.dominantClass],
      ['Resolution', section.landcover.resolution],
      ['Observation Year', section.landcover.observationDate],
    ];
    y = addKeyValueTable(d, y, pageWidth, rows);

    if (section.landcover.classes.length > 0) {
      y = addParagraph(d, y, pageWidth, 'Class Distribution:', { fontSize: 10, bold: true, marginBottom: 5 });
      section.landcover.classes.slice(0, 10).forEach(cls => {
        y = addParagraph(d, y, pageWidth, `• ${cls.class_name || cls.name}: ${cls.percentage || cls.area_km2 || '—'}`, { fontSize: 9, indent: 10, marginBottom: 3 });
      });
    }
    y = addParagraph(d, y, pageWidth, section.landcover.description, { fontSize: 9, color: '#666', marginBottom: 15 });
  }
}

function addAirSection(doc, section) {
  let { doc: d, y, pageWidth } = addSectionHeader(doc, section.title, section.icon, section.dataStatus, section.provider, section.retrievedAt);

  y = addParagraph(d, y, pageWidth, 'Air Quality Index (AQI)', { fontSize: 12, bold: true, marginBottom: 8 });
  const aqiRows = [
    ['AQI Value', section.aqi.value],
    ['Category', section.aqi.category],
    ['Standard', section.aqi.standard],
    ['Data Type', section.dataType],
    ['Description', section.aqi.description],
  ];
  y = addKeyValueTable(d, y, pageWidth, aqiRows);

  y = addParagraph(d, y, pageWidth, section.dataTypeNote, { fontSize: 9, color: '#666', marginBottom: 15 });

  y = addParagraph(d, y, pageWidth, 'Pollutant Concentrations', { fontSize: 12, bold: true, marginBottom: 8 });
  const pollutantRows = [
    ['PM2.5', section.pollutants.pm25],
    ['PM10', section.pollutants.pm10],
    ['Carbon Monoxide (CO)', section.pollutants.co],
    ['Nitrogen Dioxide (NO₂)', section.pollutants.no2],
    ['Sulphur Dioxide (SO₂)', section.pollutants.so2],
    ['Ozone (O₃)', section.pollutants.o3],
  ];
  y = addKeyValueTable(d, y, pageWidth, pollutantRows);

  y = addParagraph(d, y, pageWidth, 'Atmospheric Conditions', { fontSize: 12, bold: true, marginBottom: 8 });
  const atmRows = [
    ['Temperature', section.atmospheric.temperature],
    ['Humidity', section.atmospheric.humidity],
    ['Pressure', section.atmospheric.pressure],
    ['Wind Speed', section.atmospheric.windSpeed],
    ['Wind Direction', section.atmospheric.windDirection],
  ];
  y = addKeyValueTable(d, y, pageWidth, atmRows);

  if (section.forecast.length > 0) {
    y = addParagraph(d, y, pageWidth, '7-Day Forecast', { fontSize: 12, bold: true, marginBottom: 8 });
    section.forecast.forEach(day => {
      y = addParagraph(d, y, pageWidth, `${day.date}: AQI Max ${day.aqiMax}, PM2.5 Max ${day.pm25Max}, PM10 Max ${day.pm10Max}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    });
  }

  if (section.healthAdvisory) {
    y = addParagraph(d, y, pageWidth, 'Health Advisory', { fontSize: 12, bold: true, marginBottom: 8 });
    y = addParagraph(d, y, pageWidth, `Outdoor Activity: ${section.healthAdvisory.outdoor}`, { fontSize: 10, indent: 10, marginBottom: 4 });
    y = addParagraph(d, y, pageWidth, `Sensitive Groups: ${section.healthAdvisory.sensitive}`, { fontSize: 10, indent: 10, marginBottom: 4 });
    y = addParagraph(d, y, pageWidth, `General Population: ${section.healthAdvisory.general}`, { fontSize: 10, indent: 10, marginBottom: 4 });
  }
}

function addWaterSection(doc, section) {
  let { doc: d, y, pageWidth } = addSectionHeader(doc, section.title, section.icon, section.dataStatus, section.provider, section.retrievedAt);

  y = addParagraph(d, y, pageWidth, 'Precipitation Analysis', { fontSize: 12, bold: true, marginBottom: 8 });

  y = addParagraph(d, y, pageWidth, 'Historical (30 Days)', { fontSize: 10, bold: true, marginBottom: 5 });
  const histRows = [
    ['Period', section.precipitation.historical.period],
    ['Total Precipitation', section.precipitation.historical.total],
    ['Average Daily', section.precipitation.historical.averageDaily],
    ['Rainy Days', section.precipitation.historical.rainyDays],
  ];
  y = addKeyValueTable(d, y, pageWidth, histRows);

  y = addParagraph(d, y, pageWidth, 'Forecast (7 Days)', { fontSize: 10, bold: true, marginBottom: 5 });
  const foreRows = [
    ['Total Expected', section.precipitation.forecast.total],
    ['Average Daily', section.precipitation.forecast.averageDaily],
    ['Expected Rainy Days', section.precipitation.forecast.rainyDays],
  ];
  y = addKeyValueTable(d, y, pageWidth, foreRows);

  y = addParagraph(d, y, pageWidth, section.precipitation.description, { fontSize: 9, color: '#666', marginBottom: 15 });

  y = addParagraph(d, y, pageWidth, 'Surface Water Coverage (MNDWI)', { fontSize: 12, bold: true, marginBottom: 8 });
  const swRows = [
    ['Data Available', section.surfaceWater.dataAvailable ? 'Yes' : 'No'],
    ['Water Coverage', section.surfaceWater.coverage],
    ['Total Area Analyzed', section.surfaceWater.totalArea],
    ['Detected Water Area', section.surfaceWater.waterArea],
    ['Observation Date', section.surfaceWater.observationDate],
    ['Scenes Used', section.surfaceWater.sceneCount],
    ['MNDWI Threshold', section.surfaceWater.mndwiThreshold],
    ['Mean MNDWI', section.surfaceWater.meanMNDWI],
    ['Resolution', section.surfaceWater.resolution],
  ];
  y = addKeyValueTable(d, y, pageWidth, swRows);
  y = addParagraph(d, y, pageWidth, `Methodology: ${section.surfaceWater.methodology}`, { fontSize: 9, color: '#666', marginBottom: 5 });
  y = addParagraph(d, y, pageWidth, section.surfaceWater.description, { fontSize: 9, color: '#666', marginBottom: 15 });

  y = addParagraph(d, y, pageWidth, 'Nearby Water Bodies (OpenStreetMap)', { fontSize: 12, bold: true, marginBottom: 8 });
  const wbRows = [
    ['Data Available', section.waterBodies.dataAvailable ? 'Yes' : 'No'],
    ['Total Features Found', section.waterBodies.totalFound],
    ['Named Features', section.waterBodies.namedCount],
    ['Closest Distance', section.waterBodies.closestDistance],
    ['Search Radius', section.waterBodies.searchRadius],
  ];
  y = addKeyValueTable(d, y, pageWidth, wbRows);

  if (section.waterBodies.features.length > 0) {
    y = addParagraph(d, y, pageWidth, 'Nearby Water Features:', { fontSize: 10, bold: true, marginBottom: 5 });
    section.waterBodies.features.slice(0, 15).forEach(f => {
      y = addParagraph(d, y, pageWidth, `• ${f.name} (${f.type}) — ${f.distance} — ${f.coordinates}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    });
  }
  y = addParagraph(d, y, pageWidth, section.waterBodies.description, { fontSize: 9, color: '#666', marginBottom: 15 });
}

function addFireSection(doc, section) {
  let { doc: d, y, pageWidth } = addSectionHeader(doc, section.title, section.icon, section.dataStatus, section.provider, section.retrievedAt);

  y = addParagraph(d, y, pageWidth, 'Environmental Fire Risk Assessment', { fontSize: 12, bold: true, marginBottom: 8 });
  const riskRows = [
    ['Overall Score', `${section.riskAssessment.score}/100`],
    ['Risk Level', section.riskAssessment.level],
    ['Assessment Completeness', section.riskAssessment.assessmentCompleteness],
    ['Available Factors', `${section.riskAssessment.availableFactors}/${section.riskAssessment.totalPotentialFactors}`],
    ['Description', section.riskAssessment.description],
  ];
  y = addKeyValueTable(d, y, pageWidth, riskRows);

  if (section.riskAssessment.disclaimer) {
    y = addParagraph(d, y, pageWidth, `Disclaimer: ${section.riskAssessment.disclaimer}`, { fontSize: 9, color: '#cc0000', marginBottom: 10 });
  }

  y = addParagraph(d, y, pageWidth, 'Contributing Factors', { fontSize: 12, bold: true, marginBottom: 8 });
  section.factors.forEach(f => {
    if (f.value !== null) {
      y = addParagraph(d, y, pageWidth, `• ${f.factor}: ${f.value}${f.unit ? ' ' + f.unit : ''} — ${f.contribution} (${f.weight} pts) — ${f.description}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    } else {
      y = addParagraph(d, y, pageWidth, `• ${f.factor}: ${f.contribution} — ${f.description}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    }
  });

  if (section.riskIncreasing.length > 0) {
    y = addParagraph(d, y, pageWidth, 'Key Risk-Increasing Factors:', { fontSize: 10, bold: true, marginBottom: 5, color: '#cc0000' });
    section.riskIncreasing.forEach(f => {
      y = addParagraph(d, y, pageWidth, `• ${f.factor}: ${f.value}${f.unit ? ' ' + f.unit : ''} — ${f.contribution}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    });
  }

  if (section.riskReducing.length > 0) {
    y = addParagraph(d, y, pageWidth, 'Key Risk-Reducing Factors:', { fontSize: 10, bold: true, marginBottom: 5, color: '#007700' });
    section.riskReducing.forEach(f => {
      y = addParagraph(d, y, pageWidth, `• ${f.factor}: ${f.value}${f.unit ? ' ' + f.unit : ''} — ${f.contribution}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    });
  }

  y = addParagraph(d, y, pageWidth, 'Fire Weather Conditions', { fontSize: 12, bold: true, marginBottom: 8 });
  const fwRows = [
    ['Temperature', section.fireWeather.temperature],
    ['Relative Humidity', section.fireWeather.humidity],
    ['Wind Speed', section.fireWeather.windSpeed],
    ['Wind Direction', section.fireWeather.windDirection],
    ['Precipitation', section.fireWeather.precipitation],
    ['Cloud Cover', section.fireWeather.cloudCover],
    ['Pressure', section.fireWeather.pressure],
    ['Dryness Index', section.fireWeather.drynessIndex],
    ['FWI (Fire Weather Index)', section.fireWeather.fwi],
    ['ISI (Initial Spread Index)', section.fireWeather.isi],
    ['BUI (Buildup Index)', section.fireWeather.bui],
    ['FFMC (Fine Fuel Moisture Code)', section.fireWeather.ffmc],
    ['DMC (Duff Moisture Code)', section.fireWeather.dmc],
    ['DC (Drought Code)', section.fireWeather.dc],
  ];
  y = addKeyValueTable(d, y, pageWidth, fwRows);

  y = addParagraph(d, y, pageWidth, 'Active Fire Detections (NASA FIRMS)', { fontSize: 12, bold: true, marginBottom: 8 });
  const afRows = [
    ['Detections (24h)', section.activeFires.detections24h],
    ['Max FRP', section.activeFires.maxFRP],
    ['Avg Confidence', section.activeFires.avgConfidence],
    ['Satellites', section.activeFires.satellites],
    ['Nearest Detection', section.activeFires.nearestDetection],
  ];
  y = addKeyValueTable(d, y, pageWidth, afRows);

  if (section.activeFires.recentDetections.length > 0) {
    y = addParagraph(d, y, pageWidth, 'Recent Detections:', { fontSize: 10, bold: true, marginBottom: 5 });
    section.activeFires.recentDetections.slice(0, 10).forEach(det => {
      y = addParagraph(d, y, pageWidth, `• ${det.time} — ${det.coordinates} — ${det.distance} — Conf: ${det.confidence} — FRP: ${det.frp} — ${det.satellite}`, { fontSize: 8, indent: 10, marginBottom: 2 });
    });
  }
  y = addParagraph(d, y, pageWidth, section.activeFires.description, { fontSize: 9, color: '#666', marginBottom: 15 });
}

function addSkySection(doc, section) {
  let { doc: d, y, pageWidth } = addSectionHeader(doc, section.title, section.icon, section.dataStatus, section.provider, section.retrievedAt);

  y = addParagraph(d, y, pageWidth, 'Current Conditions', { fontSize: 12, bold: true, marginBottom: 8 });
  const currRows = [
    ['Temperature', section.current.temperature],
    ['Humidity', section.current.humidity],
    ['Pressure', section.current.pressure],
    ['Wind Speed', section.current.windSpeed],
    ['Wind Direction', section.current.windDirection],
    ['Cloud Cover', section.current.cloudCover],
    ['Precipitation', section.current.precipitation],
    ['Weather Code', section.current.weatherCode],
    ['Dew Point', section.current.dewPoint],
    ['UV Index', section.current.uvIndex],
  ];
  y = addKeyValueTable(d, y, pageWidth, currRows);

  if (section.daily.length > 0) {
    y = addParagraph(d, y, pageWidth, '7-Day Forecast', { fontSize: 12, bold: true, marginBottom: 8 });
    section.daily.forEach(day => {
      y = addParagraph(d, y, pageWidth, `${day.date}: ${day.tempMax} / ${day.tempMin}, Precip: ${day.precipitation}, UV: ${day.uvIndexMax}, Precip Prob: ${day.precipProb}`, { fontSize: 9, indent: 10, marginBottom: 3 });
    });
  }
  y = addParagraph(d, y, pageWidth, section.description, { fontSize: 9, color: '#666', marginBottom: 15 });
}

function addSummarySection(doc, section) {
  let { doc: d, y, pageWidth } = addSectionHeader(doc, section.title, '📊', 'Complete', 'PANCHTATVA Synthesis', new Date().toISOString());

  y = addParagraph(d, y, pageWidth, 'Overall Location Overview', { fontSize: 12, bold: true, marginBottom: 8 });
  y = addParagraph(d, y, pageWidth, section.overview, { fontSize: 10, marginBottom: 15 });

  y = addParagraph(d, y, pageWidth, 'Five-Element Summary', { fontSize: 12, bold: true, marginBottom: 8 });
  const tableRows = [
    ['Element', 'Main Indicator', 'Result', 'Data Status'],
    ...section.elementsTable.map(e => [e.element, e.indicator, e.value, e.status]),
  ];
  y = addTable(doc, y, pageWidth, tableRows, [80, 140, 200, 100]);
  y += 15;

  y = addParagraph(d, y, pageWidth, 'Key Findings', { fontSize: 12, bold: true, marginBottom: 8 });
  section.keyFindings.forEach(f => {
    y = addParagraph(d, y, pageWidth, `• ${f}`, { fontSize: 10, indent: 10, marginBottom: 5 });
  });
  y += 10;

  y = addParagraph(d, y, pageWidth, 'Data Limitations', { fontSize: 12, bold: true, marginBottom: 8, color: '#cc0000' });
  section.limitations.forEach(l => {
    y = addParagraph(d, y, pageWidth, `• ${l}`, { fontSize: 10, indent: 10, marginBottom: 5 });
  });
}

function addTable(doc, y, pageWidth, rows, colWidths) {
  const rowHeight = 22;
  const tableWidth = colWidths.reduce((a, b) => a + b, 0);

  rows.forEach((row, i) => {
    if (y + rowHeight > doc.page.height - 80) {
      doc.addPage();
      y = 50;
    }

    const bgColor = i === 0 ? '#1a3a5c' : (i % 2 === 0 ? '#f0f4f8' : '#ffffff');
    const textColor = i === 0 ? '#ffffff' : '#333';
    const font = i === 0 ? 'Helvetica-Bold' : 'Helvetica';

    let x = doc.page.margins.left;
    row.forEach((cell, ci) => {
      doc.rect(x, y, colWidths[ci], rowHeight).fill(bgColor);
      doc.fillColor(textColor).font(font).fontSize(9).text(cell, x + 5, y + 5, { width: colWidths[ci] - 10, align: ci === 0 ? 'left' : 'center' });
      x += colWidths[ci];
    });
    y += rowHeight;
  });

  return y;
}

function addPageNumbers(doc) {
  const range = doc.bufferedPageRange();
  const start = range.start || 0;
  const count = range.count || 0;
  for (let i = 0; i < count; i++) {
    const pageNum = start + i;
    doc.switchToPage(pageNum);
    doc.fontSize(8).fillColor('#999').font('Helvetica').text(
      `PANCHTATVA Earth GeoIntelligence Report  |  Page ${pageNum + 1} of ${start + count}`,
      doc.page.margins.left,
      doc.page.height - 40,
      { width: doc.page.width - doc.page.margins.left - doc.page.margins.right, align: 'center' }
    );
  }
}

export async function generateDOCXReport(reportData) {
  const { meta } = reportData;
  const sections = [];

  sections.push(
    new Paragraph({
      children: [new TextRun({ text: 'PANCHTATVA', bold: true, size: 48, color: '1A3A5C', font: 'Helvetica' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [new TextRun({ text: 'EARTH GEOINTELLIGENCE', size: 28, color: '4A7C9E', font: 'Helvetica', characterSpacing: 40 })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    }),
    new Paragraph({
      children: [new TextRun({ text: 'Environmental Intelligence Report', bold: true, size: 32, color: '1A3A5C', font: 'Helvetica' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 600 },
    }),
    new Paragraph({
      children: [new TextRun({ text: meta.description, size: 20, color: '444444', font: 'Helvetica' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 600 },
    }),
    new Paragraph({ children: [], spacing: { after: 400 } }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Location: ', bold: true, size: 22, color: '666666' }),
        new TextRun({ text: meta.location.name, size: 22, color: '1A3A5C' }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Coordinates: ', bold: true, size: 22, color: '666666' }),
        new TextRun({ text: `${meta.location.latitude}°, ${meta.location.longitude}°`, size: 22, color: '1A3A5C' }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Generated: ', bold: true, size: 22, color: '666666' }),
        new TextRun({ text: meta.generatedAt, size: 22, color: '1A3A5C' }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Platform: ', bold: true, size: 22, color: '666666' }),
        new TextRun({ text: meta.platform, size: 22, color: '1A3A5C' }),
      ],
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({ children: [], pageBreakBefore: true }),
  );

  sections.push(
    new Paragraph({
      children: [new TextRun({ text: 'Table of Contents', bold: true, size: 32, color: '1A3A5C' })],
      spacing: { after: 400 },
    }),
    ...['1. EARTH — Geospatial and Land Analysis', '2. AIR — Atmospheric and Air Quality Analysis', '3. WATER — Water Resource Analysis', '4. FIRE — Wildfire and Fire Risk Assessment', '5. SKY — Weather and Forecast Analysis', '6. Combined Environmental Summary'].map((t, i) =>
      new Paragraph({
        children: [new TextRun({ text: t, size: 24, color: '1A3A5C' })],
        spacing: { after: 150 },
      })
    ),
    new Paragraph({ children: [], pageBreakBefore: true }),
  );

  sections.push(...buildEarthSectionDOCX(reportData.earth));
  sections.push(new Paragraph({ children: [], pageBreakBefore: true }));
  sections.push(...buildAirSectionDOCX(reportData.air));
  sections.push(new Paragraph({ children: [], pageBreakBefore: true }));
  sections.push(...buildWaterSectionDOCX(reportData.water));
  sections.push(new Paragraph({ children: [], pageBreakBefore: true }));
  sections.push(...buildFireSectionDOCX(reportData.fire));
  sections.push(new Paragraph({ children: [], pageBreakBefore: true }));
  sections.push(...buildSkySectionDOCX(reportData.sky));
  sections.push(new Paragraph({ children: [], pageBreakBefore: true }));
  sections.push(...buildSummarySectionDOCX(reportData.summary));

  const doc = new Document({
    sections: [{
      properties: {
        page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              children: [new TextRun({ text: 'PANCHTATVA Earth GeoIntelligence Report', size: 18, color: '999999' })],
              alignment: AlignmentType.CENTER,
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'PANCHTATVA Earth GeoIntelligence Report  |  Page ', size: 18, color: '999999' }),
                new TextRun({ text: '', size: 18, color: '999999' }),
              ],
              alignment: AlignmentType.CENTER,
            }),
          ],
        }),
      },
      children: sections,
    }],
  });

  return Packer.toBuffer(doc);
}

function buildEarthSectionDOCX(section) {
  const paras = [
    new Paragraph({ children: [new TextRun({ text: `${section.icon} ${section.title}`, bold: true, size: 28, color: '1A3A5C' })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: `Data Status: ${section.dataStatus}  |  Provider: ${section.provider}  |  Retrieved: ${section.retrievedAt}`, size: 18, color: '666666' })], spacing: { after: 200 } }),
  ];

  if (section.elevation.value !== '—' || section.terrain.category !== '—') {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Elevation & Terrain', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    paras.push(...[
      ['Elevation', section.elevation.value],
      ['Elevation (feet)', section.elevation.feet],
      ['Data Source', section.elevation.source],
      ['Observation Date', section.elevation.observationDate],
      ['Terrain Category', section.terrain.category],
      ['Slope', section.terrain.slope],
      ['Aspect', section.terrain.aspect],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })));
    paras.push(new Paragraph({ children: [new TextRun({ text: section.elevation.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));
  }

  if (section.soil.status !== '—') {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Soil Properties', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    paras.push(...[
      ['Status', section.soil.status],
      ['Provider', section.soil.provider],
      ['Depth', section.soil.depth],
      ['USDA Texture Class', section.soil.classification],
      ['Soil pH', section.soil.ph],
      ['Organic Carbon', section.soil.organicCarbon],
      ['Total Nitrogen', section.soil.nitrogen],
      ['Sand Fraction', section.soil.sand],
      ['Silt Fraction', section.soil.silt],
      ['Clay Fraction', section.soil.clay],
      ['Bulk Density', section.soil.bulkDensity],
      ['Cation Exchange Capacity', section.soil.cationExchange],
      ['Observation Date', section.soil.observationDate],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })));
    paras.push(new Paragraph({ children: [new TextRun({ text: section.soil.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));
  }

  if (section.vegetation.meanNDVI !== '—') {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Vegetation (NDVI)', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    paras.push(...[
      ['Status', section.vegetation.status],
      ['Provider', section.vegetation.provider],
      ['Mean NDVI', section.vegetation.meanNDVI],
      ['Min NDVI', section.vegetation.minNDVI],
      ['Max NDVI', section.vegetation.maxNDVI],
      ['Vegetation Coverage (NDVI ≥ 0.2)', section.vegetation.coverage],
      ['Density Class', section.vegetation.densityClass],
      ['Observation Date', section.vegetation.observationDate],
      ['Scene ID', section.vegetation.sceneId],
      ['Valid Pixel Coverage', section.vegetation.validPixels],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })));
    paras.push(new Paragraph({ children: [new TextRun({ text: section.vegetation.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));
  }

  if (section.landcover.dominantClass !== '—') {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Land Cover', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    paras.push(...[
      ['Status', section.landcover.status],
      ['Provider', section.landcover.provider],
      ['Dominant Class', section.landcover.dominantClass],
      ['Resolution', section.landcover.resolution],
      ['Observation Year', section.landcover.observationDate],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })));
    if (section.landcover.classes.length > 0) {
      paras.push(new Paragraph({ children: [new TextRun({ text: 'Class Distribution:', bold: true, size: 20 })], spacing: { after: 100 } }));
      section.landcover.classes.slice(0, 10).forEach(cls => {
        paras.push(new Paragraph({
          children: [new TextRun({ text: `• ${cls.class_name || cls.name}: ${cls.percentage || cls.area_km2 || '—'}`, size: 18 })],
          spacing: { after: 60 },
        }));
      });
    }
    paras.push(new Paragraph({ children: [new TextRun({ text: section.landcover.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));
  }

  return paras;
}

function buildAirSectionDOCX(section) {
  const paras = [
    new Paragraph({ children: [new TextRun({ text: `${section.icon} ${section.title}`, bold: true, size: 28, color: '1A3A5C' })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: `Data Status: ${section.dataStatus}  |  Provider: ${section.provider}  |  Retrieved: ${section.retrievedAt}`, size: 18, color: '666666' })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Air Quality Index (AQI)', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['AQI Value', section.aqi.value],
      ['Category', section.aqi.category],
      ['Standard', section.aqi.standard],
      ['Data Type', section.dataType],
      ['Description', section.aqi.description],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
    new Paragraph({ children: [new TextRun({ text: section.dataTypeNote, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Pollutant Concentrations', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['PM2.5', section.pollutants.pm25],
      ['PM10', section.pollutants.pm10],
      ['Carbon Monoxide (CO)', section.pollutants.co],
      ['Nitrogen Dioxide (NO₂)', section.pollutants.no2],
      ['Sulphur Dioxide (SO₂)', section.pollutants.so2],
      ['Ozone (O₃)', section.pollutants.o3],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
    new Paragraph({ children: [new TextRun({ text: 'Atmospheric Conditions', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['Temperature', section.atmospheric.temperature],
      ['Humidity', section.atmospheric.humidity],
      ['Pressure', section.atmospheric.pressure],
      ['Wind Speed', section.atmospheric.windSpeed],
      ['Wind Direction', section.atmospheric.windDirection],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
  ];

  if (section.forecast.length > 0) {
    paras.push(new Paragraph({ children: [new TextRun({ text: '7-Day Forecast', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    section.forecast.forEach(day => {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `${day.date}: AQI Max ${day.aqiMax}, PM2.5 Max ${day.pm25Max}, PM10 Max ${day.pm10Max}`, size: 18 })],
        spacing: { after: 60 },
      }));
    });
  }

  if (section.healthAdvisory) {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Health Advisory', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    paras.push(new Paragraph({ children: [new TextRun({ text: `Outdoor Activity: ${section.healthAdvisory.outdoor}`, size: 18 })], spacing: { after: 80 } }));
    paras.push(new Paragraph({ children: [new TextRun({ text: `Sensitive Groups: ${section.healthAdvisory.sensitive}`, size: 18 })], spacing: { after: 80 } }));
    paras.push(new Paragraph({ children: [new TextRun({ text: `General Population: ${section.healthAdvisory.general}`, size: 18 })], spacing: { after: 80 } }));
  }

  return paras;
}

function buildWaterSectionDOCX(section) {
  const paras = [
    new Paragraph({ children: [new TextRun({ text: `${section.icon} ${section.title}`, bold: true, size: 28, color: '1A3A5C' })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: `Data Status: ${section.dataStatus}  |  Provider: ${section.provider}  |  Retrieved: ${section.retrievedAt}`, size: 18, color: '666666' })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Precipitation Analysis', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    new Paragraph({ children: [new TextRun({ text: 'Historical (30 Days)', bold: true, size: 20, color: '1A3A5C' })], spacing: { after: 100 } }),
    ...[
      ['Period', section.precipitation.historical.period],
      ['Total Precipitation', section.precipitation.historical.total],
      ['Average Daily', section.precipitation.historical.averageDaily],
      ['Rainy Days', section.precipitation.historical.rainyDays],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
    new Paragraph({ children: [new TextRun({ text: 'Forecast (7 Days)', bold: true, size: 20, color: '1A3A5C' })], spacing: { after: 100 } }),
    ...[
      ['Total Expected', section.precipitation.forecast.total],
      ['Average Daily', section.precipitation.forecast.averageDaily],
      ['Expected Rainy Days', section.precipitation.forecast.rainyDays],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
    new Paragraph({ children: [new TextRun({ text: section.precipitation.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Surface Water Coverage (MNDWI)', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['Data Available', section.surfaceWater.dataAvailable ? 'Yes' : 'No'],
      ['Water Coverage', section.surfaceWater.coverage],
      ['Total Area Analyzed', section.surfaceWater.totalArea],
      ['Detected Water Area', section.surfaceWater.waterArea],
      ['Observation Date', section.surfaceWater.observationDate],
      ['Scenes Used', section.surfaceWater.sceneCount],
      ['MNDWI Threshold', section.surfaceWater.mndwiThreshold],
      ['Mean MNDWI', section.surfaceWater.meanMNDWI],
      ['Resolution', section.surfaceWater.resolution],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
    new Paragraph({ children: [new TextRun({ text: `Methodology: ${section.surfaceWater.methodology}`, size: 18, color: '666666', italics: true })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: section.surfaceWater.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Nearby Water Bodies (OpenStreetMap)', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['Data Available', section.waterBodies.dataAvailable ? 'Yes' : 'No'],
      ['Total Features Found', section.waterBodies.totalFound],
      ['Named Features', section.waterBodies.namedCount],
      ['Closest Distance', section.waterBodies.closestDistance],
      ['Search Radius', section.waterBodies.searchRadius],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
  ];

  if (section.waterBodies.features.length > 0) {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Nearby Water Features:', bold: true, size: 20 })], spacing: { after: 100 } }));
    section.waterBodies.features.slice(0, 15).forEach(f => {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `• ${f.name} (${f.type}) — ${f.distance} — ${f.coordinates}`, size: 18 })],
        spacing: { after: 60 },
      }));
    });
  }

  paras.push(new Paragraph({ children: [new TextRun({ text: section.waterBodies.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));

  return paras;
}

function buildFireSectionDOCX(section) {
  const paras = [
    new Paragraph({ children: [new TextRun({ text: `${section.icon} ${section.title}`, bold: true, size: 28, color: '1A3A5C' })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: `Data Status: ${section.dataStatus}  |  Provider: ${section.provider}  |  Retrieved: ${section.retrievedAt}`, size: 18, color: '666666' })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Environmental Fire Risk Assessment', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['Overall Score', `${section.riskAssessment.score}/100`],
      ['Risk Level', section.riskAssessment.level],
      ['Assessment Completeness', section.riskAssessment.assessmentCompleteness],
      ['Available Factors', `${section.riskAssessment.availableFactors}/${section.riskAssessment.totalPotentialFactors}`],
      ['Description', section.riskAssessment.description],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
  ];

  if (section.riskAssessment.disclaimer) {
    paras.push(new Paragraph({ children: [new TextRun({ text: `Disclaimer: ${section.riskAssessment.disclaimer}`, size: 18, color: 'CC0000', italics: true })], spacing: { after: 200 } }));
  }

  paras.push(new Paragraph({ children: [new TextRun({ text: 'Contributing Factors', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
  section.factors.forEach(f => {
    if (f.value !== null) {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `• ${f.factor}: ${f.value}${f.unit ? ' ' + f.unit : ''} — ${f.contribution} (${f.weight} pts) — ${f.description}`, size: 18 })],
        spacing: { after: 60 },
      }));
    } else {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `• ${f.factor}: ${f.contribution} — ${f.description}`, size: 18 })],
        spacing: { after: 60 },
      }));
    }
  });

  if (section.riskIncreasing.length > 0) {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Key Risk-Increasing Factors:', bold: true, size: 20, color: 'CC0000' })], spacing: { after: 100 } }));
    section.riskIncreasing.forEach(f => {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `• ${f.factor}: ${f.value}${f.unit ? ' ' + f.unit : ''} — ${f.contribution}`, size: 18 })],
        spacing: { after: 60 },
      }));
    });
  }

  if (section.riskReducing.length > 0) {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Key Risk-Reducing Factors:', bold: true, size: 20, color: '007700' })], spacing: { after: 100 } }));
    section.riskReducing.forEach(f => {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `• ${f.factor}: ${f.value}${f.unit ? ' ' + f.unit : ''} — ${f.contribution}`, size: 18 })],
        spacing: { after: 60 },
      }));
    });
  }

  paras.push(new Paragraph({ children: [new TextRun({ text: 'Fire Weather Conditions', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
  paras.push(...[
    ['Temperature', section.fireWeather.temperature],
    ['Relative Humidity', section.fireWeather.humidity],
    ['Wind Speed', section.fireWeather.windSpeed],
    ['Wind Direction', section.fireWeather.windDirection],
    ['Precipitation', section.fireWeather.precipitation],
    ['Cloud Cover', section.fireWeather.cloudCover],
    ['Pressure', section.fireWeather.pressure],
    ['Dryness Index', section.fireWeather.drynessIndex],
    ['FWI (Fire Weather Index)', section.fireWeather.fwi],
    ['ISI (Initial Spread Index)', section.fireWeather.isi],
    ['BUI (Buildup Index)', section.fireWeather.bui],
    ['FFMC (Fine Fuel Moisture Code)', section.fireWeather.ffmc],
    ['DMC (Duff Moisture Code)', section.fireWeather.dmc],
    ['DC (Drought Code)', section.fireWeather.dc],
  ].map(([k, v]) => new Paragraph({
    children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
    spacing: { after: 80 },
  })));

  paras.push(new Paragraph({ children: [new TextRun({ text: 'Active Fire Detections (NASA FIRMS)', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
  paras.push(...[
    ['Detections (24h)', section.activeFires.detections24h],
    ['Max FRP', section.activeFires.maxFRP],
    ['Avg Confidence', section.activeFires.avgConfidence],
    ['Satellites', section.activeFires.satellites],
    ['Nearest Detection', section.activeFires.nearestDetection],
  ].map(([k, v]) => new Paragraph({
    children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
    spacing: { after: 80 },
  })));

  if (section.activeFires.recentDetections.length > 0) {
    paras.push(new Paragraph({ children: [new TextRun({ text: 'Recent Detections:', bold: true, size: 20 })], spacing: { after: 100 } }));
    section.activeFires.recentDetections.slice(0, 10).forEach(det => {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `• ${det.time} — ${det.coordinates} — ${det.distance} — Conf: ${det.confidence} — FRP: ${det.frp} — ${det.satellite}`, size: 16 })],
        spacing: { after: 40 },
      }));
    });
  }

  paras.push(new Paragraph({ children: [new TextRun({ text: section.activeFires.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));

  return paras;
}

function buildSkySectionDOCX(section) {
  const paras = [
    new Paragraph({ children: [new TextRun({ text: `${section.icon} ${section.title}`, bold: true, size: 28, color: '1A3A5C' })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: `Data Status: ${section.dataStatus}  |  Provider: ${section.provider}  |  Retrieved: ${section.retrievedAt}`, size: 18, color: '666666' })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Current Conditions', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...[
      ['Temperature', section.current.temperature],
      ['Humidity', section.current.humidity],
      ['Pressure', section.current.pressure],
      ['Wind Speed', section.current.windSpeed],
      ['Wind Direction', section.current.windDirection],
      ['Cloud Cover', section.current.cloudCover],
      ['Precipitation', section.current.precipitation],
      ['Weather Code', section.current.weatherCode],
      ['Dew Point', section.current.dewPoint],
      ['UV Index', section.current.uvIndex],
    ].map(([k, v]) => new Paragraph({
      children: [new TextRun({ text: `${k}: `, bold: true, size: 20 }), new TextRun({ text: v, size: 20 })],
      spacing: { after: 80 },
    })),
  ];

  if (section.daily.length > 0) {
    paras.push(new Paragraph({ children: [new TextRun({ text: '7-Day Forecast', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }));
    section.daily.forEach(day => {
      paras.push(new Paragraph({
        children: [new TextRun({ text: `${day.date}: ${day.tempMax} / ${day.tempMin}, Precip: ${day.precipitation}, UV: ${day.uvIndexMax}, Precip Prob: ${day.precipProb}`, size: 18 })],
        spacing: { after: 60 },
      }));
    });
  }

  paras.push(new Paragraph({ children: [new TextRun({ text: section.description, size: 18, color: '666666', italics: true })], spacing: { after: 200 } }));

  return paras;
}

function buildSummarySectionDOCX(section) {
  const paras = [
    new Paragraph({ children: [new TextRun({ text: `${section.title}`, bold: true, size: 28, color: '1A3A5C' })], spacing: { after: 100 } }),
    new Paragraph({ children: [new TextRun({ text: 'Overall Location Overview', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    new Paragraph({ children: [new TextRun({ text: section.overview, size: 20 })], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Five-Element Summary', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    new Table({
      rows: [
        new TableRow({
          children: ['Element', 'Main Indicator', 'Result', 'Data Status'].map(text =>
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 18, color: 'FFFFFF' })] })],
              shading: { fill: '1A3A5C' },
            })
          ),
        }),
        ...section.elementsTable.map(e =>
          new TableRow({
            children: [e.element, e.indicator, e.value, e.status].map(text =>
              new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text, size: 18 })] })],
              })
            ),
          })
        ),
      ],
      width: { size: 100, type: WidthType.PERCENTAGE },
    }),
    new Paragraph({ children: [], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Key Findings', bold: true, size: 22, color: '1A3A5C' })], spacing: { after: 150 } }),
    ...section.keyFindings.map(f =>
      new Paragraph({
        children: [new TextRun({ text: `• ${f}`, size: 20 })],
        spacing: { after: 100 },
      })
    ),
    new Paragraph({ children: [], spacing: { after: 200 } }),
    new Paragraph({ children: [new TextRun({ text: 'Data Limitations', bold: true, size: 22, color: 'CC0000' })], spacing: { after: 150 } }),
    ...section.limitations.map(l =>
      new Paragraph({
        children: [new TextRun({ text: `• ${l}`, size: 18 })],
        spacing: { after: 100 },
      })
    ),
  ];

  return paras;
}

export { buildReportData };