import React, { useContext } from 'react';
import { useAppStore } from '../../app/store.jsx';
import { getTranslation } from '../../utils/i18n.js';
import RegionHeader from './RegionHeader.jsx';
import MetricCard from './MetricCard.jsx';
import AnalysisStatus from './AnalysisStatus.jsx';
import TemperatureChart from '../charts/TemperatureChart.jsx';
import VegetationChart from '../charts/VegetationChart.jsx';
import HabitabilityPanel from '../habitability/HabitabilityPanel.jsx';
import Card from '../common/Card.jsx';
import Loader from '../common/Loader.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { formatTimestamp, formatValue } from '../../utils/formatters.js';
import { ndviTone } from '../../utils/units.js';

const Dashboard = ({
  selectedLocation,
  label,
  onAnalyze,
  canAnalyze,
  weatherLoading,
  habitabilityLoading,
  soilLoading,
  vegetationLoading,
  elevationLoading,
  habitabilityStatus,
  habitabilityError,
  elevationError,
  analysis,
  habitability,
  elevation,
  landcoverData,
  landcoverLoading,
}) => {
  const { state } = useAppStore();
  const currentLanguage = state.ui?.language || 'en';
  const t = (key, interpolations) => getTranslation(key, currentLanguage, interpolations);
  const vegetation = habitability?.availableIndicators?.vegetation;
  const soil = habitability?.availableIndicators?.soilQuality;
  const soilUnavailable = habitability?.unavailableIndicators?.soilQuality;
  const vegUnavailable = habitability?.unavailableIndicators?.vegetation;

  const isRetrying = habitabilityStatus === 'retrying';
  const retryingSoil = isRetrying && soilLoading;
  const retryingVeg = isRetrying && vegetationLoading;

  const vegData = typeof vegetation?.data === 'object' && vegetation.data !== null ? vegetation.data : null;
  const vegNdvi = typeof vegData?.ndvi === 'object' && vegData.ndvi !== null ? vegData.ndvi : null;
  const vegMeta = typeof vegData?.vegetation === 'object' && vegData.vegetation !== null ? vegData.vegetation : null;

  return (
    <div className="dashboard-panel-stack">
      {/* Location Context Section */}
      <section id="location-context" className="dashboard-section panel">
        <div className="dashboard-section__header">
          <div>
            <p className="eyebrow">{t('dashboard.selection')}</p>
            <h2>{t('dashboard.locationContext')}</h2>
          </div>
          <AnalysisStatus
            habitabilityLoading={habitabilityLoading}
            analysis={analysis}
            habitability={habitability}
          />
        </div>
        <div className="dashboard-section__body">
          <RegionHeader location={selectedLocation} label={label} />
          <button type="button" className="analyze-button dashboard-run-button" disabled={!canAnalyze} onClick={onAnalyze}>
            <span>{weatherLoading ? t('dashboard.retrievingWeather') : habitabilityLoading ? (isRetrying ? t('dashboard.retryingIndicators') : t('dashboard.retrievingIndicators')) : t('dashboard.runAnalysis')}</span>
            <span>↗</span>
          </button>
          {retryingSoil && <p className="status-message">{t('dashboard.retryingSoil')}</p>}
          {retryingVeg && <p className="status-message">{t('dashboard.retryingVegetation')}</p>}
          {!retryingSoil && !retryingVeg && isRetrying && <p className="status-message">{t('dashboard.analysisComplete')}</p>}
          <p className="privacy-note">{t('dashboard.privacyNote')}</p>
        </div>
      </section>

      {/* Soil Analysis Section */}
      <section id="soil-analysis" className="dashboard-section panel">
        <div className="dashboard-section__header">
          <div>
            <p className="eyebrow">{t('dashboard.soil')}</p>
            <h2>{t('dashboard.soilAnalysis')}</h2>
          </div>
        </div>
        <div className="dashboard-section__body">
          {soil?.status === 'available' && (
            <>
              <div className="metric-grid soil-metric-grid">
                {Object.entries(soil.data?.properties || {}).filter(([, prop]) => typeof prop === 'object' && prop !== null && Number.isFinite(prop.value)).map(([key, prop]) => {
                  const labelMap = {
                    phh2o: t('dashboard.soilPH'),
                    soc: t('dashboard.soilOrganicCarbon'),
                    nitrogen: t('dashboard.totalNitrogen'),
                    sand: t('dashboard.sandFraction'),
                    silt: t('dashboard.siltFraction'),
                    clay: t('dashboard.clayFraction'),
                    bdod: t('dashboard.bulkDensity'),
                    cec: t('dashboard.cationExchangeCapacity'),
                  };
                  return <MetricCard key={key} label={labelMap[key] || key.charAt(0).toUpperCase() + key.slice(1)} value={prop.value} unit={prop.unit} tone="purple" />;
                })}
              </div>
              <div className="soil-facts">
                {soil.data?.classification && <div><span className="provenance__label">{t('dashboard.soilClassification')}</span><strong>{soil.data.classification}</strong></div>}
                {soil.provider && <div><span className="provenance__label">{t('dashboard.provider')}</span><strong>{soil.provider}</strong></div>}
                {soil.dataAvailable !== undefined && <div><span className="provenance__label">{t('dashboard.dataAvailable')}</span><strong>{String(soil.dataAvailable)}</strong></div>}
                {soil.retrievedAt && <div><span className="provenance__label">{t('dashboard.retrieved')}</span><strong>{formatTimestamp(soil.retrievedAt)}</strong></div>}
              </div>
              {isPlainObject(soil.data?.moisture) && soil.data.moisture.status === 'unavailable' && soil.data.moisture.reason && (
                <p className="method-note">{t('dashboard.soilMoisture')}: {soil.data.moisture.reason}</p>
              )}
              {soil.method && <p className="method-note">{soil.method}</p>}
            </>
          )}
          {soilUnavailable && (
            <EmptyState
              illustration="data"
              title={t('dashboard.noSoilData')}
              message={soilUnavailable.reason || t('dashboard.noSoilMessage')}
            />
          )}
          {!soil && !soilUnavailable && (
            <EmptyState
              illustration="data"
              title={t('dashboard.noSoilAnalysis')}
              message={t('dashboard.noSoilAnalysisMessage')}
            />
          )}
        </div>
      </section>

      {/* Vegetation Analysis Section */}
      <section id="vegetation-analysis" className="dashboard-section panel">
        <div className="dashboard-section__header">
          <div>
            <p className="eyebrow">{t('dashboard.vegetation')}</p>
            <h2>{t('dashboard.vegetationAnalysis')}</h2>
          </div>
        </div>
        <div className="dashboard-section__body">
          {vegetation?.status === 'available' && vegData && (
            <>
              <div className="vegetation-readout">
                {vegNdvi && Number.isFinite(vegNdvi.mean) && (
                  <div className="vegetation-ndvi">
                    <span className="vegetation-ndvi__label">{t('dashboard.meanNdvi')}</span>
                    <strong className="vegetation-ndvi__value" style={{ color: ndviTone(vegNdvi.mean) }}>
                      {formatValue(vegNdvi.mean)}
                      {vegNdvi.unit ? <small>{vegNdvi.unit}</small> : null}
                    </strong>
                    {vegMeta?.densityClass && <span className="vegetation-ndvi__class">{vegMeta.densityClass}</span>}
                  </div>
                )}
                <div className="metric-grid dashboard-metric-grid vegetation-metrics">
                  <MetricCard label={t('dashboard.ndviMinimum')} value={vegNdvi?.minimum} unit={vegNdvi?.unit || 'unitless'} tone="cyan" />
                  <MetricCard label={t('dashboard.ndviMaximum')} value={vegNdvi?.maximum} unit={vegNdvi?.unit || 'unitless'} tone="cyan" />
                  <MetricCard label={t('dashboard.vegetationCoverage')} value={vegMeta?.coveragePercentage} unit="%" tone="purple" />
                  <MetricCard label={t('dashboard.validPixels')} value={vegMeta?.validPixels} unit="" tone="purple" />
                </div>
              </div>
              <div className="soil-facts">
                {vegData.sceneId && <div><span className="provenance__label">{t('dashboard.scene')}</span><strong>{vegData.sceneId}</strong></div>}
                {vegData.observationDate && <div><span className="provenance__label">{t('dashboard.observationDate')}</span><strong>{formatTimestamp(vegData.observationDate)}</strong></div>}
                {vegetation.provider && <div><span className="provenance__label">{t('dashboard.provider')}</span><strong>{vegetation.provider}</strong></div>}
                {vegetation.retrievedAt && <div><span className="provenance__label">{t('dashboard.retrieved')}</span><strong>{formatTimestamp(vegetation.retrievedAt)}</strong></div>}
              </div>
              {vegetation.method && <p className="method-note">{vegetation.method}</p>}
              <VegetationChart vegetation={vegetation} />
            </>
          )}
          {vegUnavailable && (
            <EmptyState
              illustration="data"
              title={t('dashboard.noVegetationData')}
              message={vegUnavailable.reason || t('dashboard.noVegetationMessage')}
            />
          )}
          {!vegetation && !vegUnavailable && (
            <EmptyState
              illustration="data"
              title={t('dashboard.noVegetationAnalysis')}
              message={t('dashboard.noVegetationAnalysisMessage')}
            />
          )}
        </div>
      </section>

      {/* Elevation / Terrain Analysis Section */}
      <section id="elevation-terrain" className="dashboard-section panel">
        <div className="dashboard-section__header">
          <div>
            <p className="eyebrow">{t('dashboard.terrain')}</p>
            <h2>{t('dashboard.elevationAnalysis')}</h2>
          </div>
        </div>
        <div className="dashboard-section__body">
          {elevationLoading && <Loader label={t('dashboard.retrievingElevation')} />}
          {!elevationLoading && !elevation && !elevationError && (
            <EmptyState
              illustration="data"
              title={t('dashboard.noElevationData')}
              message={t('dashboard.noElevationMessage')}
            />
          )}
          {elevationError && (
            <EmptyState
              illustration="data"
              title={t('dashboard.elevation')}
              message={elevationError}
            />
          )}
          {elevation && elevation.data_available && elevation.elevation_m != null && (
            <>
              <div className="metric-grid dashboard-metric-grid elevation-metrics">
                <MetricCard label={t('dashboard.elevationMetres')} value={elevation.elevation_m} unit="m" tone="cyan" />
                <MetricCard label={t('dashboard.elevationFeet')} value={elevation.elevation_ft} unit="ft" tone="cyan" />
                <MetricCard label={t('dashboard.terrainCategory')} value={elevation.terrain_category || '—'} unit="" tone="purple" />
              </div>
              <div className="soil-facts">
                {elevation.data_source && <div><span className="provenance__label">{t('dashboard.dataSource')}</span><strong>{elevation.data_source}</strong></div>}
                {elevation.method && <p className="method-note">{elevation.method}</p>}
                {elevation.retrievedAt && <div><span className="provenance__label">{t('dashboard.retrieved')}</span><strong>{formatTimestamp(elevation.retrievedAt)}</strong></div>}
              </div>
            </>
          )}
          {!elevationLoading && elevation && !elevation.data_available && (
            <EmptyState
              illustration="data"
              title={t('dashboard.elevationUnavailable')}
              message={elevation.unavailable_reason || t('dashboard.elevationUnavailableMessage')}
            />
          )}
        </div>
      </section>

      {/* Land Cover Analysis Section */}
      <section id="land-cover-analysis" className="dashboard-section panel">
        <div className="dashboard-section__header">
          <div>
            <p className="eyebrow">{t('landcover.title')}</p>
            <h2>{t('landcover.analysis')}</h2>
          </div>
        </div>
        <div className="dashboard-section__body">
          {landcoverLoading && <Loader label={t('dashboard.retrievingLandCover')} />}
          {!landcoverLoading && !landcoverData && (
            <EmptyState
              illustration="data"
              title={t('landcover.noAnalysis')}
              message={t('landcover.noAnalysisMessage')}
            />
          )}
          {landcoverData && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
                <Card><Card.Body><p className="eyebrow">{t('landcover.totalArea')}</p><strong>{landcoverData.total_analyzed_area_km2} km²</strong></Card.Body></Card>
                <Card><Card.Body><p className="eyebrow">{t('landcover.dominant')}</p><strong>{landcoverData.dominant_class}</strong></Card.Body></Card>
                <Card><Card.Body><p className="eyebrow">{t('landcover.classes')}</p><strong>{landcoverData.num_classes}</strong></Card.Body></Card>
                <Card><Card.Body><p className="eyebrow">{t('landcover.resolution')}</p><strong>{landcoverData.resolution_m} m</strong></Card.Body></Card>
              </div>

              <Card style={{ marginBottom: '20px' }}>
                <Card.Body>
                  <p className="eyebrow">{t('landcover.landCoverDistribution')}</p>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                      <thead><tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--muted)' }}><th style={{ textAlign: 'left', padding: '8px' }}>{t('landcover.className')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('landcover.code')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('landcover.pixels')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('landcover.areaKm2')}</th><th style={{ textAlign: 'right', padding: '8px' }}>{t('landcover.percentage')}</th></tr></thead>
                      <tbody>
                        {landcoverData.classes.map((c, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                            <td style={{ padding: '8px' }}>{c.name}</td>
                            <td style={{ textAlign: 'right', padding: '8px' }}>{c.code}</td>
                            <td style={{ textAlign: 'right', padding: '8px' }}>{c.pixels}</td>
                            <td style={{ textAlign: 'right', padding: '8px' }}>{c.area_km2}</td>
                            <td style={{ textAlign: 'right', padding: '8px' }}>{c.percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: '0.72rem', marginTop: '8px' }}>{t('landcover.dataset')}: {landcoverData.dataset} · {t('landcover.source')}: {landcoverData.source} · {t('landcover.validPixels')}: {landcoverData.total_valid_pixels} · {t('landcover.noDataPixels')}: {landcoverData.no_data_pixels}</p>
                </Card.Body>
              </Card>
            </>
          )}
        </div>
      </section>

      {/* Habitability Assessment Section */}
      <section id="habitability-assessment" className="dashboard-section panel">
        <div className="dashboard-section__header">
          <div>
            <p className="eyebrow">{t('dashboard.habitability')}</p>
            <h2>{t('dashboard.environmentalScreening')}</h2>
          </div>
        </div>
        <div className="dashboard-section__body">
          <HabitabilityPanel
            habitability={habitability}
            loading={habitabilityLoading}
            error={habitabilityError}
            onRetry={onAnalyze}
            selectedLocation={selectedLocation}
          />
        </div>
      </section>
    </div>
  );
};

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export default Dashboard;
