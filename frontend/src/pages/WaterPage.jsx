import React, { useState } from 'react';
import { useAppStore } from '../app/store.jsx';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import ElementSidebar from '../components/layout/ElementSidebar.jsx';
import WaterDashboard from '../components/dashboard/WaterDashboard.jsx';
import { getTranslation } from '../utils/i18n.js';

export default function WaterPage() {
  const { state, dispatch } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const isHi = currentLanguage === 'hi';

  const selectedRegion = state.selectedRegion;
  const waterPrecipitation = state.waterPrecipitation;
  const waterPrecipitationLoading = state.waterPrecipitationLoading;
  const waterPrecipitationError = state.waterPrecipitationError;
  const waterPrecipitationRetrievedAt = state.waterPrecipitationRetrievedAt;

  const waterSurfaceWater = state.waterSurfaceWater;
  const waterSurfaceWaterLoading = state.waterSurfaceWaterLoading;
  const waterSurfaceWaterError = state.waterSurfaceWaterError;
  const waterSurfaceWaterRetrievedAt = state.waterSurfaceWaterRetrievedAt;

  const waterBodies = state.waterBodies;
  const waterBodiesLoading = state.waterBodiesLoading;
  const waterBodiesError = state.waterBodiesError;
  const waterBodiesRetrievedAt = state.waterBodiesRetrievedAt;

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
                <p className="eyebrow">{t('water.analysis')}</p>
                <h1>{t('water.precipitationAnalysis')}</h1>
                <p className="intro-copy">
                  {t('water.introDescription')}
                </p>
              </div>
            </section>

            <WaterDashboard
              waterPrecipitation={waterPrecipitation}
              waterPrecipitationLoading={waterPrecipitationLoading}
              waterPrecipitationError={waterPrecipitationError}
              waterPrecipitationRetrievedAt={waterPrecipitationRetrievedAt}
              waterSurfaceWater={waterSurfaceWater}
              waterSurfaceWaterLoading={waterSurfaceWaterLoading}
              waterSurfaceWaterError={waterSurfaceWaterError}
              waterSurfaceWaterRetrievedAt={waterSurfaceWaterRetrievedAt}
              waterBodies={waterBodies}
              waterBodiesLoading={waterBodiesLoading}
              waterBodiesError={waterBodiesError}
              waterBodiesRetrievedAt={waterBodiesRetrievedAt}
              selectedRegion={selectedRegion}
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