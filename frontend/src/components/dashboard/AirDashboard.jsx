import React from 'react';
import { AlertTriangle, Wind, Thermometer, Droplets, Gauge, BarChart2, Info, AlertCircle, Leaf, Heart, Shield, TrendingUp, TrendingDown } from 'lucide-react';
import Card from '../common/Card.jsx';
import { formatValue } from '../../utils/formatters.js';
import { getTranslation } from '../../utils/i18n.js';

const CircularProgress = ({ value, max = 500, size = 100, strokeWidth = 8, color, bgColor = 'rgba(159,194,226,0.1)', children }) => {
  const percentage = max > 0 ? Math.min(Math.max(value, 0) / max, 1) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage);
  const center = size / 2;

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke={bgColor} strokeWidth={strokeWidth} />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
        />
      </svg>
      <div style={{ position: 'absolute' }}>{children}</div>
    </div>
  );
};

const BarIndicator = ({ value, max, color = '#7de3ff', bgColor = 'rgba(159,194,226,0.1)', height = 8, showValue = true, unit = '' }) => {
  const percentage = max > 0 ? Math.min(Math.max(value, 0) / max, 1) : 0;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <div style={{ height, background: bgColor, borderRadius: height / 2, overflow: 'hidden' }}>
        <div style={{ 
          width: `${percentage * 100}%`, 
          height: '100%', 
          background: color,
          borderRadius: height / 2,
          transition: 'width 0.8s ease-out'
        }} />
      </div>
      {showValue && (
        <span style={{ font: '0.875rem \'DM Mono\', monospace', color, textAlign: 'right', alignSelf: 'flex-end' }}>
          {value !== undefined && value !== null ? `${formatValue(value)}${unit ? ` ${unit}` : ''}` : '—'}
        </span>
      )}
    </div>
  );
};

const AQI_LEVELS = [
  { max: 50, label: { en: 'Good', hi: 'अच्छी' }, color: '#71e8a8', category: 'good' },
  { max: 100, label: { en: 'Moderate', hi: 'मध्यम' }, color: '#ffc864', category: 'moderate' },
  { max: 150, label: { en: 'Unhealthy for Sensitive Groups', hi: 'संवेदनशील समूहों के लिए अस्वास्थ्यकर' }, color: '#ff9d4d', category: 'unhealthy_sensitive' },
  { max: 200, label: { en: 'Unhealthy', hi: 'अस्वास्थ्यकर' }, color: '#ff6b6b', category: 'unhealthy' },
  { max: 300, label: { en: 'Very Unhealthy', hi: 'बहुत अस्वास्थ्यकर' }, color: '#c44dff', category: 'very_unhealthy' },
  { max: 500, label: { en: 'Hazardous', hi: 'खतरनाक' }, color: '#b80000', category: 'hazardous' },
];

const POLLUTANT_INFO = [
  { key: 'pm2_5', forecastKey: 'pm25Max', label: { en: 'PM2.5', hi: 'पीएम2.5' }, unit: 'µg/m³', max: 150, color: '#ff6b6b', icon: AlertTriangle, description: { en: 'Fine particulate matter', hi: 'बारीक कण पदार्थ' } },
  { key: 'pm10', forecastKey: 'pm10Max', label: { en: 'PM10', hi: 'पीएम10' }, unit: 'µg/m³', max: 250, color: '#ff9d4d', icon: AlertTriangle, description: { en: 'Coarse particulate matter', hi: 'मोटे कण पदार्थ' } },
  { key: 'carbon_monoxide', forecastKey: 'coMax', label: { en: 'CO', hi: 'सीओ' }, unit: 'µg/m³', max: 30000, color: '#ffc864', icon: Thermometer, description: { en: 'Carbon monoxide', hi: 'कार्बन मोनोऑक्साइड' } },
  { key: 'nitrogen_dioxide', forecastKey: 'no2Max', label: { en: 'NO₂', hi: 'एनओ₂' }, unit: 'µg/m³', max: 200, color: '#c44dff', icon: AlertCircle, description: { en: 'Nitrogen dioxide', hi: 'नाइट्रोजन डाइऑक्साइड' } },
  { key: 'sulphur_dioxide', forecastKey: 'so2Max', label: { en: 'SO₂', hi: 'एसओ₂' }, unit: 'µg/m³', max: 500, color: '#7de3ff', icon: AlertCircle, description: { en: 'Sulphur dioxide', hi: 'सल्फर डाइऑक्साइड' } },
  { key: 'ozone', forecastKey: 'o3Max', label: { en: 'O₃', hi: 'ओ₃' }, unit: 'µg/m³', max: 180, color: '#71e8a8', icon: Shield, description: { en: 'Ozone', hi: 'ओजोन' } },
];

