import React from 'react';
import { Sun, Cloud, Droplets, CloudRain } from 'lucide-react';
import Card from '../common/Card.jsx';
import { formatValue } from '../../utils/formatters.js';
import { getTranslation } from '../../utils/i18n.js';

const CircularProgress = ({ value, max = 100, size = 80, strokeWidth = 6, color = '#7de3ff', bgColor = 'rgba(159,194,226,0.15)', children }) => {
  const percentage = max > 0 ? Math.min(Math.max(value, 0) / max, 1) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percentage);
  const center = size / 2;

  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={bgColor}
          strokeWidth={strokeWidth}
        />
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

const UVIndexIndicator = ({ value, max = 11 }) => {
  if (value === undefined || value === null) return null;
  
  const uvLevels = [
    { max: 2, label: { en: 'Low', hi: 'कम' }, color: '#71e8a8' },
    { max: 5, label: { en: 'Moderate', hi: 'मध्यम' }, color: '#ffc864' },
    { max: 7, label: { en: 'High', hi: 'उच्च' }, color: '#ff9d4d' },
    { max: 10, label: { en: 'Very High', hi: 'बहुत उच्च' }, color: '#ff6b6b' },
    { max: 11, label: { en: 'Extreme', hi: 'चरम' }, color: '#c44dff' },
  ];
  
  const level = uvLevels.find(l => value <= l.max) || uvLevels[uvLevels.length - 1];
  const percentage = Math.min(value / max, 1);
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
      <div style={{ width: '100%', height: 8, background: 'rgba(159,194,226,0.1)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ 
          width: `${percentage * 100}%`, 
          height: '100%', 
          background: `linear-gradient(90deg, #71e8a8, #ffc864, #ff9d4d, #ff6b6b, #c44dff)`,
          borderRadius: 4,
          transition: 'width 0.8s ease-out'
        }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ font: '1.5rem \'DM Mono\', monospace', color: level.color }}>{formatValue(value)}</span>
        <span style={{ fontSize: '0.7rem', color: level.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{level.label.en}</span>
      </div>
    </div>
  );
};

const BarIndicator = ({ value, max, color = '#7de3ff', bgColor = 'rgba(159,194,226,0.1)', height = 8 }) => {
  const percentage = max > 0 ? Math.min(Math.max(value, 0) / max, 1) : 0;
  
  return (
    <div style={{ width: '100%', height, background: bgColor, borderRadius: height / 2, overflow: 'hidden' }}>
      <div style={{ 
        width: `${percentage * 100}%`, 
        height: '100%', 
        background: color,
        borderRadius: height / 2,
        transition: 'width 0.8s ease-out'
      }} />
    </div>
  );
};

const WeatherIcon = ({ conditionCode, size = 64, isDay = true }) => {
  const icons = {
    0: <Sun size={size} strokeWidth={1.5} color="#ffd700" />,
    1: <Cloud size={size} strokeWidth={1.5} color="#fff" />,
    2: <Cloud size={size} strokeWidth={1.5} color="#ccc" />,
    3: <Cloud size={size} strokeWidth={1.5} color="#aaa" />,
    45: <Cloud size={size} strokeWidth={1.5} color="#999" />,
    48: <Cloud size={size} strokeWidth={1.5} color="#888" />,
    51: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    53: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    55: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    56: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    57: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    61: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    63: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    65: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    66: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    67: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    71: <CloudRain size={size} strokeWidth={1.5} color="#fff" />,
    73: <CloudRain size={size} strokeWidth={1.5} color="#fff" />,
    75: <CloudRain size={size} strokeWidth={1.5} color="#fff" />,
    77: <CloudRain size={size} strokeWidth={1.5} color="#fff" />,
    80: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    81: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    82: <CloudRain size={size} strokeWidth={1.5} color="#7de3ff" />,
    85: <CloudRain size={size} strokeWidth={1.5} color="#fff" />,
    86: <CloudRain size={size} strokeWidth={1.5} color="#fff" />,
    95: <Cloud size={size} strokeWidth={1.5} color="#ff9da9" />,
    96: <Cloud size={size} strokeWidth={1.5} color="#ff9da9" />,
    99: <Cloud size={size} strokeWidth={1.5} color="#ff9da9" />,
  };
  
  return icons[conditionCode] || <Sun size={size} strokeWidth={1.5} color="#ffd700" />;
};

