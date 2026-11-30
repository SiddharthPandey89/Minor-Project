import React, { useState, useCallback, useEffect } from 'react';
import { API_BASE_URL } from '../utils/constants.js';
import Card from '../components/common/Card.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { useAppStore } from '../app/store.jsx';
import { getTranslation } from '../utils/i18n.js';

const RiskAssessment = () => {
  const { state } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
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
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch(`${API_BASE_URL}/api/risk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: Number(lat), longitude: Number(lon) }),
        signal: controller.signal,
      });
      const json = await res.json();
      if (!res.ok || !json || !json.success) throw new Error((json && json.message) || 'Risk assessment failed.');
      setResult(json.data);
    } catch (err) {
      setError(err.name === 'AbortError' ? 'Request timed out.' : (err.message || 'Failed.'));
      setResult(null);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, [lat, lon]);

  const sevColor = (s) => s === 'very high' ? '#ff9da9' : s === 'high' ? '#ffc864' : s === 'moderate' ? '#7de3ff' : '#71e8a8';

  return (
    <div className="dashboard">
      <div className="intro-row">
        <div>
          <p className="eyebrow">{t('risk.title').toUpperCase()}</p>
          <h1>{t('risk.title')}</h1>
          <p className="intro-copy">{t('risk.subtitle')}</p>
        </div>
      </div>

      <Card style={{ marginBottom: '20px' }}>
        <Card.Body>
          {(!lat || !lon) && <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: '8px' }}>{t('risk.noLocation')}</p>}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder={t('ndvi.latitude')} style={{ padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px', width: '120px' }} />
            <input value={lon} onChange={(e) => setLon(e.target.value)} placeholder={t('ndvi.longitude')} style={{ padding: '8px', background: '#081523', border: '1px solid var(--line)', color: '#e9f2fb', borderRadius: '6px', width: '120px' }} />
            <button onClick={run} disabled={loading} style={{ background: 'linear-gradient(135deg, var(--cyan,#7de3ff), #3b82f6)', color: '#07111e', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.72rem' }}>{loading ? t('risk.analyzing') : t('risk.assessRisk')}</button>
          </div>
          {loading && <Loader />}
          {error && <ErrorMessage message={error} />}
        </Card.Body>
      </Card>

      {result && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
            <Card><Card.Body><p className="eyebrow">{t('risk.overallRisk')}</p><strong style={{ color: sevColor(result.overall.severity), fontSize: '1.6rem' }}>{result.overall.score !== null ? result.overall.score.toFixed(0) : t('common.na')}</strong><p style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{result.overall.severity} · {result.overall.available_categories}/{result.overall.total_categories} categories</p></Card.Body></Card>
            <Card><Card.Body><p className="eyebrow">{t('risk.floodRisk')}</p><strong style={{ color: sevColor(result.flood.severity) }}>{result.flood.score !== null ? result.flood.score.toFixed(0) : t('common.na')}</strong><p style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{result.flood.severity}</p></Card.Body></Card>
            <Card><Card.Body><p className="eyebrow">{t('risk.heatRisk')}</p><strong style={{ color: sevColor(result.heat.severity) }}>{result.heat.score !== null ? result.heat.score.toFixed(0) : t('common.na')}</strong><p style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{result.heat.severity}</p></Card.Body></Card>
            <Card><Card.Body><p className="eyebrow">{t('risk.droughtRisk')}</p><strong style={{ color: sevColor(result.drought.severity) }}>{result.drought.score !== null ? result.drought.score.toFixed(0) : t('common.na')}</strong><p style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{result.drought.severity}</p></Card.Body></Card>
          </div>

          {['flood', 'heat', 'drought'].map((k) => (
            <Card key={k} style={{ marginBottom: '12px' }}>
              <Card.Body>
                <p className="eyebrow">{k.toUpperCase()} {t('risk.riskFactors')}</p>
                <ul style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                  {(result[k].factors || []).map((f, i) => <li key={i}>{f}</li>)}
                </ul>
                {!result[k].available && <p style={{ color: 'var(--danger)', fontSize: '0.78rem' }}>{t('common.unavailable')}.</p>}
              </Card.Body>
            </Card>
          ))}

          <Card style={{ marginTop: '12px' }}>
            <Card.Body>
              <p className="eyebrow">{t('risk.limitations')}</p>
              <ul style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                {result.limitations.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
              <p style={{ color: 'var(--muted)', fontSize: '0.72rem', marginTop: '8px' }}>{t('risk.dataSources')}: {result.data_sources.join(', ')} · {t('risk.assessed')}: {result.retrieved_at}</p>
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
};

export default RiskAssessment;
