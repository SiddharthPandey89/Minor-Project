import React from 'react';
import { Droplets, CloudRain, Sun, AlertTriangle, Info, TrendingUp, Calendar, Clock, Wind, Thermometer, Droplet, MapPin, Waves, Layers, Search, ChevronDown } from 'lucide-react';
import Card from '../common/Card.jsx';
import { formatValue } from '../../utils/formatters.js';
import { getTranslation } from '../../utils/i18n.js';

const CircularProgress = ({ value, max = 100, size = 100, strokeWidth = 8, color, bgColor = 'rgba(159,194,226,0.1)', children }) => {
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

const MetricCard = ({ label, value, unit, icon, gradient, color = '#7de3ff', isLoading = false, isUnavailable = false, isHi = false, children }) => (
  <Card className="water-metric-card" padding={true}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          width: 36, 
          height: 36, 
          borderRadius: 10, 
          background: gradient || 'rgba(52,152,219,0.12)',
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

const RainfallInsight = ({ historical, forecast, isHi, t }) => {
  if (!historical?.daily?.length && !forecast?.daily?.length) return null;

  const historicalData = historical?.daily || [];
  const forecastData = forecast?.daily || [];
  
  const histRainyDays = historicalData.filter(d => (d.precipitation || 0) > 0.1).length;
  const histTotal = historicalData.reduce((sum, d) => sum + (d.precipitation || 0), 0);
  const histMaxDay = historicalData.reduce((max, d) => (d.precipitation || 0) > (max.precipitation || 0) ? d : max, { precipitation: 0 });
  
  const fcRainyDays = forecastData.filter(d => (d.precipitation || 0) > 0.1).length;
  const fcTotal = forecastData.reduce((sum, d) => sum + (d.precipitation || 0), 0);
  const fcMaxDay = forecastData.reduce((max, d) => (d.precipitation || 0) > (max.precipitation || 0) ? d : max, { precipitation: 0 });

  const insights = [];

  if (historicalData.length > 0) {
    if (histRainyDays === 0) {
      insights.push({
        icon: Sun,
        color: '#ffd700',
        title: t('water.insights.noRain.title'),
        description: t('water.insights.noRain.desc'),
      });
    } else if (histRainyDays <= 3) {
      insights.push({
        icon: Droplet,
        color: '#3498db',
        title: t('water.insights.littleRain.title'),
        description: t('water.insights.littleRain.desc', { days: histRainyDays, total: histTotal.toFixed(1) }),
      });
    } else if (histRainyDays >= 15) {
      insights.push({
        icon: CloudRain,
        color: '#3498db',
        title: t('water.insights.frequentRain.title'),
        description: t('water.insights.frequentRain.desc', { days: histRainyDays }),
      });
    } else {
      insights.push({
        icon: Droplet,
        color: '#3498db',
        title: t('water.insights.moderateRain.title'),
        description: t('water.insights.moderateRain.desc', { days: histRainyDays, total: histTotal.toFixed(1) }),
      });
    }

    if (histMaxDay.precipitation > 10) {
      insights.push({
        icon: AlertTriangle,
        color: '#ff9d4d',
        title: t('water.insights.heavyDay.title'),
        description: t('water.insights.heavyDay.desc', { date: histMaxDay.date, amount: histMaxDay.precipitation.toFixed(1) }),
      });
    }
  }

  if (forecastData.length > 0) {
    if (fcRainyDays === 0) {
      insights.push({
        icon: Sun,
        color: '#ffd700',
        title: t('water.insights.noRainForecast.title'),
        description: t('water.insights.noRainForecast.desc'),
      });
    } else if (fcRainyDays <= 2) {
      insights.push({
        icon: CloudRain,
        color: '#1abc9c',
        title: t('water.insights.lightForecast.title'),
        description: t('water.insights.lightForecast.desc', { days: fcRainyDays }),
      });
    } else {
      insights.push({
        icon: CloudRain,
        color: '#1abc9c',
        title: t('water.insights.significantForecast.title'),
        description: t('water.insights.significantForecast.desc', { days: fcRainyDays, total: fcTotal.toFixed(1) }),
      });
    }

    if (fcMaxDay.precipitation > 10) {
      insights.push({
        icon: AlertTriangle,
        color: '#ff6b6b',
        title: t('water.insights.heavyForecastDay.title'),
        description: t('water.insights.heavyForecastDay.desc', { date: fcMaxDay.date, amount: fcMaxDay.precipitation.toFixed(1) }),
      });
    }
  }

  if (insights.length === 0) return null;

  return (
    <Card className="water-section-card water-insights" elevated>
      <Card.Header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(52,152,219,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Info size={18} color="#3498db" />
          </div>
          <div>
            <p className="eyebrow" style={{ color: '#3498db' }}>{t('water.insights.title')}</p>
            <h2>{t('water.insights.subtitle')}</h2>
          </div>
        </div>
      </Card.Header>
      <Card.Body>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {insights.map((insight, i) => (
            <div key={i} style={{ 
              padding: '16px', 
              background: `${insight.color}10`, 
              border: `1px solid ${insight.color}30`, 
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
                  background: `${insight.color}20`, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  <insight.icon size={16} color={insight.color} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.875rem', color: '#e8eef6' }}>{insight.title}</strong>
                  <p style={{ fontSize: '0.8rem', color: '#9fc2e2', marginTop: '4px', lineHeight: 1.5 }}>{insight.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
  );
};

const PrecipitationChart = ({ data, language = 'en', title, subtitle, accentColor = '#3498db', type = 'historical', t }) => {
  if (!data?.daily?.length) return null;

  const validEntries = data.daily.filter(d => d.precipitation !== null && d.precipitation !== undefined);
  if (validEntries.length === 0) return null;

  const values = validEntries.map(d => d.precipitation);
  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);

  const width = 700;
  const height = 280;
  const padX = 70;
  const padY = 40;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const xFor = (i) => padX + (innerW * (validEntries.length === 1 ? 0.5 : i / (validEntries.length - 1)));
  const barWidth = Math.max(8, (innerW / validEntries.length) * 0.65);
  const yFor = (v) => padY + innerH - ((v - (minVal > 0 ? 0 : minVal)) / (maxVal - (minVal > 0 ? 0 : minVal) || 1)) * innerH;
  const baseY = padY + innerH;

  const totalPrecip = values.reduce((sum, v) => sum + v, 0);
  const avgPrecip = totalPrecip / values.length;
  const rainyDays = values.filter(v => v > 0.1).length;
  const maxDay = validEntries.reduce((max, d) => d.precipitation > max.precipitation ? d : max, validEntries[0]);

  const yGridLines = 5;
  const isHistorical = type === 'historical';

  return (
    <Card className="chart-card" padding={false}>
      <Card.Header>
        <div>
          <p className="eyebrow">{t('water.visualization')}</p>
          <h3>{title}</h3>
        </div>
        <span className="map-badge" style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}dd)` }}>
          mm
        </span>
      </Card.Header>
      <Card.Body>
        <div className="precipitation-stats" style={{ display: 'flex', gap: '24px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <div className="stat-item">
            <span className="stat-value" style={{ color: accentColor }}>{formatValue(totalPrecip, 1)}</span>
            <span className="stat-label">{t('water.totalPrecipitation')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: accentColor }}>{formatValue(avgPrecip, 1)}</span>
            <span className="stat-label">{t('water.avgDaily')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: accentColor }}>{rainyDays}</span>
            <span className="stat-label">{t('water.rainyDays')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: accentColor }}>{formatValue(maxDay.precipitation, 1)}</span>
            <span className="stat-label">{t('water.maxDay')}</span>
          </div>
        </div>

        <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
          <defs>
            <linearGradient id={`precip-gradient-${accentColor.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.9" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={`precip-gradient-zero-${accentColor.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.2" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.05" />
            </linearGradient>
          </defs>

          <g className="grid-lines" stroke="rgba(159,194,226,0.08)" strokeWidth="1">
            {[...Array(yGridLines)].map((_, i) => {
              const y = padY + (innerH / (yGridLines - 1)) * i;
              return <line key={i} x1={padX} y1={y} x2={width - padX} y2={y} />;
            })}
            {[...Array(Math.min(validEntries.length, 12))].map((_, i) => {
              const idx = Math.floor(i * (validEntries.length - 1) / (Math.min(validEntries.length, 12) - 1));
              const x = xFor(idx);
              return <line key={i} x1={x} y1={padY} x2={x} y2={height - padY} />;
            })}
          </g>

          <line
            x1={padX} y1={padY}
            x2={padX} y2={height - padY}
            stroke="rgba(159,194,226,0.15)"
            strokeWidth="1"
          />
          <line
            x1={padX} y1={height - padY}
            x2={width - padX} y2={height - padY}
            stroke="rgba(159,194,226,0.15)"
            strokeWidth="1"
          />

          <g className="y-axis-labels" style={{ font: '10px \'DM Mono\', monospace', fill: '#6a7d8d' }}>
            {[...Array(yGridLines)].map((_, i) => {
              const val = maxVal * (1 - i / (yGridLines - 1));
              const y = padY + (innerH / (yGridLines - 1)) * i + 4;
              return <text key={i} x={padX - 12} y={y} textAnchor="end" dominantBaseline="middle">{formatValue(val, 1)}</text>;
            })}
          </g>

          {validEntries.map((entry, i) => {
            const x = xFor(i);
            const y = yFor(entry.precipitation);
            const h = baseY - y;
            const isRainy = entry.precipitation > 0.1;
            const isMissing = entry.precipitation === null || entry.precipitation === undefined;

            return (
              <g key={entry.date} transform={`translate(${x - barWidth / 2}, 0)`}>
                <rect
                  x={0}
                  y={y}
                  width={barWidth}
                  height={isMissing ? 0 : Math.max(1, h)}
                  fill={isRainy ? `url(#precip-gradient-${accentColor.replace('#', '')})` : `url(#precip-gradient-zero-${accentColor.replace('#', '')})`}
                  rx={3}
                  ry={3}
                  opacity={isRainy ? 1 : 0.3}
                  style={{ transition: 'opacity 0.2s, height 0.8s ease-out' }}
                />
                {!isMissing && isRainy && h > 18 && (
                  <text
                    x={barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fill="#e9f2fb"
                    fontSize="10"
                    fontFamily="'DM Mono', monospace"
                    fontWeight="600"
                  >
                    {formatValue(entry.precipitation, 1)}
                  </text>
                )}
                {!isMissing && !isRainy && h > 20 && (
                  <text
                    x={barWidth / 2}
                    y={baseY - 4}
                    textAnchor="middle"
                    fill="rgba(233,242,251,0.5)"
                    fontSize="9"
                    fontFamily="'DM Mono', monospace"
                  >
                    0.0
                  </text>
                )}
                <text
                  x={barWidth / 2}
                  y={height - 8}
                  textAnchor="middle"
                  fill="#6a7d8d"
                  fontSize="9"
                  fontFamily="'DM Mono', monospace"
                  transform={`rotate(-45 ${barWidth / 2} ${height - 8})`}
                >
                  {entry.date.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>

        <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#9fc2e2', lineHeight: 1.6 }}>
            <strong style={{ color: '#e9f2fb' }}>{isHistorical ? t('water.historicalNote') : t('water.forecastNote')}</strong>
            {' '}
            {isHistorical 
              ? t('water.historicalNoteDesc', { days: validEntries.length, rainyDays, total: totalPrecip.toFixed(1) })
              : t('water.forecastNoteDesc', { days: validEntries.length, rainyDays, total: totalPrecip.toFixed(1) })
            }
          </p>
        </div>
      </Card.Body>
    </Card>
  );
};

const WaterDashboard = ({ 
  waterPrecipitation, 
  waterPrecipitationLoading, 
  waterPrecipitationError, 
  waterPrecipitationRetrievedAt,
  waterSurfaceWater,
  waterSurfaceWaterLoading,
  waterSurfaceWaterError,
  waterSurfaceWaterRetrievedAt,
  waterBodies,
  waterBodiesLoading,
  waterBodiesError,
  waterBodiesRetrievedAt,
  selectedRegion,
  currentLanguage = 'en',
  isHi = false,
  t = (k) => k 
}) => {
  const showLoadingState = waterPrecipitationLoading && !waterPrecipitation;
  const showErrorState = waterPrecipitationError && !waterPrecipitation;
  const showEmptyState = !waterPrecipitation && !waterPrecipitationLoading && !waterPrecipitationError;

  if (showLoadingState) {
    return (
      <Card className="water-dashboard-loading" elevated>
        <div style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px', animation: 'pulse 1.5s ease-in-out infinite' }}>💧</div>
          <h3 style={{ marginBottom: '12px' }}>{t('water.fetchingData')}</h3>
          <p style={{ color: 'var(--muted)' }}>
            {t('water.loadingMessage')}
          </p>
        </div>
      </Card>
    );
  }

  if (showErrorState) {
    return (
      <Card className="water-dashboard-error" elevated variant="danger">
        <Card.Body style={{ 
          padding: '24px', 
          color: '#ff9da9', 
          border: '1px solid rgba(255,157,169,0.3)', 
          borderRadius: '8px', 
          background: 'rgba(255,157,169,0.1)' 
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <AlertTriangle size={24} color="#ff9da9" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ fontSize: '1.1rem' }}>{t('water.errorTitle')}</strong>
              <p style={{ margin: '8px 0 0' }}>{waterPrecipitationError}</p>
            </div>
          </div>
        </Card.Body>
      </Card>
    );
  }

  if (showEmptyState) {
    return (
      <Card className="water-dashboard-empty" elevated>
        <div style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📊</div>
          <h3 style={{ marginBottom: '12px' }}>{t('water.notStarted')}</h3>
          <p style={{ color: 'var(--muted)', maxWidth: '400px', margin: '0 auto 24px' }}>
            {t('water.runAnalysisFromEarth')}
          </p>
        </div>
      </Card>
    );
  }

  const { historical, forecast, dataProvider, coordinates } = waterPrecipitation;
  const histData = historical?.daily || [];
  const fcData = forecast?.daily || [];

  const histTotal = histData.reduce((sum, d) => sum + (d.precipitation || 0), 0);
  const histAvg = histData.length ? histTotal / histData.length : 0;
  const histRainyDays = histData.filter(d => (d.precipitation || 0) > 0.1).length;
  const histMaxDay = histData.reduce((max, d) => (d.precipitation || 0) > (max.precipitation || 0) ? d : max, { precipitation: 0, date: '' });

  const fcTotal = fcData.reduce((sum, d) => sum + (d.precipitation || 0), 0);
  const fcAvg = fcData.length ? fcTotal / fcData.length : 0;
  const fcRainyDays = fcData.filter(d => (d.precipitation || 0) > 0.1).length;
  const fcMaxDay = fcData.reduce((max, d) => (d.precipitation || 0) > (max.precipitation || 0) ? d : max, { precipitation: 0, date: '' });

  const formatDateShort = (iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    return date.toLocaleDateString(isHi ? 'hi-IN' : 'en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="water-dashboard">
      {/* Location Context Header */}
      {selectedRegion && (
        <Card className="water-location-context" elevated style={{ marginBottom: '24px' }}>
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
                background: 'linear-gradient(135deg, #3498db, #1abc9c)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <Droplets size={20} color="#fff" />
              </div>
              <div>
                <p className="eyebrow" style={{ margin: 0 }}>{t('water.selectedLocation')}</p>
                <h2 style={{ margin: '4px 0 0' }}>{selectedRegion.name}</h2>
                <p style={{ margin: '4px 0 0', color: '#587087', fontSize: '0.875rem' }}>
                  {selectedRegion.latitude.toFixed(4)}°, {selectedRegion.longitude.toFixed(4)}°
                  {selectedRegion.context && ` · ${selectedRegion.context}`}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {waterPrecipitationRetrievedAt && (
                <span style={{ 
                  font: '0.75rem \'DM Mono\', monospace', 
                  color: '#9fc2e2',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#71e8a8' }} />
                  {t('water.updated')}
                  <span style={{ font: '0.75rem \'DM Mono\', monospace' }}>
                    {new Date(waterPrecipitationRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', {
                      hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'
                    })}
                  </span>
                </span>
              )}
              {coordinates && (
                <span style={{ 
                  font: '0.7rem \'DM Mono\', monospace', 
                  color: '#587087',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span style={{ opacity: 0.6 }}>{t('water.coordinates')}</span>
                  <span>{coordinates.latitude?.toFixed(4)}°, {coordinates.longitude?.toFixed(4)}°</span>
                </span>
              )}
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Loading indicators for new features */}
      {(waterSurfaceWaterLoading || waterBodiesLoading) && (
        <Card className="water-section-card" elevated style={{ marginBottom: '24px' }}>
          <Card.Body style={{ padding: '24px', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '24px', flexWrap: 'wrap' }}>
              {waterSurfaceWaterLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#7de3ff' }}>
                  <div style={{ width: '16px', height: '16px', border: '2px solid #7de3ff', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  <span style={{ font: '0.875rem \'DM Mono\', monospace' }}>{t('water.surfaceWater.loading')}</span>
                </div>
              )}
              {waterBodiesLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#1abc9c' }}>
                  <div style={{ width: '16px', height: '16px', border: '2px solid #1abc9c', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  <span style={{ font: '0.875rem \'DM Mono\', monospace' }}>{t('water.waterBodies.loading')}</span>
                </div>
              )}
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Surface Water Coverage Section */}
      {waterSurfaceWater && (
        <Card className="water-section-card water-surface-water-hero" elevated style={{ marginBottom: '24px' }}>
          <Card.Header>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg, #1abc9c, #16a085)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Waves size={22} color="#fff" />
                </div>
                <div>
                  <p className="eyebrow" style={{ color: '#1abc9c', margin: 0 }}>{t('water.surfaceWater.title')}</p>
                  <h2 style={{ margin: '4px 0 0' }}>{t('water.surfaceWater.subtitle')}</h2>
                </div>
              </div>
              <div style={{ textAlign: 'right', color: '#587087', fontSize: '0.75rem' }}>
                {waterSurfaceWaterRetrievedAt && (
                  <p style={{ margin: 0 }}>{t('water.updated')}: {new Date(waterSurfaceWaterRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}</p>
                )}
              </div>
            </div>
          </Card.Header>
          <Card.Body style={{ padding: '20px' }}>
            {/* Unavailable State - Early Return */}
            {!waterSurfaceWater.surface_water && (
              <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--muted)' }}>
                <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🌊</div>
                <h3 style={{ marginBottom: '8px' }}>{t('water.surfaceWater.noData')}</h3>
                <p style={{ maxWidth: '400px', margin: '0 auto 24px', color: '#9fc2e2' }}>
                  {waterSurfaceWater.unavailable_reason || t('water.surfaceWater.noDataDesc')}
                </p>
                <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <CircularProgress
                    value={0}
                    max={100}
                    size={120}
                    strokeWidth={8}
                    color="#587087"
                    bgColor="rgba(88,112,135,0.1)"
                  >
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ font: 'clamp(2.5rem, 5vw, 3rem) \'DM Mono\', monospace', fontWeight: 700, color: '#587087' }}>
                        {t('common.na') || 'N/A'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#587087', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>
                        {t('water.surfaceWater.unavailableLabel') || 'Satellite imagery unavailable'}
                      </div>
                    </div>
                  </CircularProgress>
                </div>
              </div>
            )}

            {/* Available State */}
            {waterSurfaceWater.surface_water && (
              <div>
                {/* Hero Gauge */}
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '32px', alignItems: 'center', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid rgba(159,194,226,0.1)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', minWidth: 160 }}>
                    <CircularProgress
                      value={Math.min(Math.max(waterSurfaceWater.surface_water.water_coverage_percentage, 0), 100)}
                      max={100}
                      size={150}
                      strokeWidth={10}
                      color="#1abc9c"
                      bgColor="rgba(26,188,156,0.1)"
                    >
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ font: 'clamp(3rem, 6vw, 4rem) \'DM Mono\', monospace', fontWeight: 700, color: '#1abc9c', lineHeight: 1 }}>
                          {waterSurfaceWater.surface_water.water_coverage_percentage.toFixed(1)}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#587087', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>
                          {t('water.surfaceWater.outOf100') || 'Out of 100%'}
                        </div>
                      </div>
                    </CircularProgress>
                    <p style={{ fontSize: '0.7rem', color: '#9fc2e2', textAlign: 'center', maxWidth: '180px', lineHeight: 1.5 }}>
                      {t('water.surfaceWater.gaugeDesc') || 'Satellite-observed surface water coverage. Not water quality, groundwater, or real-time presence.'}
                    </p>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Short Description */}
                    <div style={{ padding: '16px', background: 'rgba(26,188,156,0.1)', border: '1px solid rgba(26,188,156,0.2)', borderRadius: '10px' }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', color: '#e8eef6', lineHeight: 1.6 }}>
                        {t('water.surfaceWater.shortDesc')}
                      </p>
                    </div>
                    
                    {/* Compact Metadata Row */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                      <div style={{ padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.dataSource')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
                          {waterSurfaceWater.dataProvider || waterSurfaceWater.dataset || '—'}
                        </p>
                      </div>
                      <div style={{ padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.acquisitionDate')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
                          {waterSurfaceWater.observation_dates && waterSurfaceWater.observation_dates.length > 0
                            ? new Date(waterSurfaceWater.observation_dates[0]).toLocaleDateString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' })
                            : '—'}
                        </p>
                      </div>
                      <div style={{ padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.resolution')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
                          {waterSurfaceWater.resolution_m ? `${waterSurfaceWater.resolution_m}m` : '—'}
                        </p>
                      </div>
                      <div style={{ padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.validCoverage')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#71e8a8' }}>
                          {waterSurfaceWater.quality?.valid_pixel_percentage !== undefined
                            ? `${waterSurfaceWater.quality.valid_pixel_percentage.toFixed(1)}%`
                            : waterSurfaceWater.coverage !== undefined
                              ? `${(waterSurfaceWater.coverage * 100).toFixed(1)}%`
                              : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Expandable Methodology Section */}
                <details style={{ marginTop: '8px' }}>
                  <summary style={{ 
                    cursor: 'pointer', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    color: '#9fc2e2', 
                    fontSize: '0.75rem', 
                    fontWeight: 500,
                    padding: '8px 12px',
                    background: 'rgba(12,27,44,0.4)',
                    border: '1px solid rgba(159,194,226,0.1)',
                    borderRadius: '8px',
                    userSelect: 'none'
                  }}>
                    <ChevronDown size={14} color="#9fc2e2" style={{ transition: 'transform 0.2s' }} />
                    <span>{t('water.surfaceWater.methodology')}</span>
                  </summary>
                  <div style={{ marginTop: '12px', padding: '16px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
                    <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: '#9fc2e2', fontWeight: 500 }}>{t('water.surfaceWater.methodologyTitle') || 'Technical Details'}</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.indexFormula')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>MNDWI = (Green − SWIR1) / (Green + SWIR1)</p>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.threshold')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
                          {'MNDWI > ' + (waterSurfaceWater.surface_water?.mndwi_threshold ?? 0)}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.cloudMasking')}</p>
                        <p style={{ margin: 0, font: '0.8rem', color: '#e8eef6' }}>
                          {waterSurfaceWater.resolution_m === 10 ? 'Sentinel-2: SCL (Scene Classification Layer)' : 'Landsat 8/9: QA_PIXEL bitmask'}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.compositeMethod')}</p>
                        <p style={{ margin: 0, font: '0.8rem', color: '#e8eef6' }}>
                          {waterSurfaceWater.composite_method || 'Best scene water detection'}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.scenesUsed')}</p>
                        <p style={{ margin: '0', font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
                          {waterSurfaceWater.scene_count} {t('water.surfaceWater.scenes')}
                        </p>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: '0.65rem', color: '#9fc2e2', textTransform: 'uppercase' }}>{t('water.surfaceWater.meanMNDWI')}</p>
                        <p style={{ margin: 0, font: '0.85rem \'DM Mono\', monospace', color: '#e9f2fb' }}>
                          {waterSurfaceWater.surface_water.mean_mndwi !== null ? waterSurfaceWater.surface_water.mean_mndwi.toFixed(4) : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                </details>
                
                {/* Additional Metrics Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(159,194,226,0.1)' }}>
                  <MetricCard
                    label={t('water.surfaceWater.totalArea')}
                    value={waterSurfaceWater.surface_water.total_analyzed_area_km2}
                    unit="km²"
                    icon={<Layers size={18} color="#1abc9c" />}
                    gradient="linear-gradient(135deg, rgba(26,188,156,0.2), rgba(52,152,219,0.2))"
                    color="#1abc9c"
                    isHi={isHi}
                  >
                    <BarIndicator value={waterSurfaceWater.surface_water.total_analyzed_area_km2} max={Math.max(waterSurfaceWater.surface_water.total_analyzed_area_km2 * 1.2, 10)} color="#1abc9c" height={6} />
                  </MetricCard>
                  <MetricCard
                    label={t('water.surfaceWater.waterArea')}
                    value={waterSurfaceWater.surface_water.detected_water_area_km2}
                    unit="km²"
                    icon={<Waves size={18} color="#1abc9c" />}
                    gradient="linear-gradient(135deg, rgba(26,188,156,0.2), rgba(52,152,219,0.2))"
                    color="#1abc9c"
                    isHi={isHi}
                  >
                    <BarIndicator value={waterSurfaceWater.surface_water.detected_water_area_km2} max={Math.max(waterSurfaceWater.surface_water.total_analyzed_area_km2, 0.01)} color="#1abc9c" height={6} />
                  </MetricCard>
                  <MetricCard
                    label={t('water.surfaceWater.waterPixels')}
                    value={waterSurfaceWater.surface_water.water_pixels.toLocaleString()}
                    unit={t('water.surfaceWater.pixels')}
                    icon={<Droplet size={18} color="#1abc9c" />}
                    gradient="linear-gradient(135deg, rgba(26,188,156,0.2), rgba(52,152,219,0.2))"
                    color="#1abc9c"
                    isHi={isHi}
                  >
                    <BarIndicator value={waterSurfaceWater.surface_water.water_pixels} max={Math.max(waterSurfaceWater.surface_water.valid_pixels, 1)} color="#1abc9c" height={6} />
                  </MetricCard>
                  <MetricCard
                    label={t('water.surfaceWater.validPixels')}
                    value={waterSurfaceWater.surface_water.valid_pixels.toLocaleString()}
                    unit={t('water.surfaceWater.pixels')}
                    icon={<Layers size={18} color="#587087" />}
                    gradient="linear-gradient(135deg, rgba(88,112,135,0.2), rgba(159,194,226,0.2))"
                    color="#587087"
                    isHi={isHi}
                  >
                    <BarIndicator value={waterSurfaceWater.surface_water.valid_pixels} max={Math.max(waterSurfaceWater.surface_water.total_pixels, 1)} color="#587087" height={6} />
                  </MetricCard>
                </div>
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Nearby Water Bodies Section */}
      {waterBodies && (
        <Card className="water-section-card" elevated style={{ marginBottom: '24px' }}>
          <Card.Header>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(52,152,219,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={18} color="#3498db" />
                </div>
                <div>
                  <p className="eyebrow" style={{ color: '#3498db' }}>{t('water.waterBodies.title')}</p>
                  <h2>{t('water.waterBodies.subtitle')}</h2>
                </div>
              </div>
              <div style={{ textAlign: 'right', color: '#587087', fontSize: '0.75rem' }}>
                {waterBodiesRetrievedAt && (
                  <p style={{ margin: 0 }}>{t('water.updated')}: {new Date(waterBodiesRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}</p>
                )}
                <p style={{ margin: '4px 0 0' }}>{t('water.waterBodies.searchRadius')}: {waterBodies.search_radius_km} km</p>
                <p style={{ margin: '4px 0 0' }}>{t('water.waterBodies.totalFound')}: {waterBodies.total_found}</p>
              </div>
            </div>
          </Card.Header>
          <Card.Body style={{ padding: '0 20px 20px' }}>
            {waterBodies.water_bodies && waterBodies.water_bodies.length > 0 ? (
              <>
                {/* Summary metric cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                  <MetricCard
                    label={t('water.waterBodies.totalFound')}
                    value={waterBodies.total_found}
                    unit={t('water.waterBodies.features')}
                    icon={<Search size={18} color="#3498db" />}
                    gradient="linear-gradient(135deg, rgba(52,152,219,0.2), rgba(26,188,156,0.2))"
                    color="#3498db"
                    isHi={isHi}
                  >
                    <BarIndicator value={waterBodies.total_found} max={Math.max(waterBodies.total_found * 1.2, 10)} color="#3498db" height={6} />
                  </MetricCard>
                  <MetricCard
                    label={t('water.waterBodies.namedCount')}
                    value={waterBodies.water_bodies.filter(wb => wb.name && wb.name.trim()).length}
                    unit={t('water.waterBodies.features')}
                    icon={<MapPin size={18} color="#3498db" />}
                    gradient="linear-gradient(135deg, rgba(52,152,219,0.2), rgba(26,188,156,0.2))"
                    color="#3498db"
                    isHi={isHi}
                  >
                    <BarIndicator value={waterBodies.water_bodies.filter(wb => wb.name && wb.name.trim()).length} max={Math.max(waterBodies.total_found, 1)} color="#3498db" height={6} />
                  </MetricCard>
                  <MetricCard
                    label={t('water.waterBodies.closestDistance')}
                    value={waterBodies.water_bodies.length > 0 ? waterBodies.water_bodies[0].distance_km : '—'}
                    unit="km"
                    icon={<MapPin size={18} color="#3498db" />}
                    gradient="linear-gradient(135deg, rgba(52,152,219,0.2), rgba(26,188,156,0.2))"
                    color="#3498db"
                    isHi={isHi}
                  >
                    {waterBodies.water_bodies.length > 0 && waterBodies.water_bodies[0].distance_km !== null && (
                      <span style={{ 
                        display: 'inline-block', 
                        padding: '4px 10px', 
                        background: 'rgba(52,152,219,0.15)', 
                        border: '1px solid rgba(52,152,219,0.3)',
                        borderRadius: 20,
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: '#3498db',
                        textTransform: 'uppercase'
                      }}>
                        {waterBodies.water_bodies[0].distance_km.toFixed(2)} km
                      </span>
                    )}
                  </MetricCard>
                </div>

                {/* Water bodies table */}
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(159,194,226,0.2)' }}>
                        <th style={{ textAlign: 'left', padding: '10px 12px', color: '#9fc2e2', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase' }}>{t('water.waterBodies.name')}</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', color: '#9fc2e2', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase' }}>{t('water.waterBodies.type')}</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', color: '#9fc2e2', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase' }}>{t('water.waterBodies.distance')}</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', color: '#9fc2e2', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase' }}>{t('water.waterBodies.coordinates')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {waterBodies.water_bodies.filter(wb => wb.name && wb.name.trim()).slice(0, 20).map((wb, idx) => (
                        <tr key={wb.id} style={{ borderBottom: `1px solid rgba(159,194,226,0.1)`, transition: 'background 0.2s' }}>
                          <td style={{ padding: '10px 12px', color: wb.name ? '#e9f2fb' : '#9fc2e2', fontWeight: wb.name ? 500 : 400 }}>
                            {wb.name || (
                              <span style={{ fontStyle: 'italic', color: '#587087' }}>
                                {t('water.waterBodies.unnamed')} ({wb.water_type})
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '10px 12px', color: '#e8eef6' }}>
                            <span style={{ 
                              display: 'inline-block', 
                              padding: '2px 8px', 
                              background: 'rgba(52,152,219,0.15)', 
                              border: '1px solid rgba(52,152,219,0.3)',
                              borderRadius: 12,
                              fontSize: '0.7rem',
                              fontWeight: 500,
                              color: '#3498db',
                              textTransform: 'capitalize'
                            }}>
                              {wb.water_type}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#e9f2fb', fontFamily: '\'DM Mono\', monospace' }}>
                            {wb.distance_km !== null ? `${wb.distance_km.toFixed(2)} km` : '—'}
                          </td>
                          <td style={{ padding: '10px 12px', textAlign: 'right', color: '#9fc2e2', fontFamily: '\'DM Mono\', monospace', fontSize: '0.7rem' }}>
                            {wb.latitude.toFixed(4)}°, {wb.longitude.toFixed(4)}°
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
{waterBodies.water_bodies.length > 20 && (
                      <p style={{ marginTop: '12px', fontSize: '0.75rem', color: '#587087', textAlign: 'center' }}>
                        {t('water.waterBodies.showingFirst', { count: 20, total: waterBodies.water_bodies.filter(wb => wb.name && wb.name.trim()).length })}
                      </p>
                    )}
                </div>

                {/* Attribution */}
                <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#9fc2e2', lineHeight: 1.6 }}>
                    <strong style={{ color: '#e9f2fb' }}>{t('water.waterBodies.dataSource')}: </strong>
                    {waterBodies.attribution} ({waterBodies.license}). {t('water.waterBodies.disclaimer')}
                  </p>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--muted)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🗺️</div>
                <h3 style={{ marginBottom: '8px' }}>{t('water.waterBodies.noData')}</h3>
                <p style={{ maxWidth: '400px', margin: '0 auto' }}>
                  {waterBodies.unavailable_reason || t('water.waterBodies.noDataDesc')}
                </p>
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Historical Rainfall Section */}
      {histData.length > 0 && (
        <>
          <Card className="water-section-card" elevated style={{ marginBottom: '24px' }}>
            <Card.Header>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(52,152,219,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={18} color="#3498db" />
                  </div>
                  <div>
                    <p className="eyebrow" style={{ color: '#3498db' }}>{t('water.historical.title')}</p>
                    <h2>{t('water.historical.subtitle')}</h2>
                  </div>
                </div>
                <div style={{ textAlign: 'right', color: '#587087', fontSize: '0.75rem' }}>
                  <p style={{ margin: 0 }}>{t('water.period')}: {formatDateShort(historical.startDate)} – {formatDateShort(historical.endDate)}</p>
                  <p style={{ margin: '4px 0 0' }}>{t('water.dataSource')}: {dataProvider}</p>
                </div>
              </div>
            </Card.Header>
            <Card.Body style={{ padding: '0 20px 20px' }}>
              {/* Historical Metric Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                <MetricCard
                  label={t('water.totalRainfall')}
                  value={histTotal}
                  unit="mm"
                  icon={<CloudRain size={18} color="#3498db" />}
                  gradient="linear-gradient(135deg, rgba(52,152,219,0.2), rgba(26,188,156,0.2))"
                  color="#3498db"
                  isHi={isHi}
                >
                  <BarIndicator value={histTotal} max={Math.max(histTotal * 1.2, 100)} color="#3498db" height={6} />
                </MetricCard>
                <MetricCard
                  label={t('water.avgDailyRainfall')}
                  value={histAvg}
                  unit="mm"
                  icon={<Droplet size={18} color="#3498db" />}
                  gradient="linear-gradient(135deg, rgba(52,152,219,0.2), rgba(26,188,156,0.2))"
                  color="#3498db"
                  isHi={isHi}
                >
                  <BarIndicator value={histAvg} max={Math.max(histAvg * 3, 10)} color="#3498db" height={6} />
                </MetricCard>
                <MetricCard
                  label={t('water.rainyDays')}
                  value={histRainyDays}
                  unit={t('water.days')}
                  icon={<Calendar size={18} color="#3498db" />}
                  gradient="linear-gradient(135deg, rgba(52,152,219,0.2), rgba(26,188,156,0.2))"
                  color="#3498db"
                  isHi={isHi}
                >
                  <CircularProgress 
                    value={histRainyDays} 
                    max={histData.length} 
                    size={56} 
                    strokeWidth={4} 
                    color="#3498db" 
                    bgColor="rgba(52,152,219,0.1)"
                  >
                    <span style={{ font: '0.875rem \'DM Mono\', monospace', color: '#3498db' }}>{histRainyDays}</span>
                  </CircularProgress>
                </MetricCard>
                <MetricCard
                  label={t('water.maxRainfallDay')}
                  value={histMaxDay.precipitation}
                  unit="mm"
                  icon={<AlertTriangle size={18} color="#ff9d4d" />}
                  gradient="linear-gradient(135deg, rgba(255,157,77,0.2), rgba(255,107,107,0.2))"
                  color="#ff9d4d"
                  isHi={isHi}
                >
                  <span style={{ 
                    display: 'inline-block', 
                    padding: '4px 10px', 
                    background: 'rgba(255,157,77,0.15)', 
                    border: '1px solid rgba(255,157,77,0.3)',
                    borderRadius: 20,
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: '#ff9d4d',
                    textTransform: 'uppercase'
                  }}>
                    {formatDateShort(histMaxDay.date)}
                  </span>
                </MetricCard>
              </div>

              {/* Historical Chart */}
              <PrecipitationChart
                data={historical}
                language={currentLanguage}
                title={t('water.historical.chartTitle')}
                subtitle={t('water.historical.chartSubtitle')}
                accentColor="#3498db"
                type="historical"
                t={t}
              />
            </Card.Body>
          </Card>

          {/* Forecast Rainfall Section */}
          {fcData.length > 0 && (
            <Card className="water-section-card" elevated style={{ marginBottom: '24px' }}>
              <Card.Header>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(26,188,156,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Calendar size={18} color="#1abc9c" />
                    </div>
                    <div>
                      <p className="eyebrow" style={{ color: '#1abc9c' }}>{t('water.forecast.title')}</p>
                      <h2>{t('water.forecast.subtitle')}</h2>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', color: '#587087', fontSize: '0.75rem' }}>
                    <p style={{ margin: 0 }}>{t('water.period')}: {formatDateShort(forecast.daily[0]?.date)} – {formatDateShort(forecast.daily[forecast.daily.length - 1]?.date)}</p>
                    <p style={{ margin: '4px 0 0' }}>{t('water.dataSource')}: {dataProvider}</p>
                  </div>
                </div>
              </Card.Header>
              <Card.Body style={{ padding: '0 20px 20px' }}>
                {/* Forecast Metric Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                  <MetricCard
                    label={t('water.totalExpectedRainfall')}
                    value={fcTotal}
                    unit="mm"
                    icon={<CloudRain size={18} color="#1abc9c" />}
                    gradient="linear-gradient(135deg, rgba(26,188,156,0.2), rgba(52,152,219,0.2))"
                    color="#1abc9c"
                    isHi={isHi}
                  >
                    <BarIndicator value={fcTotal} max={Math.max(fcTotal * 1.2, 50)} color="#1abc9c" height={6} />
                  </MetricCard>
                  <MetricCard
                    label={t('water.maxExpectedRainfall')}
                    value={fcMaxDay.precipitation}
                    unit="mm"
                    icon={<AlertTriangle size={18} color="#ff9d4d" />}
                    gradient="linear-gradient(135deg, rgba(255,157,77,0.2), rgba(255,107,107,0.2))"
                    color="#ff9d4d"
                    isHi={isHi}
                  >
                    <span style={{ 
                      display: 'inline-block', 
                      padding: '4px 10px', 
                      background: 'rgba(255,157,77,0.15)', 
                      border: '1px solid rgba(255,157,77,0.3)',
                      borderRadius: 20,
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: '#ff9d4d',
                      textTransform: 'uppercase'
                    }}>
                      {formatDateShort(fcMaxDay.date)}
                    </span>
                  </MetricCard>
                  <MetricCard
                    label={t('water.forecastRainyDays')}
                    value={fcRainyDays}
                    unit={t('water.days')}
                    icon={<Calendar size={18} color="#1abc9c" />}
                    gradient="linear-gradient(135deg, rgba(26,188,156,0.2), rgba(52,152,219,0.2))"
                    color="#1abc9c"
                    isHi={isHi}
                  >
                    <CircularProgress 
                      value={fcRainyDays} 
                      max={fcData.length} 
                      size={56} 
                      strokeWidth={4} 
                      color="#1abc9c" 
                      bgColor="rgba(26,188,156,0.1)"
                    >
                      <span style={{ font: '0.875rem \'DM Mono\', monospace', color: '#1abc9c' }}>{fcRainyDays}</span>
                    </CircularProgress>
                  </MetricCard>
                  <MetricCard
                    label={t('water.avgForecastRainfall')}
                    value={fcAvg}
                    unit="mm"
                    icon={<Droplet size={18} color="#1abc9c" />}
                    gradient="linear-gradient(135deg, rgba(26,188,156,0.2), rgba(52,152,219,0.2))"
                    color="#1abc9c"
                    isHi={isHi}
                  >
                    <BarIndicator value={fcAvg} max={Math.max(fcAvg * 3, 10)} color="#1abc9c" height={6} />
                  </MetricCard>
                </div>

                {/* Forecast Chart */}
                <PrecipitationChart
                  data={forecast}
                  language={currentLanguage}
                  title={t('water.forecast.chartTitle')}
                  subtitle={t('water.forecast.chartSubtitle')}
                  accentColor="#1abc9c"
                  type="forecast"
                  t={t}
                />
              </Card.Body>
            </Card>
          )}

          {/* Data Insights */}
          <RainfallInsight 
            historical={historical} 
            forecast={forecast} 
            isHi={isHi} 
            t={t} 
          />

          {/* Data Info Footer */}
          <Card className="water-data-info" bordered={false} padding={false}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '16px', fontSize: '0.75rem', color: '#587087' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Info size={14} />
                <span>{t('water.dataDisclaimer')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>•</span>
                <span>{t('water.modelledForecast')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>•</span>
                <span>{dataProvider}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
                <span>{t('water.coverage')}: {t('water.globalIncludingIndia')}</span>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

export default WaterDashboard;