const WeatherConditionLabel = ({ code, isHi }) => {
  const conditions = {
    0: { en: 'Clear sky', hi: 'साफ आसमान' },
    1: { en: 'Mainly clear', hi: 'मुख्यतः साफ' },
    2: { en: 'Partly cloudy', hi: 'आंशिक बादल' },
    3: { en: 'Overcast', hi: 'बादल छाए' },
    45: { en: 'Fog', hi: 'कोहरा' },
    48: { en: 'Depositing rime fog', hi: 'पाला कोहरा' },
    51: { en: 'Light drizzle', hi: 'हल्की बूंदाबांदी' },
    53: { en: 'Moderate drizzle', hi: 'मध्यम बूंदाबांदी' },
    55: { en: 'Dense drizzle', hi: 'घनी बूंदाबांदी' },
    56: { en: 'Light freezing drizzle', hi: 'हल्की जमी बूंदाबांदी' },
    57: { en: 'Dense freezing drizzle', hi: 'घनी जमी बूंदाबांदी' },
    61: { en: 'Slight rain', hi: 'हल्की बारिश' },
    63: { en: 'Moderate rain', hi: 'मध्यम बारिश' },
    65: { en: 'Heavy rain', hi: 'भारी बारिश' },
    66: { en: 'Light freezing rain', hi: 'हल्की जमी बारिश' },
    67: { en: 'Heavy freezing rain', hi: 'भारी जमी बारिश' },
    71: { en: 'Slight snow', hi: 'हल्की बर्फबारी' },
    73: { en: 'Moderate snow', hi: 'मध्यम बर्फबारी' },
    75: { en: 'Heavy snow', hi: 'भारी बर्फबारी' },
    77: { en: 'Snow grains', hi: 'बर्फ के कण' },
    80: { en: 'Slight rain showers', hi: 'हल्की बौछारें' },
    81: { en: 'Moderate rain showers', hi: 'मध्यम बौछारें' },
    82: { en: 'Violent rain showers', hi: 'तीव्र बौछारें' },
    85: { en: 'Slight snow showers', hi: 'हल्की बर्फ बौछारें' },
    86: { en: 'Heavy snow showers', hi: 'भारी बर्फ बौछारें' },
    95: { en: 'Thunderstorm', hi: 'गरज के साथ बारिश' },
    96: { en: 'Thunderstorm with hail', hi: 'ओलों के साथ गरज' },
    99: { en: 'Heavy thunderstorm', hi: 'भारी गरज' },
  };
  
  return conditions[code]?.[isHi ? 'hi' : 'en'] || conditions[0][isHi ? 'hi' : 'en'];
};

const TemperatureScale = ({ current, min, max, unit = '°C', color = '#7de3ff' }) => {
  if (current === undefined || current === null || min === undefined || min === null || max === undefined || max === null) {
    return null;
  }
  
  const span = max - min || 1;
  const position = ((current - min) / span) * 100;
  
  return (
    <div style={{ marginTop: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.7rem', color: 'var(--muted)', fontFamily: '\'DM Mono\', monospace' }}>
        <span>{formatValue(min)}{unit}</span>
        <span>{formatValue(max)}{unit}</span>
      </div>
      <div style={{ height: 6, background: 'rgba(159,194,226,0.1)', borderRadius: 3, overflow: 'hidden', position: 'relative' }}>
        <div style={{ 
          position: 'absolute', 
          left: '0', 
          right: '0', 
          top: 0, 
          bottom: 0,
          background: `linear-gradient(90deg, #71e8a8, #7de3ff, #ffd700, #ff9d4d)`
        }} />
        <div style={{ 
          position: 'absolute', 
          left: `${position}%`, 
          top: '-4px', 
          width: 14, 
          height: 14, 
          borderRadius: '50%', 
          background: color,
          border: '2px solid #07111e',
          transform: 'translateX(-50%)',
          boxShadow: `0 0 12px ${color}`,
          transition: 'left 0.8s ease-out'
        }} />
      </div>
    </div>
  );
};

