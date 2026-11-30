import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import ElementSidebar from '../components/layout/ElementSidebar.jsx';
import EarthMap from '../components/map/EarthMap.jsx';
import EarthDashboard from '../components/dashboard/EarthDashboard.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { searchPlaces, requestWeatherAnalysis, requestElevationAnalysis, requestSoilAnalysis, requestVegetationAnalysis, requestAirQualityAnalysis, requestWaterPrecipitationAnalysis, requestWaterSurfaceWaterAnalysis, requestWaterBodiesAnalysis, requestFireActiveAnalysis, requestFireRiskAnalysis, requestFireHistoryAnalysis, requestFireBurnedAreaAnalysis, requestFireWeatherAnalysis } from '../services/analysisService.js';
import { formatMatchType } from '../utils/formatters.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { SEARCH_MIN_QUERY_LENGTH, API_BASE_URL, ML_SERVICE_URL } from '../utils/constants.js';
import { useAppStore } from '../app/store.jsx';
import { getTranslation } from '../utils/i18n.js';

function centroidFromBoundary(boundary) {
  const coords = [];
  const collect = (value) => {
    if (!Array.isArray(value)) return;
    if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
      coords.push([value[0], value[1]]);
      return;
    }
    value.forEach(collect);
  };
  collect(boundary?.coordinates);
  if (coords.length === 0) return null;
  const sum = coords.reduce((acc, [lng, lat]) => ({ lat: acc.lat + lat, lng: acc.lng + lng }), { lat: 0, lng: 0 });
  return { latitude: sum.lat / coords.length, longitude: sum.lng / coords.length };
}

const toLocation = (result) => ({
  id: result.id,
  name: result.displayName || result.name || 'Selected location',
  latitude: result.latitude,
  longitude: result.longitude,
  context: result.context,
  placeType: result.placeType,
  zoom: result.zoom,
});

