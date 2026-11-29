import React from 'react';
import { formatValue } from '../../utils/formatters.js';
import Card from '../common/Card.jsx';

const PrecipitationChart = ({ data, language = 'en', title, subtitle, accentColor = '#3498db' }) => {
  if (!data?.daily?.length) return null;

  const t = (en, hi) => language === 'hi' ? hi : en;

  const validEntries = data.daily.filter(d => d.precipitation !== null && d.precipitation !== undefined);
  if (validEntries.length === 0) return null;

  const values = validEntries.map(d => d.precipitation);
  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);

  const width = 600;
  const height = 220;
  const padX = 60;
  const padY = 30;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const xFor = (i) => padX + (innerW * (validEntries.length === 1 ? 0.5 : i / (validEntries.length - 1)));
  const barWidth = Math.max(6, (innerW / validEntries.length) * 0.7);
  const yFor = (v) => padY + innerH - ((v - (minVal > 0 ? 0 : minVal)) / (maxVal - (minVal > 0 ? 0 : minVal) || 1)) * innerH;
  const baseY = padY + innerH;

  const totalPrecip = values.reduce((sum, v) => sum + v, 0);
  const avgPrecip = totalPrecip / values.length;
  const rainyDays = values.filter(v => v > 0.1).length;

  return (
    <Card className="chart-card" padding={false}>
      <Card.Header>
        <div>
          <p className="eyebrow">VISUALIZATION</p>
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
            <span className="stat-label">{t('Total Precipitation', 'कुल वर्षा')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: accentColor }}>{formatValue(avgPrecip, 1)}</span>
            <span className="stat-label">{t('Avg Daily', 'औसत दैनिक')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ color: accentColor }}>{rainyDays}</span>
            <span className="stat-label">{t('Rainy Days', 'वर्षा वाले दिन')}</span>
          </div>
        </div>

        <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
          <defs>
            <linearGradient id={`precip-gradient-${accentColor.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.9" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.3" />
            </linearGradient>
          </defs>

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

          {validEntries.map((entry, i) => {
            const x = xFor(i);
            const y = yFor(entry.precipitation);
            const h = baseY - y;
            const isRainy = entry.precipitation > 0.1;

            return (
              <g key={entry.date} transform={`translate(${x - barWidth / 2}, 0)`}>
                <rect
                  x={0}
                  y={y}
                  width={barWidth}
                  height={Math.max(1, h)}
                  fill={`url(#precip-gradient-${accentColor.replace('#', '')})`}
                  rx={2}
                  ry={2}
                  opacity={isRainy ? 1 : 0.4}
                />
                {isRainy && h > 15 && (
                  <text
                    x={barWidth / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fill="#e9f2fb"
                    fontSize="9"
                    fontFamily="'DM Mono', monospace"
                  >
                    {formatValue(entry.precipitation, 1)}
                  </text>
                )}
                <text
                  x={barWidth / 2}
                  y={height - 4}
                  textAnchor="middle"
                  fill="#6a7d8d"
                  fontSize="8"
                  fontFamily="'DM Mono', monospace"
                  transform={`rotate(-45 ${barWidth / 2} ${height - 4})`}
                >
                  {entry.date.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>
      </Card.Body>
    </Card>
  );
};

export default PrecipitationChart;