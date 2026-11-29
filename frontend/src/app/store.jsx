/**
 * Application store — centralised state container.
 * Uses React context + useReducer to provide a predictable state
 * management layer without introducing Redux complexity.
 */

import { createContext, useContext, useReducer } from 'react';

const initialState = {
  user: null,
  selectedRegion: null,
  analysis: null,
  habitability: null,
  weather: null,
  weatherLoading: false,
  weatherError: null,
  weatherRetrievedAt: null,
  airQuality: null,
  airQualityLoading: false,
  airQualityError: null,
  airQualityRetrievedAt: null,
  waterPrecipitation: null,
  waterPrecipitationLoading: false,
  waterPrecipitationError: null,
  waterPrecipitationRetrievedAt: null,
  waterSurfaceWater: null,
  waterSurfaceWaterLoading: false,
  waterSurfaceWaterError: null,
  waterSurfaceWaterRetrievedAt: null,
  waterBodies: null,
  waterBodiesLoading: false,
  waterBodiesError: null,
  waterBodiesRetrievedAt: null,
  fireActive: null,
  fireActiveLoading: false,
  fireActiveError: null,
  fireActiveRetrievedAt: null,
  fireRisk: null,
  fireRiskLoading: false,
  fireRiskError: null,
  fireRiskRetrievedAt: null,
  fireHistory: null,
  fireHistoryLoading: false,
  fireHistoryError: null,
  fireHistoryRetrievedAt: null,
  fireBurnedArea: null,
  fireBurnedAreaLoading: false,
  fireBurnedAreaError: null,
  fireBurnedAreaRetrievedAt: null,
  fireWeather: null,
  fireWeatherLoading: false,
  fireWeatherError: null,
  fireWeatherRetrievedAt: null,
  ui: {
    sidebarOpen: true,
    language: 'en',
    theme: 'dark',
  },
};

const AppContext = createContext(null);

const reducer = (state, action) => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_SELECTED_REGION':
      return { ...state, selectedRegion: action.payload };
    case 'SET_ANALYSIS':
      return { ...state, analysis: action.payload };
    case 'SET_HABITABILITY':
      return { ...state, habitability: action.payload };
    case 'SET_WEATHER':
      return { ...state, weather: action.payload };
    case 'SET_WEATHER_LOADING':
      return { ...state, weatherLoading: action.payload };
    case 'SET_WEATHER_ERROR':
      return { ...state, weatherError: action.payload };
    case 'SET_WEATHER_RETRIEVED_AT':
      return { ...state, weatherRetrievedAt: action.payload };
    case 'SET_AIR_QUALITY':
      return { ...state, airQuality: action.payload };
    case 'SET_AIR_QUALITY_LOADING':
      return { ...state, airQualityLoading: action.payload };
    case 'SET_AIR_QUALITY_ERROR':
      return { ...state, airQualityError: action.payload };
    case 'SET_AIR_QUALITY_RETRIEVED_AT':
      return { ...state, airQualityRetrievedAt: action.payload };
    case 'SET_WATER_PRECIPITATION':
      return { ...state, waterPrecipitation: action.payload };
    case 'SET_WATER_PRECIPITATION_LOADING':
      return { ...state, waterPrecipitationLoading: action.payload };
    case 'SET_WATER_PRECIPITATION_ERROR':
      return { ...state, waterPrecipitationError: action.payload };
    case 'SET_WATER_PRECIPITATION_RETRIEVED_AT':
      return { ...state, waterPrecipitationRetrievedAt: action.payload };
    case 'SET_WATER_SURFACE_WATER':
      return { ...state, waterSurfaceWater: action.payload };
    case 'SET_WATER_SURFACE_WATER_LOADING':
      return { ...state, waterSurfaceWaterLoading: action.payload };
    case 'SET_WATER_SURFACE_WATER_ERROR':
      return { ...state, waterSurfaceWaterError: action.payload };
    case 'SET_WATER_SURFACE_WATER_RETRIEVED_AT':
      return { ...state, waterSurfaceWaterRetrievedAt: action.payload };
    case 'SET_WATER_BODIES':
      return { ...state, waterBodies: action.payload };
    case 'SET_WATER_BODIES_LOADING':
      return { ...state, waterBodiesLoading: action.payload };
    case 'SET_WATER_BODIES_ERROR':
      return { ...state, waterBodiesError: action.payload };
    case 'SET_WATER_BODIES_RETRIEVED_AT':
      return { ...state, waterBodiesRetrievedAt: action.payload };
    case 'SET_FIRE_ACTIVE':
      return { ...state, fireActive: action.payload };
    case 'SET_FIRE_ACTIVE_LOADING':
      return { ...state, fireActiveLoading: action.payload };
    case 'SET_FIRE_ACTIVE_ERROR':
      return { ...state, fireActiveError: action.payload };
    case 'SET_FIRE_ACTIVE_RETRIEVED_AT':
      return { ...state, fireActiveRetrievedAt: action.payload };
    case 'SET_FIRE_RISK':
      return { ...state, fireRisk: action.payload };
    case 'SET_FIRE_RISK_LOADING':
      return { ...state, fireRiskLoading: action.payload };
    case 'SET_FIRE_RISK_ERROR':
      return { ...state, fireRiskError: action.payload };
    case 'SET_FIRE_RISK_RETRIEVED_AT':
      return { ...state, fireRiskRetrievedAt: action.payload };
    case 'SET_FIRE_HISTORY':
      return { ...state, fireHistory: action.payload };
    case 'SET_FIRE_HISTORY_LOADING':
      return { ...state, fireHistoryLoading: action.payload };
    case 'SET_FIRE_HISTORY_ERROR':
      return { ...state, fireHistoryError: action.payload };
    case 'SET_FIRE_HISTORY_RETRIEVED_AT':
      return { ...state, fireHistoryRetrievedAt: action.payload };
    case 'SET_FIRE_BURNED_AREA':
      return { ...state, fireBurnedArea: action.payload };
    case 'SET_FIRE_BURNED_AREA_LOADING':
      return { ...state, fireBurnedAreaLoading: action.payload };
    case 'SET_FIRE_BURNED_AREA_ERROR':
      return { ...state, fireBurnedAreaError: action.payload };
    case 'SET_FIRE_BURNED_AREA_RETRIEVED_AT':
      return { ...state, fireBurnedAreaRetrievedAt: action.payload };
    case 'SET_FIRE_WEATHER':
      return { ...state, fireWeather: action.payload };
    case 'SET_FIRE_WEATHER_LOADING':
      return { ...state, fireWeatherLoading: action.payload };
    case 'SET_FIRE_WEATHER_ERROR':
      return { ...state, fireWeatherError: action.payload };
    case 'SET_FIRE_WEATHER_RETRIEVED_AT':
      return { ...state, fireWeatherRetrievedAt: action.payload };
    case 'SET_UI':
      return { ...state, ui: { ...state.ui, ...action.payload } };
    case 'RESET_ANALYSIS':
      return {
        ...state,
        analysis: null,
        habitability: null,
        weather: null,
        weatherError: null,
        weatherRetrievedAt: null,
        airQuality: null,
        airQualityError: null,
        airQualityRetrievedAt: null,
        waterPrecipitation: null,
        waterPrecipitationError: null,
        waterPrecipitationRetrievedAt: null,
        waterSurfaceWater: null,
        waterSurfaceWaterError: null,
        waterSurfaceWaterRetrievedAt: null,
        waterBodies: null,
        waterBodiesError: null,
        waterBodiesRetrievedAt: null,
        fireActive: null,
        fireActiveError: null,
        fireActiveRetrievedAt: null,
        fireRisk: null,
        fireRiskError: null,
        fireRiskRetrievedAt: null,
        fireHistory: null,
        fireHistoryError: null,
        fireHistoryRetrievedAt: null,
        fireBurnedArea: null,
        fireBurnedAreaError: null,
        fireBurnedAreaRetrievedAt: null,
        fireWeather: null,
        fireWeatherError: null,
        fireWeatherRetrievedAt: null,
      };
    default:
      return state;
  }
};

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
};