const getAQILevel = (aqi) => {
  return AQI_LEVELS.find(l => aqi <= l.max) || AQI_LEVELS[AQI_LEVELS.length - 1];
};

const getWindDirection = (degrees) => {
  if (degrees === undefined || degrees === null) return '—';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(degrees / 22.5) % 16;
  return dirs[index];
};

const AIDashboard = ({ airQuality, weather, retrievedAt, currentLanguage = 'en', isHi = false, t = (k) => k }) => {
  if (!airQuality) {
    return (
      <Card className="air-dashboard">
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#587087' }}>
          <Info size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p style={{ fontSize: '1.1rem' }}>{t('air.noData')}</p>
          <p style={{ fontSize: '0.875rem', marginTop: '8px' }}>{t('air.runAnalysisFromEarth')}</p>
        </div>
      </Card>
    );
  }

  const { current, forecast, provider } = airQuality;
  const aqi = current?.aqi?.value;
  const aqiLevel = aqi !== undefined ? getAQILevel(aqi) : null;
  
  // Map API pollutant fields to expected keys
  const pollutants = {
    pm2_5: current?.pm25,
    pm10: current?.pm10,
    carbon_monoxide: current?.co,
    nitrogen_dioxide: current?.no2,
    sulphur_dioxide: current?.so2,
    ozone: current?.o3,
  };
  
  // Atmospheric data comes from weather API (shared state)
  const weatherCurrent = weather?.analysis?.current || {};
  const atmospheric = {
    temperature: weatherCurrent.temperature,
    humidity: weatherCurrent.relativeHumidity,
    pressure: weatherCurrent.pressure,
    wind: {
      speed: weatherCurrent.windSpeed,
      direction: weatherCurrent.windDirection,
    }
  };
  const wind = atmospheric.wind || {};
  const dataType = airQuality.dataType || 'modelled_forecast';

  return (
    <div className="air-dashboard">
      {/* AQI Hero Card */}
      <Card className="air-section-card air-aqi-hero" elevated>
        <Card.Header>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p className="eyebrow">{t('air.airQualityIndex')}</p>
              <h2 style={{ marginTop: '4px' }}>{t('air.currentAQI')}</h2>
            </div>
            <span className="data-type-badge" style={{ 
              background: 'rgba(159,194,226,0.15)', 
              color: '#9fc2e2', 
              padding: '4px 10px', 
              borderRadius: '12px', 
              fontSize: '0.65rem', 
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {t(`air.dataType.${dataType}`)}
            </span>
          </div>
        </Card.Header>
        <Card.Body>
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '32px', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
              <CircularProgress
                value={aqi ?? 0}
                max={500}
                size={140}
                strokeWidth={10}
                color={aqiLevel?.color || '#7de3ff'}
                bgColor="rgba(159,194,226,0.1)"
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ font: '3rem \'DM Mono\', monospace', color: aqiLevel?.color || '#7de3ff', fontWeight: 700 }}>
                    {aqi !== undefined ? aqi : '—'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#587087', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>
                    {aqiLevel ? t(`air.aqi.${aqiLevel.category}`) : '—'}
                  </div>
                </div>
              </CircularProgress>
              
              {provider && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#587087', fontSize: '0.7rem' }}>
                  <Info size={12} />
                  <span>{t('air.dataSource')}: {provider.name} ({provider.model})</span>
                </div>
              )}
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ 
                padding: '16px 20px', 
                background: aqiLevel ? `${aqiLevel.color}15` : 'rgba(159,194,226,0.05)', 
                borderRadius: '12px',
                borderLeft: aqiLevel ? `4px solid ${aqiLevel.color}` : 'none'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ 
                    width: '12px', 
                    height: '12px', 
                    borderRadius: '50%', 
                    background: aqiLevel?.color || '#7de3ff' 
                  }} />
                  <strong style={{ color: aqiLevel?.color || '#7de3ff', fontSize: '1rem' }}>
                    {aqiLevel ? t(`air.aqi.${aqiLevel.category}`) : '—'}
                  </strong>
                </div>
                <p style={{ color: '#9fc2e2', fontSize: '0.875rem', lineHeight: 1.5 }}>
                  {aqiLevel ? t(`air.aqiDescription.${aqiLevel.category}`) : t('air.noData')}
                </p>
              </div>
              
              {retrievedAt && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#587087', fontSize: '0.75rem' }}>
                  <span style={{ opacity: 0.7 }}>{t('air.lastUpdated')}</span>
                  <span style={{ font: '0.75rem \'DM Mono\', monospace' }}>
                    {new Date(retrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', {
                      hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </Card.Body>
      </Card>

      {/* Pollutants Grid */}
      <Card className="air-section-card" elevated>
        <Card.Header>
          <p className="eyebrow">{t('air.pollutants')}</p>
          <h2>{t('air.currentPollutants')}</h2>
        </Card.Header>
        <Card.Body>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            {POLLUTANT_INFO.map(({ key, label, unit, max, color, icon: Icon, description }) => {
              const pollutantData = pollutants[key];
              const value = pollutantData?.value;
              const percentage = value !== undefined && value !== null ? Math.min(value / max, 1) : 0;
              
              return (
                <article key={key} style={{ 
                  padding: '20px', 
                  background: 'rgba(159,194,226,0.03)', 
                  border: '1px solid rgba(159,194,226,0.1)', 
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Icon size={18} color={color} />
                      <strong style={{ fontSize: '0.95rem' }}>{label.en}</strong>
                    </div>
                    <span style={{ font: '1rem \'DM Mono\', monospace', color: value !== undefined ? color : '#587087' }}>
                      {value !== undefined && value !== null ? `${formatValue(value)} ${unit}` : '—'}
                    </span>
                  </div>
                  
                  <BarIndicator 
                    value={value} 
                    max={max} 
                    color={color} 
                    bgColor="rgba(159,194,226,0.1)" 
                    height={6}
                    showValue={false}
                  />
                  
                  <p style={{ fontSize: '0.7rem', color: '#587087', lineHeight: 1.4 }}>
                    {description[isHi ? 'hi' : 'en']}
                  </p>
                </article>
              );
            })}
          </div>
        </Card.Body>
      </Card>

      {/* Atmospheric Conditions */}
      <Card className="air-section-card" elevated>
        <Card.Header>
          <p className="eyebrow">{t('air.atmosphericConditions')}</p>
          <h2>{t('air.currentConditions')}</h2>
        </Card.Header>
        <Card.Body>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
            <MetricCard 
              label={t('air.windSpeed')} 
              value={wind.speed !== undefined ? wind.speed : null} 
              unit="m/s" 
              tone="cyan" 
            />
            <MetricCard 
              label={t('air.windDirection')} 
              value={wind.direction !== undefined ? getWindDirection(wind.direction) : null} 
              tone="cyan" 
            />
            <MetricCard 
              label={t('air.temperature')} 
              value={atmospheric.temperature !== undefined ? atmospheric.temperature : null} 
              unit="°C" 
              tone="amber" 
            />
            <MetricCard 
              label={t('air.humidity')} 
              value={atmospheric.humidity !== undefined ? atmospheric.humidity : null} 
              unit="%" 
              tone="blue" 
            />
            <MetricCard 
              label={t('air.pressure')} 
              value={atmospheric.pressure !== undefined ? atmospheric.pressure : null} 
              unit="hPa" 
              tone="violet" 
            />
          </div>
        </Card.Body>
      </Card>

      {/* 7-Day Forecast Trends */}
      {forecast && forecast.daily && forecast.daily.length > 0 && (
        <Card className="air-section-card" elevated>
          <Card.Header>
            <p className="eyebrow">{t('air.forecast')}</p>
            <h2>{t('air.sevenDayTrend')}</h2>
          </Card.Header>
          <Card.Body>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              {POLLUTANT_INFO.slice(0, 3).map(({ forecastKey, label, unit, color, max }) => (
                <div key={forecastKey} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
                    <strong>{label.en}</strong>
                  </div>
                  <div style={{ height: 120, position: 'relative' }}>
                    <svg width="100%" height="100%" style={{ overflow: 'visible' }}>
                      {forecast.daily.map((day, i) => {
                        const dayValue = day[forecastKey];
                        if (dayValue === undefined || dayValue === null) return null;
                        
                        const x = (i / (forecast.daily.length - 1)) * 100;
                        const y = Math.max(0, Math.min(100, 100 - (dayValue / max * 100)));
                        
                        return (
                          <circle 
                            key={i} 
                            cx={`${x}%`} 
                            cy={`${y}%`} 
                            r="4" 
                            fill={color} 
                            style={{ transition: 'all 0.3s ease' }}
                          />
                        );
                      })}
                    </svg>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#587087' }}>
                    <span>{forecast.daily[0]?.date ? new Date(forecast.daily[0].date).toLocaleDateString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { weekday: 'short' }) : ''}</span>
                    <span>{forecast.daily[forecast.daily.length - 1]?.date ? new Date(forecast.daily[forecast.daily.length - 1].date).toLocaleDateString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { weekday: 'short' }) : ''}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Health Advisory Panel */}
      <Card className="air-section-card air-health-advisory" elevated variant="accent">
        <Card.Header>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: aqiLevel?.color || '#7de3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Heart size={18} color="#fff" />
            </div>
            <div>
              <p className="eyebrow" style={{ color: aqiLevel?.color || '#7de3ff' }}>{t('air.healthAdvisory')}</p>
              <h2>{t('air.recommendations')}</h2>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            <AdvisoryItem 
              icon={Leaf}
              title={t('air.outdoorActivity')}
              description={aqiLevel ? t(`air.advice.outdoorActivity.${aqiLevel.category}`) : t('air.noData')}
              color={aqiLevel?.color || '#7de3ff'}
            />
            <AdvisoryItem 
              icon={Shield}
              title={t('air.sensitiveGroups')}
              description={aqiLevel ? t(`air.advice.sensitiveGroups.${aqiLevel.category}`) : t('air.noData')}
              color={aqiLevel?.color || '#7de3ff'}
            />
            <AdvisoryItem 
              icon={Heart}
              title={t('air.generalPopulation')}
              description={aqiLevel ? t(`air.advice.generalPopulation.${aqiLevel.category}`) : t('air.noData')}
              color={aqiLevel?.color || '#7de3ff'}
            />
            <AdvisoryItem 
              icon={TrendingUp}
              title={t('air.ventilation')}
              description={t('air.advice.ventilation')}
              color="#7de3ff"
            />
          </div>
        </Card.Body>
      </Card>

      {/* Data Info Footer */}
      <Card className="air-data-info" bordered={false} padding={false}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '16px', fontSize: '0.75rem', color: '#587087' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Info size={14} />
            <span>{t('air.dataDisclaimer')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>•</span>
            <span>{t('air.modelledForecast')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>•</span>
            <span>{provider ? `${provider.name} • ${provider.model}` : t('air.openMeteo')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
            <span>{t('air.coverage')}: {t('air.globalIncludingIndia')}</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

const AdvisoryItem = ({ icon: Icon, title, description, color }) => (
  <div style={{ 
    padding: '16px', 
    background: `${color}10`, 
    border: `1px solid ${color}30`, 
    borderRadius: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
      <div style={{ 
        width: '32px', 
        height: '32px', 
        borderRadius: '8px', 
        background: `${color}20`, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center' 
      }}>
        <Icon size={16} color={color} />
      </div>
      <div>
        <strong style={{ fontSize: '0.875rem', color: '#e8eef6' }}>{title}</strong>
        <p style={{ fontSize: '0.8rem', color: '#9fc2e2', marginTop: '4px', lineHeight: 1.5 }}>{description}</p>
      </div>
    </div>
  </div>
);

const MetricCard = ({ label, value, unit, tone = 'cyan' }) => (
  <article className={`metric-card metric-card--${tone}`} style={{ padding: '16px' }}>
    <span className="metric-card__label" style={{ fontSize: '0.7rem' }}>{label}</span>
    <strong className="metric-card__value" style={{ fontSize: '1.5rem' }}>
      {typeof value === 'string' ? value : value !== null && value !== undefined ? formatValue(value) : '—'}
      {unit && typeof value === 'number' ? <small style={{ fontSize: '0.85rem' }}>{unit}</small> : null}
    </strong>
  </article>
);

export default AIDashboard;