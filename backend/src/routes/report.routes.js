import { Router } from 'express';
import {
  generateReportPDFController,
  generateReportDOCXController,
  generateReportPreviewController,
} from '../controllers/report.controller.js';
import { sendError } from '../utils/response.js';

const router = Router();

const validateReportRequest = (req, res, next) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    sendError(res, 'A valid JSON request body is required.', 400);
    return;
  }

  if (!body.region || typeof body.region !== 'object') {
    sendError(res, 'Region object is required.', 400);
    return;
  }

  if (typeof body.region.latitude !== 'number' || !Number.isFinite(body.region.latitude) || body.region.latitude < -90 || body.region.latitude > 90) {
    sendError(res, 'Valid latitude is required (between -90 and 90).', 400);
    return;
  }

  if (typeof body.region.longitude !== 'number' || !Number.isFinite(body.region.longitude) || body.region.longitude < -180 || body.region.longitude > 180) {
    sendError(res, 'Valid longitude is required (between -180 and 180).', 400);
    return;
  }

  if (!body.region.name || typeof body.region.name !== 'string' || body.region.name.trim().length === 0) {
    sendError(res, 'regionName is required.', 400);
    return;
  }

  next();
};

router.post('/pdf', validateReportRequest, generateReportPDFController);
router.post('/docx', validateReportRequest, generateReportDOCXController);
router.post('/preview', validateReportRequest, generateReportPreviewController);

export default router;