const MetricCard = ({ 
  label, 
  value, 
  unit, 
  icon, 
  children, 
  gradient, 
  isLoading = false,
  isUnavailable = false,
  isHi = false
}) => (
  <Card className="weather-metric-card" padding={true}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          width: 36, 
          height: 36, 
          borderRadius: 10, 
          background: gradient || 'rgba(125,227,255,0.12)',
          marginBottom: '12px'
        }}>
          {icon}
        </div>
        <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: '0.7rem', fontFamily: '\'DM Mono\', monospace', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          {label}
        </p>
        {isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: 48, height: 28, borderRadius: 4, background: 'linear-gradient(90deg, rgba(159,194,226,0.1), rgba(159,194,226,0.05), rgba(159,194,226,0.1))', animation: 'shimmer 1.5s infinite' }} />
          </div>
        ) : isUnavailable ? (
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.85rem' }}>{isHi ? 'उपलब्ध नहीं' : 'N/A'}</p>
        ) : (
          <strong style={{ display: 'block', fontSize: '2.2rem', fontWeight: 700, lineHeight: 1.1, color: '#e9f2fb' }}>
            {typeof value === 'string' ? value : formatValue(value)}
            {unit && <small style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--muted)', marginLeft: '4px' }}>{unit}</small>}
          </strong>
        )}
      </div>
      <div style={{ flexShrink: 0 }}>
        {children}
      </div>
    </div>
  </Card>
);

