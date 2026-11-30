import React, { useState, useCallback } from 'react';
import { searchPlaces, requestWeatherAnalysis, requestHabitabilityAnalysis, requestElevationAnalysis } from '../services/analysisService.js';
import { API_BASE_URL } from '../utils/constants.js';
import Card from '../components/common/Card.jsx';
import Button from '../components/common/Button.jsx';
import Loader from '../components/common/Loader.jsx';
import { downloadCsv, downloadGeoJson, downloadPdf } from '../utils/export.js';
import { useAppStore } from '../app/store.jsx';
import { getTranslation } from '../utils/i18n.js';

const MAX_LOCATIONS = 3;

const Compare = () => {
  const { state } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locations, setLocations] = useState([]);
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState({});
  const [errors, setErrors] = useState({});

  const search = useCallback(async (name) => {
    if (!name || name.trim().length < 2) { setSuggestions([]); return; }
    setSearching(true);
    try {
      const res = await searchPlaces(name.trim());
      setSuggestions(Array.isArray(res) ? res.slice(0, 8) : []);
    } catch (e) {
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const addLocation = useCallback((loc) => {
    if (locations.length >= MAX_LOCATIONS) return;
    if (locations.some((l) => Math.abs(l.latitude - loc.latitude) < 1e-6 && Math.abs(l.longitude - loc.longitude) < 1e-6)) return;
    const newLoc = { name: loc.name || loc.label || `${loc.latitude}, ${loc.longitude}`, latitude: Number(loc.latitude), longitude: Number(loc.longitude) };
    setLocations((prev) => [...prev, newLoc]);
    setSuggestions([]);
    setQuery('');
  }, [locations]);

  const removeLocation = (idx) => {
    setLocations((prev) => prev.filter((_, i) => i !== idx));
};

  const clearAll = () => { setLocations([]); setResults({}); setErrors({}); };

  const runCompare = useCallback(async () => {
    const newResults = {};
    const newErrors = {};
    const newLoading = {};
    await Promise.all(locations.map(async (loc, idx) => {
      newLoading[idx] = true;
      setLoading((p) => ({ ...p, [idx]: true }));
      try {
        const [weather, habitability, elevation] = await Promise.allSettled([
          requestWeatherAnalysis({ regionName: loc.name, latitude: loc.latitude, longitude: loc.longitude }),
          requestHabitabilityAnalysis({ regionName: loc.name, latitude: loc.latitude, longitude: loc.longitude }),
          requestElevationAnalysis({ latitude: loc.latitude, longitude: loc.longitude }),
        ]);
        const w = weather.status === 'fulfilled' ? (weather.value?.data ?? weather.value) : null;
        const h = habitability.status === 'fulfilled' ? habitability.value : null;
        const e = elevation.status === 'fulfilled' ? elevation.value : null;
        newResults[idx] = { weather: w, habitability: h, elevation: e };
        if (weather.status === 'rejected' || habitability.status === 'rejected' || elevation.status === 'rejected') {
          newErrors[idx] = 'Some data unavailable.';
        }
      } catch (err) {
        newErrors[idx] = err.message || 'Failed.';
      } finally {
        newLoading[idx] = false;
        setLoading((p) => ({ ...p, [idx]: false }));
      }
    }));
    setResults(newResults);
    setErrors(newErrors);
  }, [locations]);

  return (
    <div className="dashboard">
      <div className="intro-row">
        <div>
          <p className="eyebrow">{t('compare.title').toUpperCase()}</p>
          <h1>{t('compare.title')}</h1>
          <p className="intro-copy">{t('compare.subtitle')}</p>
        </div>
      </div>

      <Card style={{ marginBottom: '20px' }}>
        <Card.Body>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); search(e.target.value); }}
              placeholder={t('compare.searchLocation')}
              style={{ flex: 1, minWidth: '200px', padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px' }}
            />
            <button
              onClick={clearAll}
              style={{
                background: 'transparent',
                color: 'var(--cyan, #7de3ff)',
                border: '1px solid var(--line)',
                padding: '8px 16px',
                borderRadius: '6px',
                fontFamily: "'DM Mono', monospace",
                fontSize: '0.72rem',
                fontWeight: 600,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'background 0.15s ease',
              }}
            >
              {t('compare.clearAll')}
            </button>
            <button
              onClick={runCompare}
              disabled={locations.length === 0}
              style={{
                background: 'linear-gradient(135deg, var(--cyan, #7de3ff), #3b82f6)',
                color: '#07111e',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                fontFamily: "'DM Mono', monospace",
                fontSize: '0.72rem',
                fontWeight: 600,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                cursor: locations.length === 0 ? 'not-allowed' : 'pointer',
                opacity: locations.length === 0 ? 0.5 : 1,
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                boxShadow: '0 0 12px rgba(125, 227, 255, 0.25)',
              }}
            >
              {t('compare.compare')}
            </button>
          </div>
          {searching && <Loader size="sm" />}
          {suggestions.length > 0 && (
            <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => addLocation(s)} style={{ padding: '4px 10px', background: '#0c1a2b', border: '1px solid var(--line)', color: 'var(--cyan)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.78rem' }}>
                  {s.name || s.label}
                </button>
              ))}
            </div>
          )}
          <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {locations.map((l, i) => (
              <div key={i} style={{ padding: '6px 10px', background: '#0c1a2b', border: '1px solid var(--line)', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem' }}>
                <span>{l.name} ({l.latitude.toFixed(4)}, {l.longitude.toFixed(4)})</span>
                <button onClick={() => removeLocation(i)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>×</button>
              </div>
            ))}
          </div>
        </Card.Body>
      </Card>

      {locations.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>{t('compare.selectLocations')}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, locations.length)}, 1fr)`, gap: '16px' }}>
        {locations.map((loc, idx) => {
          const r = results[idx];
          const w = r?.weather?.data || r?.weather;
          const h = r?.habitability?.data || r?.habitability;
          const e = r?.elevation?.data || r?.elevation;
          return (
            <Card key={idx}>
              <Card.Header><h3>{loc.name}</h3><span className="map-badge">{loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}</span></Card.Header>
              <Card.Body>
                {loading[idx] && <Loader />}
                {errors[idx] && <ErrorMessage message={errors[idx]} />}
                {r && (
                  <>
                    <div style={{ marginBottom: '12px' }}>
                      <p className="eyebrow">{t('compare.weather')}</p>
                      <p>{t('compare.temperature')}: {w?.analysis?.current?.temperature ?? 'N/A'}°C</p>
                      <p>{t('compare.max')}: {w?.analysis?.daily?.maximumTemperature ?? 'N/A'}°C</p>
                      <p>{t('compare.min')}: {w?.analysis?.daily?.minimumTemperature ?? 'N/A'}°C</p>
                      <p>{t('compare.humidity')}: {w?.analysis?.current?.relativeHumidity ?? 'N/A'}%</p>
                      <p>{t('compare.precip')}: {w?.analysis?.current?.precipitation ?? 'N/A'} mm</p>
                      <p>{t('compare.wind')}: {w?.analysis?.current?.windSpeed ?? 'N/A'} km/h</p>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <p className="eyebrow">{t('compare.habitability')}</p>
                      <p>{t('compare.score')}: {h?.assessment?.score ?? 'N/A'}</p>
                      <p>{t('compare.class')}: {h?.assessment?.category ?? 'N/A'}</p>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <p className="eyebrow">{t('compare.vegetation')}</p>
                      <p>{t('compare.ndviMean')}: {h?.availableIndicators?.vegetation?.data?.ndvi?.mean ?? 'N/A'} (mean)</p>
                      <p>{t('compare.median')}: {h?.availableIndicators?.vegetation?.data?.ndvi?.median ?? 'N/A'}</p>
                      <p>{t('compare.minMax')}: {h?.availableIndicators?.vegetation?.data?.ndvi?.minimum ?? 'N/A'} / {h?.availableIndicators?.vegetation?.data?.ndvi?.maximum ?? 'N/A'}</p>
                      <p>{t('compare.date')}: {h?.availableIndicators?.vegetation?.data?.observationDate ?? 'N/A'}</p>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <p className="eyebrow">{t('compare.soil')}</p>
                      <p>{t('compare.soilClass')}: {h?.availableIndicators?.soilQuality?.data?.classification ?? 'N/A'}</p>
                      <p>{t('compare.ph')}: {h?.availableIndicators?.soilQuality?.data?.properties?.phh2o?.value ?? 'N/A'}</p>
                      <p>{t('compare.soc')}: {h?.availableIndicators?.soilQuality?.data?.properties?.soc?.value ?? 'N/A'} g/kg</p>
                      <p>{t('compare.clay')}: {h?.availableIndicators?.soilQuality?.data?.properties?.clay?.value ?? 'N/A'}%</p>
                      <p>{t('compare.sand')}: {h?.availableIndicators?.soilQuality?.data?.properties?.sand?.value ?? 'N/A'}%</p>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <p className="eyebrow">{t('compare.elevation')}</p>
                      <p>{e?.elevation_m ?? 'N/A'} {t('compare.elevationM')}</p>
                    </div>
                  </>
                )}
              </Card.Body>
            </Card>
          );
        })}
      </div>
      {locations.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
          <button onClick={() => {
            const rows = [['Location','Latitude','Longitude','Temp','Humidity','Precip','Wind','Habitability','NDVI','Elevation']];
            locations.forEach((loc, idx) => {
              const r = results[idx];
              const w = r?.weather?.analysis;
              const h = r?.habitability;
              const e = r?.elevation;
              rows.push([loc.name, loc.latitude, loc.longitude, w?.current?.temperature ?? '', w?.current?.relativeHumidity ?? '', w?.current?.precipitation ?? '', w?.current?.windSpeed ?? '', h?.assessment?.score ?? '', h?.availableIndicators?.vegetation?.data?.ndvi?.mean ?? '', e?.elevation_m ?? '']);
            });
            downloadCsv('compare.csv', rows);
          }} style={{ background: 'linear-gradient(135deg, var(--cyan,#7de3ff), #3b82f6)', color: '#07111e', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.72rem' }}>{t('common.csv')}</button>
          <button onClick={() => {
            const features = locations.map((loc, idx) => {
              const r = results[idx];
              const w = r?.weather?.analysis;
              const h = r?.habitability;
              const e = r?.elevation;
              return { type: 'Feature', geometry: { type: 'Point', coordinates: [loc.longitude, loc.latitude] }, properties: { name: loc.name, temperature: w?.current?.temperature ?? null, humidity: w?.current?.relativeHumidity ?? null, habitability: h?.assessment?.score ?? null, ndvi: h?.availableIndicators?.vegetation?.data?.ndvi?.mean ?? null, elevation: e?.elevation_m ?? null } };
            });
            downloadGeoJson('compare.geojson', features);
          }} style={{ background: 'transparent', color: 'var(--cyan,#7de3ff)', border: '1px solid var(--line)', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.72rem' }}>{t('common.geojson')}</button>
          <button onClick={() => {
            const lines = ['TERRAX Compare Locations'];
            locations.forEach((loc, idx) => {
              const r = results[idx];
              const w = r?.weather?.analysis;
              const h = r?.habitability;
              const e = r?.elevation;
              lines.push(`${loc.name} (${loc.latitude}, ${loc.longitude})`);
              lines.push(`  Temp: ${w?.current?.temperature ?? 'N/A'} C, Humidity: ${w?.current?.relativeHumidity ?? 'N/A'}%, Precip: ${w?.current?.precipitation ?? 'N/A'} mm, Wind: ${w?.current?.windSpeed ?? 'N/A'} km/h`);
              lines.push(`  Habitability: ${h?.assessment?.score ?? 'N/A'} (${h?.assessment?.category ?? 'N/A'})`);
              lines.push(`  NDVI: ${h?.availableIndicators?.vegetation?.data?.ndvi?.mean ?? 'N/A'}`);
              lines.push(`  Elevation: ${e?.elevation_m ?? 'N/A'} m`);
            });
            downloadPdf('compare.pdf', lines);
          }} style={{ background: 'transparent', color: 'var(--cyan,#7de3ff)', border: '1px solid var(--line)', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.72rem' }}>{t('common.pdf')}</button>
        </div>
      )}

    </div>
  );
};

export default Compare;
