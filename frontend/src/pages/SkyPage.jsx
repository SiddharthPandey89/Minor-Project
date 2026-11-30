import React, { useEffect, useState } from 'react';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import ElementSidebar from '../components/layout/ElementSidebar.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import TemperatureChart from '../components/charts/TemperatureChart.jsx';
import { WeatherDashboard, WeatherForecast } from '../components/dashboard/WeatherDashboard.jsx';
import { useAppStore } from '../app/store.jsx';
import { getTranslation } from '../utils/i18n.js';

export default function SkyPage() {
  const { state, dispatch } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const isHi = currentLanguage === 'hi';

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [localLabel, setLocalLabel] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('terrax_selected_location');
      if (raw) {
        const loc = JSON.parse(raw);
        if (loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude)) {
          if (loc.name) setLocalLabel(loc.name);
        }
      }
    } catch (e) { /* ignore */ }
  }, []);

  const weather = state.weather;
  const weatherLoading = state.weatherLoading;
  const weatherError = state.weatherError;
  const weatherRetrievedAt = state.weatherRetrievedAt;

  const selectedLocationName = localLabel || weather?.region?.name || (isHi ? 'चयनित स्थान' : 'Selected location');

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
                <p className="eyebrow">{isHi ? 'आकाश विश्लेषण' : 'SKY ANALYSIS'}</p>
                <h1>{isHi ? 'मौसम और वायुमंडलीय स्थिति' : 'Weather & Atmospheric Conditions'}</h1>
                <p className="intro-copy">
                  {isHi ? 'चयनित स्थान के लिए वर्तमान मौसम, तापमान, आर्द्रता, बादल आवरण, दबाव और यूवी सूचकांक देखें।' : 'View current weather, temperature, humidity, cloud cover, pressure, and UV index for the selected location.'}
                </p>
              </div>
            </section>

            <section id="weather-context" className="dashboard-section panel">
              <div className="dashboard-section__header">
                <div>
                  <p className="eyebrow">{isHi ? 'स्थान' : 'LOCATION'}</p>
                  <h2>{selectedLocationName}</h2>
                </div>
                <span className="result-state">
                  {weatherRetrievedAt && (
                    <>
                      {isHi ? 'प्राप्त' : 'RETRIEVED'} {new Date(weatherRetrievedAt).toLocaleString()}
                    </>
                  )}
                  {!weatherRetrievedAt && weather && (
                    <>
                      {isHi ? 'उपलब्ध' : 'Available'}
                    </>
                  )}
                </span>
              </div>
              <div className="dashboard-section__body">
                <div className="provenance dashboard-provenance">
                  <div><span className="provenance__label">{isHi ? 'निर्देशांक' : 'COORDINATES'}</span><strong>{weather?.region?.latitude?.toFixed(4)}, {weather?.region?.longitude?.toFixed(4)}</strong></div>
                  <div><span className="provenance__label">{isHi ? 'डेटा प्रदाता' : 'DATA PROVIDER'}</span><strong>{weather?.dataProvider || '—'}</strong></div>
                </div>
              </div>
            </section>

            <section id="weather-analysis" className="dashboard-section panel">
              <div className="dashboard-section__header">
                <div>
                  <p className="eyebrow">{isHi ? 'मौसम' : 'WEATHER'}</p>
                  <h2>{isHi ? 'लाइव मौसम संकेतक' : 'Live Weather Indicators'}</h2>
                </div>
              </div>
              <div className="dashboard-section__body">
                {weatherLoading && <Loader label={isHi ? 'मौसम प्राप्त हो रहा है…' : 'Retrieving weather…'} />}
                {!weatherLoading && !weather && !weatherError && (
                  <EmptyState
                    illustration="data"
                    title={isHi ? 'कोई मौसम विश्लेषण नहीं' : 'No Weather Analysis'}
                    message={isHi ? 'EARTH मॉड्यूल में स्थान चुनें और विश्लेषण चलाएं।' : 'Select a location in EARTH and run analysis.'}
                  />
                )}
                {weatherError && (
                  <div className="dashboard-alert-stack panel">
                    <div className="dashboard-section__body">
                      <ErrorMessage title={isHi ? 'मौसम' : 'WEATHER'} message={weatherError} retryLabel={isHi ? 'पुनः प्रयास' : 'Retry Analysis'} />
                    </div>
                  </div>
                )}
                {!weatherLoading && weather && (
                  <>
                    <WeatherDashboard weather={weather} currentLanguage={currentLanguage} isHi={isHi} t={t} />
                    <TemperatureChart analysis={weather} />
                    <WeatherForecast 
                      daily={weather?.analysis?.daily} 
                      units={weather?.units} 
                      isHi={isHi} 
                      t={t}
                      forecastDaysReceived={weather?.forecastDaysReceived}
                      timezone={weather?.timezone}
                    />
                    <div className="provenance dashboard-provenance">
                      <div><span className="provenance__label">{isHi ? 'क्षेत्र' : 'REGION'}</span><strong>{weather.region?.name || '—'}</strong></div>
                      <div><span className="provenance__label">{isHi ? 'डेटा प्रदाता' : 'DATA PROVIDER'}</span><strong>{weather.dataProvider || '—'}</strong></div>
                      <div><span className="provenance__label">{isHi ? 'प्राप्त समय' : 'RETRIEVED'}</span><strong>{weatherRetrievedAt ? new Date(weatherRetrievedAt).toLocaleString() : new Date(weather.retrievedAt).toLocaleString()}</strong></div>
                    </div>
                  </>
                )}
              </div>
            </section>

            <Footer />
          </div>
        </div>
      </main>
    </div>
  );
}