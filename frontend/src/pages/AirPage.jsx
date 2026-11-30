import React, { useState } from 'react';
import { useAppStore } from '../app/store.jsx';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import ElementSidebar from '../components/layout/ElementSidebar.jsx';
import AirDashboard from '../components/dashboard/AirDashboard.jsx';
import Card from '../components/common/Card.jsx';
import { getTranslation } from '../utils/i18n.js';

export default function AirPage() {
  const { state, dispatch } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const isHi = currentLanguage === 'hi';

  const { airQuality, airQualityLoading, airQualityError, airQualityRetrievedAt, selectedRegion, weather } = state;
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
                <p className="eyebrow">{isHi ? 'वायु विश्लेषण' : 'AIR ANALYSIS'}</p>
                <h1>{isHi ? 'वायु गुणवत्ता और वायुमंडलीय स्थिति' : 'Air Quality & Atmospheric Conditions'}</h1>
                <p className="intro-copy">
                  {isHi 
                    ? 'चयनित स्थान के लिए वायु गुणवत्ता सूचकांक (AQI), प्रदूषक स्तर, हवा, तापमान, आर्द्रता और दबाव देखें।' 
                    : 'View Air Quality Index (AQI), pollutant levels, wind, temperature, humidity, and pressure for the selected location.'}
                </p>
              </div>
            </section>

            {selectedRegion && (
              <Card className="air-location-context" style={{ marginBottom: '24px' }}>
                <Card.Body style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  flexWrap: 'wrap', 
                  gap: '16px',
                  padding: '16px 20px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ 
                      width: '48px', 
                      height: '48px', 
                      borderRadius: '12px', 
                      background: 'linear-gradient(135deg, #7de3ff, #71e8a8)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center' 
                    }}>
                      <span style={{ fontSize: '1.5rem' }}>💨</span>
                    </div>
                    <div>
                      <p className="eyebrow" style={{ margin: 0 }}>{isHi ? 'चयनित स्थान' : 'SELECTED LOCATION'}</p>
                      <h2 style={{ margin: '4px 0 0' }}>{selectedRegion.name}</h2>
                      <p style={{ margin: '4px 0 0', color: '#587087', fontSize: '0.875rem' }}>
                        {selectedRegion.latitude.toFixed(4)}°, {selectedRegion.longitude.toFixed(4)}°
                        {selectedRegion.context && ` · ${selectedRegion.context}`}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {airQualityRetrievedAt && (
                      <span style={{ 
                        font: '0.75rem \'DM Mono\', monospace', 
                        color: '#9fc2e2',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#71e8a8' }} />
                        {isHi ? 'अद्यतन: ' : 'Updated: '}
                        {new Date(airQualityRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', {
                          hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'
                        })}
                      </span>
                    )}
                    {airQualityLoading && (
                      <span style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        font: '0.75rem \'DM Mono\', monospace', 
                        color: '#7de3ff' 
                      }}>
                        <span style={{ 
                          width: '8px', 
                          height: '8px', 
                          borderRadius: '50%', 
                          background: '#7de3ff',
                          animation: 'pulse 1.5s ease-in-out infinite'
                        }} />
                        {isHi ? 'लोड हो रहा है...' : 'Loading...'}
                      </span>
                    )}
                  </div>
                </Card.Body>
              </Card>
            )}

            {!selectedRegion ? (
              <Card className="air-empty-state" style={{ textAlign: 'center', padding: '60px 20px' }}>
                <Card.Body>
                  <div style={{ fontSize: '4rem', marginBottom: '16px' }}>💨</div>
                  <h2 style={{ margin: '0 0 8px' }}>{isHi ? 'कोई स्थान चयनित नहीं' : 'No Location Selected'}</h2>
                  <p style={{ color: '#587087', margin: '0 0 24px' }}>
                    {isHi 
                      ? 'पृथ्वी पृष्ठ पर जाएं, स्थान चुनें, और विश्लेषण चलाएं।' 
                      : 'Go to the Earth page, select a location, and run analysis.'}
                  </p>
                </Card.Body>
              </Card>
            ) : (
              <>
                <AirDashboard 
                  airQuality={airQuality} 
                  weather={weather}
                  retrievedAt={airQualityRetrievedAt}
                  currentLanguage={currentLanguage}
                  isHi={isHi}
                  t={t}
                />
                
                {airQualityError && (
                  <Card className="air-error-state" variant="danger" style={{ marginTop: '24px' }}>
                    <Card.Body style={{ 
                      padding: '16px', 
                      color: '#ff9da9', 
                      border: '1px solid rgba(255,157,169,0.3)', 
                      borderRadius: '8px', 
                      background: 'rgba(255,157,169,0.1)' 
                    }}>
                      <strong>{isHi ? 'वायु गुणवत्ता विश्लेषण त्रुटि' : 'Air Quality Analysis Error'}</strong>
                      <p style={{ margin: '8px 0 0' }}>{airQualityError}</p>
                    </Card.Body>
                  </Card>
                )}
              </>
            )}

            <Footer />
          </div>
        </div>
      </main>
    </div>
  );
}