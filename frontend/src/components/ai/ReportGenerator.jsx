import React, { useCallback, useState } from 'react';
import { generateReportPDF, generateReportDOCX, generateReportPreview } from '../../services/aiService.js';
import Card from '../common/Card.jsx';
import Loader from '../common/Loader.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import Button from '../common/Button.jsx';
import { CheckCircle, AlertCircle, XCircle, HelpCircle, Download, FileText, MapPin, Globe, ChevronDown, ChevronUp } from 'lucide-react';

const ReportGenerator = ({ context, className = '' }) => {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState({ pdf: false, docx: false });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [previewExpanded, setPreviewExpanded] = useState(false);

  const getDataStatus = (data) => {
    if (!data) return { label: 'Unavailable', color: '#ff6b6b', icon: XCircle, bg: 'rgba(255,107,107,0.1)', border: '#ff6b6b' };
    if (data.status === 'available' || data.data_available === true) return { label: 'Available', color: '#71e8a8', icon: CheckCircle, bg: 'rgba(113,232,168,0.1)', border: '#71e8a8' };
    if (data.error || data.unavailable_reason) return { label: 'Unavailable', color: '#ff6b6b', icon: XCircle, bg: 'rgba(255,107,107,0.1)', border: '#ff6b6b' };
    return { label: 'Partial', color: '#ffc864', icon: AlertCircle, bg: 'rgba(255,200,100,0.1)', border: '#ffc864' };
  };

  const handlePreview = useCallback(async () => {
    setError(null);
    setSuccess(null);
    setPreview(null);
    setLoading(true);

    try {
      const data = await generateReportPreview({
        region: context?.region,
        weather: context?.weather,
        airQuality: context?.airQuality,
        waterPrecipitation: context?.waterPrecipitation,
        waterSurfaceWater: context?.waterSurfaceWater,
        waterBodies: context?.waterBodies,
        fireRisk: context?.fireRisk,
        fireActive: context?.fireActive,
        fireWeather: context?.fireWeather,
      });
      setPreview(data);
      setPreviewExpanded(true);
    } catch (err) {
      setError(err.message || 'Failed to generate report preview.');
    } finally {
      setLoading(false);
    }
  }, [context]);

  const handleDownloadPDF = useCallback(async () => {
    setError(null);
    setSuccess(null);
    setDownloadLoading(prev => ({ ...prev, pdf: true }));

    try {
      const blob = await generateReportPDF({
        region: context?.region,
        weather: context?.weather,
        airQuality: context?.airQuality,
        waterPrecipitation: context?.waterPrecipitation,
        waterSurfaceWater: context?.waterSurfaceWater,
        waterBodies: context?.waterBodies,
        fireRisk: context?.fireRisk,
        fireActive: context?.fireActive,
        fireWeather: context?.fireWeather,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const regionName = context?.region?.name || 'Location';
      link.download = `PANCHTATVA_${regionName.replace(/[^a-zA-Z0-9]/g, '_')}_Environmental_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess('PDF report downloaded successfully!');
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(err.message || 'Failed to download PDF report.');
    } finally {
      setDownloadLoading(prev => ({ ...prev, pdf: false }));
    }
  }, [context]);

  const handleDownloadDOCX = useCallback(async () => {
    setError(null);
    setSuccess(null);
    setDownloadLoading(prev => ({ ...prev, docx: true }));

    try {
      const blob = await generateReportDOCX({
        region: context?.region,
        weather: context?.weather,
        airQuality: context?.airQuality,
        waterPrecipitation: context?.waterPrecipitation,
        waterSurfaceWater: context?.waterSurfaceWater,
        waterBodies: context?.waterBodies,
        fireRisk: context?.fireRisk,
        fireActive: context?.fireActive,
        fireWeather: context?.fireWeather,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const regionName = context?.region?.name || 'Location';
      link.download = `PANCHTATVA_${regionName.replace(/[^a-zA-Z0-9]/g, '_')}_Environmental_Report_${new Date().toISOString().slice(0, 10)}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess('DOCX report downloaded successfully!');
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(err.message || 'Failed to download DOCX report.');
    } finally {
      setDownloadLoading(prev => ({ ...prev, docx: false }));
    }
  }, [context]);

  const earthStatus = getDataStatus(context?.weather);
  const airStatus = getDataStatus(context?.airQuality);
  const waterPrecipStatus = getDataStatus(context?.waterPrecipitation);
  const waterSurfaceStatus = getDataStatus(context?.waterSurfaceWater);
  const waterBodiesStatus = getDataStatus(context?.waterBodies);
  const fireRiskStatus = getDataStatus(context?.fireRisk);
  const fireActiveStatus = getDataStatus(context?.fireActive);

  const elements = [
    { name: 'EARTH', icon: Globe, status: earthStatus, description: 'Land, soil, vegetation, elevation' },
    { name: 'AIR', icon: Globe, status: airStatus, description: 'AQI, pollutants, atmospheric conditions' },
    { name: 'WATER', icon: Globe, status: waterPrecipStatus, description: 'Precipitation, surface water, water bodies' },
    { name: 'FIRE', icon: Globe, status: fireRiskStatus, description: 'Fire risk, active detections, weather' },
    { name: 'SKY', icon: Globe, status: getDataStatus(context?.weather), description: 'Weather, forecast, UV index' },
  ];

  const region = context?.region;

  const cardStyle = {
    padding: '16px',
    background: 'rgba(159,194,226,0.03)',
    border: `1px solid ${status.border}30`,
    borderRadius: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  };

  return (
    <Card className={`report-generator ${className}`} padding bordered elevated>
      <Card.Header>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <p className="eyebrow">PANCHTATVA REPORTS</p>
              <h2 style={{ margin: '4px 0 0' }}>Environmental Intelligence Report</h2>
            </div>
            {region && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.875rem', color: '#9fc2e2', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={16} />
                  <strong>{region.name}</strong>
                </span>
                <span style={{ font: '0.75rem \'DM Mono\', monospace' }}>
                  {region.latitude?.toFixed(4)}, {region.longitude?.toFixed(4)}
                </span>
              </div>
            )}
          </div>
        </div>
      </Card.Header>

      <Card.Body className="report-generator__body">
        {error && (
          <div style={{
            padding: '16px',
            background: 'rgba(255,107,107,0.1)',
            border: '1px solid rgba(255,107,107,0.3)',
            borderRadius: '8px',
            color: '#ff6b6b',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px'
          }}>
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Report Error</strong>
              <p style={{ margin: '8px 0 0' }}>{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div style={{
            padding: '16px',
            background: 'rgba(113,232,168,0.1)',
            border: '1px solid rgba(113,232,168,0.3)',
            borderRadius: '8px',
            color: '#71e8a8',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <CheckCircle size={20} />
            <span>{success}</span>
          </div>
        )}

        {!region ? (
          <div className="report-generator__empty" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <Globe size={56} style={{ color: '#587087', marginBottom: '20px', opacity: 0.5 }} />
            <h3 style={{ margin: '0 0 10px', color: '#e8eef6', fontSize: '1.15rem' }}>No Location Selected</h3>
            <p style={{ color: '#587087', margin: '0 0 24px', maxWidth: '420px', lineHeight: 1.6 }}>
              Please select a location in the <strong>EARTH</strong> module and run analysis first.
              Then return here to generate a comprehensive environmental report across all five elements.
            </p>
            <Button variant="ghost" onClick={() => window.location.href = '/earth'} size="md">
              Go to EARTH Module
            </Button>
          </div>
        ) : (
          <>
            <section style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <p className="eyebrow" style={{ marginBottom: 0 }}>DATA AVAILABILITY BY ELEMENT</p>
                <span style={{ fontSize: '0.7rem', color: 'var(--muted)', fontFamily: '\'DM Mono\', monospace' }}>
                  {elements.filter(e => e.status.label === 'Available').length} / {elements.length} elements with data
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                {elements.map(({ name, status, description }) => (
                  <div key={name} style={{
                    padding: '16px',
                    background: 'rgba(159,194,226,0.03)',
                    border: `1px solid ${status.border}30`,
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '9px',
                        background: `${status.color}20`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <status.icon size={18} color={status.color} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ fontSize: '0.9rem', color: '#e8eef6', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>{name}</strong>
                        <span style={{ fontSize: '0.65rem', color: status.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{status.label}</span>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.72rem', color: '#587087', margin: 0, lineHeight: 1.4 }}>{description}</p>
                  </div>
                ))}
              </div>
            </section>

            <section style={{ marginBottom: '24px' }}>
              <p className="eyebrow" style={{ marginBottom: '16px' }}>REPORT ACTIONS</p>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                alignItems: 'stretch'
              }}>
                <Button
                  variant="primary"
                  onClick={handlePreview}
                  disabled={loading}
                  leftIcon={<FileText size={18} />}
                  size="md"
                  style={{ flex: '1 1 280px', minWidth: '200px' }}
                >
                  {loading ? (
                    <>
                      <Loader label="" size="sm" style={{ width: '18px', height: '18px' }} />
                      Generating preview…
                    </>
                  ) : (
                    'Generate Report Preview'
                  )}
                </Button>

                <Button
                  variant="secondary"
                  onClick={handleDownloadPDF}
                  disabled={downloadLoading.pdf || !preview}
                  leftIcon={<Download size={18} />}
                  size="md"
                  style={{ flex: '1 1 220px', minWidth: '180px' }}
                >
                  {downloadLoading.pdf ? (
                    <>
                      <Loader label="" size="sm" style={{ width: '18px', height: '18px' }} />
                      Generating PDF…
                    </>
                  ) : (
                    'Download PDF'
                  )}
                </Button>

                <Button
                  variant="secondary"
                  onClick={handleDownloadDOCX}
                  disabled={downloadLoading.docx || !preview}
                  leftIcon={<Download size={18} />}
                  size="md"
                  style={{ flex: '1 1 220px', minWidth: '180px' }}
                >
                  {downloadLoading.docx ? (
                    <>
                      <Loader label="" size="sm" style={{ width: '18px', height: '18px' }} />
                      Generating DOCX…
                    </>
                  ) : (
                    'Download DOCX'
                  )}
                </Button>

                {!preview && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 16px',
                    color: 'var(--muted)',
                    fontSize: '0.75rem',
                    fontFamily: '\'DM Mono\', monospace',
                    background: 'rgba(159,194,226,0.04)',
                    border: '1px dashed rgba(159,194,226,0.15)',
                    borderRadius: '10px',
                    flex: '1 1 160px',
                    minWidth: '140px'
                  }}>
                    <HelpCircle size={16} style={{ marginRight: '6px' }} />
                    Generate preview first
                  </div>
                )}
              </div>
            </section>

            {preview && (
              <section style={{
                borderTop: '1px solid rgba(159,194,226,0.1)',
                paddingTop: '24px',
                marginTop: '8px'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <h3 style={{ margin: 0, color: '#e8eef6', fontSize: '1.1rem' }}>Report Preview</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPreviewExpanded(!previewExpanded)}
                    leftIcon={previewExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  >
                    {previewExpanded ? 'Collapse' : 'Expand'}
                  </Button>
                </div>

                <div style={{
                  maxHeight: previewExpanded ? '600px' : '300px',
                  overflow: 'auto',
                  background: 'rgba(7,17,30,0.6)',
                  border: '1px solid rgba(159,194,226,0.1)',
                  borderRadius: '10px',
                  padding: '16px',
                  fontSize: '0.75rem',
                  lineHeight: 1.6,
                  fontFamily: '\'DM Mono\', monospace',
                  color: '#9fc2e2',
                  transition: 'max-height 0.3s ease'
                }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', tabSize: 2 }}>
                    {JSON.stringify(preview, null, 2)}
                  </pre>
                </div>

                <div style={{
                  marginTop: '12px',
                  padding: '12px 16px',
                  background: 'rgba(125,227,255,0.05)',
                  border: '1px solid rgba(125,227,255,0.1)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '0.7rem',
                  color: 'var(--muted)',
                  fontFamily: '\'DM Mono\', monospace'
                }}>
                  <span>Preview generated: {new Date().toLocaleString()}</span>
                  <span>Elements included: {elements.filter(e => e.status.label === 'Available').length} of 5</span>
                </div>
              </section>
            )}
          </>
        )}
      </Card.Body>
    </Card>
  );
};

export default ReportGenerator;