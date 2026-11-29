import React from 'react';
import { Sun, Droplets, Cloud, Mountain, TreePine, BarChart2, Gauge, Target, TrendingUp, AlertTriangle, Droplet, Leaf, Layers, Thermometer, Wind, ChevronDown, ChevronUp } from 'lucide-react';
import Card from '../common/Card.jsx';
import Loader from '../common/Loader.jsx';
import { formatValue } from '../../utils/formatters.js';
import { ndviTone } from '../../utils/units.js';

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
        <span style={{ font: '1rem \'DM Mono\', monospace', color, textAlign: 'right', alignSelf: 'flex-end' }}>
          {value !== undefined && value !== null ? `${formatValue(value)}${unit ? ` ${unit}` : ''}` : '—'}
        </span>
      )}
    </div>
  );
};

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

const SoilCompositionChart = ({ soilProps }) => {
  const compositionKeys = ['sand', 'silt', 'clay'];
  const composition = compositionKeys
    .map(key => ({ 
      key, 
      label: { sand: 'Sand', silt: 'Silt', clay: 'Clay' }[key],
      value: soilProps[key]?.value,
      unit: soilProps[key]?.unit,
      color: { sand: '#f4d03f', silt: '#bca5ff', clay: '#e74c3c' }[key]
    }))
    .filter(item => item.value !== undefined && item.value !== null && Number.isFinite(item.value));
  
  if (composition.length === 0) return null;
  
  const total = composition.reduce((sum, item) => sum + item.value, 0);
  
  return (
    <Card className="chart-card" padding={true}>
      <Card.Header>
        <div>
          <p className="eyebrow">SOIL TEXTURE</p>
          <h3>Particle size distribution</h3>
        </div>
      </Card.Header>
      <Card.Body>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {composition.map(item => (
            <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: 12, height: 12, borderRadius: 3, background: item.color }} />
              <span style={{ fontSize: '0.8rem', fontWeight: 500, color: '#e9f2fb', minWidth: 60 }}>{item.label}</span>
              <div style={{ flex: 1, height: 10, background: 'rgba(159,194,226,0.1)', borderRadius: 5, overflow: 'hidden' }}>
                <div style={{ 
                  width: total > 0 ? `${(item.value / total) * 100}%` : '0%', 
                  height: '100%', 
                  background: item.color,
                  borderRadius: 5,
                  transition: 'width 0.8s ease-out'
                }} />
              </div>
              <span style={{ font: '1rem \'DM Mono\', monospace', color: item.color, minWidth: 70, textAlign: 'right' }}>
                {formatValue(item.value)}{item.unit ? ` ${item.unit}` : ''}
              </span>
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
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
  <Card className="earth-metric-card" padding={true}>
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

const ElevationProfileCard = ({ elevation, isHi }) => {
  if (!elevation || !elevation.data_available || elevation.elevation_m == null) return null;
  
  const elevationM = elevation.elevation_m;
  const elevationFt = elevation.elevation_ft;
  const terrainCategory = elevation.terrain_category || '—';
  
  return (
    <Card className="earth-section-card" padding={true}>
      <Card.Header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, rgba(125,227,255,0.2), rgba(113,232,168,0.2))' }}>
            <Mountain size={20} color="#7de3ff" />
          </div>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{isHi ? 'भूभाग' : 'TERRAIN'}</p>
            <h3 style={{ margin: 0 }}>{isHi ? 'ऊंचाई विश्लेषण' : 'Elevation Analysis'}</h3>
          </div>
        </div>
        <span className="map-badge">{elevation.data_source || 'USGS 3DEP'}</span>
      </Card.Header>
      <Card.Body>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '20px' }}>
          <MetricCard
            label={isHi ? 'ऊंचाई (मीटर)' : 'Elevation (metres)'}
            value={elevationM}
            unit="m"
            icon={<Mountain size={18} color="#7de3ff" />}
            gradient="linear-gradient(135deg, rgba(125,227,255,0.2), rgba(113,232,168,0.2))"
          />
          <MetricCard
            label={isHi ? 'ऊंचाई (फीट)' : 'Elevation (feet)'}
            value={elevationFt}
            unit="ft"
            icon={<Mountain size={18} color="#bca5ff" />}
            gradient="linear-gradient(135deg, rgba(188,165,255,0.2), rgba(196,77,255,0.2))"
          />
          <MetricCard
            label={isHi ? 'भूभाग श्रेणी' : 'Terrain category'}
            value={terrainCategory}
            unit=""
            icon={<Layers size={18} color="#ffc864" />}
            gradient="linear-gradient(135deg, rgba(255,200,100,0.2), rgba(255,157,77,0.2))"
          >
            <span style={{ 
              display: 'inline-block', 
              padding: '6px 12px', 
              background: 'rgba(255,200,100,0.15)', 
              border: '1px solid rgba(255,200,100,0.3)',
              borderRadius: 20,
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#ffc864',
              textTransform: 'uppercase'
            }}>
              {terrainCategory}
            </span>
          </MetricCard>
        </div>
        <div className="soil-facts" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
          <div><span className="provenance__label">{isHi ? 'डेटा स्रोत' : 'DATA SOURCE'}</span><strong>{elevation.data_source || '—'}</strong></div>
          {elevation.retrievedAt && <div><span className="provenance__label">{isHi ? 'प्राप्त' : 'RETRIEVED'}</span><strong>{new Date(elevation.retrievedAt).toLocaleString()}</strong></div>}
        </div>
        {elevation.method && <p className="method-note" style={{ marginTop: '12px' }}>{elevation.method}</p>}
      </Card.Body>
    </Card>
  );
};