const WeatherDashboard = ({ 
  weather, 
  currentLanguage = 'en',
  isHi = false,
  t = (k) => k 
}) => {
  const current = weather?.analysis?.current;
  const daily = weather?.analysis?.daily;
  const units = weather?.units || {};
  
  const precipitation = current?.precipitation;
  const cloudCover = current?.cloudCover;
  const uvIndex = daily?.uvIndexMax?.[0];
  const conditionCode = current?.weatherCode;
  
  const rainGradient = 'linear-gradient(135deg, rgba(125,227,255,0.2), rgba(188,165,255,0.2))';
  const cloudGradient = 'linear-gradient(135deg, rgba(159,194,226,0.2), rgba(130,150,170,0.2))';
  const uvGradient = 'linear-gradient(135deg, rgba(255,200,100,0.2), rgba(255,107,107,0.2))';
  
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
      {/* Current Conditions Card */}
      <Card className="weather-main-card" padding={true} style={{ gridColumn: '1 / -1', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.03, background: 'linear-gradient(135deg, #7de3ff, #9fc2e2)' }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ 
              width: '72px', 
              height: '72px', 
              borderRadius: '16px', 
              background: 'rgba(125,227,255,0.15)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <WeatherIcon conditionCode={conditionCode} size={48} />
            </div>
            <div>
              <p style={{ margin: '0 0 4px', fontSize: '1.1rem', color: 'rgba(233,242,251,0.85)', fontWeight: 500 }}>
                {WeatherConditionLabel({ code: conditionCode, isHi })}
              </p>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>
                {weather?.region?.name || (isHi ? 'चयनित स्थान' : 'Selected location')}
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <p style={{ margin: 0, fontSize: '0.65rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: '\'DM Mono\', monospace' }}>
              {t('dashboard.currentConditions') || (isHi ? 'वर्तमान स्थितियाँ' : 'Current Conditions')}
            </p>
            <p style={{ margin: '4px 0 0', font: '1.5rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
              {weather?.retrievedAt ? new Date(weather.retrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : '—'}
            </p>
          </div>
        </div>
      </Card>
      
      {/* Metric Cards Grid */}
      <div className="metric-grid dashboard-metric-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        <MetricCard
          label={t('dashboard.precipitation') || (isHi ? 'वर्षा' : 'Precipitation')}
          value={precipitation}
          unit="mm"
          icon={<CloudRain size={18} color="#7de3ff" />}
          gradient={rainGradient}
          isUnavailable={precipitation === undefined || precipitation === null}
          isHi={isHi}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
            <BarIndicator value={precipitation} max={50} color="#7de3ff" height={6} />
            <span style={{ font: '1rem \'DM Mono\', monospace', color: '#7de3ff' }}>
              {precipitation !== undefined && precipitation !== null ? `${formatValue(precipitation)} mm` : '—'}
            </span>
          </div>
        </MetricCard>
        
        <MetricCard
          label={t('dashboard.cloudCover') || (isHi ? 'बादल आवरण' : 'Cloud Cover')}
          value={cloudCover}
          unit="%"
          icon={<Cloud size={18} color="#9fc2e2" />}
          gradient={cloudGradient}
          isUnavailable={cloudCover === undefined || cloudCover === null}
          isHi={isHi}
        >
          <CircularProgress 
            value={cloudCover} 
            max={100} 
            size={64} 
            strokeWidth={5} 
            color="#9fc2e2" 
            bgColor="rgba(159,194,226,0.1)"
          >
            <span style={{ font: '1.1rem \'DM Mono\', monospace', color: '#9fc2e2' }}>
              {cloudCover !== undefined && cloudCover !== null ? `${formatValue(cloudCover)}%` : '—'}
            </span>
          </CircularProgress>
        </MetricCard>
        
        <MetricCard
          label={t('dashboard.uvIndex') || (isHi ? 'यूवी सूचकांक' : 'UV Index')}
          value={uvIndex}
          unit=""
          icon={<Sun size={18} color="#ffc864" />}
          gradient={uvGradient}
          isUnavailable={uvIndex === undefined || uvIndex === null}
          isHi={isHi}
        >
          <UVIndexIndicator value={uvIndex} max={11} />
        </MetricCard>
      </div>
    </div>
  );
};

const WeatherForecast = ({ daily, units, isHi, t, forecastDaysReceived, timezone }) => {
  if (!daily) return null;
  
  const maxDays = 14;
  const time = daily.time || [];
  const maxTemps = daily.maximumTemperature || [];
  const minTemps = daily.minimumTemperature || [];
  const precipitation = daily.precipitation || [];
  const weatherCodes = daily.weatherCode || [];
  const uvIndexMax = daily.uvIndexMax || [];
  const precipitationProbability = daily.precipitationProbability || [];
  
  const tempUnit = units.temperature || units.dailyMaximumTemperature || '°C';
  const precipUnit = units.precipitation || units.dailyPrecipitation || 'mm';
  
  const forecastData = [];
  for (let i = 0; i < Math.min(maxDays, time.length); i++) {
    const date = new Date(time[i]);
    forecastData.push({
      day: date.toLocaleDateString(isHi ? 'hi-IN' : 'en-US', { weekday: 'short' }),
      date: date.toLocaleDateString(isHi ? 'hi-IN' : 'en-US', { day: 'numeric', month: 'short' }),
      maxTemp: maxTemps[i],
      minTemp: minTemps[i],
      precipitation: precipitation[i],
      precipProb: precipitationProbability[i],
      weatherCode: weatherCodes[i],
      uvIndex: uvIndexMax[i],
    });
  }
  
  const actualDays = forecastData.length;
  const showLimitationNotice = actualDays < maxDays;
  
  return (
    <Card className="weather-forecast-card" padding={true}>
      <Card.Header>
        <div>
          <p className="eyebrow">{isHi ? '१४-दिन पूर्वानुमान' : '14-DAY FORECAST'}</p>
          <h3>{isHi ? 'मौसम पूर्वानुमान' : 'Weather Forecast'}</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="map-badge">{tempUnit} · {precipUnit}</span>
          {showLimitationNotice && (
            <span style={{ 
              fontSize: '0.65rem', 
              color: '#ffc864', 
              background: 'rgba(255,200,100,0.15)', 
              border: '1px solid rgba(255,200,100,0.3)',
              borderRadius: 12,
              padding: '2px 8px',
              fontFamily: '\'DM Mono\', monospace'
            }}>
              {actualDays} of {maxDays} days
            </span>
          )}
        </div>
      </Card.Header>
      <Card.Body style={{ padding: '16px 0 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${forecastData.length}, 1fr)`, gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}>
          {forecastData.map((day, i) => (
            <div key={i} style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '10px', 
              padding: '16px 8px', 
              background: 'rgba(12,27,44,0.6)', 
              border: '1px solid var(--line)', 
              borderRadius: 12,
              transition: 'transform 0.2s, box-shadow 0.2s, border-color 0.2s',
              minWidth: 120
            }}>
              <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: '#e9f2fb', textTransform: 'uppercase' }}>{day.day}</p>
              <p style={{ margin: 0, fontSize: '0.65rem', color: 'var(--muted)', fontFamily: '\'DM Mono\', monospace' }}>{day.date}</p>
              <WeatherIcon conditionCode={day.weatherCode} size={40} />
              <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(233,242,251,0.7)', textAlign: 'center', maxWidth: '100px' }}>
                {WeatherConditionLabel({ code: day.weatherCode, isHi })}
              </p>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span style={{ font: '1.25rem \'DM Mono\', monospace', color: '#ffd700' }}>
                  {day.maxTemp !== undefined && day.maxTemp !== null ? formatValue(day.maxTemp) : '—'}
                </span>
                <span style={{ font: '1.1rem \'DM Mono\', monospace', color: '#71e8a8' }}>
                  {day.minTemp !== undefined && day.minTemp !== null ? formatValue(day.minTemp) : '—'}
                </span>
                <small style={{ color: 'var(--muted)' }}>{tempUnit}</small>
              </div>
              {day.precipitation !== undefined && day.precipitation !== null && day.precipitation > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#7de3ff', fontSize: '0.65rem' }}>
                  <Droplets size={12} />
                  <span>{formatValue(day.precipitation)} {precipUnit}</span>
                  {day.precipProb !== undefined && day.precipProb !== null && (
                    <span style={{ color: 'var(--muted)' }}>{day.precipProb}%</span>
                  )}
                </div>
              )}
              {day.uvIndex !== undefined && day.uvIndex !== null && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.6rem', fontFamily: '\'DM Mono\', monospace' }}>
                  <Sun size={10} color="#ffc864" />
                  <span style={{ color: '#ffc864' }}>UV {formatValue(day.uvIndex)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
        {showLimitationNotice && (
          <div style={{ marginTop: '12px', padding: '10px 12px', background: 'rgba(255,200,100,0.1)', border: '1px solid rgba(255,200,100,0.2)', borderRadius: 8, fontSize: '0.7rem', color: '#ffc864' }}>
            <strong>{isHi ? 'सीमा: ' : 'Limitation: '}</strong>
            {isHi 
              ? `Open-Meteo से केवल ${actualDays} दिनों का पूर्वानुमान प्राप्त हुआ (१४ दिनों का अनुरोध किया गया था)।`
              : `Only ${actualDays} forecast days received from Open-Meteo (14 requested).`
            }
            {timezone && <span style={{ marginLeft: '8px', fontFamily: '\'DM Mono\', monospace' }}>Timezone: {timezone}</span>}
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export { WeatherDashboard, WeatherForecast, WeatherIcon, WeatherConditionLabel };
export default WeatherDashboard;