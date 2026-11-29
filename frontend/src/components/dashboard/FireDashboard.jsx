import React from 'react';
import { 
  Flame, 
  AlertTriangle, 
  Thermometer, 
  Droplets, 
  Wind, 
  Cloud, 
  BarChart2, 
  TrendingUp, 
  TrendingDown, 
  Info, 
  AlertCircle, 
  TreePine, 
  Sun, 
  CloudRain,
  MapPin,
  Clock,
  Database,
  Zap,
  Activity,
  Calendar,
  Target,
  Layers,
  Gauge,
  Wind as WindIcon,
  CloudSnow,
  TriangleAlert,
  Radio,
  Image,
  CheckCircle,
  XCircle,
  HelpCircle,
  Loader2
} from 'lucide-react';
import Card from '../common/Card.jsx';
import { formatValue } from '../../utils/formatters.js';
import { getTranslation } from '../../utils/i18n.js';

// Safe translation helper - never returns raw keys
const safeT = (key, language, isHi, fallback) => {
  const result = getTranslation(key, language);
  if (result !== key && result !== undefined && result !== null) {
    return result;
  }
  return isHi ? (typeof fallback === 'object' ? fallback.hi : fallback) : (typeof fallback === 'object' ? fallback.en : fallback);
};

const CircularGauge = ({ 
  value, 
  max = 100, 
  size = 160, 
  strokeWidth = 12, 
  color = '#ff6b6b', 
  bgColor = 'rgba(255,107,107,0.1)', 
  children 
}) => {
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
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div style={{ position: 'absolute' }}>{children}</div>
    </div>
  );
};

const BarIndicator = ({ value, max, color = '#ff6b6b', bgColor = 'rgba(255,107,107,0.1)', height = 8, showValue = true, unit = '', label = '' }) => {
  const percentage = max > 0 ? Math.min(Math.max(value, 0) / max, 1) : 0;

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#587087', fontFamily: "'DM Mono', monospace" }}>
        <span>{label}</span>
        <span>{value !== undefined && value !== null && Number.isFinite(value) ? `${formatValue(value)}${unit ? ` ${unit}` : ''}` : '—'}</span>
      </div>
      <div style={{ height, background: bgColor, borderRadius: height / 2, overflow: 'hidden' }}>
        <div style={{ 
          width: `${percentage * 100}%`, 
          height: '100%', 
          background: color,
          borderRadius: height / 2,
          transition: 'width 1s ease-out'
        }} />
      </div>
    </div>
  );
};

const FireRiskLevel = (score) => {
  if (score >= 70) return { level: 'Very High', color: '#b80000', bg: 'rgba(184,0,0,0.1)', border: '#b80000', label: { en: 'Very High', hi: 'बहुत उच्च' }, description: { en: 'Extreme fire danger. Conditions highly favorable for rapid fire ignition and spread.', hi: 'चरम आग खतरा। स्थितियां तेजी से आग प्रज्वलन और प्रसार के लिए अत्यधिक अनुकूल हैं।' } };
  if (score >= 50) return { level: 'High', color: '#ff6b6b', bg: 'rgba(255,107,107,0.1)', border: '#ff6b6b', label: { en: 'High', hi: 'उच्च' }, description: { en: 'High fire danger. Conditions favorable for fire ignition and spread.', hi: 'उच्च आग खतरा। स्थितियां आग प्रज्वलन और प्रसार के लिए अनुकूल हैं।' } };
  if (score >= 30) return { level: 'Moderate', color: '#ffc864', bg: 'rgba(255,200,100,0.1)', border: '#ffc864', label: { en: 'Moderate', hi: 'मध्यम' }, description: { en: 'Moderate fire danger. Exercise caution with ignition sources.', hi: 'मध्यम आग खतरा। प्रज्वलन स्रोतों के साथ सावधानी बरतें।' } };
  return { level: 'Low', color: '#71e8a8', bg: 'rgba(113,232,168,0.1)', border: '#71e8a8', label: { en: 'Low', hi: 'कम' }, description: { en: 'Low fire danger. Conditions not favorable for significant fire spread.', hi: 'कम आग खतरा। स्थितियां महत्वपूर्ण आग प्रसार के लिए अनुकूल नहीं हैं।' } };
};

const MetricCard = ({ label, value, unit, icon, gradient, tone = 'fire', isLoading = false, isUnavailable = false, isHi = false, children }) => {
  const tones = {
    fire: { bg: 'rgba(255,107,107,0.12)', border: 'rgba(255,107,107,0.3)', iconBg: 'linear-gradient(135deg, #ff6b6b, #ff9d4d)' },
    amber: { bg: 'rgba(255,200,100,0.12)', border: 'rgba(255,200,100,0.3)', iconBg: 'linear-gradient(135deg, #ffc864, #ffd700)' },
    blue: { bg: 'rgba(125,227,255,0.12)', border: 'rgba(125,227,255,0.3)', iconBg: 'linear-gradient(135deg, #7de3ff, #9fc2e2)' },
    green: { bg: 'rgba(113,232,168,0.12)', border: 'rgba(113,232,168,0.3)', iconBg: 'linear-gradient(135deg, #71e8a8, #5de096)' },
    violet: { bg: 'rgba(196,77,255,0.12)', border: 'rgba(196,77,255,0.3)', iconBg: 'linear-gradient(135deg, #c44dff, #bca5ff)' },
    cyan: { bg: 'rgba(0,200,200,0.12)', border: 'rgba(0,200,200,0.3)', iconBg: 'linear-gradient(135deg, #00c8c8, #7de3ff)' },
  };
  const t = tones[tone] || tones.fire;

  const displayValue = typeof value === 'string' ? value : (value !== undefined && value !== null && Number.isFinite(value) ? formatValue(value) : null);

  return (
    <Card className="weather-metric-card" padding={true} style={{ background: t.bg, borderColor: t.border }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            width: 36, 
            height: 36, 
            borderRadius: 10, 
            background: gradient || t.iconBg,
            marginBottom: '12px'
          }}>
            {icon}
          </div>
          <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: '0.7rem', fontFamily: "'DM Mono', monospace", textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {label}
          </p>
          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: 48, height: 28, borderRadius: 4, background: 'linear-gradient(90deg, rgba(159,194,226,0.1), rgba(159,194,226,0.05), rgba(159,194,226,0.1))', animation: 'shimmer 1.5s infinite' }} />
            </div>
          ) : isUnavailable ? (
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.85rem' }}>{isHi ? 'उपलब्ध नहीं' : 'N/A'}</p>
          ) : displayValue !== null ? (
            <strong style={{ display: 'block', fontSize: '2.2rem', fontWeight: 700, lineHeight: 1.1, color: '#e9f2fb' }}>
              {displayValue}
              {unit && <small style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--muted)', marginLeft: '4px' }}>{unit}</small>}
            </strong>
          ) : (
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.85rem' }}>{isHi ? 'उपलब्ध नहीं' : 'N/A'}</p>
          )}
        </div>
        <div style={{ flexShrink: 0 }}>
          {children}
        </div>
      </div>
    </Card>
  );
};