const LandCoverCard = ({ landcoverData, isHi, t }) => {
  if (!landcoverData) return null;
  
  const classes = landcoverData.classes || [];
  const totalArea = landcoverData.total_analyzed_area_km2;
  const dominantClass = landcoverData.dominant_class;
  const numClasses = landcoverData.num_classes;
  const resolution = landcoverData.resolution_m;
  
  return (
    <Card className="earth-section-card" padding={true}>
      <Card.Header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, rgba(113,232,168,0.2), rgba(125,227,255,0.2))' }}>
            <Layers size={20} color="#71e8a8" />
          </div>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{t('landcover.title')}</p>
            <h3 style={{ margin: 0 }}>{t('landcover.analysis')}</h3>
          </div>
        </div>
        <span className="map-badge">{landcoverData.dataset} · {landcoverData.source}</span>
      </Card.Header>
      <Card.Body>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <MetricCard
            label={t('landcover.totalArea')}
            value={totalArea}
            unit="km²"
            icon={<Layers size={18} color="#71e8a8" />}
            gradient="linear-gradient(135deg, rgba(113,232,168,0.2), rgba(125,227,255,0.2))"
            isHi={isHi}
          />
          <MetricCard
            label={t('landcover.dominant')}
            value={dominantClass}
            unit=""
            icon={<Target size={18} color="#ffc864" />}
            gradient="linear-gradient(135deg, rgba(255,200,100,0.2), rgba(255,157,77,0.2))"
            isHi={isHi}
          >
            <span style={{ 
              display: 'inline-block', 
              padding: '6px 12px', 
              background: 'rgba(255,200,100,0.15)', 
              border: '1px solid rgba(255,200,100,0.3)',
              borderRadius: 20,
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#ffc864',
              textTransform: 'capitalize'
            }}>
              {dominantClass}
            </span>
          </MetricCard>
          <MetricCard
            label={t('landcover.classes')}
            value={numClasses}
            unit=""
            icon={<Layers size={18} color="#bca5ff" />}
            gradient="linear-gradient(135deg, rgba(188,165,255,0.2), rgba(196,77,255,0.2))"
            isHi={isHi}
          />
          <MetricCard
            label={t('landcover.resolution')}
            value={resolution}
            unit="m"
            icon={<Gauge size={18} color="#7de3ff" />}
            gradient="linear-gradient(135deg, rgba(125,227,255,0.2), rgba(113,232,168,0.2))"
            isHi={isHi}
          />
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)', color: 'var(--muted)' }}>
                <th style={{ textAlign: 'left', padding: '10px 8px' }}>{t('landcover.className')}</th>
                <th style={{ textAlign: 'center', padding: '10px 8px' }}>{t('landcover.code')}</th>
                <th style={{ textAlign: 'right', padding: '10px 8px' }}>{t('landcover.pixels')}</th>
                <th style={{ textAlign: 'right', padding: '10px 8px' }}>{t('landcover.areaKm2')}</th>
                <th style={{ textAlign: 'right', padding: '10px 8px' }}>
                  {t('landcover.percentage')}
                  <BarIndicator 
                    value={100} 
                    max={100} 
                    color="#71e8a8" 
                    bgColor="rgba(113,232,168,0.1)" 
                    height={4} 
                    showValue={false} 
                  />
                </th>
              </tr>
            </thead>
            <tbody>
              {classes.map((c, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--line)', transition: 'background 0.2s' }}>
                  <td style={{ padding: '10px 8px', fontWeight: 500 }}>{c.name}</td>
                  <td style={{ textAlign: 'center', padding: '10px 8px', fontFamily: '\'DM Mono\', monospace', color: 'var(--muted)' }}>{c.code}</td>
                  <td style={{ textAlign: 'right', padding: '10px 8px', fontFamily: '\'DM Mono\', monospace' }}>{c.pixels.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '10px 8px', fontFamily: '\'DM Mono\', monospace' }}>{c.area_km2}</td>
                  <td style={{ textAlign: 'right', padding: '10px 8px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px' }}>
                    <span style={{ font: '1rem \'DM Mono\', monospace', color: '#71e8a8', minWidth: 50 }}>
                      {formatValue(c.percentage)}%
                    </span>
                    <div style={{ flex: 1, maxWidth: 120, height: 6, background: 'rgba(159,194,226,0.1)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ 
                        width: `${c.percentage}%`, 
                        height: '100%', 
                        background: `linear-gradient(90deg, #71e8a8, #7de3ff)`,
                        borderRadius: 3,
                        transition: 'width 0.8s ease-out'
                      }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ color: 'var(--muted)', fontSize: '0.72rem', marginTop: '12px' }}>
          {t('landcover.dataset')}: {landcoverData.dataset} · {t('landcover.source')}: {landcoverData.source} · 
          {t('landcover.validPixels')}: {landcoverData.total_valid_pixels.toLocaleString()} · 
          {t('landcover.noDataPixels')}: {landcoverData.no_data_pixels.toLocaleString()}
        </p>
      </Card.Body>
    </Card>
  );
};

