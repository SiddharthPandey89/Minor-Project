import { sendSuccess, sendError } from '../utils/response.js';
import { generatePDFReport, generateDOCXReport, buildReportData } from '../services/report.service.js';

export const generateReportPDFController = async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  const { region, weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive, fireWeather } = body;

  if (!region || !region.latitude || !region.longitude) {
    sendError(res, 'Region with latitude and longitude is required.', 400);
    return;
  }

  try {
    console.log('[REPORT] Generating PDF report for:', region.name || `${region.latitude},${region.longitude}`);

    const reportData = buildReportData({
      region,
      weather,
      airQuality,
      waterPrecipitation,
      waterSurfaceWater,
      waterBodies,
      fireRisk,
      fireActive,
      fireWeather,
      generatedAt: new Date().toISOString(),
    });

    const pdfBuffer = await generatePDFReport(reportData);

    const filename = `PANCHTATVA_${(region.name || 'Location').replace(/[^a-zA-Z0-9]/g, '_')}_Environmental_Report_${new Date().toISOString().slice(0, 10)}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);

    console.log('[REPORT] PDF report generated successfully:', filename);
  } catch (error) {
    console.error('[REPORT] PDF generation failed:', error.message);
    sendError(res, 'Unable to generate PDF report: ' + error.message, 500);
  }
};

export const generateReportDOCXController = async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  const { region, weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive, fireWeather } = body;

  if (!region || !region.latitude || !region.longitude) {
    sendError(res, 'Region with latitude and longitude is required.', 400);
    return;
  }

  try {
    console.log('[REPORT] Generating DOCX report for:', region.name || `${region.latitude},${region.longitude}`);

    const reportData = buildReportData({
      region,
      weather,
      airQuality,
      waterPrecipitation,
      waterSurfaceWater,
      waterBodies,
      fireRisk,
      fireActive,
      fireWeather,
      generatedAt: new Date().toISOString(),
    });

    const docxBuffer = await generateDOCXReport(reportData);

    const filename = `PANCHTATVA_${(region.name || 'Location').replace(/[^a-zA-Z0-9]/g, '_')}_Environmental_Report_${new Date().toISOString().slice(0, 10)}.docx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', docxBuffer.length);
    res.send(docxBuffer);

    console.log('[REPORT] DOCX report generated successfully:', filename);
  } catch (error) {
    console.error('[REPORT] DOCX generation failed:', error.message);
    sendError(res, 'Unable to generate DOCX report: ' + error.message, 500);
  }
};

export const generateReportPreviewController = async (req, res) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  const { region, weather, airQuality, waterPrecipitation, waterSurfaceWater, waterBodies, fireRisk, fireActive, fireWeather } = body;

  if (!region || !region.latitude || !region.longitude) {
    sendError(res, 'Region with latitude and longitude is required.', 400);
    return;
  }

  try {
    const reportData = buildReportData({
      region,
      weather,
      airQuality,
      waterPrecipitation,
      waterSurfaceWater,
      waterBodies,
      fireRisk,
      fireActive,
      fireWeather,
      generatedAt: new Date().toISOString(),
    });

    sendSuccess(res, { report: reportData });
  } catch (error) {
    console.error('[REPORT] Preview generation failed:', error.message);
    sendError(res, 'Unable to generate report preview: ' + error.message, 500);
  }
};