export default function EarthPage() {
  const { state, dispatch } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const isHi = currentLanguage === 'hi';
  const location = useLocation();

  // Fire state from shared store
  const fireRisk = state.fireRisk;
  const fireRiskError = state.fireRiskError;
  const fireRiskRetrievedAt = state.fireRiskRetrievedAt;

  const [query, setQuery] = useState('');
  const [label, setLabel] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('terrax_selected_location');
      if (raw) {
        const loc = JSON.parse(raw);
        if (loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) {
          setSelectedLocation(loc);
          dispatch({ type: 'SET_SELECTED_REGION', payload: loc });
          if (loc.name) setLabel(loc.name);
        }
      }
    } catch (e) { /* ignore */ }
    try {
      const raw2 = localStorage.getItem('terrax_dashboard_analysis');
      if (raw2) {
        const a = JSON.parse(raw2);
        if (a) {
          if (a.analysis) setAnalysis(a.analysis);
          if (a.habitability) setHabitability(a.habitability);
          if (a.elevation) setElevation(a.elevation);
        }
      }
    } catch (e) { /* ignore */ }
  }, [dispatch]);

  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchMessage, setSearchMessage] = useState('Search for a place or click the map to select coordinates.');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const region = location.state?.region;
    if (!region) return;
    const center = centroidFromBoundary(region.boundary);
    if (!center) {
      setSearchMessage(`Region "${region.name}" loaded from Explore, but no valid boundary coordinates were available. Click the map to choose an analysis point.`);
      setLabel(region.name || '');
      return;
    }
    const mapped = {
      name: region.name || 'Saved region',
      latitude: Number(center.latitude.toFixed(6)),
      longitude: Number(center.longitude.toFixed(6)),
      context: region.regionType ? `Saved region · ${region.regionType}` : 'Saved region from Explore',
      placeType: region.regionType || 'Saved region',
      zoom: 8,
    };
    setSelectedLocation(mapped);
    setLabel(region.name || mapped.name);
    setSearchMessage(`Saved region "${region.name}" loaded from Explore. Its boundary centroid is selected; click the map or run analysis to refine the point.`);
  }, [location.state]);

  const [analysis, setAnalysis] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  
  // Clear fire and analysis state when location changes
  const prevLocationRef = useRef(selectedLocation);
  useEffect(() => {
    if (prevLocationRef.current && selectedLocation) {
      const latChanged = prevLocationRef.current.latitude !== selectedLocation.latitude;
      const lngChanged = prevLocationRef.current.longitude !== selectedLocation.longitude;
      if (latChanged || lngChanged) {
        // Location changed - clear fire data and analysis
        dispatch({ type: 'SET_FIRE_ACTIVE', payload: null });
        dispatch({ type: 'SET_FIRE_ACTIVE_ERROR', payload: null });
        dispatch({ type: 'SET_FIRE_ACTIVE_RETRIEVED_AT', payload: null });
        dispatch({ type: 'SET_FIRE_RISK', payload: null });
        dispatch({ type: 'SET_FIRE_RISK_ERROR', payload: null });
        dispatch({ type: 'SET_FIRE_RISK_RETRIEVED_AT', payload: null });
        dispatch({ type: 'SET_FIRE_HISTORY', payload: null });
        dispatch({ type: 'SET_FIRE_HISTORY_ERROR', payload: null });
        dispatch({ type: 'SET_FIRE_HISTORY_RETRIEVED_AT', payload: null });
        dispatch({ type: 'SET_FIRE_BURNED_AREA', payload: null });
        dispatch({ type: 'SET_FIRE_BURNED_AREA_ERROR', payload: null });
        dispatch({ type: 'SET_FIRE_BURNED_AREA_RETRIEVED_AT', payload: null });
        dispatch({ type: 'SET_FIRE_WEATHER', payload: null });
        dispatch({ type: 'SET_FIRE_WEATHER_ERROR', payload: null });
        dispatch({ type: 'SET_FIRE_WEATHER_RETRIEVED_AT', payload: null });
        setAnalysis(null);
        setHabitability({ availableIndicators: {}, unavailableIndicators: {} });
        setElevation(null);
        setNdviData(null);
        setRiskData(null);
        setLandcoverData(null);
        setSoilFailed(false);
        setVegetationFailed(false);
        console.log('[LOCATION CHANGE] Cleared fire/analysis state for new location');
      }
    }
    prevLocationRef.current = selectedLocation;
  }, [selectedLocation, dispatch]);

  useEffect(() => {
    if (selectedLocation) {
      try {
        localStorage.setItem('terrax_selected_location', JSON.stringify(selectedLocation));
      } catch (e) { /* ignore */ }
    }
  }, [selectedLocation]);
  const [habitability, setHabitability] = useState({ availableIndicators: {}, unavailableIndicators: {} });
  const [elevation, setElevation] = useState(null);
  const [ndviData, setNdviData] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [landcoverData, setLandcoverData] = useState(null);
  const [soilLoading, setSoilLoading] = useState(false);
  const [vegetationLoading, setVegetationLoading] = useState(false);
  const [elevationLoading, setElevationLoading] = useState(false);
  const [ndviLoading, setNdviLoading] = useState(false);
  const [riskLoading, setRiskLoading] = useState(false);
  const [landcoverLoading, setLandcoverLoading] = useState(false);
  const [waterSurfaceWaterLoading, setWaterSurfaceWaterLoading] = useState(false);
  const [waterBodiesLoading, setWaterBodiesLoading] = useState(false);
  const [fireActiveLoading, setFireActiveLoading] = useState(false);
  const [fireRiskLoading, setFireRiskLoading] = useState(false);
  const [fireHistoryLoading, setFireHistoryLoading] = useState(false);
  const [fireBurnedAreaLoading, setFireBurnedAreaLoading] = useState(false);
  const [fireWeatherLoading, setFireWeatherLoading] = useState(false);
  const [elevationError, setElevationError] = useState('');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [airQualityLoading, setAirQualityLoading] = useState(false);
  const [waterPrecipitationLoading, setWaterPrecipitationLoading] = useState(false);
  const [soilFailed, setSoilFailed] = useState(false);
  const [vegetationFailed, setVegetationFailed] = useState(false);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < SEARCH_MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setSearching(false);
      setSearchError('');
      return undefined;
    }
    const controller = new AbortController();
    setSearching(true);
    setSearchError('');
    searchPlaces(q, { signal: controller.signal })
      .then((results) => {
        setSuggestions(results);
        if (results.length === 0) setSearchMessage('No matching places found. Try a nearby city, state, or country.');
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setSuggestions([]);
        setSearchError(error.message || 'Place suggestions are unavailable right now.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearching(false);
      });
    return () => controller.abort();
  }, [debouncedQuery]);

  const selectLocation = useCallback((loc) => {
    setSelectedLocation(loc);
    dispatch({ type: 'SET_SELECTED_REGION', payload: loc });
    setLabel(loc.name || '');
    setSuggestions([]);
    setSearchMessage('Location selected. Run weather and habitability analysis when ready.');
  }, [dispatch]);

  const handleSelectSuggestion = useCallback((result) => {
    selectLocation(toLocation(result));
    setQuery(result.displayName || result.name || '');
  }, [selectLocation]);

  const handleMapSelect = useCallback((loc) => {
    const mapped = {
      latitude: loc.latitude,
      longitude: loc.longitude,
      name: label.trim() || `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`,
      zoom: loc.zoom || 12,
    };
    setSelectedLocation(mapped);
    dispatch({ type: 'SET_SELECTED_REGION', payload: mapped });
    if (!label.trim()) setLabel(mapped.name);
    setSuggestions([]);
    setSearchMessage('Map point selected. Run analysis to retrieve live geospatial indicators.');
  }, [label, dispatch]);

  const runAnalyses = useCallback(async () => {
    if (!selectedLocation) return;
    
    // Don't abort previous requests - let them complete naturally
    // Each request has its own timeout and AbortController
    const regionName = label.trim() || selectedLocation.name || 'Selected location';
    const payload = {
      regionName,
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
    };

    const retryModules = [];
    if (soilFailed) retryModules.push('soil');
    if (vegetationFailed) retryModules.push('vegetation');
    const isRetry = retryModules.length > 0;

    dispatch({ type: 'SET_WEATHER_LOADING', payload: true });
    dispatch({ type: 'SET_AIR_QUALITY_LOADING', payload: true });
    setWaterPrecipitationLoading(true);
    setWaterSurfaceWaterLoading(true);
    setWaterBodiesLoading(true);
    setElevationLoading(true);
    setSoilLoading(retryModules.includes('soil') || !isRetry);
    setVegetationLoading(retryModules.includes('vegetation') || !isRetry);
    setElevationError('');

    const totalStartTime = performance.now();
    console.log('[PERF] Starting analysis run');

    try {
      // First batch: weather, air quality, vegetation, soil, elevation, water (all parallel)
      const batch1Start = performance.now();
      const [weatherResult, elevationResult, airQualityResult, vegetationResult, soilResult, waterPrecipitationResult, waterSurfaceWaterResult, waterBodiesResult] = await Promise.allSettled([
        requestWeatherAnalysis(payload),
        requestElevationAnalysis({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }),
        requestAirQualityAnalysis({ regionName, latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }),
        requestVegetationAnalysis({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, retry: retryModules.includes('vegetation') }),
        requestSoilAnalysis({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, retry: retryModules.includes('soil') }),
        requestWaterPrecipitationAnalysis({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }),
        requestWaterSurfaceWaterAnalysis({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, area_km2: 1.0 }),
        requestWaterBodiesAnalysis({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, radius_km: 10.0, max_results: 50 }),
      ]);
      console.log(`[PERF] Batch 1 (weather, elevation, air, vegetation, water) completed in ${(performance.now() - batch1Start).toFixed(0)}ms`);

      // Dispatch weather, air quality, vegetation results
      let weatherData = null;
      if (weatherResult.status === 'fulfilled') {
        const value = weatherResult.value;
        weatherData = value?.data ?? value;
        dispatch({ type: 'SET_WEATHER', payload: weatherData });
        dispatch({ type: 'SET_WEATHER_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_WEATHER_ERROR', payload: null });
      } else {
        const err = weatherResult.reason;
        // Don't show AbortError as user-facing error
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Weather request timed out' 
          : err?.message || 'Weather analysis request failed.';
        dispatch({ type: 'SET_WEATHER', payload: null });
        dispatch({ type: 'SET_WEATHER_ERROR', payload: errorMessage });
      }

      if (elevationResult.status === 'fulfilled') {
        setElevation(elevationResult.value);
      } else {
        const err = elevationResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Elevation request timed out' 
          : err?.message || 'Elevation analysis request failed.';
        setElevation(null);
        setElevationError(errorMessage);
      }

      let airQualityData = null;
      if (airQualityResult.status === 'fulfilled') {
        airQualityData = airQualityResult.value;
        dispatch({ type: 'SET_AIR_QUALITY', payload: airQualityData });
        dispatch({ type: 'SET_AIR_QUALITY_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_AIR_QUALITY_ERROR', payload: null });
      } else {
        const err = airQualityResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Air quality request timed out' 
          : err?.message || 'Air quality analysis request failed.';
        dispatch({ type: 'SET_AIR_QUALITY', payload: null });
        dispatch({ type: 'SET_AIR_QUALITY_ERROR', payload: errorMessage });
      }

      let vegetationData = null;
      if (vegetationResult.status === 'fulfilled') {
        vegetationData = vegetationResult.value;
        setHabitability(prev => {
          const current = prev || { availableIndicators: {}, unavailableIndicators: {} };
          return {
            ...current,
            availableIndicators: vegetationData?.status === 'available'
              ? { ...current.availableIndicators, vegetation: vegetationData }
              : current.availableIndicators,
            unavailableIndicators: vegetationData?.status === 'unavailable'
              ? { ...current.unavailableIndicators, vegetation: vegetationData }
              : current.unavailableIndicators,
          };
        });
        setVegetationFailed(vegetationData?.status === 'unavailable');
      } else {
        const err = vegetationResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Vegetation request timed out' 
          : err?.message || 'Vegetation analysis request failed.';
        setVegetationFailed(true);
        dispatch({ type: 'SET_FIRE_WEATHER_ERROR', payload: errorMessage }); // Also affects fire weather
      }

      if (waterPrecipitationResult.status === 'fulfilled') {
        dispatch({ type: 'SET_WATER_PRECIPITATION', payload: waterPrecipitationResult.value });
        dispatch({ type: 'SET_WATER_PRECIPITATION_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_WATER_PRECIPITATION_ERROR', payload: null });
      } else {
        const err = waterPrecipitationResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Water precipitation request timed out' 
          : err?.message || 'Water precipitation analysis request failed.';
        dispatch({ type: 'SET_WATER_PRECIPITATION', payload: null });
        dispatch({ type: 'SET_WATER_PRECIPITATION_ERROR', payload: errorMessage });
      }

      if (waterSurfaceWaterResult.status === 'fulfilled') {
        dispatch({ type: 'SET_WATER_SURFACE_WATER', payload: waterSurfaceWaterResult.value });
        dispatch({ type: 'SET_WATER_SURFACE_WATER_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_WATER_SURFACE_WATER_ERROR', payload: null });
      } else {
        const err = waterSurfaceWaterResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Surface water request timed out' 
          : err?.message || 'Surface water analysis request failed.';
        dispatch({ type: 'SET_WATER_SURFACE_WATER', payload: null });
        dispatch({ type: 'SET_WATER_SURFACE_WATER_ERROR', payload: errorMessage });
      }

      if (waterBodiesResult.status === 'fulfilled') {
        dispatch({ type: 'SET_WATER_BODIES', payload: waterBodiesResult.value });
        dispatch({ type: 'SET_WATER_BODIES_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_WATER_BODIES_ERROR', payload: null });
      } else {
        const err = waterBodiesResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Water bodies request timed out' 
          : err?.message || 'Water bodies analysis request failed.';
        dispatch({ type: 'SET_WATER_BODIES', payload: null });
        dispatch({ type: 'SET_WATER_BODIES_ERROR', payload: errorMessage });
      }

      // Start fire loading states for essential endpoints only
      dispatch({ type: 'SET_FIRE_ACTIVE_LOADING', payload: true });
      dispatch({ type: 'SET_FIRE_RISK_LOADING', payload: true });
      dispatch({ type: 'SET_FIRE_WEATHER_LOADING', payload: true });

      // Second batch: essential fire analyses only (active, risk, weather)
      // Fire history and burned area are optional - run in background if needed
      const fireWeatherInput = { regionName, latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, weather: weatherData };
      const fireRiskInput = { 
        regionName, 
        latitude: selectedLocation.latitude, 
        longitude: selectedLocation.longitude, 
        weather: weatherData, 
        airQuality: airQualityData, 
        vegetation: vegetationData,
        historicalFires: null // Fire risk works independently of historical data
      };

      const batch2Start = performance.now();
      const [fireActiveResult, fireWeatherResult, fireRiskResult] = await Promise.allSettled([
        requestFireActiveAnalysis({ regionName, latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, days: 1, area_km2: 5000 }),
        requestFireWeatherAnalysis(fireWeatherInput),
        requestFireRiskAnalysis(fireRiskInput),
      ]);
      console.log(`[PERF] Batch 2 (fire active, weather, risk) completed in ${(performance.now() - batch2Start).toFixed(0)}ms`);

      // Fire analysis results (essential endpoints)
      if (fireActiveResult.status === 'fulfilled') {
        dispatch({ type: 'SET_FIRE_ACTIVE', payload: fireActiveResult.value });
        dispatch({ type: 'SET_FIRE_ACTIVE_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_FIRE_ACTIVE_ERROR', payload: null });
      } else {
        const err = fireActiveResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Active fire request timed out' 
          : err?.message || 'Active fire analysis request failed.';
        dispatch({ type: 'SET_FIRE_ACTIVE', payload: null });
        dispatch({ type: 'SET_FIRE_ACTIVE_ERROR', payload: errorMessage });
      }

      if (fireWeatherResult.status === 'fulfilled') {
        dispatch({ type: 'SET_FIRE_WEATHER', payload: fireWeatherResult.value });
        dispatch({ type: 'SET_FIRE_WEATHER_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_FIRE_WEATHER_ERROR', payload: null });
      } else {
        const err = fireWeatherResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Fire weather request timed out' 
          : err?.message || 'Fire weather analysis request failed.';
        dispatch({ type: 'SET_FIRE_WEATHER', payload: null });
        dispatch({ type: 'SET_FIRE_WEATHER_ERROR', payload: errorMessage });
      }

      if (fireRiskResult.status === 'fulfilled') {
        dispatch({ type: 'SET_FIRE_RISK', payload: fireRiskResult.value });
        dispatch({ type: 'SET_FIRE_RISK_RETRIEVED_AT', payload: new Date().toISOString() });
        dispatch({ type: 'SET_FIRE_RISK_ERROR', payload: null });
      } else {
        const err = fireRiskResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Fire risk request timed out' 
          : err?.message || 'Fire risk analysis request failed.';
        dispatch({ type: 'SET_FIRE_RISK', payload: null });
        dispatch({ type: 'SET_FIRE_RISK_ERROR', payload: errorMessage });
      }

      // Optional: Fire history and burned area in background (non-blocking)
      // These won't block the dashboard from rendering
      const runOptionalFireEndpoints = async () => {
        // Fire history - 30 day window for reliability
        try {
          dispatch({ type: 'SET_FIRE_HISTORY_LOADING', payload: true });
          const fireHistoryResult = await requestFireHistoryAnalysis({ regionName, latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, days: 30, area_km2: 5000 });
          if (fireHistoryResult && fireHistoryResult.total_detections > 0) {
            dispatch({ type: 'SET_FIRE_HISTORY', payload: fireHistoryResult });
            dispatch({ type: 'SET_FIRE_HISTORY_RETRIEVED_AT', payload: new Date().toISOString() });
            dispatch({ type: 'SET_FIRE_HISTORY_ERROR', payload: null });
            // Optionally re-run fire risk with historical data for completeness
            const fireRiskInputWithHistory = { 
              regionName, 
              latitude: selectedLocation.latitude, 
              longitude: selectedLocation.longitude, 
              weather: weatherData, 
              airQuality: airQualityData, 
              vegetation: vegetationData,
              historicalFires: fireHistoryResult
            };
            const fireRiskWithHistory = await requestFireRiskAnalysis(fireRiskInputWithHistory);
            if (fireRiskWithHistory) {
              dispatch({ type: 'SET_FIRE_RISK', payload: fireRiskWithHistory });
              dispatch({ type: 'SET_FIRE_RISK_RETRIEVED_AT', payload: new Date().toISOString() });
            }
          } else {
            dispatch({ type: 'SET_FIRE_HISTORY', payload: null });
            dispatch({ type: 'SET_FIRE_HISTORY_ERROR', payload: 'No historical fire data available for 30-day window' });
          }
        } catch (err) {
          dispatch({ type: 'SET_FIRE_HISTORY', payload: null });
          dispatch({ type: 'SET_FIRE_HISTORY_ERROR', payload: 'Historical fire data unavailable' });
        } finally {
          dispatch({ type: 'SET_FIRE_HISTORY_LOADING', payload: false });
        }

        // Burned area - background request
        try {
          dispatch({ type: 'SET_FIRE_BURNED_AREA_LOADING', payload: true });
          const fireBurnedAreaResult = await requestFireBurnedAreaAnalysis({ regionName, latitude: selectedLocation.latitude, longitude: selectedLocation.longitude });
          if (fireBurnedAreaResult && fireBurnedAreaResult.burned_area?.available) {
            dispatch({ type: 'SET_FIRE_BURNED_AREA', payload: fireBurnedAreaResult });
            dispatch({ type: 'SET_FIRE_BURNED_AREA_RETRIEVED_AT', payload: new Date().toISOString() });
            dispatch({ type: 'SET_FIRE_BURNED_AREA_ERROR', payload: null });
          } else {
            dispatch({ type: 'SET_FIRE_BURNED_AREA', payload: null });
            dispatch({ type: 'SET_FIRE_BURNED_AREA_ERROR', payload: 'No burned area data available' });
          }
        } catch (err) {
          dispatch({ type: 'SET_FIRE_BURNED_AREA', payload: null });
          dispatch({ type: 'SET_FIRE_BURNED_AREA_ERROR', payload: 'Burned area data unavailable' });
        } finally {
          dispatch({ type: 'SET_FIRE_BURNED_AREA_LOADING', payload: false });
        }
      };
      // Fire and forget - don't await
      runOptionalFireEndpoints();

      // Soil result (from batch 1)
      if (soilResult.status === 'fulfilled') {
        setHabitability(prev => {
          const current = prev || { availableIndicators: {}, unavailableIndicators: {} };
          return {
            ...current,
            availableIndicators: soilResult.value?.status === 'available' 
              ? { ...current.availableIndicators, soilQuality: soilResult.value }
              : current.availableIndicators,
            unavailableIndicators: soilResult.value?.status === 'unavailable'
              ? { ...current.unavailableIndicators, soilQuality: soilResult.value }
              : current.unavailableIndicators,
          };
        });
        setSoilFailed(soilResult.value?.status === 'unavailable');
      } else {
        const err = soilResult.reason;
        const errorMessage = err?.name === 'AbortError' || err?.timeout 
          ? 'Soil request timed out' 
          : err?.message || 'Soil analysis request failed.';
        setSoilFailed(true);
      }

      setNdviLoading(true);
      setRiskLoading(true);
      setLandcoverLoading(true);
      const batch4Start = performance.now();
      const [ndviR, riskR, lcR] = await Promise.allSettled([
        fetch(`${ML_SERVICE_URL}/api/satellite/timeseries`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, start_date: '2025-06-01', end_date: '2025-09-01', area_km2: 1, max_cloud: 60 }) }).then((r) => r.json()),
        fetch(`${ML_SERVICE_URL}/api/risk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }) }).then((r) => r.json()),
        fetch(`${API_BASE_URL}/api/landcover`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, radius_km: 5 }) }).then((r) => r.json()),
      ]);
      console.log(`[PERF] Batch 4 (NDVI, risk, landcover) completed in ${(performance.now() - batch4Start).toFixed(0)}ms`);
      if (ndviR.status === 'fulfilled' && ndviR.value?.success) setNdviData(ndviR.value.data);
      else setNdviData(null);
      if (riskR.status === 'fulfilled' && riskR.value?.success) setRiskData(riskR.value.data);
      else setRiskData(null);
      if (lcR.status === 'fulfilled' && lcR.value?.success) setLandcoverData(lcR.value.data);
      else setLandcoverData(null);
    } finally {
      dispatch({ type: 'SET_WEATHER_LOADING', payload: false });
      dispatch({ type: 'SET_AIR_QUALITY_LOADING', payload: false });
      dispatch({ type: 'SET_FIRE_ACTIVE_LOADING', payload: false });
      dispatch({ type: 'SET_FIRE_RISK_LOADING', payload: false });
      dispatch({ type: 'SET_FIRE_WEATHER_LOADING', payload: false });
      setWaterPrecipitationLoading(false);
      setWaterSurfaceWaterLoading(false);
      setWaterBodiesLoading(false);
      setElevationLoading(false);
      setSoilLoading(false);
      setVegetationLoading(false);
      setNdviLoading(false);
      setRiskLoading(false);
      setLandcoverLoading(false);
      try {
        localStorage.setItem('terrax_dashboard_analysis', JSON.stringify({ analysis, habitability: { availableIndicators: habitability?.availableIndicators || {}, unavailableIndicators: habitability?.unavailableIndicators || {} }, elevation }));
      } catch (e) { /* ignore */ }
      console.log(`[PERF] Total analysis run completed in ${(performance.now() - totalStartTime).toFixed(0)}ms`);
    }
  }, [selectedLocation, label, soilFailed, vegetationFailed]);

  const habitabilityLoading = soilLoading || vegetationLoading || elevationLoading;
  const canAnalyze = Boolean(selectedLocation) && !weatherLoading && !airQualityLoading && !habitabilityLoading && !waterPrecipitationLoading && !waterSurfaceWaterLoading && !waterBodiesLoading && !fireActiveLoading && !fireRiskLoading && !fireWeatherLoading;
  const showSuggestions = query.trim().length >= SEARCH_MIN_QUERY_LENGTH && (searching || searchError || suggestions.length > 0);

  return (
    <div className="app-shell">
      <Header language={currentLanguage} onLanguageChange={(lang) => dispatch({ type: 'SET_UI', payload: { language: lang } })} />
      <main className="page-container dashboard-page">
        <div className="dashboard-layout">
          <ElementSidebar language={currentLanguage} isOpen={sidebarOpen} />

          <div className="dashboard-main">
            <button type="button" className="dashboard-sidebar__toggle-mobile" onClick={() => setSidebarOpen((prev) => !prev)} aria-label="Toggle navigation">
              <span />
              <span />
              <span />
            </button>

            <section className="page-intro">
              <div>
                <p className="eyebrow">{isHi ? 'पृथ्वी विश्लेषण' : 'EARTH ANALYSIS'}</p>
                <h1>{isHi ? 'पाँच तत्व। एक ग्रह। अनंत अंतर्दृष्टि।' : 'Five Elements. One Planet. Infinite Insights.'}</h1>
                <p className="intro-copy">
                  {isHi ? 'चयनित स्थान के लिए भूमि आवरण, मिट्टी गुण, वनस्पति स्वास्थ्य और इलाका विश्लेषण चलाएं।' : 'Run land cover, soil properties, vegetation health, and terrain analysis for the selected location.'}
                </p>
              </div>
            </section>

            <section id="location-search" className="dashboard-section panel">
              <div className="dashboard-section__header">
                <div>
                  <p className="eyebrow">{isHi ? 'स्थान खोजें' : 'LOCATION SEARCH'}</p>
                  <h2>{isHi ? 'स्थान खोजें और चुनें' : 'Search & Select Location'}</h2>
                </div>
              </div>
              <div className="dashboard-section__body">
                <div className="dashboard-toolbar panel">
                  <div className="dashboard-toolbar__search">
                    <label className="field-label" htmlFor="dashboard-search">{isHi ? 'स्थान खोजें' : 'Search place'}</label>
                    <div className="search-form__input">
                      <span className="search-icon">⌕</span>
                      <input
                        id="dashboard-search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="City, state, country, or village"
                        autoComplete="off"
                      />
                    </div>
                    {showSuggestions && (
                      <div className="suggestions" role="listbox">
                        {searching && <div className="suggestion-status"><Loader inline size="sm" label="Searching places" /></div>}
                        {!searching && searchError && <div className="suggestion-status suggestion-status--error">{searchError}</div>}
                        {!searching && !searchError && suggestions.length === 0 && <div className="suggestion-status">No matching places found.</div>}
                        {!searching && !searchError && suggestions.map((suggestion) => (
                          <button
                            key={`${suggestion.id || suggestion.name}-${suggestion.latitude}-${suggestion.longitude}`}
                            type="button"
                            className="suggestion-item"
                            onClick={() => handleSelectSuggestion(suggestion)}
                          >
                            <strong>{suggestion.displayName || suggestion.name}</strong>
                            <span>{suggestion.placeType}{suggestion.matchType ? ` · ${formatMatchType(suggestion.matchType)}` : ''}</span>
                            <small>{suggestion.latitude.toFixed(4)}, {suggestion.longitude.toFixed(4)}</small>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="dashboard-toolbar__actions">
                    <label className="field-label" htmlFor="dashboard-label">{isHi ? 'विश्लेषण लेबल' : 'Analysis label'}</label>
                    <input
                      id="dashboard-label"
                      className="text-input"
                      value={label}
                      onChange={(event) => setLabel(event.target.value)}
                      placeholder={selectedLocation ? selectedLocation.name : 'Selected region label'}
                    />
                    <p className="dashboard-toolbar__hint">{searchMessage}</p>
                  </div>
                </div>
              </div>
            </section>

            <section id="map-view" className="dashboard-section panel">
              <div className="dashboard-section__header">
                <div>
                  <p className="eyebrow">{isHi ? 'मानचित्र दृश्य' : 'MAP VIEW'}</p>
                  <h2>{isHi ? 'पृथ्वी की सतह चयन' : 'Earth Surface Selection'}</h2>
                </div>
                <span className="map-badge"><span className="status-dot" /> {isHi ? 'इंटरैक्टिव' : 'Interactive'}</span>
              </div>
              <div className="dashboard-section__body map-wrap dashboard-map-wrap">
                <EarthMap selectedLocation={selectedLocation} onSelect={handleMapSelect} language={currentLanguage} />
                <div className="map-overlay">{isHi ? 'निर्देशांक चुनने के लिए क्लिक करें' : 'CLICK TO SELECT COORDINATES'}</div>
              </div>
              <div className="map-caption">
                <span><i className="legend-dot" /> {selectedLocation ? selectedLocation.name : isHi ? 'कोई बिंदु चयनित नहीं' : 'No point selected'}</span>
                <span>{isHi ? 'लेयर: सामान्य · उपग्रह' : 'Layers: Normal · Satellite'}</span>
              </div>
            </section>

            <EarthDashboard
              selectedLocation={selectedLocation}
              label={label}
              onLabelChange={setLabel}
              onAnalyze={runAnalyses}
              canAnalyze={canAnalyze}
              weatherLoading={weatherLoading}
              airQualityLoading={airQualityLoading}
              waterPrecipitationLoading={waterPrecipitationLoading}
              waterSurfaceWaterLoading={waterSurfaceWaterLoading}
              waterBodiesLoading={waterBodiesLoading}
              fireActiveLoading={fireActiveLoading}
              fireRiskLoading={fireRiskLoading}
              fireHistoryLoading={fireHistoryLoading}
              fireBurnedAreaLoading={fireBurnedAreaLoading}
              fireWeatherLoading={fireWeatherLoading}
              habitabilityLoading={habitabilityLoading}
              soilLoading={soilLoading}
              vegetationLoading={vegetationLoading}
              elevationLoading={elevationLoading}
              elevationError={elevationError}
              analysis={analysis}
              habitability={habitability}
              elevation={elevation}
              landcoverData={landcoverData}
              landcoverLoading={landcoverLoading}
              currentLanguage={currentLanguage}
              isHi={isHi}
              t={t}
            />

            <Footer />
          </div>
        </div>
      </main>
    </div>
  );
}