const SoilCard = ({ soil, isHi, t }) => {
  if (!soil || soil.status !== 'available') return null;
  
  const soilProps = soil.data?.properties || {};
  const classification = soil.data?.classification;
  const provider = soil.provider;
  const dataAvailable = soil.dataAvailable;
  const retrievedAt = soil.retrievedAt;
  const method = soil.method;
  const moisture = soil.data?.moisture;
  
  const propertyEntries = Object.entries(soilProps)
    .filter(([, prop]) => typeof prop === 'object' && prop !== null && Number.isFinite(prop.value));
  
  const labelMap = {
    phh2o: { en: 'Soil pH', hi: 'मिट्टी पीएच' },
    soc: { en: 'Soil organic carbon', hi: 'मिट्टी कार्बनिक कार्बन' },
    nitrogen: { en: 'Total nitrogen', hi: 'कुल नाइट्रोजन' },
    sand: { en: 'Sand fraction', hi: 'रेत अंश' },
    silt: { en: 'Silt fraction', hi: 'गाद अंश' },
    clay: { en: 'Clay fraction', hi: 'चिकनी मिट्टी अंश' },
    bdod: { en: 'Bulk density', hi: 'थोक घनत्व' },
    cec: { en: 'Cation exchange capacity', hi: 'कायन विनिमय क्षमता' },
  };
  
  return (
    <Card className="earth-section-card" padding={true}>
      <Card.Header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, rgba(188,165,255,0.2), rgba(196,77,255,0.2))' }}>
            <Leaf size={20} color="#bca5ff" />
          </div>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{t('dashboard.soil')}</p>
            <h3 style={{ margin: 0 }}>{t('dashboard.soilAnalysis')}</h3>
          </div>
        </div>
        <span className="map-badge">{provider || 'ISRIC SoilGrids'}</span>
      </Card.Header>
      <Card.Body>
        {propertyEntries.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '20px' }}>
            {propertyEntries.map(([key, prop]) => (
              <MetricCard
                key={key}
                label={labelMap[key]?.[isHi ? 'hi' : 'en'] || key}
                value={prop.value}
                unit={prop.unit}
                icon={<Leaf size={18} color="#bca5ff" />}
                gradient="linear-gradient(135deg, rgba(188,165,255,0.2), rgba(196,77,255,0.2))"
                isHi={isHi}
              >
                <BarIndicator value={prop.value} max={prop.value * 1.5 || 100} color="#bca5ff" height={6} />
              </MetricCard>
            ))}
          </div>
        )}
        
        <SoilCompositionChart soilProps={soilProps} />
        
        <div className="soil-facts" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
          {classification && <div><span className="provenance__label">{t('dashboard.soilClassification')}</span><strong>{classification}</strong></div>}
          {provider && <div><span className="provenance__label">{t('dashboard.provider')}</span><strong>{provider}</strong></div>}
          {dataAvailable !== undefined && <div><span className="provenance__label">{t('dashboard.dataAvailable')}</span><strong>{String(dataAvailable)}</strong></div>}
          {retrievedAt && <div><span className="provenance__label">{t('dashboard.retrieved')}</span><strong>{new Date(retrievedAt).toLocaleString()}</strong></div>}
        </div>
        {moisture && moisture.status === 'unavailable' && moisture.reason && (
          <p className="method-note" style={{ marginTop: '12px' }}>{t('dashboard.soilMoisture')}: {moisture.reason}</p>
        )}
        {method && <p className="method-note" style={{ marginTop: '8px' }}>{method}</p>}
      </Card.Body>
    </Card>
  );
};