export const useAppStore = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return context;
};

export const selectors = {
  user: (state) => state.user,
  selectedRegion: (state) => state.selectedRegion,
  analysis: (state) => state.analysis,
  habitability: (state) => state.habitability,
  weather: (state) => state.weather,
  weatherLoading: (state) => state.weatherLoading,
  weatherError: (state) => state.weatherError,
  weatherRetrievedAt: (state) => state.weatherRetrievedAt,
  airQuality: (state) => state.airQuality,
  airQualityLoading: (state) => state.airQualityLoading,
  airQualityError: (state) => state.airQualityError,
  airQualityRetrievedAt: (state) => state.airQualityRetrievedAt,
  waterPrecipitation: (state) => state.waterPrecipitation,
  waterPrecipitationLoading: (state) => state.waterPrecipitationLoading,
  waterPrecipitationError: (state) => state.waterPrecipitationError,
  waterPrecipitationRetrievedAt: (state) => state.waterPrecipitationRetrievedAt,
  waterSurfaceWater: (state) => state.waterSurfaceWater,
  waterSurfaceWaterLoading: (state) => state.waterSurfaceWaterLoading,
  waterSurfaceWaterError: (state) => state.waterSurfaceWaterError,
  waterSurfaceWaterRetrievedAt: (state) => state.waterSurfaceWaterRetrievedAt,
  waterBodies: (state) => state.waterBodies,
  waterBodiesLoading: (state) => state.waterBodiesLoading,
  waterBodiesError: (state) => state.waterBodiesError,
  waterBodiesRetrievedAt: (state) => state.waterBodiesRetrievedAt,
  fireActive: (state) => state.fireActive,
  fireActiveLoading: (state) => state.fireActiveLoading,
  fireActiveError: (state) => state.fireActiveError,
  fireActiveRetrievedAt: (state) => state.fireActiveRetrievedAt,
  fireRisk: (state) => state.fireRisk,
  fireRiskLoading: (state) => state.fireRiskLoading,
  fireRiskError: (state) => state.fireRiskError,
  fireRiskRetrievedAt: (state) => state.fireRiskRetrievedAt,
  fireHistory: (state) => state.fireHistory,
  fireHistoryLoading: (state) => state.fireHistoryLoading,
  fireHistoryError: (state) => state.fireHistoryError,
  fireHistoryRetrievedAt: (state) => state.fireHistoryRetrievedAt,
  fireBurnedArea: (state) => state.fireBurnedArea,
  fireBurnedAreaLoading: (state) => state.fireBurnedAreaLoading,
  fireBurnedAreaError: (state) => state.fireBurnedAreaError,
  fireBurnedAreaRetrievedAt: (state) => state.fireBurnedAreaRetrievedAt,
  fireWeather: (state) => state.fireWeather,
  fireWeatherLoading: (state) => state.fireWeatherLoading,
  fireWeatherError: (state) => state.fireWeatherError,
  fireWeatherRetrievedAt: (state) => state.fireWeatherRetrievedAt,
  ui: (state) => state.ui,
};

export default AppContext;