const DataStatusBadge = ({ status, isHi }) => {
  const styles = {
    available: { bg: 'rgba(113,232,168,0.15)', color: '#71e8a8', border: '#71e8a8', text: isHi ? 'उपलब्ध' : 'Available' },
    unavailable: { bg: 'rgba(255,157,169,0.15)', color: '#ff9da9', border: '#ff9da9', text: isHi ? 'अनुपलब्ध' : 'Unavailable' },
    partial: { bg: 'rgba(255,200,100,0.15)', color: '#ffc864', border: '#ffc864', text: isHi ? 'आंशिक' : 'Partial' },
    no_key: { bg: 'rgba(196,77,255,0.15)', color: '#c44dff', border: '#c44dff', text: isHi ? 'API कुंजी आवश्यक' : 'API Key Required' },
    limited: { bg: 'rgba(125,227,255,0.15)', color: '#7de3ff', border: '#7de3ff', text: isHi ? 'सीमित (NRT)' : 'Limited (NRT)' },
  };
  const s = styles[status] || styles.unavailable;
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '6px 12px',
      borderRadius: '4px',
      fontSize: '0.65rem',
      fontWeight: 600,
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      background: s.bg,
      color: s.color,
      border: `1px solid ${s.border}`,
    }}>
      {s.text}
    </span>
  );
};