const VegetationCard = ({ vegetation, isHi, t }) => {
  if (!vegetation || vegetation.status !== 'available') return null;
  
  const vegData = vegetation.data;
  const vegNdvi = vegData?.ndvi;
  const vegMeta = vegData?.vegetation;
  const provider = vegetation.provider;
  const retrievedAt = vegetation.retrievedAt;
  const method = vegetation.method;
  const sceneId = vegData?.sceneId;
  const observationDate = vegData?.observationDate;
  
  return (
    <Card className="earth-section-card" padding={true}>
      <Card.Header>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, rgba(113,232,168,0.2), rgba(125,227,255,0.2))' }}>
            <TreePine size={20} color="#71e8a8" />
          </div>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{t('dashboard.vegetation')}</p>
            <h3 style={{ margin: 0 }}>{t('dashboard.vegetationAnalysis')}</h3>
          </div>
        </div>
        <span className="map-badge">{provider || 'Sentinel-2'}</span>
      </Card.Header>
      <Card.Body>
{vegNdvi && Number.isFinite(vegNdvi.mean) && (
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '24px', alignItems: 'center', marginBottom: '24px', padding: '20px', background: 'rgba(12,27,44,0.6)', border: '1px solid rgba(113,232,168,0.2)', borderRadius: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', minWidth: 140 }}>
                <CircularProgress 
                  value={vegNdvi.mean + 0.2} 
                  max={1.2} 
                  size={120} 
                  strokeWidth={8} 
                  color={ndviTone(vegNdvi.mean)} 
                  bgColor="rgba(159,194,226,0.1)"
                >
                  <div style={{ textAlign: 'center' }}>
                    <span style={{ font: 'clamp(2.5rem, 6vw, 3.5rem) \'DM Mono\', monospace', fontWeight: 700, color: ndviTone(vegNdvi.mean) }}>
                      {formatValue(vegNdvi.mean)}
                    </span>
                    <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: 'var(--muted)', textTransform: 'uppercase' }}>MEAN NDVI</p>
                  </div>
                </CircularProgress>
                {vegMeta?.densityClass && (
                  <span style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center',
                    padding: '6px 14px', 
                    background: `rgba(${ndviTone(vegNdvi.mean) === '#71e8a8' ? '113,232,168' : ndviTone(vegNdvi.mean) === '#ffc864' ? '255,200,100' : '255,107,107'},0.15)`, 
                    border: `1px solid ${ndviTone(vegNdvi.mean)}`,
                    borderRadius: 24,
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: ndviTone(vegNdvi.mean),
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap'
                  }}>
                    {vegMeta.densityClass}
                  </span>
                )}
              </div>
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
                <MetricCard
                  label={t('dashboard.ndviMinimum')}
                  value={vegNdvi.minimum}
                  unit={vegNdvi.unit || 'unitless'}
                  icon={<TrendingUp size={18} color="#7de3ff" />}
                  gradient="linear-gradient(135deg, rgba(125,227,255,0.2), rgba(113,232,168,0.2))"
                  isHi={isHi}
                >
                  <BarIndicator value={vegNdvi.minimum + 0.2} max={1.2} color="#7de3ff" height={6} />
                </MetricCard>
                <MetricCard
                  label={t('dashboard.ndviMaximum')}
                  value={vegNdvi.maximum}
                  unit={vegNdvi.unit || 'unitless'}
                  icon={<TrendingUp size={18} color="#71e8a8" />}
                  gradient="linear-gradient(135deg, rgba(113,232,168,0.2), rgba(125,227,255,0.2))"
                  isHi={isHi}
                >
                  <BarIndicator value={vegNdvi.maximum + 0.2} max={1.2} color="#71e8a8" height={6} />
                </MetricCard>
                <MetricCard
                  label={t('dashboard.vegetationCoverage')}
                  value={vegMeta?.coveragePercentage}
                  unit="%"
                  icon={<Leaf size={18} color="#71e8a8" />}
                  gradient="linear-gradient(135deg, rgba(113,232,168,0.2), rgba(125,227,255,0.2))"
                  isHi={isHi}
                >
                  <CircularProgress value={vegMeta?.coveragePercentage} max={100} size={56} strokeWidth={4} color="#71e8a8" bgColor="rgba(113,232,168,0.1)" />
                </MetricCard>
                <MetricCard
                  label={t('dashboard.validPixels')}
                  value={vegMeta?.validPixels}
                  unit=""
                  icon={<Gauge size={18} color="#bca5ff" />}
                  gradient="linear-gradient(135deg, rgba(188,165,255,0.2), rgba(196,77,255,0.2))"
                  isHi={isHi}
                />
              </div>
            </div>
          </div>
        )}
        
        <div className="soil-facts" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
          {sceneId && <div><span className="provenance__label">{t('dashboard.scene')}</span><strong>{sceneId}</strong></div>}
          {observationDate && <div><span className="provenance__label">{t('dashboard.observationDate')}</span><strong>{new Date(observationDate).toLocaleString()}</strong></div>}
          {provider && <div><span className="provenance__label">{t('dashboard.provider')}</span><strong>{provider}</strong></div>}
          {retrievedAt && <div><span className="provenance__label">{t('dashboard.retrieved')}</span><strong>{new Date(retrievedAt).toLocaleString()}</strong></div>}
        </div>
        {method && <p className="method-note" style={{ marginTop: '12px' }}>{method}</p>}
      </Card.Body>
    </Card>
  );
};
const EarthDashboard = ({ 
  selectedLocation,
  label,
  onLabelChange,
  onAnalyze,
  canAnalyze,
  weatherLoading,
  airQualityLoading,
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
  currentLanguage = 'en',
  isHi = false,
  t = (k) => k
}) => {
  const soil = habitability?.availableIndicators?.soilQuality;
  const soilUnavailable = habitability?.unavailableIndicators?.soilQuality;
  const vegetation = habitability?.availableIndicators?.vegetation;
  const vegUnavailable = habitability?.unavailableIndicators?.vegetation;
  
  const isRetrying = habitabilityStatus === 'retrying';
  const retryingSoil = isRetrying && soilLoading;
  const retryingVeg = isRetrying && vegetationLoading;

  return (
    <div className="dashboard-panel-stack">
      {/* Location Context Section */}
      <Card className="earth-section-card">
        <Card.Header>
          <div>
            <p className="eyebrow">{t('dashboard.selection')}</p>
            <h2>{t('dashboard.locationContext')}</h2>
          </div>
        </Card.Header>
        <Card.Body>
          <div className="region-header" style={{ marginBottom: '20px', padding: '20px', background: 'rgba(12,27,44,0.6)', border: '1px solid var(--line)', borderRadius: 12 }}>
            <h3 className="region-header__name" style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 600 }}>
              {label?.trim() || selectedLocation?.name || (isHi ? 'कोई स्थान चयनित नहीं' : 'No location selected')}
            </h3>
            <p className="region-header__meta" style={{ margin: '0 0 16px', color: 'var(--muted)' }}>
              {(selectedLocation
                ? (selectedLocation.placeType || 'Selected point') + (selectedLocation.context ? ` · ${selectedLocation.context}` : '')
                : (isHi ? 'विश्लेषण शुरू करने के लिए कोई स्थान चुनें या मानचित्र पर क्लिक करें।' : 'Choose a place or click the map to begin analysis.'))}
            </p>
            <div className="coordinate-box region-header__coords" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div style={{ padding: '12px', background: '#081523', border: '1px solid var(--line)', borderRadius: 8 }}>
                <span style={{ display: 'block', marginBottom: '4px', color: 'var(--muted)', font: '0.59rem \'DM Mono\', monospace', letterSpacing: '0.1em' }}>{isHi ? 'अक्षांश' : 'LATITUDE'}</span>
                <strong style={{ font: '0.9rem \'DM Mono\', monospace' }}>
                  {typeof selectedLocation?.latitude === 'number' ? selectedLocation.latitude.toFixed(4) : '—'}
                </strong>
              </div>
              <div style={{ padding: '12px', background: '#081523', border: '1px solid var(--line)', borderRadius: 8 }}>
                <span style={{ display: 'block', marginBottom: '4px', color: 'var(--muted)', font: '0.59rem \'DM Mono\', monospace', letterSpacing: '0.1em' }}>{isHi ? 'देशांतर' : 'LONGITUDE'}</span>
                <strong style={{ font: '0.9rem \'DM Mono\', monospace' }}>
                  {typeof selectedLocation?.longitude === 'number' ? selectedLocation.longitude.toFixed(4) : '—'}
                </strong>
              </div>
            </div>
          </div>
          
          <button 
            type="button" 
            className="analyze-button dashboard-run-button" 
            disabled={!canAnalyze} 
            onClick={onAnalyze}
            style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', marginBottom: '16px', fontSize: '0.85rem', fontWeight: 700 }}
          >
            <span>{weatherLoading || airQualityLoading ? t('dashboard.retrievingWeather') : habitabilityLoading ? (isRetrying ? t('dashboard.retryingIndicators') : t('dashboard.retrievingIndicators')) : t('dashboard.runAnalysis')}</span>
            <span style={{ fontSize: '1.25rem' }}>↗</span>
          </button>
          
          {retryingSoil && <p className="status-message" style={{ color: '#7de3ff', marginBottom: '8px' }}>{t('dashboard.retryingSoil')}</p>}
          {retryingVeg && <p className="status-message" style={{ color: '#7de3ff', marginBottom: '8px' }}>{t('dashboard.retryingVegetation')}</p>}
          {!retryingSoil && !retryingVeg && isRetrying && <p className="status-message" style={{ color: '#71e8a8', marginBottom: '8px' }}>{t('dashboard.analysisComplete')}</p>}
          
          <p className="privacy-note" style={{ color: '#587087', fontSize: '0.68rem', lineHeight: 1.5 }}>
            {t('dashboard.privacyNote')}
          </p>
        </Card.Body>
      </Card>

      {/* Soil Analysis Section */}
      <Card className="earth-section-card">
        <Card.Header>
          <div>
            <p className="eyebrow">{t('dashboard.soil')}</p>
            <h2>{t('dashboard.soilAnalysis')}</h2>
          </div>
        </Card.Header>
        <Card.Body>
          {soilLoading && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}><Loader label={t('dashboard.retrievingIndicators')} /></div>}
          {!soilLoading && soil?.status === 'available' && <SoilCard soil={soil} isHi={isHi} t={t} />}
          {soilUnavailable && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: '0.85rem' }}>{isHi ? 'उपलब्ध नहीं' : 'N/A'}</p>
            </div>
          )}
          {!soil && !soilUnavailable && !soilLoading && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
              <p>{isHi ? 'मिट्टी विश्लेषण नहीं' : 'No soil analysis'}</p>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Vegetation Analysis Section */}
      <Card className="earth-section-card">
        <Card.Header>
          <div>
            <p className="eyebrow">{t('dashboard.vegetation')}</p>
            <h2>{t('dashboard.vegetationAnalysis')}</h2>
          </div>
        </Card.Header>
        <Card.Body>
          {vegetationLoading && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}><Loader label={t('dashboard.retrievingIndicators')} /></div>}
          {!vegetationLoading && vegetation?.status === 'available' && <VegetationCard vegetation={vegetation} isHi={isHi} t={t} />}
          {vegUnavailable && (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: '0.85rem' }}>{isHi ? 'उपलब्ध नहीं' : 'N/A'}</p>
            </div>
          )}
          {!vegetation && !vegUnavailable && !vegetationLoading && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
              <p>{isHi ? 'वनस्पति विश्लेषण नहीं' : 'No vegetation analysis'}</p>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Elevation / Terrain Analysis Section */}
      <Card className="earth-section-card">
        <Card.Header>
          <div>
            <p className="eyebrow">{t('dashboard.terrain')}</p>
            <h2>{t('dashboard.elevationAnalysis')}</h2>
          </div>
        </Card.Header>
        <Card.Body>
          {elevationLoading && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}><Loader label={t('dashboard.retrievingElevation')} /></div>}
          {!elevationLoading && elevation && elevation.data_available && elevation.elevation_m != null && <ElevationProfileCard elevation={elevation} isHi={isHi} />}
          {!elevationLoading && elevation && !elevation.data_available && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
              <p>{elevation.unavailable_reason || t('dashboard.elevationUnavailableMessage')}</p>
            </div>
          )}
          {!elevationLoading && !elevation && !elevationError && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
              <p>{t('dashboard.noElevationMessage')}</p>
            </div>
          )}
          {elevationError && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--danger)' }}>
              <p>{elevationError}</p>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Land Cover Analysis Section */}
      <Card className="earth-section-card">
        <Card.Header>
          <div>
            <p className="eyebrow">{t('landcover.title')}</p>
            <h2>{t('landcover.analysis')}</h2>
          </div>
        </Card.Header>
        <Card.Body>
          {landcoverLoading && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}><Loader label={t('dashboard.retrievingLandCover')} /></div>}
          {!landcoverLoading && landcoverData && <LandCoverCard landcoverData={landcoverData} isHi={isHi} t={t} />}
          {!landcoverLoading && !landcoverData && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
              <p>{t('landcover.noAnalysisMessage')}</p>
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default EarthDashboard;