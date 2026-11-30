import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import ElementSidebar from '../components/layout/ElementSidebar.jsx';
import FireDashboard from '../components/dashboard/FireDashboard.jsx';
import { useAppStore } from '../app/store.jsx';
import { getTranslation } from '../utils/i18n.js';

export default function FirePage() {
  const { state, dispatch } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const isHi = currentLanguage === 'hi';
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Fire state from shared store
  const fireActive = state.fireActive;
  const fireRisk = state.fireRisk;
  const fireHistory = state.fireHistory;
  const fireBurnedArea = state.fireBurnedArea;
  const fireWeather = state.fireWeather;
  const fireActiveLoading = state.fireActiveLoading;
  const fireRiskLoading = state.fireRiskLoading;
  const fireHistoryLoading = state.fireHistoryLoading;
  const fireBurnedAreaLoading = state.fireBurnedAreaLoading;
  const fireWeatherLoading = state.fireWeatherLoading;
  const fireActiveError = state.fireActiveError;
  const fireRiskError = state.fireRiskError;
  const fireHistoryError = state.fireHistoryError;
  const fireBurnedAreaError = state.fireBurnedAreaError;
  const fireWeatherError = state.fireWeatherError;
  const fireActiveRetrievedAt = state.fireActiveRetrievedAt;
  const fireRiskRetrievedAt = state.fireRiskRetrievedAt;
  const fireHistoryRetrievedAt = state.fireHistoryRetrievedAt;
  const fireBurnedAreaRetrievedAt = state.fireBurnedAreaRetrievedAt;
  const fireWeatherRetrievedAt = state.fireWeatherRetrievedAt;

  // Other modules data needed by FireDashboard
  const weather = state.weather;
  const airQuality = state.airQuality;
  const vegetation = state.habitability?.availableIndicators?.vegetation;
  const selectedRegion = state.selectedRegion;

  // Get display label from selected region or localStorage
  const [label, setLabel] = useState(() => {
    try {
      const raw = localStorage.getItem('terrax_selected_location');
      if (raw) {
        const loc = JSON.parse(raw);
        if (loc && loc.name) return loc.name;
      }
    } catch (e) { /* ignore */ }
    return '';
  });

  // Sync with shared store region
  useEffect(() => {
    if (selectedRegion?.name && selectedRegion.name !== label) {
      setLabel(selectedRegion.name);
    }
  }, [selectedRegion]);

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
                <p className="eyebrow">{isHi ? 'अग्नि विश्लेषण' : 'FIRE ANALYSIS'}</p>
                <h1>{isHi ? 'आग पहचान और जोखिम आकलन' : 'Fire Detection & Risk Assessment'}</h1>
                <p className="intro-copy">
                  {isHi ? 'चयनित स्थान के लिए सक्रिय आग, हॉटस्पॉट, जला क्षेत्र और आग जोखिम देखें।' : 'View active fires, hotspots, burned areas, and fire risk for the selected location.'}
                </p>
              </div>
            </section>

            {selectedRegion ? (
              <FireDashboard
                selectedLocation={selectedRegion}
                label={label}
                onLabelChange={setLabel}
                currentLanguage={currentLanguage}
                isHi={isHi}
                t={t}
                fireActive={fireActive}
                fireRisk={fireRisk}
                fireHistory={fireHistory}
                fireBurnedArea={fireBurnedArea}
                fireWeather={fireWeather}
                fireActiveLoading={fireActiveLoading}
                fireRiskLoading={fireRiskLoading}
                fireHistoryLoading={fireHistoryLoading}
                fireBurnedAreaLoading={fireBurnedAreaLoading}
                fireWeatherLoading={fireWeatherLoading}
                fireActiveError={fireActiveError}
                fireRiskError={fireRiskError}
                fireHistoryError={fireHistoryError}
                fireBurnedAreaError={fireBurnedAreaError}
                fireWeatherError={fireWeatherError}
                fireActiveRetrievedAt={fireActiveRetrievedAt}
                fireRiskRetrievedAt={fireRiskRetrievedAt}
                fireHistoryRetrievedAt={fireHistoryRetrievedAt}
                fireBurnedAreaRetrievedAt={fireBurnedAreaRetrievedAt}
                fireWeatherRetrievedAt={fireWeatherRetrievedAt}
                weather={weather}
                airQuality={airQuality}
                vegetation={vegetation}
                selectedRegion={selectedRegion}
              />
            ) : (
              <section className="dashboard-section panel" style={{ textAlign: 'center', padding: '60px 20px' }}>
                <p style={{ fontSize: '1.1rem', margin: '0 0 8px', color: 'var(--muted)' }}>
                  {isHi ? 'कोई स्थान चयनित नहीं' : 'No Location Selected'}
                </p>
                <p style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
                  {isHi ? 'पृथ्वी पृष्ठ पर जाएं, स्थान चुनें, और विश्लेषण चलाएं।' : 'Go to the Earth page, select a location, and run analysis.'}
                </p>
              </section>
            )}

            <Footer />
          </div>
        </div>
      </main>
    </div>
  );
}