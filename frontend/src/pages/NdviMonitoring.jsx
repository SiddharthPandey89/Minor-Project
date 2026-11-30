import React, { useState, useCallback, useEffect } from 'react';
import { API_BASE_URL } from '../utils/constants.js';
import Card from '../components/common/Card.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import TrendChart from '../components/charts/TrendChart.jsx';
import { useAppStore } from '../app/store.jsx';
import { getTranslation } from '../utils/i18n.js';

const ndviInterpretation = (v, t) => {
  if (v === null || v === undefined) return t('common.unknown');
  if (v < 0) return t('ndvi.waterSnow');
  if (v < 0.2) return t('ndvi.verySparse');
  if (v < 0.4) return t('ndvi.sparse');
  if (v < 0.6) return t('ndvi.moderate');
  if (v < 0.8) return t('ndvi.dense');
  return t('ndvi.veryDense');
};

const Tip = ({ text }) => (
  <span title={text} style={{ marginLeft: '6px', cursor: 'help', color: 'var(--muted)', fontSize: '0.7rem' }}>(?)</span>
);

const NdviMonitoring = () => {
  const { state } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [startDate, setStartDate] = useState('2025-06-01');
  const [endDate, setEndDate] = useState('2025-09-01');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('terrax_selected_location');
      if (raw) {
        const loc = JSON.parse(raw);
        if (loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) {
          setLat(String(loc.latitude));
          setLon(String(loc.longitude));
        }
      }
    } catch (e) { /* ignore */ }
  }, []);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      const res = await fetch(`${API_BASE_URL}/api/satellite/timeseries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: Number(lat), longitude: Number(lon), start_date: startDate, end_date: endDate, area_km2: 1, max_cloud: 60 }),
        signal: controller.signal,
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const text = await res.text();
        throw new Error(`Expected JSON but received ${contentType || 'unknown'}. ${res.status} ${res.statusText}. ${text.slice(0, 120)}`);
      }
      const json = await res.json();
      if (!res.ok || !json || !json.success) throw new Error((json && json.message) || 'NDVI timeseries failed.');
      if (!json.data) throw new Error('Unexpected response structure: missing data.');
      setResult(json.data);
    } catch (err) {
      if (err.name === 'AbortError') {
        setError('Request timed out. Satellite processing may take longer; try a smaller date range.');
      } else {
        setError(err.message || 'Failed to retrieve NDVI data.');
      }
      setResult(null);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, [lat, lon, startDate, endDate]);

  const monthly = result?.monthly || [];
  const obs = result?.observations || [];
  const latest = obs.length ? obs[obs.length - 1] : null;
  const maxNdvi = obs.length ? Math.max(...obs.map((o) => o.ndvi_mean)) : null;
  const minNdvi = obs.length ? Math.min(...obs.map((o) => o.ndvi_mean)) : null;
  const avgNdvi = obs.length ? obs.reduce((a, o) => a + o.ndvi_mean, 0) / obs.length : null;
  const trendData = monthly.map((m) => ({ date: m.month, value: m.ndvi_mean }));

  // trend interpretation
  let trendText = 'Insufficient observations to determine a trend.';
  if (monthly.length >= 2) {
    const first = monthly[0].ndvi_mean;
    const last = monthly[monthly.length - 1].ndvi_mean;
    const diff = last - first;
    if (diff > 0.05) trendText = 'Vegetation shows an increasing trend over the observed period.';
    else if (diff < -0.05) trendText = 'Vegetation shows a declining trend over the observed period.';
    else trendText = 'Vegetation appears relatively stable over the observed period.';
  }
  const highestMonth = monthly.length ? monthly.reduce((a, b) => (b.ndvi_mean > a.ndvi_mean ? b : a)) : null;
  const lowestMonth = monthly.length ? monthly.reduce((a, b) => (b.ndvi_mean < a.ndvi_mean ? b : a)) : null;
  const variation = (maxNdvi !== null && minNdvi !== null) ? (maxNdvi - minNdvi) : null;

  const latestVal = latest?.ndvi_mean;

  return (
    <div className="dashboard">
      <div className="intro-row">
        <div>
          <p className="eyebrow">{t('ndvi.title').toUpperCase()}</p>
          <h1>{t('ndvi.title')}</h1>
          <p className="intro-copy">{t('ndvi.subtitle')}</p>
        </div>
      </div>

      {/* NDVI Explainer */}
      <Card style={{ marginBottom: '20px' }}>
        <Card.Body>
          <h3 style={{ margin: '0 0 8px' }}>{t('ndvi.whatIsNdvi')}</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>
            {t('ndvi.ndviExplanation')}
          </p>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem', lineHeight: 1.6, marginTop: '8px' }}>
            <strong>{t('ndvi.ndviFormula')}</strong>
          </p>
          <p style={{ color: 'var(--muted)', fontSize: '0.78rem', marginTop: '8px' }}>
            {t('ndvi.ndviNote')}
          </p>
        </Card.Body>
      </Card>

      {/* Controls */}
      <Card style={{ marginBottom: '20px' }}>
        <Card.Body>
          {(!lat || !lon) && <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: '8px' }}>{t('ndvi.noLocation')}</p>}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder={t('ndvi.latitude')} style={{ padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px', width: '120px' }} />
            <input value={lon} onChange={(e) => setLon(e.target.value)} placeholder={t('ndvi.longitude')} style={{ padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px', width: '120px' }} />
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px' }} />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px' }} />
            <button onClick={run} disabled={loading} style={{ background: 'linear-gradient(135deg, var(--cyan,#7de3ff), #3b82f6)', color: '#07111e', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.72rem' }}>{loading ? t('ndvi.loading') : t('ndvi.analyze')}</button>
          </div>
          {loading && <><Loader /><div style={{ padding: '12px', color: 'var(--muted)', fontSize: '0.8rem' }}>{t('ndvi.processing')}</div></>}
          {error && <ErrorMessage message={error} />}
        </Card.Body>
      </Card>

      {result && (
        <>
          {/* Overview Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
            <Card><Card.Body><p className="eyebrow">{t('ndvi.latestNdvi')}</p><strong>{latestVal !== undefined && latestVal !== null ? latestVal.toFixed(4) : t('common.na')}</strong><p style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{latest?.date ?? ''}</p></Card.Body></Card>
            <Card><Card.Body><p className="eyebrow">{t('ndvi.vegetationCondition')}</p><strong>{ndviInterpretation(latestVal, t)}</strong></Card.Body></Card>
            <Card><Card.Body><p className="eyebrow">{t('ndvi.highestNdvi')}</p><strong>{maxNdvi !== null ? maxNdvi.toFixed(4) : t('common.na')}</strong></Card.Body></Card>
            <Card><Card.Body><p className="eyebrow">{t('ndvi.lowestNdvi')}</p><strong>{minNdvi !== null ? minNdvi.toFixed(4) : t('common.na')}</strong></Card.Body></Card>
          </div>

          {/* NDVI Interpretation Scale */}
          <Card style={{ marginBottom: '20px' }}>
            <Card.Body>
              <p className="eyebrow">{t('ndvi.ndviInterpretationScale')}</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px', marginTop: '8px' }}>
                {[
                  { range: '<0', label: t('ndvi.waterSnow') },
                  { range: '0–0.2', label: t('ndvi.verySparse') },
                  { range: '0.2–0.4', label: t('ndvi.sparse') },
                  { range: '0.4–0.6', label: t('ndvi.moderate') },
                  { range: '0.6–0.8', label: t('ndvi.dense') },
                  { range: '0.8–1.0', label: t('ndvi.veryDense') },
                ].map((r, i) => {
                  const active = latestVal !== null && (
                    (i === 0 && latestVal < 0) ||
                    (i === 1 && latestVal >= 0 && latestVal < 0.2) ||
                    (i === 2 && latestVal >= 0.2 && latestVal < 0.4) ||
                    (i === 3 && latestVal >= 0.4 && latestVal < 0.6) ||
                    (i === 4 && latestVal >= 0.6 && latestVal < 0.8) ||
                    (i === 5 && latestVal >= 0.8)
                  );
                  return (
                    <div key={i} style={{ padding: '8px', background: active ? 'rgba(125,227,255,0.15)' : '#081523', border: active ? '1px solid var(--cyan)' : '1px solid var(--line)', borderRadius: '6px', textAlign: 'center' }}>
                      <strong style={{ fontSize: '0.72rem' }}>{r.range}</strong>
                      <p style={{ fontSize: '0.65rem', color: 'var(--muted)', margin: '2px 0 0' }}>{r.label}</p>
                    </div>
                  );
                })}
              </div>
            </Card.Body>
          </Card>

          {/* Monthly Trend Chart */}
          <TrendChart data={trendData} title={t('ndvi.monthlyTrend')} unit="" />
          <p style={{ color: 'var(--muted)', fontSize: '0.78rem', marginTop: '8px' }}>
            {trendText} {t('ndvi.highest')}: {highestMonth ? `${highestMonth.month} (${highestMonth.ndvi_mean.toFixed(4)})` : t('common.na')}.
            {t('ndvi.lowest')}: {lowestMonth ? `${lowestMonth.month} (${lowestMonth.ndvi_mean.toFixed(4)})` : t('common.na')}.
            {t('ndvi.variation')}: {variation !== null ? variation.toFixed(4) : t('common.na')}.
          </p>

          {/* Vegetation Intelligence Report */}
          <Card style={{ marginTop: '20px' }}>
            <Card.Body>
              <p className="eyebrow">{t('ndvi.vegetationIntelligenceSummary')}</p>
              <p><strong>{t('ndvi.selectedRegion')}: </strong>{lat}, {lon}</p>
              <p><strong>{t('ndvi.analysisPeriod')}: </strong>{startDate} {t('common.to')} {endDate}</p>
              <p><strong>{t('ndvi.latestObservation')}: </strong>{latest?.date ?? t('common.na')}</p>
              <p><strong>{t('ndvi.averageNdvi')}: </strong>{avgNdvi !== null ? avgNdvi.toFixed(4) : t('common.na')}</p>
              <p><strong>{t('ndvi.interpretation')}: </strong>{ndviInterpretation(latestVal, t)} {t('ndvi.vegetationBasedOnLatest')}</p>
              <p><strong>{t('ndvi.keyFindings')}: </strong></p>
              <ul style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                <li>{t('ndvi.totalObservations')}: {obs.length}</li>
                <li>{t('ndvi.monthsCovered')}: {monthly.length}</li>
                <li>{t('ndvi.highestNdviMonth')}: {highestMonth ? highestMonth.month : t('common.na')}</li>
                <li>{t('ndvi.lowestNdviMonth')}: {lowestMonth ? lowestMonth.month : t('common.na')}</li>
              </ul>
              <p><strong>{t('ndvi.dataReliability')}: </strong></p>
              <ul style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                <li>{t('ndvi.validPixelsPerScene')}: {obs[0]?.valid_pixels ?? t('common.na')}</li>
                <li>{t('ndvi.cloudCoverage')}: {latest?.cloud_cover ?? t('common.na')}</li>
                <li>{t('ndvi.dataSource')}: {result.data_source}</li>
                <li>{t('ndvi.limitation')}</li>
              </ul>
            </Card.Body>
          </Card>

          {/* Observation Table */}
          <Card style={{ marginTop: '20px' }}>
            <Card.Body>
              <p className="eyebrow">{t('ndvi.satelliteObservations')}</p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead><tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--muted)' }}><th style={{ textAlign: 'left', padding: '8px' }}>{t('ndvi.date')} <Tip text={t('ndvi.dateTip')} /></th><th style={{ textAlign: 'right', padding: '8px' }}>{t('ndvi.ndviMean')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('ndvi.ndviMin')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('ndvi.ndviMax')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('ndvi.cloudPercent')} <Tip text={t('ndvi.cloudPercentTip')} /></th><th style={{ textAlign: 'right', padding: '8px' }}>{t('ndvi.validPixels')} <Tip text={t('ndvi.validPixelsTip')} /></th></tr></thead>
                  <tbody>
                    {obs.map((o, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                        <td style={{ padding: '8px' }}>{o.date}</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>{o.ndvi_mean?.toFixed(4)}</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>{o.ndvi_min?.toFixed(4)}</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>{o.ndvi_max?.toFixed(4)}</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>{o.cloud_cover ?? t('common.na')}</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>{o.valid_pixels}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
};

export default NdviMonitoring;
