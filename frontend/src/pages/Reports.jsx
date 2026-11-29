import React from 'react';
import { useAppStore } from '../app/store.jsx';
import { selectors } from '../app/store.jsx';
import ReportGenerator from '../components/ai/ReportGenerator.jsx';
import AIChat from '../components/ai/AIChat.jsx';
import Card from '../components/common/Card.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const Reports = () => {
  const { state } = useAppStore();

  const analysis = selectors.analysis(state);
  const habitability = selectors.habitability(state);
  const weather = selectors.weather(state);
  const airQuality = selectors.airQuality(state);
  const waterPrecipitation = selectors.waterPrecipitation(state);
  const waterSurfaceWater = selectors.waterSurfaceWater(state);
  const waterBodies = selectors.waterBodies(state);
  const fireRisk = selectors.fireRisk(state);
  const fireActive = selectors.fireActive(state);
  const fireWeather = selectors.fireWeather(state);
  const selectedRegion = selectors.selectedRegion(state);

  const hasEarthData = Boolean(weather || habitability);
  const hasAirData = Boolean(airQuality);
  const hasWaterData = Boolean(waterPrecipitation || waterSurfaceWater || waterBodies);
  const hasFireData = Boolean(fireRisk || fireActive || fireWeather);
  const hasSkyData = Boolean(weather);

  const hasAnyData = hasEarthData || hasAirData || hasWaterData || hasFireData || hasSkyData;

  const context = {
    region: selectedRegion,
    weather: weather
      ? {
          status: 'available',
          analysis: weather.analysis || weather,
          dataProvider: weather.dataProvider || 'Open-Meteo',
          retrievedAt: weather.retrievedAt || null,
        }
      : null,
    airQuality: airQuality
      ? {
          status: 'available',
          current: airQuality.current,
          forecast: airQuality.forecast,
          dataProvider: airQuality.dataProvider || 'Open-Meteo CAMS',
          retrievedAt: airQuality.retrievedAt || null,
          dataType: airQuality.dataType || 'modelled_forecast',
        }
      : null,
    waterPrecipitation: waterPrecipitation
      ? {
          status: 'available',
          data: {
            historical: waterPrecipitation.historical,
            forecast: waterPrecipitation.forecast,
            dataProvider: waterPrecipitation.dataProvider,
            retrievedAt: waterPrecipitation.retrievedAt,
          },
          retrievedAt: waterPrecipitation.retrievedAt,
        }
      : null,
    waterSurfaceWater: waterSurfaceWater
      ? {
          status: 'available',
          data: waterSurfaceWater,
          retrievedAt: waterSurfaceWater.retrievedAt,
        }
      : null,
    waterBodies: waterBodies
      ? {
          status: 'available',
          data: waterBodies,
          retrievedAt: waterBodies.retrievedAt,
        }
      : null,
    fireRisk: fireRisk
      ? {
          status: 'available',
          ...fireRisk,
        }
      : null,
    fireActive: fireActive
      ? {
          status: 'available',
          data: fireActive,
          retrievedAt: fireActive.retrievedAt,
        }
      : null,
    fireWeather: fireWeather
      ? {
          status: 'available',
          fire_weather: fireWeather,
          retrievedAt: fireWeather.retrievedAt,
        }
      : null,
  };

  return (
    <div className="app-shell">
      <main className="page-container">
        <section className="page-intro">
          <div>
            <p className="eyebrow">PANCHTATVA / REPORTS</p>
            <h1>Environmental Intelligence Reports</h1>
            <p className="intro-copy">
              Generate comprehensive environmental reports across all five elements: Earth, Air, Water, Fire, and Sky.
              Reports are available in professional PDF and editable DOCX formats.
            </p>
          </div>
        </section>

        {!selectedRegion && (
          <section className="panel" style={{ padding: '28px' }}>
            <EmptyState
              illustration="data"
              title="No Location Selected"
              message="Select a location in the EARTH module and run analysis first. Then return here to generate a comprehensive report."
            />
          </section>
        )}

        {!hasAnyData && selectedRegion && (
          <section className="panel" style={{ padding: '28px' }}>
            <EmptyState
              illustration="data"
              title="No Analysis Data Available"
              message="Run analysis for the selected location in the EARTH module to fetch environmental data across all elements. Then return here to generate a report."
            />
          </section>
        )}

        {hasAnyData && (
          <section className="reports-page" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <ReportGenerator context={context} />
            <AIChat context={{
              region: selectedRegion,
              weather: context.weather,
              soil: habitability?.availableIndicators?.soilQuality || null,
              vegetation: habitability?.availableIndicators?.vegetation || null,
              habitability: habitability || null,
            }} />
          </section>
        )}
      </main>
    </div>
  );
};

export default Reports;