const ExpandableSection = ({ title, icon: Icon, children, isHi, defaultOpen = true }) => {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <Card className="fire-section-card" elevated>
      <Card.Header onClick={() => setOpen(!open)} style={{ cursor: 'pointer', userSelect: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255,107,107,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} color="#ff6b6b" />
          </div>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{title}</p>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', color: '#587087', fontSize: '0.75rem' }}>
            <span style={{ transition: `transform 0.2s`, transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
          </div>
        </div>
      </Card.Header>
      {open && <Card.Body style={{ paddingTop: 0 }}>{children}</Card.Body>}
    </Card>
  );
};

const FactorRow = ({ factor, isHi }) => {
  const contribColors = {
    'Very High': '#b80000',
    'High': '#ff6b6b',
    'Moderate': '#ffc864',
    'Low': '#71e8a8',
    'Elevated': '#c44dff',
    'Baseline': '#7de3ff',
    'Unknown': '#587087',
  };
  const contribColor = contribColors[factor.contribution] || '#7de3ff';
  
  return (
    <div style={{ 
      padding: '12px 16px', 
      background: `${contribColor}15`, 
      borderRadius: '10px',
      borderLeft: `3px solid ${contribColor}`,
      border: `1px solid ${contribColor}30`
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <span style={{ 
          width: '10px', 
          height: '10px', 
          borderRadius: '50%', 
          background: contribColor 
        }} />
        <strong style={{ fontSize: '0.8rem', color: contribColor, textTransform: 'capitalize' }}>
          {factor.factor.replace('_', ' ')}
        </strong>
        <span style={{ marginLeft: 'auto', font: '0.85rem \'DM Mono\', monospace', color: contribColor }}>
          {factor.value !== null ? `${formatValue(factor.value)}${factor.unit || ''}` : '—'}
        </span>
      </div>
      <p style={{ fontSize: '0.65rem', color: '#587087', marginTop: '4px', lineHeight: 1.3 }}>
        {factor.description}
      </p>
    </div>
  );
};

const AssessmentBadge = ({ completeness, availableCount, totalCount, isHi }) => {
  const colors = {
    'Complete': { bg: 'rgba(113,232,168,0.15)', color: '#71e8a8', border: '#71e8a8' },
    'Partial': { bg: 'rgba(255,200,100,0.15)', color: '#ffc864', border: '#ffc864' },
    'Insufficient Data': { bg: 'rgba(255,157,169,0.15)', color: '#ff9da9', border: '#ff9da9' },
  };
  const c = colors[completeness] || colors['Insufficient Data'];
  
  return (
    <div style={{ 
      padding: '12px 16px', 
      background: c.bg, 
      borderRadius: '8px',
      border: `1px solid ${c.border}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '8px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ 
          width: '10px', 
          height: '10px', 
          borderRadius: '50%', 
          background: c.color 
        }} />
        <strong style={{ color: c.color, fontSize: '0.85rem' }}>
          {completeness}
        </strong>
      </div>
      <span style={{ fontSize: '0.75rem', color: '#587087', fontFamily: "'DM Mono', monospace" }}>
        {availableCount} / {totalCount} {isHi ? 'कारक उपलब्ध' : 'factors available'}
      </span>
    </div>
  );
};

const KeyFactorSummary = ({ factors, type, isHi }) => {
  if (!factors || factors.length === 0) return null;
  
  const colors = {
    increasing: { bg: 'rgba(184,0,0,0.08)', border: 'rgba(184,0,0,0.2)', icon: TriangleAlert, color: '#ff6b6b' },
    reducing: { bg: 'rgba(113,232,168,0.08)', border: 'rgba(113,232,168,0.2)', icon: CheckCircle, color: '#71e8a8' },
  };
  const c = colors[type] || colors.increasing;
  const Icon = c.icon;
  
  return (
    <div style={{ 
      padding: '12px 16px', 
      background: c.bg, 
      borderRadius: '8px',
      border: `1px solid ${c.border}`,
      marginTop: '12px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <Icon size={16} color={c.color} />
        <strong style={{ color: c.color, fontSize: '0.8rem', textTransform: 'uppercase' }}>
          {type === 'increasing' 
            ? (isHi ? 'जोखिम बढ़ाने वाले कारक' : 'Risk Increasing Factors')
            : (isHi ? 'जोखिम घटाने वाले कारक' : 'Risk Reducing Factors')}
        </strong>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {factors.map((f, idx) => (
          <span key={idx} style={{ 
            fontSize: '0.7rem', 
            color: '#9fc2e2',
            background: 'rgba(159,194,226,0.1)',
            padding: '4px 10px',
            borderRadius: '6px',
            fontFamily: "'DM Mono', monospace"
          }}>
            {f.factor.replace('_', ' ')}: {f.value !== null ? `${formatValue(f.value)}${f.unit || ''}` : 'N/A'}
          </span>
        ))}
      </div>
    </div>
  );
};

// Fire Risk Indicator Component (moved from EarthDashboard)
const FireRiskIndicator = ({ risk, retrievedAt, isHi = false, t = (k) => k }) => {
  const { overall_score, risk_level, risk_color, risk_description, factors } = risk;
  
  const getRiskLabel = () => {
    switch (risk_level) {
      case 'Very High': return isHi ? 'बहुत उच्च' : 'Very High';
      case 'High': return isHi ? 'उच्च' : 'High';
      case 'Moderate': return isHi ? 'मध्यम' : 'Moderate';
      case 'Low': return isHi ? 'निम्न' : 'Low';
      default: return risk_level;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Risk Gauge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', padding: '16px', background: 'rgba(12,27,44,0.4)', border: '1px solid var(--line)', borderRadius: 12 }}>
        <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
          <svg width={80} height={80} style={{ transform: 'rotate(-90deg)' }}>
            <circle
              cx={40}
              cy={40}
              r={32}
              fill="none"
              stroke="rgba(159,194,226,0.1)"
              strokeWidth={8}
            />
            <circle
              cx={40}
              cy={40}
              r={32}
              fill="none"
              stroke={risk_color}
              strokeWidth={8}
              strokeDasharray={2 * Math.PI * 32}
              strokeDashoffset={2 * Math.PI * 32 * (1 - Math.min(Math.max(overall_score, 0) / 100, 1))}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
            />
          </svg>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ font: '1.5rem \'DM Mono\', monospace', fontWeight: 700, color: risk_color }}>{overall_score}</span>
            <span style={{ font: '0.55rem \'DM Mono\', monospace', color: 'var(--muted)', letterSpacing: '0.05em' }}>/100</span>
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Flame size={20} color={risk_color} />
            <span style={{ font: '0.65rem \'DM Mono\', monospace', fontWeight: 700, color: risk_color, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{getRiskLabel()}</span>
            <span style={{ font: '0.6rem \'DM Mono\', monospace', color: 'var(--muted)' }}>{isHi ? 'जोखिम स्तर' : 'RISK LEVEL'}</span>
          </div>
          <p style={{ margin: 0, color: '#e9f2fb', fontSize: '0.8rem', lineHeight: 1.4 }}>{risk_description}</p>
          {retrievedAt && (
            <p style={{ margin: '8px 0 0', fontSize: '0.6rem', color: 'var(--muted)', fontFamily: '\'DM Mono\', monospace' }}>
              {isHi ? 'अंतिम अद्यतन: ' : 'Last updated: '}{new Date(retrievedAt).toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* Risk Factors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        {factors.map((factor, idx) => (
          <div key={idx} style={{ padding: '12px', background: 'rgba(12,27,44,0.4)', border: '1px solid var(--line)', borderRadius: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {factor.factor.charAt(0).toUpperCase() + factor.factor.slice(1)}
              </span>
              <span style={{ font: '0.7rem \'DM Mono\', monospace', fontWeight: 700, color: risk_color }}>
                {factor.value !== null && factor.value !== undefined ? `${factor.value}${factor.unit ? ` ${factor.unit}` : ''}` : '—'}
              </span>
            </div>
            <div style={{ height: 4, background: 'rgba(159,194,226,0.1)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ 
                width: `${Math.min(Math.max(overall_score, 0), 100)}%`, 
                height: '100%', 
                background: risk_color,
                borderRadius: 2,
                transition: 'width 0.8s ease-out'
              }} />
            </div>
            <p style={{ margin: '6px 0 0', fontSize: '0.65rem', color: 'var(--muted)', lineHeight: 1.3 }}>{factor.description}</p>
          </div>
        ))}
      </div>

      <p className="method-note" style={{ marginTop: '8px', fontSize: '0.6rem' }}>
        {isHi ? 'यह एक पर्यावरणीय जोखिम आकलन है, अग्नि भविष्यवाणी नहीं।' : 'Environmental risk assessment, not a fire prediction.'}
      </p>
    </div>
  );
};

const FireDashboard = ({ 
  fireActive, 
  fireActiveLoading, 
  fireActiveError, 
  fireActiveRetrievedAt,
  fireRisk, 
  fireRiskLoading, 
  fireRiskError, 
  fireRiskRetrievedAt,
  fireHistory, 
  fireHistoryLoading, 
  fireHistoryError, 
  fireHistoryRetrievedAt,
  fireBurnedArea, 
  fireBurnedAreaLoading, 
  fireBurnedAreaError, 
  fireBurnedAreaRetrievedAt,
  fireWeather, 
  fireWeatherLoading, 
  fireWeatherError, 
  fireWeatherRetrievedAt,
  weather,
  airQuality,
  vegetation,
  selectedRegion,
  currentLanguage = 'en',
  isHi = false,
  t = (k) => k 
}) => {
  const tr = (key, fallback) => safeT(key, currentLanguage, isHi, fallback);
  const hasMapKeyError = fireActiveError && fireActiveError.includes('MAP_KEY');
  
  // Check for essential data availability
  const hasEssentialData = fireActive || fireRisk || fireWeather;

  if (!selectedRegion) {
    return (
      <Card className="fire-dashboard">
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#587087' }}>
          <Flame size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.noLocation', { en: 'No Location Selected', hi: 'कोई स्थान चयनित नहीं' })}</p>
          <p style={{ fontSize: '0.875rem' }}>{tr('fire.goToEarth', { en: 'Go to the Earth page, select a location, and run analysis.', hi: 'पृथ्वी पृष्ठ पर जाएं, स्थान चुनें, और विश्लेषण चलाएं।' })}</p>
        </div>
      </Card>
    );
  }

  if (!hasEssentialData && !fireActiveLoading && !fireRiskLoading && !fireWeatherLoading && !fireActiveError && !fireRiskError && !fireWeatherError) {
    return (
      <Card className="fire-dashboard">
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#587087' }}>
          <Flame size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.noAnalysis', { en: 'No Fire Analysis', hi: 'कोई आग विश्लेषण नहीं' })}</p>
          <p style={{ fontSize: '0.875rem' }}>{tr('fire.runAnalysisFromEarth', { en: 'Select a location in Earth and run analysis.', hi: 'पृथ्वी मॉड्यूल में स्थान चुनें और विश्लेषण चलाएं।' })}</p>
        </div>
      </Card>
    );
  }

  const activeFires = fireActive?.active_fires || [];
  const detectionCount = fireActive?.detection_count || activeFires.length;
  const maxFRP = activeFires.length > 0 ? Math.max(...activeFires.map(f => f.frp || 0)) : null;
  const avgConfidence = activeFires.length > 0 ? Math.round(activeFires.reduce((sum, f) => sum + (parseInt(f.confidence) || 0), 0) / activeFires.length) : null;
  const satellites = [...new Set(activeFires.map(f => f.satellite).filter(Boolean))].join(', ') || null;
  const nearestDetection = fireActive?.proximity_breakdown?.nearest_detection_km ?? null;

  const riskData = fireRisk?.fire_risk;
  const riskScore = riskData?.overall_score ?? null;
  const riskLevelInfo = riskScore !== null ? FireRiskLevel(riskScore) : null;
  const riskFactors = riskData?.factors || [];
  const availableFactors = riskFactors.filter(f => f.value !== null).length;
  const assessmentCompleteness = riskData?.assessment_completeness || 'Insufficient Data';
  const riskIncreasing = riskData?.risk_increasing_factors || [];
  const riskReducing = riskData?.risk_reducing_factors || [];

  const weatherData = fireWeather?.fire_weather;
  const drynessIndex = weatherData?.dryness_index;

  return (
    <div className="fire-dashboard">
      {/* Location Context */}
      <Card className="fire-location-context" style={{ marginBottom: '24px' }}>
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
              background: 'linear-gradient(135deg, #ff6b6b, #ff9d4d)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <Flame size={24} color="#fff" />
            </div>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>{tr('fire.selectedLocation', { en: 'SELECTED LOCATION', hi: 'चयनित स्थान' })}</p>
              <h2 style={{ margin: '4px 0 0' }}>{selectedRegion.name}</h2>
              <p style={{ margin: '4px 0 0', color: '#587087', fontSize: '0.875rem' }}>
                  {selectedRegion.latitude.toFixed(4)}°, {selectedRegion.longitude.toFixed(4)}°
                  {selectedRegion.context && ` · ${selectedRegion.context}`}
                </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {fireActiveRetrievedAt && (
              <span style={{ 
                font: '0.75rem \'DM Mono\', monospace', 
                color: '#9fc2e2',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#71e8a8' }} />
                {tr('fire.lastUpdated', { en: 'Updated: ', hi: 'अद्यतन: ' })}
                {new Date(fireActiveRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', {
                  hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'
                })}
              </span>
            )}
            {(fireActiveLoading || fireRiskLoading || fireWeatherLoading) && (
              <span style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px', 
                font: '0.75rem \'DM Mono\', monospace', 
                color: '#7de3ff' 
              }}>
                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                {tr('fire.loading', { en: 'Loading...', hi: 'लोड हो रहा है...' })}
              </span>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* A. ENVIRONMENTAL FIRE RISK ASSESSMENT - Hero Section */}
      <Card className="fire-section-card fire-risk-hero" elevated style={{ marginBottom: '24px' }}>
        <Card.Header>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p className="eyebrow">{tr('fire.wildfireRisk', { en: 'ENVIRONMENTAL FIRE RISK', hi: 'पर्यावरणीय आग जोखिम' })}</p>
              <h2 style={{ marginTop: '4px' }}>{tr('fire.environmentalRisk', { en: 'Risk Assessment', hi: 'जोखिम मूल्यांकन' })}</h2>
            </div>
            <span className="data-type-badge" style={{ 
              background: 'rgba(255,107,107,0.15)', 
              color: '#ff6b6b', 
              padding: '4px 10px', 
              borderRadius: '12px', 
              fontSize: '0.65rem', 
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {tr('fire.modelled', { en: 'Modelled', hi: 'मॉडल्ड' })}
            </span>
          </div>
        </Card.Header>
        <Card.Body>
          {fireRiskLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: 60, height: 60, borderRadius: '50%', border: '4px solid rgba(255,107,107,0.2)', borderTopColor: '#ff6b6b', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
                <p style={{ color: '#587087' }}>{tr('fire.calculatingRisk', { en: 'Calculating fire risk...', hi: 'जोखिम की गणना हो रही है...' })}</p>
              </div>
            </div>
          ) : riskData ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '32px', alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                <CircularGauge
                  value={riskScore}
                  max={100}
                  size={180}
                  strokeWidth={14}
                  color={riskLevelInfo.color}
                  bgColor={riskLevelInfo.bg}
                >
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ font: '4rem \'DM Mono\', monospace', color: riskLevelInfo.color, fontWeight: 700 }}>
                      {riskScore}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: riskLevelInfo.color, textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px', fontWeight: 600 }}>
                      {riskLevelInfo.label[isHi ? 'hi' : 'en']}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#587087', marginTop: '8px', maxWidth: '160px', textAlign: 'center' }}>
                      {tr('fire.riskScore', { en: 'Risk Score 0–100', hi: 'जोखिम स्कोर ०-१००' })}
                    </div>
                  </div>
                </CircularGauge>
                
                <div style={{ 
                  padding: '16px 20px', 
                  background: riskLevelInfo.bg, 
                  borderRadius: '12px',
                  border: `1px solid ${riskLevelInfo.border}`,
                  minWidth: '200px',
                  textAlign: 'center'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', marginBottom: '8px' }}>
                    <span style={{ 
                      width: '12px', 
                      height: '12px', 
                      borderRadius: '50%', 
                      background: riskLevelInfo.color 
                    }} />
                    <strong style={{ color: riskLevelInfo.color, fontSize: '1.1rem' }}>
                      {riskLevelInfo.label[isHi ? 'hi' : 'en']}
                    </strong>
                  </div>
                  <p style={{ color: '#9fc2e2', fontSize: '0.875rem', lineHeight: 1.5 }}>
                    {riskLevelInfo.description[isHi ? 'hi' : 'en']}
                  </p>
                </div>
                
                {/* Assessment Completeness Badge */}
                <AssessmentBadge 
                  completeness={assessmentCompleteness} 
                  availableCount={availableFactors} 
                  totalCount={riskData?.total_potential_factors || 8}
                  isHi={isHi}
                />
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  {riskFactors.filter(f => f.value !== null).map((factor, idx) => (
                    <FactorRow key={idx} factor={factor} isHi={isHi} />
                  ))}
                </div>

                {/* Key Factor Summaries */}
                <KeyFactorSummary factors={riskIncreasing} type="increasing" isHi={isHi} />
                <KeyFactorSummary factors={riskReducing} type="reducing" isHi={isHi} />

                <div style={{ 
                  padding: '16px', 
                  background: 'rgba(255,107,107,0.05)', 
                  borderRadius: '10px',
                  border: '1px solid rgba(255,107,107,0.2)',
                  fontSize: '0.7rem',
                  color: '#9fc2e2',
                  lineHeight: 1.6
                }}>
                  <strong style={{ color: '#ff6b6b', display: 'block', marginBottom: '8px' }}>
                    {tr('fire.disclaimer', { en: 'Disclaimer:', hi: 'अस्वीकरण:' })}
                  </strong>
                  {riskData.disclaimer || tr('fire.disclaimerText', { en: 'This is an environmental risk assessment based on current weather and vegetation conditions. It is not a fire prediction or warning system.', hi: 'यह वर्तमान मौसम और वनस्पति स्थितियों पर आधारित एक पर्यावरणीय जोखिम आकलन है। यह आग की भविष्यवाणी या चेतावनी प्रणाली नहीं है।' })}
                </div>

                {fireRiskRetrievedAt && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#587087', fontSize: '0.75rem' }}>
                    <span style={{ opacity: 0.7 }}>{tr('fire.lastUpdated', { en: 'Updated: ', hi: 'अद्यतन: ' })}</span>
                    <span style={{ font: '0.75rem \'DM Mono\', monospace' }}>
                      {new Date(fireRiskRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', {
                        hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'
                      })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : fireRiskError ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#ff9da9' }}>
              <AlertCircle size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.riskUnavailable', { en: 'Risk Assessment Unavailable', hi: 'जोखिम आकलन अनुपलब्ध' })}</p>
              <p style={{ fontSize: '0.875rem' }}>{fireRiskError}</p>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: '#587087' }}>
              <Info size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.noRiskData', { en: 'No Risk Data', hi: 'कोई जोखिम डेटा नहीं' })}</p>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Fire Risk Indicator - Compact Version (from Earth Dashboard) */}
      <Card className="fire-section-card" elevated style={{ marginBottom: '24px' }}>
        <Card.Header>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p className="eyebrow">{tr('fire.fireRiskIndicator', { en: 'FIRE RISK INDICATOR', hi: 'आग जोखिम संकेतक' })}</p>
              <h2 style={{ marginTop: '4px' }}>{tr('fire.compactRiskView', { en: 'Compact Risk View', hi: 'कॉम्पैक्ट जोखिम दृश्य' })}</h2>
            </div>
            <span className="data-type-badge" style={{ 
              background: 'rgba(255,107,107,0.15)', 
              color: '#ff6b6b', 
              padding: '4px 10px', 
              borderRadius: '12px', 
              fontSize: '0.65rem', 
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {tr('fire.modelled', { en: 'Modelled', hi: 'मॉडल्ड' })}
            </span>
          </div>
        </Card.Header>
        <Card.Body>
          {fireRiskLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', border: '4px solid rgba(255,107,107,0.2)', borderTopColor: '#ff6b6b', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
                <p style={{ color: '#587087' }}>{tr('fire.calculatingRisk', { en: 'Calculating fire risk...', hi: 'जोखिम की गणना हो रही है...' })}</p>
              </div>
            </div>
          ) : riskData ? (
            <FireRiskIndicator risk={riskData} retrievedAt={fireRiskRetrievedAt} isHi={isHi} t={tr} />
          ) : fireRiskError ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#ff9da9' }}>
              <AlertCircle size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.riskUnavailable', { en: 'Risk Assessment Unavailable', hi: 'जोखिम आकलन अनुपलब्ध' })}</p>
              <p style={{ fontSize: '0.875rem' }}>{fireRiskError}</p>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: '#587087' }}>
              <Info size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.noRiskData', { en: 'No Risk Data', hi: 'कोई जोखिम डेटा नहीं' })}</p>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* B. ACTIVE FIRE DETECTIONS */}
      <ExpandableSection 
        title={tr('fire.activeFires', { en: 'ACTIVE FIRE DETECTIONS', hi: 'सक्रिय आग पहचान' })} 
        icon={Flame}
        isHi={isHi}
        defaultOpen={true}
      >
        {fireActiveLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', border: '4px solid rgba(255,107,107,0.2)', borderTopColor: '#ff6b6b', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
              <p style={{ color: '#587087' }}>{tr('fire.fetchingActive', { en: 'Fetching active fire data...', hi: 'सक्रिय आग डेटा प्राप्त हो रहा है...' })}</p>
            </div>
          </div>
        ) : fireActive ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <MetricCard
                label={tr('fire.totalDetections', { en: 'Total Detections', hi: 'कुल पहचान' })}
                value={detectionCount}
                unit=""
                icon={<Flame size={18} color="#fff" />}
                gradient="linear-gradient(135deg, #ff6b6b, #ff9d4d)"
                tone="fire"
                isHi={isHi}
              >
                <DataStatusBadge status={hasMapKeyError ? 'no_key' : 'available'} isHi={isHi} />
              </MetricCard>
              {maxFRP !== null && (
                <MetricCard
                  label={tr('fire.maxFRP', { en: 'Max FRP', hi: 'अधिकतम FRP' })}
                  value={maxFRP}
                  unit="MW"
                  icon={<Zap size={18} color="#fff" />}
                  gradient="linear-gradient(135deg, #ffc864, #ffd700)"
                  tone="amber"
                  isHi={isHi}
                >
                  <BarIndicator value={maxFRP} max={500} color="#ffc864" height={6} showValue={false} />
                </MetricCard>
              )}
              {avgConfidence !== null && (
                <MetricCard
                  label={tr('fire.avgConfidence', { en: 'Avg Confidence', hi: 'औसत विश्वास' })}
                  value={avgConfidence}
                  unit="%"
                  icon={<Activity size={18} color="#fff" />}
                  gradient="linear-gradient(135deg, #c44dff, #bca5ff)"
                  tone="violet"
                  isHi={isHi}
                >
                  <BarIndicator value={avgConfidence} max={100} color="#c44dff" height={6} showValue={false} />
                </MetricCard>
              )}
              {satellites && (
                <MetricCard
                  label={tr('fire.satellites', { en: 'Satellites', hi: 'उपग्रह' })}
                  value={satellites}
                  unit=""
                  icon={<MapPin size={18} color="#fff" />}
                  gradient="linear-gradient(135deg, #7de3ff, #9fc2e2)"
                  tone="cyan"
                  isHi={isHi}
                />
              )}
              {nearestDetection !== null && (
                <MetricCard
                  label={tr('fire.nearestDetection', { en: 'Nearest Fire', hi: 'निकटतम आग' })}
                  value={nearestDetection}
                  unit="km"
                  icon={<Target size={18} color="#fff" />}
                  gradient="linear-gradient(135deg, #ff6b6b, #ff9d4d)"
                  tone={nearestDetection <= 5 ? 'fire' : nearestDetection <= 10 ? 'amber' : 'green'}
                  isHi={isHi}
                >
                  <BarIndicator value={nearestDetection} max={50} color={nearestDetection <= 5 ? '#ff6b6b' : nearestDetection <= 10 ? '#ffc864' : '#71e8a8'} height={6} showValue={false} />
                </MetricCard>
              )}
            </div>

            <div style={{ marginBottom: '16px', padding: '16px', background: 'rgba(159,194,226,0.03)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9fc2e2', lineHeight: 1.6 }}>
                <strong style={{ color: '#e9f2fb' }}>{tr('fire.detectionsMean', { en: 'What this means:', hi: 'इसका अर्थ:' })}</strong> 
                {tr('fire.detectionsExplanation', { en: 'Satellite sensors detect thermal anomalies indicating potential fire activity. Detections within 24h. Not all anomalies are confirmed wildfires.', hi: 'उपग्रह सेंसर थर्मल विसंगतियों का पता लगाते हैं जो संभावित आग गतिविधि का संकेत देती हैं। २४ घंटे के भीतर पहचान। सभी विसंगतियाँ पुष्ट जंगल की आग नहीं होतीं।' })}
              </p>
            </div>

            {activeFires.length > 0 && (
              <Card className="fire-section-card" elevated>
                <Card.Header>
                  <p className="eyebrow">{tr('fire.recentDetections', { en: 'RECENT DETECTIONS', hi: 'हाल की पहचान' })}</p>
                  <h2>{tr('fire.detectionDetails', { en: 'Detection Details', hi: 'पहचान विवरण' })}</h2>
                </Card.Header>
                <Card.Body>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--line)', color: '#587087' }}>
                          <th style={{ padding: '12px 16px', textAlign: 'left' }}>{tr('fire.time', { en: 'Time', hi: 'समय' })}</th>
                          <th style={{ padding: '12px 16px', textAlign: 'left' }}>{tr('fire.coordinates', { en: 'Coordinates', hi: 'निर्देशांक' })}</th>
                          <th style={{ padding: '12px 16px', textAlign: 'center' }}>{tr('fire.distance', { en: 'Dist (km)', hi: 'दूरी (किमी)' })}</th>
                          <th style={{ padding: '12px 16px', textAlign: 'center' }}>{tr('fire.confidence', { en: 'Confidence', hi: 'विश्वास' })}</th>
                          <th style={{ padding: '12px 16px', textAlign: 'center' }}>{tr('fire.frp', { en: 'FRP (MW)', hi: 'FRP (मेगावाट)' })}</th>
                          <th style={{ padding: '12px 16px', textAlign: 'center' }}>{tr('fire.satellite', { en: 'Satellite', hi: 'उपग्रह' })}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeFires.slice(0, 20).map((fire, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid rgba(159,194,226,0.05)' }}>
                            <td style={{ padding: '12px 16px', color: '#e9f2fb', fontFamily: "'DM Mono', monospace" }}>
                              {fire.acq_date} {fire.acq_time.padStart(4, '0').replace(/(\d{2})(\d{2})/, '$1:$2')} UTC
                            </td>
                            <td style={{ padding: '12px 16px', color: '#9fc2e2', fontFamily: "'DM Mono', monospace" }}>
                              {fire.latitude?.toFixed(4)}, {fire.longitude?.toFixed(4)}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'center', fontFamily: "'DM Mono', monospace", color: fire.distance_from_center_km <= 5 ? '#ff6b6b' : fire.distance_from_center_km <= 10 ? '#ffc864' : '#9fc2e2' }}>
                              {fire.distance_from_center_km !== undefined ? formatValue(fire.distance_from_center_km) : '—'}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                              <span style={{ 
                                display: 'inline-block', 
                                padding: '2px 8px', 
                                borderRadius: '4px', 
                                fontSize: '0.65rem', 
                                fontWeight: 600,
                                background: fire.confidence === 'high' ? 'rgba(113,232,168,0.2)' : fire.confidence === 'nominal' ? 'rgba(255,200,100,0.2)' : 'rgba(255,107,107,0.2)',
                                color: fire.confidence === 'high' ? '#71e8a8' : fire.confidence === 'nominal' ? '#ffc864' : '#ff6b6b',
                                textTransform: 'capitalize'
                              }}>
                                {fire.confidence || '—'}
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'center', fontFamily: "'DM Mono', monospace", color: fire.frp > 100 ? '#ff6b6b' : fire.frp > 20 ? '#ffc864' : '#9fc2e2' }}>
                              {fire.frp ? formatValue(fire.frp) : '—'}
                            </td>
                            <td style={{ padding: '12px 16px', textAlign: 'center', color: '#7de3ff' }}>
                              {fire.satellite || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card.Body>
              </Card>
            )}

            <Card className="fire-data-info" bordered={false} padding={false}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '16px', fontSize: '0.75rem', color: '#587087' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Info size={14} />
                  <span>{tr('fire.dataSource', { en: 'Data Source: ', hi: 'डेटा स्रोत: '})} {fireActive.data_source || 'NASA FIRMS'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>•</span>
                  <span>{tr('fire.satellite', { en: 'Satellite: ', hi: 'उपग्रह: '})} {fireActive.satellite || 'VIIRS'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>•</span>
                  <span>{tr('fire.period', { en: 'Period: ', hi: 'अवधि: '})} {fireActive.period_days || 1} {tr('fire.days', { en: 'day(s)', hi: 'दिन'})}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>•</span>
                  <span>{tr('fire.area', { en: 'Area: ', hi: 'क्षेत्र: '})} {fireActive.region?.area_km2 || 100} km²</span>
                </div>
              </div>
            </Card>
          </>
        ) : fireActiveError ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#ff9da9' }}>
            <AlertCircle size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
            <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.activeUnavailable', { en: 'Active Fire Data Unavailable', hi: 'सक्रिय आग डेटा अनुपलब्ध' })}</p>
            <p style={{ fontSize: '0.875rem' }}>{fireActiveError}</p>
            {hasMapKeyError && (
              <p style={{ marginTop: '16px', fontSize: '0.8rem', color: '#c44dff' }}>
                {tr('fire.apiKeyRequired', { en: 'NASA FIRMS MAP_KEY is required.', hi: 'NASA FIRMS MAP_KEY आवश्यक है।' })}
              </p>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px', color: '#587087' }}>
            <Info size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
            <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.noActiveData', { en: 'No Active Fire Data', hi: 'कोई सक्रिय आग डेटा नहीं' })}</p>
          </div>
        )}
      </ExpandableSection>

      {/* C. FIRE WEATHER */}
      <ExpandableSection 
        title={tr('fire.fireWeather', { en: 'FIRE WEATHER', hi: 'आग मौसम' })} 
        icon={CloudRain}
        isHi={isHi}
        defaultOpen={true}
      >
        {fireWeatherLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', border: '4px solid rgba(255,107,107,0.2)', borderTopColor: '#ff6b6b', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
              <p style={{ color: '#587087' }}>{tr('fire.fetchingWeather', { en: 'Fetching weather data...', hi: 'मौसम डेटा प्राप्त हो रहा है...' })}</p>
            </div>
          </div>
        ) : fireWeather && weatherData ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              <MetricCard
                label={tr('fire.temperature', { en: 'Temperature', hi: 'तापमान' })}
                value={weatherData.temperature}
                unit="°C"
                icon={<Thermometer size={18} color="#fff" />}
                gradient="linear-gradient(135deg, #ff6b6b, #ff9d4d)"
                tone="fire"
                isHi={isHi}
              >
                {weatherData.temperature !== null && <BarIndicator value={weatherData.temperature} max={50} color="#ff6b6b" height={6} showValue={false} />}
              </MetricCard>
              <MetricCard
                label={tr('fire.humidity', { en: 'Relative Humidity', hi: 'सापेक्ष आर्द्रता' })}
                value={weatherData.relative_humidity}
                unit="%"
                icon={<Droplets size={18} color="#fff" />}
                gradient="linear-gradient(135deg, #7de3ff, #9fc2e2)"
                tone="blue"
                isHi={isHi}
              >
                {weatherData.relative_humidity !== null && <BarIndicator value={weatherData.relative_humidity} max={100} color="#7de3ff" height={6} showValue={false} />}
              </MetricCard>
              <MetricCard
                label={tr('fire.windSpeed', { en: 'Wind Speed', hi: 'हवा की गति' })}
                value={weatherData.wind_speed}
                unit="km/h"
                icon={<Wind size={18} color="#fff" />}
                gradient="linear-gradient(135deg, #71e8a8, #5de096)"
                tone="green"
                isHi={isHi}
              >
                {weatherData.wind_speed !== null && <BarIndicator value={weatherData.wind_speed} max={50} color="#71e8a8" height={6} showValue={false} />}
              </MetricCard>
              <MetricCard
                label={tr('fire.precipitation', { en: 'Rainfall', hi: 'वर्षा' })}
                value={weatherData.precipitation}
                unit="mm"
                icon={<CloudRain size={18} color="#fff" />}
                gradient="linear-gradient(135deg, #bca5ff, #c44dff)"
                tone="violet"
                isHi={isHi}
              >
                {weatherData.precipitation !== null && <BarIndicator value={weatherData.precipitation} max={50} color="#bca5ff" height={6} showValue={false} />}
              </MetricCard>
              {drynessIndex && drynessIndex.value !== undefined && (
                <MetricCard
                  label={tr('fire.drynessIndex', { en: 'Dryness Index', hi: 'शुष्कता सूचकांक' })}
                  value={drynessIndex.value}
                  unit={`/${drynessIndex.max}`}
                  icon={<Gauge size={18} color="#fff" />}
                  gradient={drynessIndex.level === 'Very High' ? 'linear-gradient(135deg, #b80000, #ff6b6b)' : drynessIndex.level === 'High' ? 'linear-gradient(135deg, #ff6b6b, #ffc864)' : drynessIndex.level === 'Moderate' ? 'linear-gradient(135deg, #ffc864, #71e8a8)' : 'linear-gradient(135deg, #71e8a8, #5de096)'}
                  tone={drynessIndex.level === 'Very High' ? 'fire' : drynessIndex.level === 'High' ? 'amber' : drynessIndex.level === 'Moderate' ? 'amber' : 'green'}
                  isHi={isHi}
                >
                  <BarIndicator value={drynessIndex.value} max={drynessIndex.max} color={drynessIndex.level === 'Very High' ? '#b80000' : drynessIndex.level === 'High' ? '#ff6b6b' : drynessIndex.level === 'Moderate' ? '#ffc864' : '#71e8a8'} height={6} showValue={false} />
                </MetricCard>
              )}
            </div>

            <div style={{ marginBottom: '16px', padding: '16px', background: 'rgba(159,194,226,0.03)', border: '1px solid rgba(159,194,226,0.1)', borderRadius: '8px' }}>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9fc2e2', lineHeight: 1.6 }}>
                <strong style={{ color: '#e9f2fb' }}>{tr('fire.weatherMeans', { en: 'How weather affects fire risk:', hi: 'मौसम आग जोखिम को कैसे प्रभावित करता है:' })}</strong> 
                {tr('fire.weatherExplanation', { en: 'High temperature and low humidity dry out fuels. Wind spreads fire rapidly. Rainfall moistens fuels and reduces risk. The dryness index combines these factors.', hi: 'उच्च तापमान और निम्न आर्द्रता ईंधन को सुखाते हैं। हवा आग को तेजी से फैलाती है। वर्षा ईंधन को गीला करती है और जोखिम कम करती है। शुष्कता सूचकांक इन कारकों को मिलाता है।' })}
              </p>
            </div>

            <Card className="fire-data-info" bordered={false} padding={false}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', padding: '16px', fontSize: '0.75rem', color: '#587087' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Info size={14} />
                  <span>{tr('fire.dataSource', { en: 'Data Source: ', hi: 'डेटा स्रोत: '})} {fireWeather.data_source || 'Open-Meteo'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>•</span>
                  <span>{tr('fire.lastUpdated', { en: 'Updated: ', hi: 'अद्यतन: '})}{fireWeatherRetrievedAt ? new Date(fireWeatherRetrievedAt).toLocaleString(currentLanguage === 'hi' ? 'hi-IN' : 'en-US', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '—'}</span>
                </div>
              </div>
            </Card>
          </>
        ) : fireWeatherError ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#ff9da9' }}>
            <AlertCircle size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
            <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.weatherUnavailable', { en: 'Fire Weather Unavailable', hi: 'आग मौसम अनुपलब्ध' })}</p>
            <p style={{ fontSize: '0.875rem' }}>{fireWeatherError}</p>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px', color: '#587087' }}>
            <Info size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
            <p style={{ fontSize: '1.1rem', margin: '0 0 8px' }}>{tr('fire.noWeatherData', { en: 'No Fire Weather Data', hi: 'कोई आग मौसम डेटा नहीं' })}</p>
          </div>
        )}
      </ExpandableSection>
    </div>
  );
};

export default FireDashboard;